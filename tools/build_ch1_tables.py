"""章の図表を再作図する (Pillow)。引数なしは従来どおり第1章。

初回のみ --init で正本の表を図マーカーへ移行。
例: python tools/build_ch1_tables.py 2 3 4 5 6
以後は 教材解説/第N章_図表データ.md を編集して本スクリプトを実行し、
続けて tools/gen_content_json.py で対象章を再生成。JSONは直接編集しない。
フォントは --font で日本語TrueTypeフォントを指定できる。
"""
import argparse
import json
from pathlib import Path
import re
from PIL import Image, ImageDraw, ImageFont

APP = Path(__file__).resolve().parents[1]
OUT = APP / 'assets' / 'figures'
TABLE = re.compile(r'^\|.*(?:\n\|.*)*', re.M)
# 比較表・一覧は全体を保つ。列幅は内容に合わせ、文字サイズは下げない。
FULL_TABLE_WIDTHS = {
    'ch1_t01': [180, 780, 180],
    'ch1_t05': [190, 1100, 190],
    'ch1_t06': [430, 500, 740],
    'ch1_t12': [160, 410, 490],
    'ch1_t15': [380, 1100],
    'ch1_t23': [140, 660, 336],
    'ch2_t01': [150, 260, 726],
    'ch2_t09': [480] + [200] * 13,
    'ch3_t02': [125, 210, 380],
    'ch3_t04': [166, 516],
    'ch4_t19': [230, 360, 300, 300, 700],
    'ch5_t10': [480, 132, 132, 132, 132, 128],
    'ch5_t17': [350, 900],
    'ch5_t23': [500, 300, 300, 380],
    'ch6_t04': [350, 450, 1000],
    'ch6_t06': [400, 1100],
    'ch6_t09': [350, 400, 1200],
}


def clean(text):
    return re.sub(r'\*\*|`', '', text)


def wrap(text, font, width):
    lines, line = [], ''
    for char in clean(text):
        if char == '\n':
            lines.append(line)
            line = ''
            continue
        if line and font.getlength(line + char) > width:
            lines.append(line)
            line = ''
        line += char
    return lines + [line]


