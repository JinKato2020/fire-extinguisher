"""Original inspection cases for the mock exams and chapter practice."""
from dataclasses import dataclass
from practical_materials import SVG, INK, label
from practical_observations import gauge
from practical_rubrics import short, symbol


@dataclass(frozen=True)
class Case:
    layout: str
    title: str
    evidence: tuple[tuple[str, str], ...]
    record_prompt: str
    accepted: tuple[str, ...]
    decision_prompt: str
    options: tuple[str, ...]
    explanation: str
    reason_prompt: str
    model: str
    criterion: tuple[str, str]


CASES = {
    'm1': Case(
        layout='measure',
        title='総質量の測定条件',
        evidence=(
            ('実測した状態', 'ホースを外した状態'),
            ('風袋の登録条件', 'ホース付き'),
            ('実測総質量', '10.4 kg'),
            ('参照した風袋', '7.1 kg'),
        ),
        record_prompt='点検票の測定条件欄に、外した付属品名を記入しなさい。',
        accepted=('ホース', '放射ホース'),
        decision_prompt='この組合せで薬剤量を算出した場合の偏りを選びなさい。',
        options=(
            'ホースの質量分だけ少なく算出する',
            'ホースの質量分だけ多く算出する',
            '登録風袋の全量だけ多く算出する',
            'ホースの質量は算出値に影響しない',
        ),
        explanation='実測にはホースが含まれないのに、参照する風袋には含まれるため、その質量を余分に引く。',
        reason_prompt='同じ条件にそろえて測定する理由を書きなさい。',
        model='総質量と風袋で付属品の構成をそろえれば、付属品の差を薬剤量の差として計上する誤りを防げる。',
        criterion=('付属品の構成をそろえる', '(付属品|ホース).{0,22}(そろ|揃|同じ|一致)'),
    ),
    'm2': Case(
        layout='ledger',
        title='点検票への転記',
        evidence=(
            ('識別札 A', '店舗入口・粉末'),
            ('識別札 B', '事務室前・強化液'),
            ('点検票 A', '事務室前・粉末'),
            ('照合条件', '識別札の取付けは正しい'),
        ),
        record_prompt='Aの設置場所欄を訂正する。正しい場所を記入しなさい。',
        accepted=('店舗入口', '店舗の入口'),
        decision_prompt='Aの記録について、訂正が必要な項目を選びなさい。',
        options=(
            '設置場所だけ',
            '種別だけ',
            '設置場所と種別',
            '識別番号だけ',
        ),
        explanation='点検票のAは場所だけがBの場所になっている。種別の粉末はAの識別札と一致する。',
        reason_prompt='Bと取り違えた欄をどの資料で見つけたか説明しなさい。',
        model='Aの識別札の設置場所を点検票の同じ番号の場所欄と照合すると、別の場所が転記されていると分かる。',
        criterion=('同一番号の場所を照合', '(識別札|現物).{0,30}(点検票|場所欄).{0,18}(照合|異な|違|不一致)'),
    ),
    'm3': Case(
        layout='dial',
        title='指針と外観の照合',
        evidence=(
            ('指針', '緑色帯の右側'),
            ('圧力の旧記録', '範囲内'),
            ('ノズル', '損傷なし'),
            ('測定条件', '使用温度範囲内'),
        ),
        record_prompt='指針は使用圧力範囲の上限と下限のどちらを超えているか。',
        accepted=('上限', '上限値'),
        decision_prompt='図と現物の所見で訂正する欄を選びなさい。',
        options=(
            '圧力の指示だけ',
            'ノズルの外観だけ',
            '圧力の指示とノズルの外観',
            'どちらも訂正不要',
        ),
        explanation='右に行くほど圧力が高い目盛で、指針は緑色帯より右。ノズルには異常が記録されていない。',
        reason_prompt='この図で「薬剤量が多すぎる」とまでは記録できない理由を書きなさい。',
        model='計器が示すのは本体内の圧力であり、薬剤量の過不足はこの指針だけでは確定できない。',
        criterion=('圧力と薬剤量を区別', '圧力.{0,26}薬剤量'),
    ),
    'm4': Case(
        layout='timeline',
        title='巡回記録と残課題',
        evidence=(
            ('08:50 初回', '収納前に台車'),
            ('09:15 再確認', '台車を移動'),
            ('09:16 再確認', '設置標識は見当たらない'),
            ('記録時点', '09:16'),
        ),
        record_prompt='09:16時点で点検票に残す不適合の項目名を書きなさい。',
        accepted=('標識', '設置標識', '標識の表示'),
        decision_prompt='現在の所見として合うものを選びなさい。',
        options=(
            '取り出し経路は確保、標識は未設置',
            '取り出し経路に支障、標識は未設置',
            '取り出し経路に支障、標識は設置済み',
            '取り出し経路は確保、標識も設置済み',
        ),
        explanation='台車を移動したのでその支障は解消したが、標識の不足は解消した記録がない。',
        reason_prompt='初回と最終の点検所見を同じ扱いにすると困る理由を書きなさい。',
        model='初回の支障は再確認で解消したため、記録時点で未解消の標識と区別して残す必要がある。',
        criterion=('是正済みと未解消を区別', '(初回|台車|支障).{0,22}(解消|移動|是正).{0,18}(標識|未)'),
    ),
    'm5': Case(
        layout='measure',
        title='残量と不足量',
        evidence=(
            ('表示薬剤量', '4.0 kg'),
            ('実測総質量', '11.3 kg'),
            ('風袋', '7.6 kg'),
            ('測定条件', '同じ付属品構成'),
        ),
        record_prompt='現在の薬剤質量をkgで記入しなさい。',
        accepted=('3.7', '3.7kg'),
        decision_prompt='表示量に対する不足量を記入する欄にはどの値が入るか。',
        options=(
            '0.3 kg',
            '3.7 kg',
            '4.0 kg',
            '7.6 kg',
        ),
        explanation='実測総質量から風袋を引くと残量は3.7 kg。4.0 kgとの差0.3 kgが不足量。',
        reason_prompt='不足量と残量で答えが異なる理由を書きなさい。',
        model='残量は実測総質量から風袋を引く。不足量は表示された薬剤量から残量を引く。',
        criterion=('二つの差を区別', '(風袋|総質量).{0,38}(表示|規定).{0,15}(残量|薬剤量)'),
    ),
    'm6': Case(
        layout='ledger',
        title='識別番号の照合',
        evidence=(
            ('機器札 21', '倉庫前'),
            ('機器札 22', '機械室前'),
            ('記録済み', '21を2行'),
            ('当日の状態', '22の記録がない'),
        ),
        record_prompt='追加で現物を確認すべき機器番号を記入しなさい。',
        accepted=('22', '22番'),
        decision_prompt='集計する前に必要な処理を選びなさい。',
        options=(
            '21の重複を除き、22を確認する',
            '21の一方の結果を22へ転記する',
            '21の2行を2台として集計する',
            '22は未確認でも適合と扱う',
        ),
        explanation='2行あっても機器番号が同一なら2台の確認を裏付けない。22を現物で確認してから集計する。',
        reason_prompt='記録行数だけで点検済みの台数を判断できない理由を書きなさい。',
        model='同じ番号の重複記載が含まれるため、機器番号を照合して確認済みの機器を区別する必要がある。',
        criterion=('行の重複を照合', '(同じ番号|重複).{0,26}(照合|区別|台数)'),
    ),
    'm7': Case(
        layout='compare',
        title='点検前に見る記録の種類',
        evidence=(
            ('確認 A', '収納状態を目視'),
            ('確認 B', '指針位置を読む'),
            ('確認 C', '薬剤の状態を内部で確認'),
            ('確認 D', '器具までの距離を測る'),
        ),
        record_prompt='内部及び機能に係る確認に該当する記号を記入しなさい。',
        accepted=('C', 'C欄'),
        decision_prompt='AとDを点検票にまとめる欄を選びなさい。',
        options=(
            '設置状況',
            '外形の表示',
            '内部及び機能',
            '耐圧性能',
        ),
        explanation='収納状態や歩行距離は設置状況。薬剤の内部確認は別の点検区分に当たる。',
        reason_prompt='Bだけの結果でCの状態を判定できない理由を書きなさい。',
        model='指針の位置は内部の圧力を示すが、薬剤の状態そのものを観察した結果ではない。',
        criterion=('圧力と薬剤状態を区別', '圧力.{0,26}薬剤'),
    ),
    'm8': Case(
        layout='compare',
        title='外観点検の記入分け',
        evidence=(
            ('A-41 封', '連続している'),
            ('A-41 栓', '定位置から浮く'),
            ('A-42 封', '根元で切れている'),
            ('A-42 栓', '奥まで装着'),
        ),
        record_prompt='A-42で不適合となる部品名を記入しなさい。',
        accepted=('安全栓の封', '安全栓の封紙', '封紙'),
        decision_prompt='A-41の点検票に記載する所見を選びなさい。',
        options=(
            '封は異常なし、栓の装着に異常',
            '封に異常、栓の装着は異常なし',
            '封と栓の装着の両方に異常',
            '封と栓の装着の両方に異常なし',
        ),
        explanation='A-41は封が連続していても栓が浮いている。A-42はその逆の記録になっている。',
        reason_prompt='封と栓の両方を見る理由を書きなさい。',
        model='封がつながっていても栓が定位置にあるとは限らず、封の状態と栓の装着位置は別々に確認する。',
        criterion=('封の状態と装着位置を別々に確認', '封.{0,23}(栓|装着).{0,19}(定位置|別|確認)'),
    ),
    'm9': Case(
        layout='dial',
        title='圧力は判定できるか',
        evidence=(
            ('指針', '窓の損傷で読めない'),
            ('本体の外観', '目視で著しい腐食なし'),
            ('旧記録', '圧力は範囲内'),
            ('今回の記録', '所見を分けて残す'),
        ),
        record_prompt='不具合が見つかった計器名を記入しなさい。',
        accepted=('指示圧力計', '圧力計', '圧力ゲージ'),
        decision_prompt='現在の圧力欄の記録に適するものを選びなさい。',
        options=(
            '表示部が損傷し圧力値は未確認',
            '旧記録を根拠に範囲内と記入',
            '下限未満と記入',
            '上限超過と記入',
        ),
        explanation='損傷で指針を読めないので、現在値の適否を確定できない。本体の腐食の有無はその判断を補わない。',
        reason_prompt='旧記録で「範囲内」を確定できない理由を書きなさい。',
        model='以前の読み取り値であり、現在は表示部の損傷により指針の位置が未確認だから。',
        criterion=('現在の指示が未確認', '(損傷|破損|以前|旧記録).{0,28}(指針|圧力値|現在).{0,24}(未確認|読み取れない|確定)'),
    ),
    'm10': Case(
        layout='measure',
        title='表示が違う二つの機器',
        evidence=(
            ('甲の総質量', '9.8 kg'),
            ('甲の風袋', '6.6 kg'),
            ('乙の総質量', '9.5 kg'),
            ('乙の風袋', '6.0 kg'),
        ),
        record_prompt='乙の残存薬剤量をkgで記入しなさい。',
        accepted=('3.5', '3.5kg'),
        decision_prompt='残存薬剤量が多い機器と、その差を選びなさい。',
        options=(
            '乙が0.3 kg多い',
            '甲が0.3 kg多い',
            '乙が0.6 kg多い',
            '甲が0.6 kg多い',
        ),
        explanation='甲は9.8−6.6＝3.2 kg、乙は9.5−6.0＝3.5 kg。総質量と薬剤量の大小が逆転する。',
        reason_prompt='総質量だけで機器を比較できない理由を書きなさい。',
        model='機器ごとに風袋が異なり、総質量からそれぞれの風袋を引いた値が薬剤質量になるため。',
        criterion=('風袋の差を考慮', '風袋.{0,24}(異な|違|引)'),
    ),
    'm11': Case(
        layout='timeline',
        title='設備の是正と再点検',
        evidence=(
            ('09:10 外観', 'ホースに亀裂'),
            ('10:30 記録', '指定の交換部品に変更'),
            ('10:45 再確認', '取付け部とホースに異常なし'),
            ('同日', '圧力の欄は未記入'),
        ),
        record_prompt='最初に不適合があった部品名を記入しなさい。',
        accepted=('ホース', '放射ホース'),
        decision_prompt='最終時点の各点検欄の扱いを選びなさい。',
        options=(
            'ホースは再点検済み、圧力は未確認',
            'ホースも圧力も再点検済み',
            'ホースは不適合、圧力は確認済み',
            'ホースと圧力の両方が不適合',
        ),
        explanation='ホースは交換後に外観と取付けを再確認した。圧力欄は未記入であり、確認済みにできない。',
        reason_prompt='部品の再点検結果だけで機器すべてを良好と記録できない理由を書きなさい。',
        model='再確認したのはホースだけで、圧力の確認結果は記録されていないため。',
        criterion=('確認項目の範囲を区別', 'ホース.{0,20}圧力.{0,15}(別|記録|未確認)'),
    ),
    'm12': Case(
        layout='ledger',
        title='点検記録の識別と台数',
        evidence=(
            ('設置一覧', 'R1・R2・R3'),
            ('現物の確認済み', 'R1・R3'),
            ('転記された一覧', 'R1・R1・R3'),
            ('当日未確認', '未確認のまま残す'),
        ),
        record_prompt='未確認の識別番号を点検メモに記入しなさい。',
        accepted=('R2', 'R-2', 'R2番'),
        decision_prompt='当日の確認済みの台数を選びなさい。',
        options=(
            '2台',
            '1台',
            '3台',
            '0台',
        ),
        explanation='確認した固有の番号はR1とR3の2つ。R1の重複記載は加算せず、R2は未確認とする。',
        reason_prompt='転記表が3行あっても、3台と数えない根拠を書きなさい。',
        model='R1が重複しており、設置一覧にあるR2を確認した記録がない。',
        criterion=('重複と未確認を識別', '(重複|同じ).{0,23}(r2|未確認|確認)'),
    ),
    'cp-98afdd3ed4e527eb': Case(
        layout='measure',
        title='測定値を記録する',
        evidence=(
            ('銘板の薬剤量', '4.0 kg'),
            ('同じ条件の風袋', '5.8 kg'),
            ('実測総質量', '9.6 kg'),
            ('記録する欄', '現在の薬剤量'),
        ),
        record_prompt='現在の薬剤量をkgで記入しなさい。',
        accepted=('3.8', '3.8kg'),
        decision_prompt='この値の式として正しいものを選びなさい。',
        options=(
            '9.6−5.8',
            '9.6−4.0',
            '4.0−3.8',
            '9.6＋5.8',
        ),
        explanation='実測総質量から風袋を引いて残量を出す。表示4.0 kgとの差0.2 kgは不足量。',
        reason_prompt='0.2 kgを現在の薬剤量として記入できない理由を書きなさい。',
        model='0.2 kgは表示量4.0 kgと実測で求めた残量3.8 kgとの差であり、残量そのものは3.8 kgだから。',
        criterion=('不足量と残量を区別', '0[.．]2.{0,30}(差|不足)'),
    ),
    'cp-69a5ae5f07bfb292': Case(
        layout='dial',
        title='指針を範囲と比べる',
        evidence=(
            ('指針', '緑色帯より左側'),
            ('使用条件', '常温'),
            ('前回の圧力欄', '範囲内'),
            ('本体の表示', '蓄圧式粉末'),
        ),
        record_prompt='確認した計器名を記入しなさい。',
        accepted=('指示圧力計', '圧力計', '圧力ゲージ'),
        decision_prompt='今回の所見として正しいものを選びなさい。',
        options=(
            '使用圧力範囲の下限未満',
            '使用圧力範囲内',
            '使用圧力範囲の上限超過',
            '使用圧力範囲の下限と一致',
        ),
        explanation='目盛は右側ほど高く、今回の赤い指針は緑色帯より左にある。',
        reason_prompt='前回の記録と現在の指針が異なるときに採用する情報を書きなさい。',
        model='今回の指針を対象機器の緑色帯と照合して、その時点での所見を記録する。',
        criterion=('現在値で判断', '(今回|現在).{0,20}(指針|指示).{0,18}(緑色帯|記録|照合)'),
    ),
    'cp-7444baa6014c7462': Case(
        layout='timeline',
        title='測定条件の変化',
        evidence=(
            ('初回の付属品', 'ホーンあり'),
            ('風袋の表示', 'ホーンを含む'),
            ('再測定の付属品', 'ホーンなし'),
            ('検討', '残量を記録する'),
        ),
        record_prompt='再測定で含まれない付属品を書きなさい。',
        accepted=('ホーン', '放射ホーン'),
        decision_prompt='この風袋を適用するために必要なことを選びなさい。',
        options=(
            '風袋と実測の付属品をそろえる',
            'ホーンを外したまま表示量を総質量に足す',
            '初回と再測定の値を平均する',
            '風袋を使わず総質量をそのまま記入する',
        ),
        explanation='同じ付属品構成で測定した総質量と風袋を使うことで、薬剤だけの質量を求められる。',
        reason_prompt='ホーンなしの測定値からホーン込みの風袋を引くとどうなるか説明しなさい。',
        model='実測に含まれないホーンの質量を差し引くため、薬剤の残量が少なく算出される。',
        criterion=('過小算出の理由', 'ホーン.{0,22}(引|差し引).{0,22}(少|過小)'),
    ),
    'cp-164ccb6e0171a9a8': Case(
        layout='ledger',
        title='点検票の所見を正す',
        evidence=(
            ('観察した部位', '容器肩部'),
            ('現物での所見', '赤い塗膜の下に広いさび'),
            ('転記した欄', 'ホース'),
            ('対応', '安全側に判定'),
        ),
        record_prompt='所見を記載する点検項目を部品名で書きなさい。',
        accepted=('本体容器', '容器', '本体'),
        decision_prompt='この器具の扱いとして優先するものを選びなさい。',
        options=(
            '使用を避け、専門の点検・交換を検討する',
            '圧力が範囲内なら使用継続とする',
            '腐食の上に色を塗り使用する',
            '場所を変えてそのまま設置する',
        ),
        explanation='さびは本体容器の所見。著しい腐食が疑われる場合、圧力だけでは容器の安全性を判定できない。',
        reason_prompt='点検票に「ホースの腐食」と記録できない理由を書きなさい。',
        model='さびが見られたのは容器肩部であり、ホースを観察した所見ではない。',
        criterion=('所見の位置を特定', '(容器肩部|本体容器|容器).{0,20}(さび|腐食|所見)'),
    ),
    'cp-cf074a5a0121967e': Case(
        layout='compare',
        title='色だけで確定できるか',
        evidence=(
            ('付箋A', '粉末の色が薄い青'),
            ('付箋B', '容器の銘板は読める'),
            ('台帳の種別', '空欄'),
            ('誤った下書き', '色だけから転記'),
        ),
        record_prompt='点検票の種別を確認するため、まず照合する本体側の表示を記入しなさい。',
        accepted=('銘板', '本体の銘板', '本体表示', '本体の表示'),
        decision_prompt='色だけを見た時点での適切な扱いを選びなさい。',
        options=(
            '銘板の薬剤種別を照合してから記録する',
            '淡い青ならABCと確定する',
            '淡い青なら二酸化炭素と記録する',
            '色を見れば銘板の確認は不要とする',
        ),
        explanation='薬剤の識別色は手掛かりになるが、現物の種別・薬剤表示を照合して確定する。',
        reason_prompt='粉末の色を手掛かりとしつつ銘板を読む理由を書きなさい。',
        model='色の似た外観だけでは薬剤の主成分を確定できず、個々の製品の銘板にある種別の表示を確かめられるから。',
        criterion=('色と製品表示の区別', '色.{0,30}(銘板|表示).{0,22}(照合|確|調)'),
    ),
    'cp-897f8543e49c600b': Case(
        layout='timeline',
        title='指示の是正後の記録',
        evidence=(
            ('初回', '指針が緑色帯より左'),
            ('後日', '代替機器に交換'),
            ('再点検', '指針が緑色帯内'),
            ('確認対象', '交換後の機器'),
        ),
        record_prompt='再点検で記録した指示の範囲を記入しなさい。',
        accepted=('範囲内', '使用圧力範囲内', '緑色帯内'),
        decision_prompt='交換前の所見の扱いを選びなさい。',
        options=(
            '旧機器の不適合として残す',
            '交換後も同じ機器の所見として引き継ぐ',
            '旧記録も範囲内に書き換える',
            '今後の記録には機器番号を付けない',
        ),
        explanation='機器を交換したため、初回所見と交換後の所見は機器と日付を区別して記録する。',
        reason_prompt='初回と再点検の結果を同じ欄で上書きしない理由を書きなさい。',
        model='確認した機器が変わったため、旧機器の不適合と交換後の確認結果を区別できるようにする。',
        criterion=('交換前後を機器単位で区別', '(機器|交換).{0,24}(旧|不適合|区別|異なる)'),
    ),
    'cp-5c9ac4b2d87e906c': Case(
        layout='ledger',
        title='放射経路の所見欄',
        evidence=(
            ('観察した部分', '吐出口の先端'),
            ('先端の状態', '縁に欠け'),
            ('ホースの途中', '亀裂は見られない'),
            ('本体側の接続', '緩みは見られない'),
        ),
        record_prompt='損傷を記入する部品名を書きなさい。',
        accepted=('ノズル', '放射ノズル'),
        decision_prompt='写真説明として適切な記録を選びなさい。',
        options=(
            'ノズルの縁に欠け',
            'ホースの途中に破断',
            '容器側の接続部に緩み',
            '本体容器に局所的なへこみ',
        ),
        explanation='観察所見は吐出口の縁である。ホース、接続部、本体容器は別の点検箇所なので混同しない。',
        reason_prompt='損傷が薬剤の放射に影響する理由を書きなさい。',
        model='ノズルの吐出口が欠けると薬剤の流れが乱れ、狙った方向に放射しにくくなることがある。',
        criterion=('出口の損傷と放射への影響', '(欠け|吐出口).{0,30}(流れ|放射).{0,22}(乱|にく|支障)'),
    ),
    'cp-6096d2cf40922f8d': Case(
        layout='compare',
        title='点検項目間の独立',
        evidence=(
            ('配置', '前面に台車'),
            ('表示', '標識を視認できる'),
            ('圧力', '緑色帯内'),
            ('本体', '著しい腐食なし'),
        ),
        record_prompt='使用時の取り出しに支障を及ぼす物を記入しなさい。',
        accepted=('台車', '前面の台車'),
        decision_prompt='点検票で不適合を記録する区分を選びなさい。',
        options=(
            '設置状況の設置場所',
            '本体容器の腐食',
            '指示圧力計の指示',
            '設置状況の標識',
        ),
        explanation='台車が前面をふさぎ、取り出しに影響する。標識は見えており、圧力も緑色帯内である。',
        reason_prompt='標識が見えていても設置場所を是正する理由を書きなさい。',
        model='標識が見えても台車が前面の経路をふさぎ、必要時に取り出しにくくなるため。',
        criterion=('取り出しの支障を説明', '台車.{0,25}(取り出|取出|持ち出).{0,18}(にく|妨|支障)'),
    ),
    'cp-39c2184c8c158d66': Case(
        layout='measure',
        title='不足量から残量を逆算',
        evidence=(
            ('表示薬剤量', '5.0 kg'),
            ('不足量の点検記録', '0.4 kg'),
            ('別に確認済み', '同じ構成の風袋'),
            ('求める値', '残存薬剤量'),
        ),
        record_prompt='薬剤の残量をkgで記入しなさい。',
        accepted=('4.6', '4.6kg'),
        decision_prompt='残量を計算する式を選びなさい。',
        options=(
            '5.0−0.4',
            '5.0＋0.4',
            '0.4−5.0',
            '5.0×0.4',
        ),
        explanation='不足量は表示薬剤量から残量を引いた値。式を変形し、表示薬剤量から不足量を引く。',
        reason_prompt='不足量と残量の関係を説明しなさい。',
        model='表示量に満たない量が不足量なので、表示量から不足量を引くと現時点の残量を求められる。',
        criterion=('両者の関係', '表示.{0,22}不足.{0,19}(引|差|残量)'),
    ),
    'cp-19def68f8738a251': Case(
        layout='compare',
        title='圧力計を読めないとき',
        evidence=(
            ('計器の外観', '窓が白く曇る'),
            ('指針の先', '確認できない'),
            ('過去の圧力', '範囲内と記載'),
            ('外形点検', '容器に目立つ異常なし'),
        ),
        record_prompt='今回の圧力の状態は「範囲内」「範囲外」「未確認」のどれかを記入しなさい。',
        accepted=('未確認', '確認不能', '判定不能'),
        decision_prompt='記録する観察所見を選びなさい。',
        options=(
            '窓の曇りで指針の位置が読めない',
            '緑色帯内を指している',
            '圧力が下限を下回る',
            '薬剤が不足している',
        ),
        explanation='窓の状態は観察できるが、指針の位置が見えないので、圧力や薬剤量は確定できない。',
        reason_prompt='過去の指針の記録を今回の結果として書けない理由を書きなさい。',
        model='以前の結果は現在の指針の位置を確認したものではなく、今回の測定値は窓の曇りで未確認だから。',
        criterion=('現在の測定と過去記録の区別', '(以前|過去|今回).{0,34}(指針|測定値).{0,20}(未確認|確認)'),
    ),
    'cp-90a199acacbf5ec0': Case(
        layout='timeline',
        title='配置の再測定',
        evidence=(
            ('前回', '直線距離16 m'),
            ('再測定', '曲がり角まで11 m'),
            ('再測定', '角から消火器まで10 m'),
            ('機器', '大型以外'),
        ),
        record_prompt='実際の最短歩行距離をmで記入しなさい。',
        accepted=('21', '21m'),
        decision_prompt='現時点の配置判定を選びなさい。',
        options=(
            '20 mの基準を超える',
            '20 mちょうどなので適合',
            '直線16 mなので適合',
            '30 m以下なので適合',
        ),
        explanation='通行できる経路は11＋10＝21 m。大型以外の上限20 mを超える。',
        reason_prompt='直線距離を規格判定に用いない理由を書きなさい。',
        model='配置基準は通行できる経路に沿う歩行距離を使うため、壁などを無視した直線距離では判定できない。',
        criterion=('通行経路に沿って測る', '(通行|経路|歩行距離).{0,24}(直線|基準|判定)'),
    ),
    'cp-cf452fe6d111759c': Case(
        layout='ledger',
        title='銘板から点検票へ記入',
        evidence=(
            ('銘板の薬剤種別', 'ABC粉末'),
            ('銘板の能力単位', 'A-3・B-7'),
            ('適応表示', 'A・B・C'),
            ('点検票の記入先', '種別 A～F・判定欄'),
        ),
        record_prompt='図の製品について、消火器具点検票のどの種別欄を使うか。記号で答えなさい。',
        accepted=('A',),
        decision_prompt='銘板の適応表示「A・B・C」のうち、Cの意味はどれか。',
        options=(
            '電気火災への適応',
            '点検票の種別C（強化液）',
            '薬剤の質量',
            '加圧方式の分類',
        ),
        explanation='点検票では粉末は種別A、強化液は種別C。銘板のCは通電中の電気火災への適応表示で、AやBのような能力単位を示す記号ではない。',
        reason_prompt='種別欄にABCだけを移すと伝わらない情報を書きなさい。',
        model='ABCだけでは適応火災の区分と混同するため、消火薬剤が粉末であることを確認し、種別Aの欄を使う。',
        criterion=('適応表示と薬剤種別を区別', '(abc|適応).{0,30}(粉末|薬剤)'),
    ),
    'cp-39224e26d7368a61': Case(
        layout='compare',
        title='圧力所見の記載を選ぶ',
        evidence=(
            ('測定時の表示', '0.82 MPa'),
            ('機器の下限', '0.75 MPa'),
            ('機器の上限', '0.82 MPa'),
            ('測定時の温度', '使用温度範囲内'),
        ),
        record_prompt='指示値と一致する限界を「上限」「下限」のいずれかで記入しなさい。',
        accepted=('上限', '上限値'),
        decision_prompt='この圧力の適否を選びなさい。',
        options=(
            '上限と等しく範囲内',
            '上限と等しいので範囲外',
            '下限と等しく範囲内',
            '下限を下回り範囲外',
        ),
        explanation='測定値は0.75以上0.82以下の条件を満たす。端の値は範囲に含まれる。',
        reason_prompt='0.82 MPaちょうどを正常範囲に含める根拠を書きなさい。',
        model='上限は0.82 MPa以下という条件なので、上限と等しい値を含む。',
        criterion=('上限と等しい値を含む', '上限.{0,22}(等し|以下|含)'),
    ),
    'cp-09032478efe8eadd': Case(
        layout='timeline',
        title='見た目の異常と経過年数',
        evidence=(
            ('器種', '業務用の蓄圧式粉末'),
            ('年数', '製造年から4年'),
            ('外形点検', '指針は緑色帯より左'),
            ('次の記録', '異常の有無と確認方法'),
        ),
        record_prompt='緑色帯のどちら側の限界を下回るか記入しなさい。',
        accepted=('下限', '下限値'),
        decision_prompt='異常を踏まえた点検の考え方を選びなさい。',
        options=(
            '年数とは別に外形異常に応じて確認する',
            '5年までは指針の異常を記録しない',
            '4年経過なら適合に訂正する',
            '薬剤量だけを銘板から転記して異常なしにする',
        ),
        explanation='年数による対象条件と、外形点検での異常に応じた確認は別である。',
        reason_prompt='製造年だけで対応を決められない理由を書きなさい。',
        model='経過年数の条件を満たさなくても、指針が緑色帯外という外形異常があり、異常の内容に応じた確認が必要だから。',
        criterion=('外形異常を独立して判断', '(指針|外形|異常).{0,27}(異常|確認|点検)'),
    ),
    'cp-c2100b71e426a776': Case(
        layout='ledger',
        title='点検票にない判断を加えない',
        evidence=(
            ('本体外観', 'さびは見られない'),
            ('操作部', '安全栓の封が切れている'),
            ('放射の有無', '直接確認していない'),
            ('圧力の指示', '範囲内'),
        ),
        record_prompt='切れている部品の名称を記入しなさい。',
        accepted=('安全栓の封', '安全栓の封紙', '封紙'),
        decision_prompt='この観察だけで確実に書ける記録を選びなさい。',
        options=(
            '安全栓の封に切れがある',
            '薬剤が使い切られている',
            '薬剤が全量残っている',
            '本体容器に腐食がある',
        ),
        explanation='確認できるのは封の切れ。圧力や外観の結果から、使用の有無や薬剤残量を断定できない。',
        reason_prompt='封の切れと放射履歴を区別する理由を書きなさい。',
        model='封が切れていることは外観で確認できるが、それだけでは薬剤を放射したことまで確定できない。',
        criterion=('封の所見と放射履歴の区別', '封.{0,26}(放射|使用).{0,20}(確定|判定|確認)'),
    ),
}

