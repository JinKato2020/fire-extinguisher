"""Render the chapter 6 teaching diagrams (PNG masters and app JPEGs)."""

from functools import lru_cache
from math import atan2, cos, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

APP = Path(__file__).resolve().parents[1]
MASTER = APP.parent / "図" / "第6章"
INK = "#103E63"
BLUE = "#2477AB"
PALE = "#E7F3FC"
LINE = "#BCD5E7"
MUTED = "#526A7C"
RED = "#BC2E36"
PINK = "#FFF0F1"
GREEN = "#14784F"


@lru_cache
def font(size, bold=False):
    path = Path("C:/Windows/Fonts") / ("YuGothB.ttc" if bold else "YuGothM.ttc")
    return ImageFont.truetype(str(path), size)


class Diagram:
    def __init__(self, title, subtitle):
        self.img = Image.new("RGB", (1536, 1024), "white")
        self.draw = ImageDraw.Draw(self.img)
        self.text((56, 43), title, 66, bold=True)
        self.text((60, 135), subtitle, 39, MUTED)
        self.draw.line((59, 206, 1477, 206), fill=LINE, width=4)

    def text(self, xy, value, size=47, color=INK, *, bold=False, anchor="lt"):
        if anchor == "lt" and "\n" in value:
            x, y = xy
            for index, line in enumerate(value.splitlines()):
                self.draw.text((x, y + index * (size + 15)), line, fill=color,
                               font=font(size, bold), anchor="lt")
            return
        self.draw.multiline_text(
            xy, value, fill=color, font=font(size, bold), anchor=anchor,
            spacing=15, align="center" if anchor == "mm" else "left",
        )

    def box(self, bounds, fill=PALE, outline=LINE, radius=26):
        self.draw.rounded_rectangle(bounds, radius, fill=fill, outline=outline, width=3)

    def card(self, bounds, label, fill=PALE):
        self.box(bounds, fill)
        x1, y1, x2, _ = bounds
        self.text(((x1 + x2) // 2, y1 + 51), label, 46, bold=True, anchor="mm")

    def tag(self, bounds, label, *, color=INK, fill=PALE, size=43):
        self.box(bounds, fill, fill)
        x1, y1, x2, y2 = bounds
        self.text(((x1 + x2) // 2, (y1 + y2) // 2), label, size, color, bold=True, anchor="mm")

    def arrow(self, points, color=BLUE, width=9):
        self.draw.line(points, fill=color, width=width, joint="curve")
        (x0, y0), (x, y) = points[-2:]
        angle = atan2(y-y0, x-x0)
        self.draw.polygon([(x, y), *[(x-29*cos(angle+a), y-29*sin(angle+a))
                                    for a in (-0.55, 0.55)]], fill=color)

    def footer(self, message, caution=False):
        self.tag((58, 883, 1478, 975), message,
                 color=RED if caution else INK, fill=PINK if caution else PALE, size=43)

    def extinguisher(self, x, y, *, wheels=False, color=RED):
        self.draw.rounded_rectangle((x+10, y+60, x+190, y+295), 53, fill=color)
        self.draw.rounded_rectangle((x+30, y+69, x+54, y+268), 10, fill="#F28E8D")
        self.box((x+53, y+141, x+164, y+221), "white", "white", 8)
        self.draw.line((x+69, y+161, x+148, y+161), fill=INK, width=8)
        self.draw.line((x+69, y+182, x+148, y+182), fill=BLUE, width=6)
        self.draw.rounded_rectangle((x+79, y+27, x+128, y+71), 8, fill=INK)
        self.draw.line((x+84, y+33, x+168, y+12), fill=INK, width=14)
        self.draw.arc((x-21, y+36, x+123, y+179), 182, 282, fill=INK, width=13)
        if wheels:
            self.draw.ellipse((x-8, y+248, x+63, y+319), fill=INK, outline=BLUE, width=5)
            self.draw.ellipse((x+141, y+248, x+212, y+319), fill=INK, outline=BLUE, width=5)

    def flow(self, items, *, top=290):
        left, width, gap = 58, 420, 82
        for index, (label, graphic, detail) in enumerate(items):
            x = left + index*(width+gap)
            self.card((x, top, x+width, top+480), label)
            self.text((x+width//2, top+240), graphic, 59, bold=True, anchor="mm")
            self.text((x+width//2, top+386), detail, 39, MUTED, anchor="mm")
            if index < len(items)-1:
                self.arrow([(x+width+12, top+240), (x+width+gap-12, top+240)])

    def save(self, number, title):
        stem = f"ch6_f{number:02d}"
        self.img.save(MASTER / f"{stem}_{title}.png", optimize=True)
        self.img.save(APP / "assets" / "figures" / f"{stem}.jpg",
                      quality=92, subsampling=0, optimize=True)


def exam_format():
    d = Diagram("1つの資料に、複数の小問", "先に指示を読み、必要な情報を資料から拾う")
    d.box((59, 265, 539, 815), "white")
    d.tag((103, 292, 495, 378), "共通の資料")
    d.extinguisher(195, 422)
    for y, question, key in [(280, "小問　名称を書く", "どの器具か"), (467, "小問　記号を選ぶ", "どの位置か"),
                             (654, "小問　理由を述べる", "なぜ必要か")]:
        d.arrow([(555, y+70), (653, y+70)])
        d.box((676, y, 1478, y+146))
        d.text((724, y+20), question, 47, bold=True)
        d.text((733, y+85), key, 38, MUTED)
    d.footer("小問ごとに答え方を切り替える")
    d.save(26, "鑑別の問題構成")


def large_extinguisher():
    d = Diagram("車輪と大型判定は別", "粉末消火器の例。車輪は運搬方法の手掛かり")
    d.extinguisher(120, 386, wheels=True)
    d.tag((58, 737, 420, 823), "車載式")
    d.arrow([(349, 517), (482, 517)])
    d.card((510, 281, 1478, 820), "銘板で確認する条件")
    for y, actual, reference in [(440, "粉末 40 kg", "20 kg以上"), (575, "A-10", "A-10以上"),
                                 (708, "B-20", "B-20以上")]:
        d.text((583, y), actual, 54, bold=True)
        d.text((1120, y+5), reference, 44, GREEN, bold=True)
    d.footer("A・Bは適応する火災の能力単位を確認")
    d.save(29, "車載式と大型の判定")


def read_label():
    d = Diagram("銘板のどこを見る？", "問われた情報を、欄ごとに拾う")
    d.box((56, 255, 730, 840), "white")
    rows = [("薬剤", "ABC粉末", "薬剤の種類"), ("加圧方式", "蓄圧式", "押し出す仕組み"),
            ("適応火災", "A・B・C", "使える火災")]
    for i, (label, value, note) in enumerate(rows):
        y = 312 + 166*i
        d.text((109, y), label, 39, MUTED)
        d.text((109, y+57), value, 55, bold=True)
        d.arrow([(762, y+54), (879, y+54)])
        d.tag((914, y, 1478, y+110), note)
    d.footer("形が似ている場合も、まず設問と表示を照合")
    d.save(30, "銘板の三つの欄")


def evidence():
    d = Diagram("圧力計が見えないとき", "見えない部品より、確かめられる証拠を優先")
    for x, label, fill in [(57, "薬剤名が読める", PALE), (800, "外観しか見えない", PINK)]:
        d.card((x, 273, x+678, 835), label, fill)
    d.tag((110, 408, 680, 515), "二酸化炭素", fill="white")
    d.tag((855, 408, 1420, 515), "赤い本体・広い口", fill="white")
    for x in (395, 1138):
        d.arrow([(x, 550), (x, 665)], color=BLUE if x == 395 else RED)
    d.text((395, 742), "二酸化炭素消火器\n方式は蓄圧式", 49, anchor="mm", bold=True)
    d.text((1139, 742), "表示・構造の\n追加資料を確認", 49, RED, anchor="mm", bold=True)
    d.footer("「指示圧力計なし」だけでは方式を決められない", True)
    d.save(31, "圧力計がない場合の根拠")


def two_seals():
    d = Diagram("同じ「封板」で、位置が違う", "ガスの入口と粉末が出る通路に分けて覚える")
    for x, label in [(57, "作動封板"), (800, "粉上り防止用封板")]:
        d.card((x, 272, x+678, 841), label)
    d.box((279, 499, 520, 751), "#AABFD2", INK, 62)
    d.box((354, 454, 445, 507), "#DDE7EF", INK, 10)
    d.draw.line((354, 464, 444, 464), fill=RED, width=13)
    d.arrow([(170, 479), (310, 479), (346, 465)], RED)
    d.text((397, 794), "加圧用ガス容器", 43, bold=True, anchor="mm")
    d.draw.line((1108, 708, 1108, 450, 1299, 450), fill=INK, width=60, joint="curve")
    d.draw.line((1108, 709, 1108, 450, 1299, 450), fill="white", width=27, joint="curve")
    d.draw.line((1076, 708, 1140, 708), fill=RED, width=13)
    d.arrow([(1330, 627), (1210, 627), (1144, 705)], RED)
    d.text((1140, 794), "サイホン管の端（例）", 42, bold=True, anchor="mm")
    d.footer("指示線が「管」か「端の部品」かを確認")
    d.save(32, "二つの封板の位置")


def filter_sizes():
    d = Diagram("ろ過網の数字は、直径と面積", "基準にするのはノズルの最も狭い箇所")
    d.card((57, 264, 741, 831), "網目1つの最大径")
    d.card((794, 264, 1479, 831), "網目の合計面積")
    d.draw.ellipse((224, 389, 574, 604), fill="white", outline=INK, width=7)
    d.arrow([(255, 498), (536, 498)])
    d.arrow([(537, 498), (254, 498)])
    for row in range(3):
        for col in range(6):
            x, y = 897+78*col, 400+66*row
            d.box((x, y, x+60, y+47), "white", BLUE, 6)
    d.text((399, 691), "ノズル最小径 × 3/4\n以下", 48, bold=True, anchor="mm")
    d.text((1138, 691), "ノズル最小断面積 × 30\n以上", 46, bold=True, anchor="mm")
    d.footer("網目1つの大きさと、すべての開口面積を分ける")
    d.save(34, "ろ過網の直径と面積")


def gauge():
    d = Diagram("緑帯・倍率・材質を読む", "指示圧力計の盤面の例")
    d.draw.ellipse((118, 297, 675, 832), fill="white", outline=INK, width=22)
    d.draw.arc((157, 336, 636, 793), 217, 324, fill=GREEN, width=26)
    d.draw.line((396, 576, 451, 406), fill=INK, width=13)
    d.draw.ellipse((380, 560, 412, 592), fill=INK)
    d.text((232, 486), "7", 47, bold=True, anchor="mm")
    d.text((551, 485), "9.8", 47, bold=True, anchor="mm")
    d.text((396, 685), "×10⁻¹ MPa", 47, bold=True, anchor="mm")
    d.text((396, 752), "SUS", 42, anchor="mm")
    steps = [("緑帯", "使用圧力の範囲"), ("倍率", "7と9.8に0.1を掛ける"),
             ("SUS", "圧力検出部の材質")]
    for i, (name, what) in enumerate(steps):
        y = 298 + 178*i
        d.box((801, y, 1478, y+151))
        d.text((844, y+23), name, 46, GREEN if i == 0 else INK, bold=True)
        d.text((844, y+88), what, 42, MUTED)
    d.footer("この例の使用圧力範囲は 0.70〜0.98 MPa")
    d.save(35, "指示圧力計の盤面の読み方")


def bench_tools():
    d = Diagram("固定する道具、回す道具", "クランプ台とキャップスパナの役割を見分ける")
    d.extinguisher(640, 367)
    d.draw.line((485, 709, 934, 709), fill=INK, width=29)
    for coords in [(535, 527, 565, 707), (873, 527, 903, 707), (567, 569, 658, 600), (823, 569, 875, 600)]:
        d.draw.rounded_rectangle(coords, radius=11, fill=BLUE)
    d.draw.line((742, 426, 988, 378), fill=MUTED, width=26)
    d.draw.ellipse((705, 392, 782, 459), outline=MUTED, width=14)
    d.tag((60, 466, 455, 552), "クランプ台")
    d.tag((1020, 271, 1480, 357), "キャップスパナ")
    d.arrow([(455, 512), (487, 512), (547, 553)])
    d.arrow([(1082, 357), (987, 357), (827, 406)])
    d.text((72, 584), "本体を\n固定", 49, bold=True)
    d.text((1066, 427), "キャップを\n回す", 49, bold=True)
    d.footer("工具の名前と、作用する場所をセットで答える")
    d.save(36, "整備工具の固定と開閉")


def test_equipment():
    d = Diagram("水圧試験と圧力の調整", "両方に計器があっても、器具の目的が違う")
    d.card((57, 269, 742, 838), "耐圧試験機")
    d.card((795, 269, 1478, 838), "圧力調整器")
    d.tag((104, 402, 410, 509), "水圧ポンプ", fill="white", size=39)
    d.box((494, 390, 666, 628), "white", INK, 10)
    d.box((537, 417, 623, 605), BLUE, BLUE, 31)
    d.arrow([(411, 459), (469, 459), (514, 499)])
    d.tag((839, 435, 1087, 542), "供給側", fill="white")
    d.tag((1196, 435, 1432, 542), "調整後", fill="white")
    d.arrow([(1099, 491), (1182, 491)])
    d.text((402, 739), "容器の漏れ・変形を\n水圧で調べる", 46, bold=True, anchor="mm")
    d.text((1137, 739), "供給するガスの圧力を\n必要な範囲に調整", 45, bold=True, anchor="mm")
    d.footer("試験する器具と、供給圧を調整する器具を区別")
    d.save(37, "水圧試験機と圧力調整器")


def measurement():
    d = Diagram("薬剤だけの質量を出す", "量った値に容器・弁が含まれる場合")
    d.extinguisher(157, 333)
    d.box((114, 656, 403, 721), INK, INK)
    d.box((570, 398, 907, 717), PALE)
    d.draw.rounded_rectangle((681, 433, 790, 583), 22, outline=INK, width=10)
    d.draw.line((736, 434, 736, 411, 776, 411), fill=INK, width=10, joint="curve")
    d.tag((597, 622, 881, 691), "容器・弁", fill="white", size=40)
    d.box((1090, 398, 1418, 717), PALE)
    for i in range(20):
        x, y = 1137+57*(i%5), 440+53*(i//5)
        d.draw.ellipse((x, y, x+21, y+21), fill=RED)
    d.tag((1116, 622, 1392, 691), "薬剤", fill="white", size=40)
    for x, s in [(256, "総質量"), (738, "薬剤以外"), (1254, "薬剤の質量")]:
        d.text((x, 784), s, 49, bold=True, anchor="mm")
    for x, symbol in [(483, "−"), (1000, "＝")]:
        d.text((x, 568), symbol, 73, BLUE, bold=True, anchor="mm")
    d.footer("弁の質量が含まれていれば、もう一度引かない", True)
    d.save(38, "総質量から薬剤量を求める")


def pressure():
    d = Diagram("ゲージ圧と絶対圧のゼロ", "同じ圧力を、違う基準から読む")
    y = 539
    xs = (157, 395, 1322)
    d.arrow([(xs[0], y), (1434, y)], width=11)
    for x, label in zip(xs, ("真空", "大気圧", "測定点")):
        d.draw.line((x, y-42, x, y+42), fill=INK, width=9)
        d.text((x, y+65), label, 48, bold=True, anchor="mm")
    d.text((250, y+180), "基準差は大気圧", 39, MUTED, anchor="mm")
    d.arrow([(xs[1], 402), (xs[2], 402)], GREEN)
    d.text((877, 338), "ゲージ圧（大気圧から）", 52, GREEN, bold=True, anchor="mm")
    d.arrow([(xs[0], 768), (xs[2], 768)], INK)
    d.text((800, 830), "絶対圧（真空から）", 50, INK, bold=True, anchor="mm")
    d.footer("絶対圧 ＝ ゲージ圧 ＋ 大気圧")
    d.save(39, "二つの圧力の基準点")


def choose_measurement():
    d = Diagram("何を求めるかで、資料を選ぶ", "圧力計の読みと薬剤量を混同しない")
    d.card((56, 277, 742, 843), "絶対圧なら")
    d.card((795, 277, 1480, 843), "薬剤の質量なら")
    d.text((399, 515), "0.80 ＋ 0.10", 65, bold=True, anchor="mm")
    d.text((399, 724), "0.90 MPa", 68, GREEN, bold=True, anchor="mm")
    d.text((1138, 515), "総質量 − 薬剤以外", 52, bold=True, anchor="mm")
    d.text((1138, 723), "答えの単位は kg", 52, GREEN, bold=True, anchor="mm")
    d.footer("圧力の値だけでは薬剤の質量は分からない")
    d.save(40, "圧力と薬剤量の資料選択")


def response_format():
    d = Diagram("小問の指定に合わせて書く", "同じ器具でも、求められる答えは変わる")
    for i, (request, answer) in enumerate([("記号で答えよ", "イ"), ("名称を答えよ", "点検鏡"),
                                           ("用途を述べよ", "容器内の見えにくい面を調べる")]):
        y = 296+175*i
        d.tag((57, y, 508, y+112), request)
        d.arrow([(535, y+55), (646, y+55)])
        d.box((670, y, 1480, y+112), "white")
        d.text((708, y+35), answer, 48, bold=True)
    d.footer("記号、名称、用途。まず何を書くかを決める")
    d.save(41, "鑑別の記述答案")


def filter_calculation():
    d = Diagram("計算前に、径か面積かを確認", "ろ過網の問題。何を与えられたかで式を選ぶ")
    d.flow([("設問を読む", "目の合計面積", "答えは mm²"),
            ("与えられた値", "12 mm²", "ノズルの最小断面積"),
            ("条件に当てる", "360 mm²", "12 × 30 以上")])
    d.footer("径の基準「3/4以下」は別の計算")
    d.save(42, "ろ過網の計算手順")


def unit_scale():
    d = Diagram("数値と単位を一組で読む", "圧力を換算しても、測っている量は同じ")
    d.tag((64, 333, 665, 563), "0.65 MPa", size=80)
    d.tag((874, 333, 1476, 563), "650 kPa", size=80)
    d.arrow([(682, 449), (856, 449)])
    d.text((766, 336), "×1,000", 44, BLUE, bold=True, anchor="mm")
    d.text((765, 706), "1 MPa ＝ 1,000 kPa ＝ 1,000,000 Pa", 54, bold=True, anchor="mm")
    d.footer("問題が指定した単位で答える")
    d.save(43, "圧力の単位換算")


def c_fields():
    d = Diagram("同じ「C」でも欄が違う", "銘板は適応火災、点検票は消火器の種別")
    d.card((57, 268, 741, 836), "消火器の銘板")
    d.card((794, 268, 1479, 836), "点検票の種別欄")
    d.tag((130, 402, 668, 532), "適応火災　C", fill="white", size=62)
    d.tag((871, 402, 1402, 532), "種別　C", fill="white", size=62)
    d.arrow([(400, 559), (400, 660)])
    d.arrow([(1138, 559), (1138, 660)])
    d.text((399, 741), "電気火災", 71, bold=True, anchor="mm")
    d.text((1137, 741), "強化液消火器", 65, bold=True, anchor="mm")
    d.footer("ABC粉末消火器を点検したとき、種別はA")
    d.save(44, "点検票と銘板のC")


def record_defect():
    d = Diagram("点検結果をどこに書く？", "粉末3本のうち、管理番号07だけホースに亀裂")
    d.tag((57, 259, 1478, 349), "種別 A（粉末）", size=48)
    for i, (label, value) in enumerate([("ホースの判定", "1　不良の消火器1本"),
                                        ("指示圧力計の判定", "○　点検した範囲で異常なし"),
                                        ("不良内容", "管理番号07、ホースに亀裂")]):
        y = 390 + 145*i
        d.box((57, y, 1478, y+115), "white")
        d.text((92, y+31), label, 48, bold=True)
        d.text((622, y+34), value, 45, RED if i == 0 else INK, bold=True)
    d.footer("措置内容には、点検時に実施したことを書く")
    d.save(45, "点検票で不良を記録する")


def distances():
    d = Diagram("仕事とモーメントで使う距離", "仕事は移動距離。モーメントは作用線までの垂直距離")
    d.card((57, 269, 742, 841), "仕事")
    d.card((794, 269, 1479, 841), "モーメント")
    for x in (140, 490):
        d.box((x, 513, x+149, 645), "#BCD5E7" if x == 140 else "white",
              BLUE, 9)
    d.arrow([(258, 478), (595, 478)], RED)
    d.arrow([(213, 699), (562, 699)])
    d.text((397, 778), "動いた距離（m）", 45, bold=True, anchor="mm")
    d.draw.line((916, 480, 1373, 480), fill=RED, width=8)
    d.arrow([(1134, 480), (1373, 480)], RED)
    d.draw.line((1004, 712, 1134, 480), fill=INK, width=18)
    d.draw.ellipse((980, 688, 1028, 736), fill=INK)
    d.arrow([(996, 689), (996, 487)])
    d.draw.line((996, 523, 1035, 523, 1035, 481), fill=BLUE, width=6)
    d.text((1159, 778), "垂直距離（m）", 45, bold=True, anchor="mm")
    d.footer("同じ F × 距離でも、選ぶ距離は図で確かめる")
    d.save(46, "仕事とモーメントの距離")


if __name__ == "__main__":
    for render in (exam_format, large_extinguisher, read_label, evidence, two_seals, filter_sizes,
                   gauge, bench_tools, test_equipment, measurement, pressure, choose_measurement,
                   response_format, filter_calculation, unit_scale, c_fields, record_defect, distances):
        render()