def build_chapter(chapter, args):
    md = next((APP.parent / '教材解説').glob(f'教材_第{chapter}章_*.md'))
    source = md.parent / f'第{chapter}章_図表データ.md'
    master = APP.parent / '図' / f'第{chapter}章' / '表'
    chapter_title = md.read_text(encoding='utf-8').splitlines()[0].lstrip('# ')
    prefix = f'ch{chapter}_t'
    MD, SOURCE, MASTER = md, source, master
    body = MD.read_text(encoding='utf-8')
    if args.init:
        if SOURCE.exists():
            raise ValueError('図表データは既に存在します。--init を外して実行してください。')
        entries = []
        for n, match in enumerate(TABLE.finditer(body), 1):
            headings = re.findall(r'^#{2,3} (.+)$', body[:match.start()], re.M)
            title = headings[-1] if headings else '試験制度'
            entries.append(f'## {prefix}{n:02d}|{title}\n\n{match[0]}\n')
        SOURCE.write_text(f'# 第{chapter}章 図表の元データ\n\n'
                          '表の文言はこのファイルで修正し、tools/build_ch1_tables.py で再作図します。\n'
                          '元の表の内容を保持しています。教材内容の改訂は行っていません。\n\n'
                          + '\n'.join(entries), encoding='utf-8')
        n = 0
        def replace(match):
            nonlocal n
            n += 1
            return f'[[fig:{prefix}{n:02d}|仮]]'
        body = TABLE.sub(replace, body)
        lines = body.split('\n')
        lines.insert(1, '\n図表はタップすると全画面で拡大できます。右上の「×」で本文に戻れます。')
        body = '\n'.join(lines)

    font = ImageFont.truetype(args.font, 27)
    bold = ImageFont.truetype(args.font, 31)
    titlefont = ImageFont.truetype(args.font, 34)
    OUT.mkdir(parents=True, exist_ok=True)
    MASTER.mkdir(parents=True, exist_ok=True)
    count = 0
    readable = {}
    entries = re.findall(rf'^## ({prefix}\d+)\|([^\n]+)\n\n(.*?)(?=^## |\Z)', SOURCE.read_text(encoding='utf-8'), re.M | re.S)
    canonical_keys = {entry[0] for entry in entries}
    if args.table:
        entries = [entry for entry in entries if entry[0] == args.table]
        if not entries:
            raise ValueError(f'{args.table}: 表が見つかりません')
    for asset, title, table in entries:
        rows = [[c.strip().replace('<br>', '\n') for c in line.split('|')[1:-1]]
                for line in table.splitlines() if line.startswith('|')]
        rows = [r for r in rows if not all(re.fullmatch(r':?-+:?', c) for c in r)]
        headers, data = rows[0], rows[1:]
        if any(len(row) != len(headers) for row in data):
            raise ValueError(f'{asset}: 列数が一致しません')
        classification_table = asset == 'ch1_t05'
        if chapter in (1, 2, 3, 4, 5, 6):
            # Preserve the exact authored cells (including emphasis), independently
            # of raster dimensions. The reader can reflow these at the user's font size.
            readable[asset] = {'title': title, 'headers': headers, 'rows': data}
        # 横に広い表は行名を繰り返して列を分割する。
        # 7列表は区分・細区分の2列を共通にする。
        keep = 2 if len(headers) == 7 else 1
        full_table = asset in FULL_TABLE_WIDTHS
        column_groups = [list(range(len(headers)))] if full_table or len(headers) <= 4 else [
            list(range(keep)) + list(range(start, min(start + 4 - keep, len(headers))))
            for start in range(keep, len(headers), 4 - keep)
        ]
        pages = []
        for indices in column_groups:
            group_headers = [headers[i] for i in indices]
            group_data = [[row[i] for i in indices] for row in data]
            pages.extend(layout_pages(group_headers, group_data, font, bold,
                                      full_table=full_table, no_split=chapter in (1, 2, 3, 4, 5, 6),
                                      widths=FULL_TABLE_WIDTHS.get(asset)))
        markers = []
        for p, (head, hh, page, widths) in enumerate(pages, 1):
            name = f'{asset}_full' if full_table else f'{asset}_{p:02d}'
            if full_table:
                caption = '消火器具の適応性・全体表' if asset == 'ch2_t09' else title if title.endswith('（要約）') else f'{title}（全体表）'
            else:
                caption = f'{title}（{p}/{len(pages)}）' if len(pages) > 1 else title
            canvas_width = sum(widths) + 64
            titles = wrap(caption, titlefont, canvas_width - 64)
            top = 25 + len(titles) * 48 + 15
            # 固定750pxの余白が短い表の文字を小さくしていた。内容に合わせる。
            height = top + hh + sum(h for _, h in page) + 65
            im = Image.new('RGB', (canvas_width, height), '#ffffff')
            draw = ImageDraw.Draw(im)
            for i, line in enumerate(titles):
                draw.text((32, 20 + i * 48), line, font=titlefont, fill='#153852')
            y = top
            for ri, (cells, h) in enumerate([(head, hh)] + page):
                x = 32
                for ci, (lines, w) in enumerate(zip(cells, widths)):
                    draw.rectangle((x, y, x+w, y+h), fill='#153852' if ri == 0 else ('#edf5fa' if ri % 2 else '#ffffff'), outline='#cedbe5', width=2)
                    if classification_table and ci == 2 and ri > 0:
                        label = lines[0]
                        fill, ink = ('#FDE8E6', '#942826') if label == '特定' else ('#DCECFB', '#184775')
                        draw.rounded_rectangle((x + 16, y + 12, x + w - 16, y + 57), radius=12, fill=fill)
                        draw.text((x + w / 2, y + 34), label, font=bold, fill=ink, anchor='mm')
                        x += w
                        continue
                    for j, line in enumerate(lines):
                        face = bold if ri == 0 else font
                        center = full_table and ri > 0 and ci > 0 and len(lines) == 1 and line in ('○', '●', '－', '―', '□', '×')
                        tx = x + (w - face.getlength(line)) / 2 if center else x + 14
                        ty = y + (h - 41) / 2 if center else y + 12 + j * 41
                        color = '#087443' if center and line == '○' else '#182e40'
                        draw.text((tx, ty), line, font=face, fill='white' if ri == 0 else color)
                    x += w
                y += h
            draw.text((32, height-44), chapter_title, font=font, fill='#566c7d')
            im.save(MASTER / f'{name}.png')
            im.save(OUT / f'{name}.jpg', quality=95, subsampling=0)
            markers.append(f'[[fig:{name}|{caption}]]')
            count += 1
        pattern = rf'^\[\[fig:{asset}(?:_\d+|_full)?\|[^\n]*\]\](?:\n\n\[\[fig:{asset}_\d+\|[^\n]*\]\])*'
        body, replaced = re.subn(pattern, '\n\n'.join(markers), body, flags=re.M)
        if replaced != 1:
            raise ValueError(f'{asset}: 正本の対応マーカーが見つからない、または重複')
    MD.write_text(body, encoding='utf-8', newline='\n')
    if chapter in (1, 2, 3, 4, 5, 6):
        target = APP / 'content' / 'lesson-tables.json'
        existing = json.loads(target.read_text(encoding='utf-8')) if target.exists() else {}
        # Keep the other chapters, and retain canonical siblings during a single-table rebuild.
        merged = {key: value for key, value in existing.items()
                  if not key.startswith(prefix) or (args.table and key in canonical_keys)}
        merged.update(readable)
        target.write_text(
            json.dumps(dict(sorted(merged.items())), ensure_ascii=False, indent=2) + '\n', encoding='utf-8', newline='\n')
    # 正本の更新成功後、統合済みの旧分割JPEGだけを配信対象から除く。
    for asset in FULL_TABLE_WIDTHS:
        if asset.startswith(prefix) and (not args.table or asset == args.table) and f'[[fig:{asset}_full|' in body:
            for old in OUT.glob(f'{asset}_[0-9][0-9].jpg'):
                old.unlink()
    print(f'Chapter {chapter}: Generated {count} figures. Next: python tools/gen_content_json.py {chapter}')