def panel(x, y, w, h, title, value, color='#ebf3f5'):
    size = min(26, (w - 28) // max(1, len(value)))
    return (f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="12" fill="{color}"/>'
            + label(x+14, y+27, title, 20, 'start')
            + label(x+14, y+60, value, size, 'start'))


def evidence_art(case, evidence):
    header = SVG + label(24, 47, case.title, 30, 'start')
    if case.layout == 'timeline':
        header += f'<path d="M38 101V328" stroke="{INK}" stroke-width="3"/>'
        for i, (k, v) in enumerate(evidence):
            y = 74+i*73
            header += f'<circle cx="38" cy="{y+29}" r="8" fill="#a13c38"/>'
            header += panel(66, y, 505, 68, k, v, '#f3f6f8' if i % 2 == 0 else '#edf3f3')
    elif case.layout == 'ledger':
        header += '<rect x="23" y="70" width="554" height="299" rx="12" fill="#f5f7f7" stroke="#71909b"/>'
        for i, (k, v) in enumerate(evidence):
            y=80+i*70
            header += f'<rect x="34" y="{y}" width="532" height="64" fill="{["#e6eef1","#f9fbfb"][i%2]}"/>'
            header += label(50,y+27,k,22,'start') + label(50,y+52,v,24,'start')
    elif case.layout == 'dial':
        _, condition = evidence[0]
        reading = 58 if '右側' in condition else -64
        graphic = gauge(reading)
        if '損傷' in condition:
            graphic += ('<circle cx="80" cy="76" r="39" fill="#e3e9e8" opacity=".96"/>'
                        '<path d="M52 53l30 24-8 18 17 13 M82 77l20-19 M74 95l-22 4" fill="none" stroke="#697b81" stroke-width="2"/>')
        header += f'<g transform="translate(16 88) scale(1.65)">{graphic}</g>'
        header += label(140, 346, '低い  ←  圧力  →  高い', 22)
        for i,(k,v) in enumerate(evidence[1:]):
            header += panel(278, 78+i*96, 297, 82, k, v)
    elif case.layout == 'measure':
        header += '<path d="M60 101h480m-445 0v14m410-14v14" stroke="#627d87" stroke-width="3"/>'
        for i,(k,v) in enumerate(evidence):
            header += panel(26+(i%2)*285, 128+(i//2)*111, 264, 90, k, v, '#e9f1f1' if i<2 else '#f4f6f8')
        header += label(298, 374, '記録の項目と測定条件を照合する', 20)
    else:
        assert case.layout == 'compare'
        for i,(k,v) in enumerate(evidence):
            header += panel(24+(i%2)*286, 81+i//2*135, 266, 114, k, v, '#eaf1f1' if i%2==0 else '#f1f3f8')
        header += '<path d="M300 90v225" stroke="#a5b7c0" stroke-width="2" stroke-dasharray="6 6"/>'
    return header + '</svg>'


def new_inspection(key):
    case = CASES[key]
    evidence = case.evidence
    options = list(case.options)
    assert len(evidence) == 4 and len(evidence[0]) == 2 and len(set(options)) == 4
    names = list(case.accepted)
    criterion, pattern = case.criterion
    record = short('record', case.record_prompt, names, case.explanation)
    if names[0].replace('.', '', 1).isdigit() and any(unit in case.record_prompt for unit in ('kgで', 'をmで')):
        record['category'] = 'calculation'
    return {
        'stem': f'図の「{case.title}」を読み、観察結果と点検票に記録する内容を判断しなさい。',
        'image': evidence_art(case, evidence),
        'caption': '練習用に作成した点検記録。記載はこの設問の条件です。',
        'parts': [
            record,
            symbol('decision',case.decision_prompt,options,options[0],case.explanation,sum(key.encode())%4),
            dict(id='reason', kind='text', category='reason', prompt=case.reason_prompt,
                 answers=[case.model], explain=case.model,
                 rubric=dict(criteria=[dict(label=criterion,patterns=[pattern])],contradictions=[])),
        ],
    }
