"""Original exam cases using field photographs, inspection records and floor plans."""
import math
from html import escape

from practical_rubrics import short, symbol

FDMA = 'https://www.fdma.go.jp/mission/prevention/item/prevention001_04_shoukaki_pamphlet.pdf'
SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 400"><rect width="600" height="400" fill="white"/>'
INK = '#18374a'


def label(x, y, value, size=24, anchor='middle'):
    return (f'<text x="{x}" y="{y}" font-family="sans-serif" font-size="{size}" '
            f'text-anchor="{anchor}" fill="{INK}">{escape(str(value))}</text>')


# Source pages 2–3. Each uncaptioned photograph appears in exactly one mock.
# Catalogue order, target, accepted names, observation choices, consequence/evidence.
PHOTOS = [
    ('底の縁に注目しなさい。', ['本体容器', '容器', '本体'], ['底部の継ぎ目に腐食がある', '底の縁に局所的なへこみがある', '底板に線状の割れがある', '底の継ぎ目に開きがある'],
     '底の継ぎ目に沿ってさびが分布しています。写真だけから貫通まで断定することはできません。'),
    ('上側の黄色い環とその根元に注目しなさい。', ['安全栓', '安全ピン'], ['栓が所定位置から浮いている', '軸は定位置で環だけが曲がっている', '栓が奥まで差し込まれている', '軸は定位置で環に切れ目がある'],
     '環の下に軸が見え、抜けかけています。環が残っていても装着位置を確認します。'),
    ('容器の首を囲む銀色の部品に注目しなさい。', ['キャップ', '消火器キャップ'], ['側面に欠損がある', '側面に線状のさびがある', '周縁に押されたへこみがある', '表面に擦り傷だけがある'],
     '側面の金属が欠けて内部が見えます。写真から分かる外観の損傷を記録します。'),
    ('放射側の先端を観察しなさい。', ['ノズル', '放射ノズル'], ['吐出口の縁が欠けている', '吐出口の縁が内側に曲がっている', '先端の内側に異物が見える', '先端部の外周に亀裂だけがある'],
     '吐出口の縁が大きく欠けています。管の途中や本体側の接続部の異常とは区別します。'),
    ('黄色い環の下の、手で握る操作部を観察しなさい。', ['レバー', '上レバー', '操作レバー'], ['上レバーが下側に曲がっている', '下レバーが上側に反っている', 'レバーの支点が外れている', '上レバーが横方向にねじれている'],
     '上側が曲がって下側に近づいています。必要な操作量を確保できるかに関わる変形です。'),
    ('丸い文字盤のある部品を観察しなさい。', ['指示圧力計', '圧力計', '圧力ゲージ'], ['表示部の破損で値が読めない', '指針は緑色帯の下側を指す', '指針は緑色帯の中央を指す', '指針は緑色帯の上側を指す'],
     '表示部の損傷が読み取りの妨げになっています。この写真から内部圧力の正常・異常を決めることはできません。'),
    ('本体と黒い管の接続部分を観察しなさい。', ['ホース', '放射ホース'], ['管端と接続口が離れている', '金具のすぐ先で管が裂けている', '金具の近くで管が折れている', '管端の金具に亀裂が走っている'],
     '管端の金具と本体側の接続口の間に隙間があります。先端ではなく接続部を見ます。'),
    ('黄色い環の根元とレバーにまたがる細い帯を観察しなさい。', ['安全栓の封', '安全栓の封紙', '封紙', '安全栓封印'], ['帯は両側を連続して結んでいる', '帯は環側の端から剝がれている', '帯はレバー側の端から剝がれている', '帯は中央の折れ目で分かれている'],
     'この写真では封紙が連続しています。封が正常でも、消火器全体や薬剤量の判定には別の点検が必要です。'),
    ('文字盤の色帯と赤い指針を観察しなさい。', ['指示圧力計', '圧力計', '圧力ゲージ'], ['指示は使用圧力範囲内', '指示は下限未満', '指示は上限を超過', '指針が欠損している'],
     '指針の先は緑色帯の中にあります。ここから読み取れるのは圧力の状態です。'),
    ('操作部の上に、本来差し込まれている部品を確認しなさい。', ['安全栓', '安全ピン'], ['環と軸が脱落している', '環はあるが軸が浮いている', '軸の先まで正しく装着されている', '環が変形したまま残っている'],
     '本来見える環がなく、操作部に栓が差し込まれていません。抜けかけと脱落を区別します。'),
    ('放射口を覆う緑色の部品を観察しなさい。', ['ノズル栓', 'ノズルせん', 'ノズルキャップ'], ['栓が放射口を覆っている', '栓の縁が口から浮いている', '栓が外れ放射口が見えている', '栓の中央部が抜け落ちている'],
     '緑色の栓が放射口を覆っています。この範囲の外観から内部の詰まりまでは判断できません。'),
    ('銀色の部品のすぐ下にある赤い容器表面を観察しなさい。', ['本体容器', '本体', '容器'], ['容器肩部に腐食が広がっている', '容器肩部に細い線状の割れがある', '肩部の曲面が内向きにへこんでいる', '首との境目で肩部が膨らんでいる'],
     '容器肩部に著しい腐食が見られます。写真に写っている範囲を根拠に点検所見を書きます。'),
]