def layout_pages(headers, data, font, bold, full_table=False, widths=None, no_split=False):
    widths = widths or (([480] + [200] * (len(headers) - 1)) if full_table else {1: [1136], 2: [400, 736], 3: [250, 440, 446], 4: [300, 278, 279, 279]}[len(headers)])
    # 用途区分は用途欄を広くして、特定欄も明示する。
    if not full_table and headers == ['項', '用途(代表例)', '特定']:
        widths = [190, 790, 156]
    if headers == ['量', '単位名', '記号']:
        widths = [260, 270, 125]
    if headers == ['条件', '共通式', '式変形', '変化の読み方']:
        widths = [220, 282, 380, 404]
    if tuple(headers) in {
        ('分類', '成分の目安', '主な特徴'), ('熱処理', '加熱・冷却', '目的'),
        ('用語', '見分ける言葉', '具体例'), ('材料', '主な組成', '特徴・用途'),
    }:
        widths = [206, 350, 392]
    if headers == ['手続き', '事由', '申請先', '義務か']:
        widths = [190, 320, 400, 226]
    def layout(row, face):
        cells = [wrap(c, face, w - 28) for c, w in zip(row, widths)]
        return cells, max(map(len, cells)) * 41 + 28
    head, hh = layout(headers, bold)
    pages, page, used = [], [], 0
    for row in data:
        cells, height = layout(row, font)
        if not full_table and not no_split and page and used + height > 590 - hh:
            pages.append(page)
            page, used = [], 0
        page.append((cells, height))
        used += height
    if page:
        pages.append(page)
    return [(head, hh, page, widths) for page in pages]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('chapters', type=int, nargs='*', default=[1], choices=range(1, 7))
    parser.add_argument('--init', action='store_true')
    parser.add_argument('--table', help='指定した表だけを再作図する（例: ch1_t05）')
    parser.add_argument('--font', default='C:/Windows/Fonts/meiryo.ttc')
    args = parser.parse_args()
    if args.table and (args.init or len(args.chapters) != 1):
        parser.error('--table は1章のみ指定し、--init とは併用しないでください')
    for chapter in args.chapters:
        build_chapter(chapter, args)


if __name__ == '__main__':
    main()