# Prompt, model answer, evidence of each essential idea. Full explanations are only shown after submission.
PHOTO_REASONS = [
    ('この箇所の異常を放置できない理由を説明しなさい。',
     '腐食が進むと容器の強度が低下し、内圧に耐えられず破裂するおそれがある。',
     [('腐食による強度低下', '腐食.{0,18}強度.{0,8}(低下|落ち|下が)'), ('圧力に対する危険', '内圧.{0,15}(破裂|破損)')]),
    ('この状態を放置すると、持ち運びの際にどんな危険があるか説明しなさい。',
     '栓が抜けるとレバーが固定されず、不意の操作で薬剤が放射されるおそれがある。',
     [('操作部の固定が外れる', '(栓|ピン).{0,12}抜け.{0,14}レバー'), ('意図しない放射', '(不意|誤操作|意図せず).{0,18}(放射|放出)')]),
    ('この部品に異常があると容器の密閉にどのような影響があるか説明しなさい。',
     '口金を密閉する部分が損傷すると、圧力や薬剤が外へ漏れるおそれがある。',
     [('密閉部分が損なわれる', '(密閉|気密).{0,18}(損傷|損な|低下)'), ('圧力や薬剤の漏れ', '(圧力|ガス|薬剤).{0,12}漏')]),
    ('この損傷が放射時のねらいに与える影響を説明しなさい。',
     '吐出口の形が崩れると薬剤の流れが乱れ、狙った場所へ放射しにくくなる。',
     [('吐出口や薬剤の流れの変化', '(吐出口|薬剤の流れ).{0,18}(崩れ|乱れ)'), ('狙った方向への放射に支障', '(狙|ねら).{0,15}放射.{0,10}(にく|困難)')]),
    ('上下の間隔が操作にどう関わるか説明しなさい。',
     '間隔が狭いとレバーを十分に握り込めず、弁を開く操作に支障が出る。',
     [('握り込みの不足', '(間隔|狭い).{0,20}(握り込めず|握りにく)'), ('弁の開放への影響', '弁.{0,15}(支障|不十分|困難)')]),
    ('この外観から内部圧力を数値として記録できるか、根拠を説明しなさい。',
     '表示部が損傷しており、指針の位置を正しく読み取れないため圧力値は未確認である。',
     [('表示部に損傷', '(表示部|文字盤|計器).{0,12}(損傷|破損)'), ('指示値を確定できない', '(指針|圧力値|指示値).{0,20}(読み取れない|未確認|判定できない)')]),
    ('この箇所の状態が薬剤の流れに及ぼす影響を説明しなさい。',
     '接続が外れて薬剤の通り道が途切れ、薬剤を先端まで導けなくなる。',
     [('通路が途切れる', '(接続|通り道|通路).{0,20}(外れ|途切れ)'), ('先端への送出に支障', '(先端|ノズル).{0,10}(導けなく|届きにく|送れなく)')]),
    ('この箇所を見るだけで消火器全体の良否を決められない理由を説明しなさい。',
     '封紙から確認できるのは封の状態で、容器の腐食などは別に点検する必要がある。',
     [('封の状態を確認', '(封紙|封印|封).{0,15}(確認|状態)'), ('別項目を点検', '(腐食|薬剤量|圧力|容器).{0,18}(別に|別途|点検)')]),
    ('この指示から薬剤の充てん量まで判断できるか、理由を説明しなさい。',
     '指針が示すのは容器内の圧力で、薬剤量は別途確認する必要がある。',
     [('指示する量は圧力', '(指針|計器|圧力計).{0,20}圧力'), ('薬剤量を別に確認', '薬剤量.{0,16}(別途|別に|確認)')]),
    ('この部品が本来果たす役割を、操作と放射を結び付けて説明しなさい。',
     'レバーの動きを制限し、意図しない操作による薬剤の放射を防ぐ。',
     [('レバー操作を制限', 'レバー.{0,12}(制限|固定|ロック)'), ('誤放射の防止', '(誤|不意|意図しない).{0,18}放射.{0,8}(防|避)')]),
    ('この部品が放射口を覆うことで、保管中にどんな支障を防ぐか説明しなさい。',
     '異物が放射口から入るのを防ぎ、ノズルの詰まりによる放射の支障を防ぐ。',
     [('異物の侵入を防止', '異物.{0,20}(防|避)'), ('詰まりによる放射支障', '(詰まり|閉塞).{0,18}(支障|防|避)')]),
    ('この外観を見たとき、試しに操作して確認することが危険な理由を説明しなさい。',
     '腐食により容器の強度が低下しているおそれがあり、内圧で破裂する危険がある。',
     [('腐食による強度低下', '腐食.{0,18}強度.{0,8}(低下|落ち|下が)'), ('容器の破裂のおそれ', '(内圧|容器).{0,25}破裂')]),
]


def photo(index):
    focus, names, observations, explanation = PHOTOS[index]
    key = f'photo{index+1:02}'
    image = SVG + f'<image href="https://content.safa-lang.com/fire6/figures/practical_{key}.jpg" width="600" height="400" preserveAspectRatio="xMidYMid meet"/></svg>'
    prompt, model, criteria = PHOTO_REASONS[index]
    reason = dict(id='reason', kind='text', category='reason', prompt=prompt, answers=[model],
                  explain=model, rubric=dict(criteria=[dict(label=k, patterns=[v]) for k,v in criteria], contradictions=[]))
    return dict(stem=f'写真は点検時の外観である。{focus}', image=image, imageAsset=key,
                caption='写真出典　消防庁「自ら行う消火器の点検報告」。safaが教材用に抜粋・トリミング。', sourceUrl=FDMA,
                parts=[short('name', '着目した部品の名称を記入しなさい。', names, f'対象は{names[0]}です。{explanation}'),
                       symbol('finding', '写真に基づく点検記録として最も適切なものを選びなさい。',
                              observations, observations[0], explanation, (index * 3 + index//4) % 4), reason])


def sheet(title, headings, rows, foot):
    parts = [SVG, label(24, 46, title, 30, 'start')]
    y = 70
    for i, row in enumerate([headings, *rows]):
        color = '#d9e8ed' if i == 0 else '#edf4f6' if i % 2 else '#fafafa'
        parts.append(f'<rect x="16" y="{y}" width="568" height="52" fill="{color}"/>')
        for x, cell in zip((74, 232, 451), row):
            parts.append(label(x, y+35, cell, 23))
        y += 53
    parts.append(label(24, 360, foot, 21, 'start'))
    return ''.join(parts) + '</svg>'


def numeric(identifier, prompt, number, unit, explanation):
    value = f'{number:g}'
    return short(identifier, prompt, [value, value+unit], explanation)


def inspection(index):
    series = index // 4
    mode = index % 4
    target = (index + series + 1) % 3
    ids = [str(11 + series*30 + mode*3 + i) for i in range(3)]
    options = []
    if mode == 0:
        limits = [(0.70, 0.98), (0.7, 0.9), (0.8, 1.0)]
        values = [0.85, 0.90, 0.94]
        values[target] = [0.62, 1.03, 0.79][series]
        rows = [(key, f'{lo:.2f}～{hi:.2f}', f'{v:.2f}') for key,(lo,hi),v in zip(ids,limits,values)]
        image = sheet('機器点検票　圧力の照合', ('番号', '使用範囲／MPa', '測定値／MPa'), rows, '範囲の両端を含む。常温時の測定記録。')
        request = '銘板の使用範囲から外れる機器の番号を記入しなさい。'
        lo, hi = limits[target]; actual = values[target]
        options = ['下限より低い', '上限より高い', '下限と一致', '上限と一致']
        choice = options[0 if actual < lo else 1]
        why = f'{ids[target]}番は{actual:.2f} MPa。使用範囲{lo:.2f}～{hi:.2f} MPaの{choice}状態です。'
        more = numeric('difference', '近い方の限界値との差を正の数で答えなさい（MPa）。',
                       round(min(abs(actual-lo), abs(actual-hi)),2), 'MPa', why)
        decision = '該当する指針の状態を選びなさい。'
    elif mode == 1:
        nominal = 3 + series
        tares = [6.7+series, 7.2, 8.1]
        charges = [nominal]*3; charges[target] -= (series+1)*0.2
        rows = [(key, f'{tare+charge:.1f}', f'{tare:.1f}') for key,tare,charge in zip(ids,tares,charges)]
        image = sheet('点検記録　質量測定', ('番号', '総質量／kg', '薬剤以外／kg'), rows, f'3台とも表示薬剤量 {nominal} kg。同じ条件で測定。')
        request = '実測から求める薬剤量が表示薬剤量より少ない機器の番号を記入しなさい。'
        actual = charges[target]
        why = f'{ids[target]}番は{tares[target]+actual:.1f}－{tares[target]:.1f}＝{actual:.1f} kg。表示量と実測値を照合します。'
        more = numeric('charge','その機器の現在の薬剤量を求めなさい（kg）。',actual,'kg',why)
        options = ['実測総質量 − 表示薬剤量', '実測総質量 − その機器の風袋', '銘板上の総質量 − 実測総質量', '銘板上の総質量 − 表示薬剤量']
        choice = options[1]; decision = '現在の薬剤量を求める式を選びなさい。'
    elif mode == 2:
        sites = ['受付前','西廊下','階段前']
        notes = ['前面に台車あり','消火器の標識なし','保管棚の奥'][series]
        rows = [(key,site,notes if i==target else '視認・取出し可') for i,(key,site) in enumerate(zip(ids,sites))]
        image = sheet('巡回点検票　配置と標識', ('番号','場所','観察記録'),rows,'抜粋　3か所とも同一階。')
        request = '他の2か所と異なり、配置または標識の確認が必要な番号を記入しなさい。'
        more = short('site','記録に転記する設置場所名を答えなさい。',[sites[target]],f'{ids[target]}番の場所欄を読みます。')
        options = ['取り出しを妨げる物を除く','標識が見えるように設ける','設置する高さを測り直す','配置間の歩行距離を測り直す']
        choice = options[1 if series==1 else 0]
        why = f'{sites[target]}の所見は「{notes}」。{choice}ことが所見に対応します。'
        decision = 'この所見を受けて優先する対応を選びなさい。'
    else:
        rows = [(key,str(n),str(n-(series+1) if i==target else n)) for i,(key,n) in enumerate(zip(ids,[5,8,7]))]
        image = sheet('機器点検票　台数の照合', ('区画','設置台数','確認済み台数'),rows,'同一日の記録。重複して数えた機器はない。')
        request = '設置した機器すべての確認が済んでいない区画番号を記入しなさい。'
        why = f'{ids[target]}番の差は{series+1}台。他の区画では設置・確認済みの台数が一致します。'
        more = numeric('count','その区画の未確認台数を求めなさい。',series+1,'台',why)
        options = [f'{value}台' for value in (sum([5,8,7]) - series - 1, sum([5,8,7]), series + 1, [5,8,7][target] - series - 1)]
        choice = options[0]; decision = '3区画を合わせた確認済みの台数を選びなさい。'
        why += f'設置台数の合計20台から未確認の{series+1}台を引くと、確認済みは{choice}です。'
    return dict(stem='点検担当者の記録を照合し、各設問に答えなさい。', image=image,
                caption='練習用に作成した点検記録の抜粋。', parts=[
                    short('record', request, [ids[target], ids[target]+'番'], why), more,
                    symbol('decision', decision, options, choice, why, (index+2*series+1)%4)])


def floor_plan(index):
    # Four labelled room entrances, with only the corridors actually drawn passable.
    layout = index % 4
    topology = [[(0,1),(1,3),(3,2)], [(2,0),(0,1),(1,3)],
                [(0,1),(1,3),(3,2),(2,0)], [(1,0),(0,2),(2,3)]][layout]
    lengths = [[8,9,6],[7,10,11],[17,8,6,9],[7,8,12],
               [11,9,7],[9,5,8],[14,15,7,6],[10,5,9],
               [12,8,6],[7,8,10],[7,8,10,14],[9,9,8]][index]
    start, end = [(0,2),(2,3),(0,3),(1,3)][layout]
    rooms = [('事務室','会議室','倉庫','受付'),('売場','事務室','控室','倉庫'),
             ('作業室','倉庫','事務室','休憩室')][index//4]
    coords = [(132,139),(468,139),(132,229),(468,229)]
    labels = list('ABCD')
    edges = [[] for _ in coords]
    art = [SVG, label(22,37,'同一階の平面図　通行できる廊下',27,'start'),
           '<rect x="22" y="54" width="556" height="244" rx="5" fill="#edf3f4" stroke="#34596a" stroke-width="3"/>']
    for n,(x,y) in enumerate(coords):
        ry = 63 if n<2 else 256
        art.append(f'<rect x="{x-100}" y="{ry}" width="200" height="35" fill="white" stroke="#839ca7"/>')
        art.append(label(x,ry+26,rooms[n],23))
        door = ry+35 if n < 2 else ry
        art.append(f'<line x1="{x}" y1="{door}" x2="{x}" y2="{y}" stroke="#7898a4" stroke-width="3"/>')
    for (a,b),m in zip(topology,lengths):
        x,y=coords[a]; xx,yy=coords[b]
        edges[a].append((b,m));edges[b].append((a,m))
        art.append(f'<line x1="{x}" y1="{y}" x2="{xx}" y2="{yy}" stroke="#317188" stroke-width="8"/>')
        mx,my=(x+xx)//2,(y+yy)//2
        art.append(f'<rect x="{mx-32}" y="{my-15}" width="64" height="30" fill="white"/>')
        art.append(label(mx,my+9,f'{m} m',22))
    for n,(x,y) in enumerate(coords):
        art.append(f'<circle cx="{x}" cy="{y}" r="20" fill="white" stroke="#174c61" stroke-width="3"/>')
        art.append(label(x,y+8,labels[n],24))
    # Four vertices; compute the shortest walk for every possible pair of entrances.
    walks = [[0 if i == j else math.inf for j in range(4)] for i in range(4)]
    for a, neighbours in enumerate(edges):
        for b, step in neighbours:
            walks[a][b] = step
    for via in range(4):
        for a in range(4):
            for b in range(4):
                walks[a][b] = min(walks[a][b], walks[a][via] + walks[via][b])
    dist = walks[start][end]
    area1, area2 = 135+12*index, 90+13*index
    art.extend([label(23,335,f'床面積　東区画 {area1} m²　西区画 {area2} m²',24,'start'),
                label(23,373,'各区画は廊下を含む。太線は歩行経路。',22,'start'),'</svg>'])
    ability=math.ceil((area1+area2)/100)
    count=math.ceil(ability/2)
    options = ['距離○・能力○', '距離○・能力×', '距離×・能力○', '距離×・能力×']
    units = ability if index%4 in (0,2) else ability-1
    if index < 4:
        placement = f'{labels[start]}に小型消火器を設置する'
        target = f'{labels[end]}から{labels[start]}までの最短歩行距離'
        coverage = f'{labels[end]}からの距離'
        proposal = f'{labels[start]}だけに計{units}単位を置く'
        distance_why = f'太線の区間距離を足して経路を比較すると、最短は{dist} mです。'
    elif index < 8:
        placement = f'{labels[start]}に小型消火器を置き、四つの入口すべてを確認する'
        dist = max(walks[start])
        target = '四つの入口のうち、消火器までの最短経路が最も長いものの距離'
        coverage = '四つの入口すべての距離'
        proposal = f'同じ位置に計{units}単位を置く'
        distance_why = '設置点からA・B・C・Dまで順に' + '、'.join(f'{d} m' for d in walks[start]) + f'。最も遠い地点は{dist} mです。'
    else:
        # Place the second unit on an adjacent point, not automatically at the furthest end.
        second = edges[start][0][0]
        placement = f'{labels[start]}と{labels[second]}に小型消火器を置き、四つの入口を確認する'
        nearest = [min(walks[start][i],walks[second][i]) for i in range(4)]
        dist = max(nearest)
        target = '各入口から近い方の消火器を使うとき、四つの入口の中で最も長くなる歩行距離'
        coverage = '四つの入口すべての距離'
        proposal = f'この2か所に合計{units}単位を配分する'
        distance_why = 'A・B・C・Dから近い方の消火器までは順に' + '、'.join(f'{d} m' for d in nearest) + f'。最大は{dist} mです。'
    choice = options[(0 if dist<=20 else 2)+(0 if units>=ability else 1)]
    return dict(stem=f'{placement}。{coverage}は20 m以下、階全体の必要能力は100 m²当たり1単位とする。両区画は同じ算定条件で、付加設置・緩和は考えない。',
                image=''.join(art),caption='距離は太線に沿った実測値。図は縮尺を表しません。',parts=[
            numeric('distance',f'{target}を求めなさい（m）。',dist,'m',distance_why),
            numeric('count','能力単位2の消火器だけを使う場合、面積の条件に必要な最少本数を求めなさい。',count,'本',
                    f'東西で{area1+area2} m²。100で割って切り上げると必要能力は{ability}単位、1本2単位なので{count}本です。'),
            symbol('conditions',f'別案として{proposal}。{coverage}と階全体の能力をそれぞれ判定しなさい（○は基準を満たす、×は満たさない）。',options,choice,
                   f'{distance_why} 上限は20 mです。能力は設置する{units}単位と必要な{ability}単位を比較します。', (index*3+2)%4)])
