# 相関図 正本

この Markdown が相関図の正本です。各章の JSON コードブロックを編集し、`python tools/build_relation_maps.py` で配信用 JSON・SVG・PNG・TypeScript を再生成します。

矢印はラベルに書かれた関係を表します。分岐は条件や観点の違い、合流は両方の確認や共通の結論です。全図を同じ枝数に揃えないこと。

`row` は上からの段、`col` は l（左）/c（中央）/r（右）。各矢印は次の段へ向けます。`topicIds` はその図に関連する章内の用語番号です。

出典：各章の教材正本。制度の関係を再確認した一次資料：
- https://www.fdma.go.jp/mission/prevention/post-1.html
- https://www.jfeii.or.jp/activity/
- https://www.jfeii.or.jp/faq/


## 第1章 消防関係法令（共通）

```json
{
  "chapter": 1,
  "title": "消防関係法令（共通）",
  "source": "教材解説\\教材_第1章_消防関係法令(共通).md",
  "topics": [
    {
      "id": 1,
      "name": "消防の組織",
      "lines": [
        "市町村 → 消防本部・消防署",
        "消防団も地域の消防を担う"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 2,
      "name": "対象と関係者",
      "lines": [
        "防火対象物と消防対象物を区別",
        "関係者＝所有者・管理者・占有者"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 3,
      "name": "命令と立入検査",
      "lines": [
        "命令権者と受命者を対応させる",
        "火災予防・危険の除去につなぐ"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 4,
      "name": "用途を分ける",
      "lines": [
        "特定・非特定・複合用途",
        "用途と利用者から危険性を見る"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 5,
      "name": "建築と消防同意",
      "lines": [
        "確認申請 → 消防同意 → 建築確認",
        "建築計画と防火を結び付ける"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 6,
      "name": "防火・防災管理",
      "lines": [
        "防火管理者 → 消防計画・訓練",
        "防災管理 → 火災以外にも備える"
      ],
      "references": [
        "Lesson 06",
        "Lesson 07"
      ]
    },
    {
      "id": 7,
      "name": "設備の役割",
      "lines": [
        "消火・警報・避難のための設備",
        "消防用水・消火活動上必要な施設"
      ],
      "references": [
        "Lesson 10"
      ]
    },
    {
      "id": 8,
      "name": "設置単位と条例",
      "lines": [
        "原則は1棟 → 例外条件を確認",
        "条例による基準も確認する"
      ],
      "references": [
        "Lesson 11"
      ]
    },
    {
      "id": 9,
      "name": "既存建物の扱い",
      "lines": [
        "既存不遡及と遡及適用を区別",
        "用途変更などの条件で判断する"
      ],
      "references": [
        "Lesson 12"
      ]
    },
    {
      "id": 10,
      "name": "危険物の規制",
      "lines": [
        "指定数量で規制の枠を判断",
        "取扱い資格と立会いを区別"
      ],
      "references": [
        "Lesson 09"
      ]
    },
    {
      "id": 11,
      "name": "防炎の規制",
      "lines": [
        "対象となる場所・物品を確認",
        "防炎性能で燃え広がりを抑える"
      ],
      "references": [
        "Lesson 09"
      ]
    },
    {
      "id": 12,
      "name": "建物自体の点検",
      "lines": [
        "防火対象物点検と設備点検",
        "対象・資格・報告を混同しない"
      ],
      "references": [
        "Lesson 08"
      ]
    },
    {
      "id": 13,
      "name": "設置に伴う手続き",
      "lines": [
        "着工届と設置届を区別",
        "届出 → 必要な検査へ"
      ],
      "references": [
        "Lesson 13"
      ]
    },
    {
      "id": 14,
      "name": "設備点検の流れ",
      "lines": [
        "機器点検と総合点検を区別",
        "設備の種類に応じて確認する"
      ],
      "references": [
        "Lesson 14"
      ]
    },
    {
      "id": 15,
      "name": "点検結果の報告",
      "lines": [
        "特定・非特定で報告周期を区別",
        "報告先＝消防長または消防署長"
      ],
      "references": [
        "Lesson 14"
      ]
    },
    {
      "id": 16,
      "name": "消防設備士の業務",
      "lines": [
        "甲種＝工事・整備・点検",
        "乙種＝整備・点検／第6類は消火器"
      ],
      "references": [
        "Lesson 16"
      ]
    },
    {
      "id": 17,
      "name": "検定の2段階",
      "lines": [
        "型式承認 → 型式適合検定",
        "型式と個々の製品を確かめる"
      ],
      "references": [
        "Lesson 15"
      ]
    },
    {
      "id": 18,
      "name": "免状と講習",
      "lines": [
        "交付・書換え・再交付を区別",
        "免状取得後も講習で知識を更新"
      ],
      "references": [
        "Lesson 17"
      ]
    }
  ],
  "diagrams": [
    {
      "id": "roles",
      "title": "誰が何をする？",
      "question": "建物を守る責任と、消防機関の役割はどう違う？",
      "kind": "役割の分担",
      "topicIds": [
        1,
        2,
        3,
        6,
        10,
        11,
        16,
        18
      ],
      "nodes": [
        {
          "id": "a",
          "label": "建物の火災予防",
          "hint": "責任と権限を分ける",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "建物の関係者",
          "hint": "所有者・管理者\n占有者",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "消防機関",
          "hint": "消防本部・消防署など",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "設置・維持の義務",
          "hint": "法令に基づき対応",
          "row": 2,
          "col": "l",
          "kind": "result"
        },
        {
          "id": "e",
          "label": "立入検査・命令",
          "hint": "権者と要件を確認",
          "row": 2,
          "col": "r",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "建物側の責任"
        },
        {
          "source": "a",
          "target": "c",
          "label": "行政側の権限"
        },
        {
          "source": "b",
          "target": "d",
          "label": "義務を負う"
        },
        {
          "source": "c",
          "target": "e",
          "label": "法令に基づく"
        }
      ],
      "reading": [
        "**関係者**は建物側の立場。防火管理者や消防設備士と、同じ意味の資格名ではありません。",
        "管理権原者は、必要な場合に**防火管理者を選任**します。資格が必要な設備の点検・整備は、消防設備士等の業務につながります。"
      ],
      "pitfall": "命令は、種類によって権者・対象者が異なります。「消防なら誰でも命じられる」と覚えないこと。"
    },
    {
      "id": "building",
      "title": "条件から設置へ",
      "question": "用途や建物の条件は、設備の設置にどうつながる？",
      "kind": "条件 → 判断",
      "topicIds": [
        4,
        5,
        7,
        8,
        9,
        13
      ],
      "nodes": [
        {
          "id": "a",
          "label": "建物の条件",
          "hint": "用途・規模・階など",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "必要な設備を判断",
          "hint": "消火・警報・避難など",
          "row": 1,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "設置の単位",
          "hint": "原則は1棟",
          "row": 2,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "例外・変更条件",
          "hint": "条例・用途変更など",
          "row": 2,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "e",
          "label": "適用基準を確定",
          "hint": "両方を照らし合わせる",
          "row": 3,
          "col": "c",
          "kind": "result"
        },
        {
          "id": "f",
          "label": "設置・届出・検査",
          "hint": "対象と期限を確認",
          "row": 4,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "基準に当てはめる"
        },
        {
          "source": "b",
          "target": "c",
          "label": "どの範囲に？"
        },
        {
          "source": "b",
          "target": "d",
          "label": "例外はある？"
        },
        {
          "source": "c",
          "target": "e",
          "label": "原則を確認"
        },
        {
          "source": "d",
          "target": "e",
          "label": "適用を補正"
        },
        {
          "source": "e",
          "target": "f",
          "label": "基準に従って設置"
        }
      ],
      "reading": [
        "まず**用途・規模などの条件**から必要な設備を判断し、設置単位や例外を確認します。",
        "建築確認・消防同意と、消防用設備等の**着工届・設置届**は別の手続きです。"
      ],
      "pitfall": "消火器の設置に、すべての設備と同じ工事・着工届の規定を当てはめないこと。"
    },
    {
      "id": "checks",
      "title": "何を点検する？",
      "question": "防火対象物点検と、設備の点検報告を区別できる？",
      "kind": "比較と報告先",
      "topicIds": [
        12,
        14,
        15,
        17
      ],
      "nodes": [
        {
          "id": "a",
          "label": "点検の対象を確認",
          "hint": "似た制度を切り分ける",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "防火対象物点検",
          "hint": "防火管理の実施状況等",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "消防用設備等点検",
          "hint": "設備の機能・状態",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "対象・資格・周期",
          "hint": "この制度の規定で判断",
          "row": 2,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "e",
          "label": "機器・総合点検",
          "hint": "設備別の基準で判断",
          "row": 2,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "f",
          "label": "必要な報告を行う",
          "hint": "消防長・消防署長へ",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "管理を確認"
        },
        {
          "source": "a",
          "target": "c",
          "label": "設備を確認"
        },
        {
          "source": "b",
          "target": "d",
          "label": "制度を照合"
        },
        {
          "source": "c",
          "target": "e",
          "label": "内容を照合"
        },
        {
          "source": "d",
          "target": "f",
          "label": "該当する報告"
        },
        {
          "source": "e",
          "target": "f",
          "label": "点検結果を報告"
        }
      ],
      "reading": [
        "**点検するもの**が違えば、必要な資格や周期も違います。制度の名称だけで判断しないようにします。",
        "設備の**点検周期**と、点検結果の**報告周期**も別です。製品の検定は、設置後の点検とは異なる品質確認の制度です。"
      ],
      "pitfall": "消火器に、他の設備の総合点検を機械的に当てはめないこと。設備ごとの点検基準を確認します。"
    }
  ]
}
```


## 第2章 消防関係法令（第6類）

```json
{
  "chapter": 2,
  "title": "消防関係法令（第6類）",
  "source": "教材解説\\教材_第2章_消防関係法令(第6類).md",
  "topics": [
    {
      "id": 1,
      "name": "用途と規模",
      "lines": [
        "用途・面積から設置義務を判断",
        "面積に関係なく必要な用途もある"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 2,
      "name": "階と開口部",
      "lines": [
        "地下階・無窓階などを確認",
        "建物全体と各階の条件を区別"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 3,
      "name": "複合用途",
      "lines": [
        "用途ごとの部分に着目する",
        "建物全体への規定も確認する"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 4,
      "name": "2つの能力単位",
      "lines": [
        "能力単位＝消火器側の消火力",
        "所要能力単位＝建物側の必要量"
      ],
      "references": [
        "はじめに"
      ]
    },
    {
      "id": 5,
      "name": "面積から算定",
      "lines": [
        "床面積 ÷ 基準面積で求める",
        "用途・構造に応じ基準を選ぶ"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 6,
      "name": "設置本数へ",
      "lines": [
        "設置する能力単位の合計を確認",
        "端数処理と配置条件も確認"
      ],
      "references": [
        "はじめに",
        "Lesson 02"
      ]
    },
    {
      "id": 7,
      "name": "危険に応じて追加",
      "lines": [
        "危険物・指定可燃物・電気設備",
        "火気使用場所の条件も確認"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 8,
      "name": "大型消火器",
      "lines": [
        "指定可燃物の多量貯蔵など",
        "能力・薬剤量・配置を照合する"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 9,
      "name": "減少措置",
      "lines": [
        "他の消火設備の有効範囲を確認",
        "減らせる範囲と下限を区別"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 10,
      "name": "消火器具の範囲",
      "lines": [
        "消火器＋簡易消火用具",
        "水バケツ・水槽・乾燥砂など"
      ],
      "references": [
        "はじめに",
        "Lesson 02"
      ]
    },
    {
      "id": 11,
      "name": "火災への適応",
      "lines": [
        "油火災・電気火災への適応を確認",
        "薬剤と放射形態を組み合わせる"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 12,
      "name": "場所の制限",
      "lines": [
        "換気不良の場所では薬剤に注意",
        "地下街などの使用制限を確認"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 13,
      "name": "歩行距離",
      "lines": [
        "一般の消火器具は20m以下",
        "大型消火器は該当基準で30m以下"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 14,
      "name": "見つけやすさ",
      "lines": [
        "通行・避難・使用に便利な場所",
        "標識を付け、すぐ取り出せる"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 15,
      "name": "保管環境",
      "lines": [
        "湿気・振動・腐食を避ける",
        "設置高さと転倒防止も確認"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 16,
      "name": "別の基準",
      "lines": [
        "一般建物と危険物施設を区別",
        "施設の危険性に応じて選定"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 17,
      "name": "設備の区分",
      "lines": [
        "第1種〜第5種の消火設備",
        "大型消火器と小型消火器を区別"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 18,
      "name": "所要単位",
      "lines": [
        "建築物・危険物などを分ける",
        "所要単位に見合う消火設備へ"
      ],
      "references": [
        "Lesson 05"
      ]
    }
  ],
  "diagrams": [
    {
      "id": "installation",
      "title": "必要量と配置",
      "question": "必要な能力を満たせば、本数と置き場所は決まる？",
      "kind": "判断 → 両条件の確認",
      "topicIds": [
        1,
        2,
        3,
        4,
        5,
        6,
        7,
        8,
        9,
        10,
        13,
        14,
        15
      ],
      "nodes": [
        {
          "id": "a",
          "label": "用途・面積・階",
          "hint": "設置義務を判定",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "必要な能力を算定",
          "hint": "附加・減少も\n条件を確認",
          "row": 1,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "能力を満たす本数",
          "hint": "各消火器の能力を合計",
          "row": 2,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "使える位置に配置",
          "hint": "歩行距離・高さ・環境",
          "row": 2,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "e",
          "label": "本数と配置を確定",
          "hint": "両方を満たすか確認",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "設置が必要なら"
        },
        {
          "source": "b",
          "target": "c",
          "label": "能力を確保"
        },
        {
          "source": "b",
          "target": "d",
          "label": "配置も検討"
        },
        {
          "source": "c",
          "target": "e",
          "label": "必要量を満たす"
        },
        {
          "source": "d",
          "target": "e",
          "label": "届く範囲を満たす"
        }
      ],
      "reading": [
        "建物側の**所要能力単位**を求め、消火器側の**能力単位**で必要量を満たします。",
        "本数の計算を満たしても、**歩行距離**などの配置条件が満たせなければ、追加や配置の見直しが必要です。"
      ],
      "pitfall": "「面積÷基準面積」だけで配置は完了しません。附加設置・減少措置の条件も別に確認します。"
    },
    {
      "id": "suitable",
      "title": "火災と場所",
      "question": "薬剤は、火災の種類だけで選んでよい？",
      "kind": "二つの条件を照合",
      "topicIds": [
        11,
        12
      ],
      "nodes": [
        {
          "id": "a",
          "label": "消火器を選ぶ",
          "hint": "火災と設置場所を確認",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "適応する火災",
          "hint": "普通・油・電気",
          "row": 1,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "c",
          "label": "設置場所の条件",
          "hint": "換気・地下街など",
          "row": 1,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "薬剤と放射形態",
          "hint": "表示と適応性を照合",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "使用・設置の制限",
          "hint": "場所に応じた規定",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "f",
          "label": "使える器種を選定",
          "hint": "両方の条件を満たす",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "何が燃える？"
        },
        {
          "source": "a",
          "target": "c",
          "label": "どこで使う？"
        },
        {
          "source": "b",
          "target": "d",
          "label": "火災に適応"
        },
        {
          "source": "c",
          "target": "e",
          "label": "場所に適合"
        },
        {
          "source": "d",
          "target": "f",
          "label": "薬剤側の条件"
        },
        {
          "source": "e",
          "target": "f",
          "label": "場所側の条件"
        }
      ],
      "reading": [
        "**薬剤名だけ**では適応性を判断できない場合があります。水系は放射形態にも着目します。",
        "火災に適応する器種でも、**換気や場所の制限**により設置できない場合があります。"
      ],
      "pitfall": "電気火災への適応と、密閉された場所などでの安全性は、別の判断です。"
    },
    {
      "id": "hazardous",
      "title": "危険物施設の基準",
      "question": "一般の建物と危険物施設で、何を切り替える？",
      "kind": "適用する基準の分岐",
      "topicIds": [
        16,
        17,
        18
      ],
      "nodes": [
        {
          "id": "a",
          "label": "対象を確認",
          "hint": "適用法令を先に決める",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "一般の防火対象物",
          "hint": "用途・面積などが基準",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "危険物施設",
          "hint": "施設・危険物の条件",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "消火器具の基準",
          "hint": "能力・配置を検討",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "消火設備の区分",
          "hint": "第1種〜第5種",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "f",
          "label": "対象の基準で算定",
          "hint": "数値を混用しない",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "建物の基準"
        },
        {
          "source": "a",
          "target": "c",
          "label": "施設の基準"
        },
        {
          "source": "b",
          "target": "d",
          "label": "用途別に判断"
        },
        {
          "source": "c",
          "target": "e",
          "label": "消火困難性等"
        },
        {
          "source": "d",
          "target": "f",
          "label": "建物側の条件"
        },
        {
          "source": "e",
          "target": "f",
          "label": "施設側の条件"
        }
      ],
      "reading": [
        "危険物施設の**第1種〜第5種**は消火設備の区分です。消防設備士の第1類〜第7類とは別です。",
        "危険物施設では、**建築物**と**危険物**について必要な消火能力を検討します。"
      ],
      "pitfall": "一般の建物の面積基準を、そのまま危険物施設に流用しないこと。"
    }
  ]
}
```


## 第3章 機械に関する基礎的知識

```json
{
  "chapter": 3,
  "title": "機械に関する基礎的知識",
  "source": "教材解説\\教材_第3章_機械に関する基礎的知識.md",
  "topics": [
    {
      "id": 1,
      "name": "三要素と作用線",
      "lines": [
        "大きさ・向き・作用点",
        "剛体では作用線上を移せる"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 2,
      "name": "合成と分解",
      "lines": [
        "複数の力 → 合力にまとめる",
        "1つの力 → 方向別に分ける"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 3,
      "name": "つり合いと反作用",
      "lines": [
        "つり合い＝同じ物体の合力0",
        "剛体ではモーメントの和も0",
        "作用反作用＝別々の2物体"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 4,
      "name": "モーメント",
      "lines": [
        "M＝F×d／dは垂直な腕の長さ",
        "つり合い → 左右の回す力が等しい"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 5,
      "name": "仕事と仕事率",
      "lines": [
        "W＝Fs cosθ／移動方向が重要",
        "仕事率＝仕事÷時間"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 6,
      "name": "摩擦",
      "lines": [
        "最大静止摩擦力＝μs×V",
        "動き出した後は動摩擦力"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 7,
      "name": "荷重と応力",
      "lines": [
        "引張・圧縮・せん断・曲げ",
        "軸方向の平均応力＝荷重÷断面積"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 8,
      "name": "ひずみと弾性",
      "lines": [
        "ひずみ＝変形量÷元の長さ",
        "比例範囲ではフックの法則"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 9,
      "name": "限界と余裕",
      "lines": [
        "降伏 → 引張強さ → 破断",
        "安全率＝基準強さ÷許容応力"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 10,
      "name": "圧力の意味",
      "lines": [
        "p＝力÷面積／単位はPa",
        "同じ力なら面積が小さいほど高圧"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 11,
      "name": "水圧と深さ",
      "lines": [
        "静水圧p＝ρgh",
        "深いほど増す／容器形状と無関係"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 12,
      "name": "大気圧と単位",
      "lines": [
        "1hPa＝100Pa",
        "1気圧＝101,325Pa"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 13,
      "name": "温度一定",
      "lines": [
        "ボイルの法則 → pV一定",
        "体積を半分にすると圧力2倍"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 14,
      "name": "圧力一定",
      "lines": [
        "シャルルの法則 → V/T一定",
        "絶対温度Kに比例して体積が変化"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 15,
      "name": "3つの量をつなぐ",
      "lines": [
        "一定量の気体ではpV/T一定",
        "圧力は絶対圧、温度はKを使う"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 16,
      "name": "鋼の性質",
      "lines": [
        "炭素量で硬さ・粘り強さが変化",
        "合金鋼は成分で性質を補う"
      ],
      "references": [
        "Lesson 06"
      ]
    },
    {
      "id": 17,
      "name": "材料を整える",
      "lines": [
        "焼入れ・焼戻しなどの熱処理",
        "めっきなどで表面を保護する"
      ],
      "references": [
        "Lesson 06"
      ]
    },
    {
      "id": 18,
      "name": "計算の準備",
      "lines": [
        "cm→m／kN→Nなど単位を統一",
        "力N・仕事J・モーメントN·m"
      ],
      "references": [
        "はじめに"
      ]
    }
  ],
  "diagrams": [
    {
      "id": "force",
      "title": "力から何を求める？",
      "question": "力が回転・移動・変形にどう結び付く？",
      "kind": "量の使い分け",
      "topicIds": [
        1,
        2,
        3,
        4,
        5,
        6,
        18
      ],
      "nodes": [
        {
          "id": "a",
          "label": "力 F を整理",
          "hint": "向き・大きさ・作用点",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "回そうとする作用",
          "hint": "支点からの垂直距離 d",
          "row": 1,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "c",
          "label": "動かす作用",
          "hint": "力方向の移動距離 s",
          "row": 1,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "モーメント",
          "hint": "M = F × d",
          "row": 2,
          "col": "l",
          "kind": "result"
        },
        {
          "id": "e",
          "label": "仕事",
          "hint": "W = F × s",
          "row": 2,
          "col": "r",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "回転を考える"
        },
        {
          "source": "a",
          "target": "c",
          "label": "移動を考える"
        },
        {
          "source": "b",
          "target": "d",
          "label": "腕の長さを掛ける"
        },
        {
          "source": "c",
          "target": "e",
          "label": "同方向の場合"
        }
      ],
      "reading": [
        "モーメントの距離は、支点から**力の作用線までの垂直距離**です。棒の長さとは限りません。",
        "仕事は力と移動が同方向なら **F × s**。斜めなら力の移動方向成分を使い、仕事率は仕事を時間で割ります。"
      ],
      "pitfall": "モーメントは N·m、仕事は J。単位の組合せが同じでも、意味が違います。"
    },
    {
      "id": "materials",
      "title": "力と変形の関係",
      "question": "荷重が同じでも、応力や伸びが変わるのはなぜ？",
      "kind": "原因 → 物性との照合",
      "topicIds": [
        7,
        8,
        9,
        16,
        17
      ],
      "nodes": [
        {
          "id": "a",
          "label": "材料に荷重 F",
          "hint": "断面積 A・元の長さ L",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "内部の負担",
          "hint": "応力 σ = F / A",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "変形の割合",
          "hint": "ひずみ ε = ΔL / L",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "材料の性質と照合",
          "hint": "比例域では σ = Eε",
          "row": 2,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "限界と安全を判断",
          "hint": "許容応力・安全率",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "面積で割る"
        },
        {
          "source": "a",
          "target": "c",
          "label": "伸びを元長で割る"
        },
        {
          "source": "b",
          "target": "d",
          "label": "応力を見る"
        },
        {
          "source": "c",
          "target": "d",
          "label": "ひずみを見る"
        },
        {
          "source": "d",
          "target": "e",
          "label": "強さの基準と比較"
        }
      ],
      "reading": [
        "同じ荷重でも、**断面積が小さいほど応力は大きく**なります。伸びそのものと、伸びの割合であるひずみを区別します。",
        "材料や熱処理によって性質が変わります。比例関係を使える範囲と、**降伏・破断などの限界**を区別します。"
      ],
      "pitfall": "フックの法則を破断まで使わないこと。安全率で用いる基準の強さは問題の条件に従います。"
    },
    {
      "id": "gas",
      "title": "圧力と気体",
      "question": "気体の計算は、どの条件が一定かでどう変わる？",
      "kind": "条件による分岐",
      "topicIds": [
        10,
        11,
        12,
        13,
        14,
        15
      ],
      "nodes": [
        {
          "id": "a",
          "label": "一定量の気体",
          "hint": "絶対圧力 p・温度 T",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "温度が一定",
          "hint": "T が変わらない",
          "row": 1,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "c",
          "label": "圧力が一定",
          "hint": "p が変わらない",
          "row": 1,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "ボイルの法則",
          "hint": "pV = 一定",
          "row": 2,
          "col": "l",
          "kind": "result"
        },
        {
          "id": "e",
          "label": "シャルルの法則",
          "hint": "V / T = 一定",
          "row": 2,
          "col": "r",
          "kind": "result"
        },
        {
          "id": "f",
          "label": "共通する関係",
          "hint": "pV / T = 一定",
          "row": 3,
          "col": "c",
          "kind": "concept"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "温度を固定"
        },
        {
          "source": "a",
          "target": "c",
          "label": "圧力を固定"
        },
        {
          "source": "b",
          "target": "d",
          "label": "体積と圧力"
        },
        {
          "source": "c",
          "target": "e",
          "label": "体積と温度"
        },
        {
          "source": "d",
          "target": "f",
          "label": "一般化すると"
        },
        {
          "source": "e",
          "target": "f",
          "label": "一般化すると"
        }
      ],
      "reading": [
        "気体の状態式では、**絶対圧力**と **K（ケルビン）**を使います。ゲージ圧力や℃を直接代入しません。",
        "圧力の基本は **F / A**。静止した液体では、深さによる圧力の増分は **ρgh**で、気体の法則とは使う条件が違います。"
      ],
      "pitfall": "ボイルの法則は温度一定。気体の量が変わる場面に、同じ状態式をそのまま適用しないこと。"
    }
  ]
}
```


## 第4章 消火器の構造・機能・整備

```json
{
  "chapter": 4,
  "title": "消火器の構造・機能・整備",
  "source": "教材解説\\教材_第4章_消火器の構造・機能・整備.md",
  "topics": [
    {
      "id": 1,
      "name": "燃える条件",
      "lines": [
        "可燃物・酸素供給源・点火源",
        "連鎖反応が燃焼を継続させる"
      ],
      "references": [
        "はじめに"
      ]
    },
    {
      "id": 2,
      "name": "消すしくみ",
      "lines": [
        "除去・窒息・冷却・抑制",
        "燃焼条件のどれを断つか考える"
      ],
      "references": [
        "はじめに"
      ]
    },
    {
      "id": 3,
      "name": "分類の3軸",
      "lines": [
        "薬剤・加圧方式・運搬方式",
        "同じ薬剤でも方式が異なる"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 4,
      "name": "水・強化液",
      "lines": [
        "水系薬剤の冷却効果に着目",
        "棒状と霧状で適応性が異なる"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 5,
      "name": "化学泡・機械泡",
      "lines": [
        "化学泡＝薬剤同士の反応で発泡",
        "機械泡＝空気を取り込み発泡"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 6,
      "name": "ガス・粉末",
      "lines": [
        "二酸化炭素・ハロン・粉末",
        "薬剤の性状と消火効果を対応"
      ],
      "references": [
        "Lesson 04",
        "Lesson 05"
      ]
    },
    {
      "id": 7,
      "name": "蓄圧式",
      "lines": [
        "本体内に放射用の圧力を常時保持",
        "レバー操作で放射弁を開く"
      ],
      "references": [
        "Lesson 01",
        "Lesson 05"
      ]
    },
    {
      "id": 8,
      "name": "ガス加圧式",
      "lines": [
        "別容器のガスを本体へ導入",
        "粉上り防止用封板などを備える"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 9,
      "name": "反応式と配管",
      "lines": [
        "化学泡は反応で泡と圧力を発生",
        "サイホン管 → ホース → ノズル"
      ],
      "references": [
        "Lesson 03",
        "Lesson 05"
      ]
    },
    {
      "id": 10,
      "name": "指示圧力計",
      "lines": [
        "緑帯＝適正な使用圧力範囲",
        "ブルドン管の変形で針が動く"
      ],
      "references": [
        "Lesson 06"
      ]
    },
    {
      "id": 11,
      "name": "温度と蓄圧力",
      "lines": [
        "温度の変化で圧力も変わる",
        "使用温度範囲と計器を確認"
      ],
      "references": [
        "Lesson 06"
      ]
    },
    {
      "id": 12,
      "name": "誤操作を防ぐ",
      "lines": [
        "安全栓 → 不時の放射を防止",
        "使用済表示 → 操作の有無を確認"
      ],
      "references": [
        "Lesson 07"
      ]
    },
    {
      "id": 13,
      "name": "外観点検",
      "lines": [
        "腐食・変形・漏れを確認",
        "圧力・薬剤量・部品も照合"
      ],
      "references": [
        "Lesson 08"
      ]
    },
    {
      "id": 14,
      "name": "内部・機能点検",
      "lines": [
        "方式・経過年数で対象を判断",
        "抜取りの条件と全数確認を区別"
      ],
      "references": [
        "Lesson 09"
      ]
    },
    {
      "id": 15,
      "name": "放射と耐圧",
      "lines": [
        "放射能力 → 薬剤の放射を確認",
        "耐圧性能 → 水圧で容器を確認"
      ],
      "references": [
        "Lesson 09"
      ]
    },
    {
      "id": 16,
      "name": "蓄圧式",
      "lines": [
        "排圧してからキャップを開く",
        "ガスは圧力調整器で減圧して充てん"
      ],
      "references": [
        "Lesson 10"
      ]
    },
    {
      "id": 17,
      "name": "ガス加圧式",
      "lines": [
        "ガス容器を外す → 安全栓を外す",
        "粉末は吸湿を防ぎ乾燥清掃"
      ],
      "references": [
        "Lesson 11"
      ]
    },
    {
      "id": 18,
      "name": "化学泡",
      "lines": [
        "A剤とB剤を別々に扱う",
        "水洗い・木製てこ棒で整備"
      ],
      "references": [
        "Lesson 12"
      ]
    }
  ],
  "diagrams": [
    {
      "id": "extinguish",
      "title": "なぜ火が消える？",
      "question": "消火は、燃焼のどの条件に働きかける？",
      "kind": "条件 → 消火作用",
      "topicIds": [
        1,
        2,
        4,
        5,
        6
      ],
      "nodes": [
        {
          "id": "a",
          "label": "燃焼を続ける条件",
          "hint": "条件や反応を断つ",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "燃料・酸素",
          "hint": "供給に着目",
          "row": 1,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "c",
          "label": "熱・連鎖反応",
          "hint": "継続する働きに着目",
          "row": 1,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "除去・窒息",
          "hint": "燃料を除く\n酸素を断つ",
          "row": 2,
          "col": "l",
          "kind": "result"
        },
        {
          "id": "e",
          "label": "冷却・抑制",
          "hint": "熱を奪う\n反応を抑える",
          "row": 2,
          "col": "r",
          "kind": "result"
        },
        {
          "id": "f",
          "label": "薬剤の作用を理解",
          "hint": "適応火災と結び付ける",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "供給を調べる"
        },
        {
          "source": "a",
          "target": "c",
          "label": "継続条件を調べる"
        },
        {
          "source": "b",
          "target": "d",
          "label": "供給を断つ"
        },
        {
          "source": "c",
          "target": "e",
          "label": "熱・反応を抑える"
        },
        {
          "source": "d",
          "target": "f",
          "label": "主な作用を照合"
        },
        {
          "source": "e",
          "target": "f",
          "label": "主な作用を照合"
        }
      ],
      "reading": [
        "水系の**冷却**、泡による被覆やガスによる**窒息**、粉末などの**抑制**を、燃焼の条件と結び付けます。",
        "実際の薬剤には複数の作用があります。主な作用を押さえたうえで、適応する火災を確認します。"
      ],
      "pitfall": "薬剤と作用を、必ず一対一になるものとして暗記しないこと。"
    },
    {
      "id": "pressure",
      "title": "どこから圧力が来る？",
      "question": "蓄圧式とガス加圧式は、いつ圧力がかかる？",
      "kind": "二つの経路 → 放射",
      "topicIds": [
        3,
        7,
        8,
        9,
        12
      ],
      "nodes": [
        {
          "id": "a",
          "label": "圧力源を確認",
          "hint": "粉末消火器で比較",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "蓄圧式",
          "hint": "本体に圧力を蓄える",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "ガス加圧式",
          "hint": "別のガス容器に蓄える",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "弁を開く",
          "hint": "蓄えた圧力を利用",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "ガス容器を開く",
          "hint": "本体容器を加圧",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "f",
          "label": "薬剤を押し出す",
          "hint": "サイホン管から放射へ",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "平常時から加圧"
        },
        {
          "source": "a",
          "target": "c",
          "label": "作動時に加圧"
        },
        {
          "source": "b",
          "target": "d",
          "label": "操作すると"
        },
        {
          "source": "c",
          "target": "e",
          "label": "操作すると"
        },
        {
          "source": "d",
          "target": "f",
          "label": "本体内の圧力"
        },
        {
          "source": "e",
          "target": "f",
          "label": "本体内の圧力"
        }
      ],
      "reading": [
        "分類は**薬剤・加圧方式・運搬方式**という別々の軸です。「粉末」と「蓄圧式」は対立する分類ではありません。",
        "圧力が薬剤を押し出し、**サイホン管 → ホース → ノズル**へ進みます。ガスの通路と薬剤の通路を区別します。"
      ],
      "pitfall": "化学泡の反応による加圧を、別容器を持つガス加圧式と混同しないこと。"
    },
    {
      "id": "gauge",
      "title": "圧力計は何を示す？",
      "question": "指示圧力計が緑色範囲なら、薬剤量も分かる？",
      "kind": "表示 → 判断の限界",
      "topicIds": [
        10,
        11
      ],
      "nodes": [
        {
          "id": "a",
          "label": "周囲の温度が変化",
          "hint": "本体内の圧力に影響",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "圧力が変化",
          "hint": "指示圧力計に伝わる",
          "row": 1,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "針の位置を読む",
          "hint": "所定の使用圧力範囲か",
          "row": 2,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "圧力の状態を判断",
          "hint": "緑色範囲等を確認",
          "row": 3,
          "col": "l",
          "kind": "result"
        },
        {
          "id": "e",
          "label": "薬剤量は別に確認",
          "hint": "残量計ではない",
          "row": 3,
          "col": "r",
          "kind": "condition"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "温度の影響"
        },
        {
          "source": "b",
          "target": "c",
          "label": "計器が指示"
        },
        {
          "source": "c",
          "target": "d",
          "label": "分かること"
        },
        {
          "source": "c",
          "target": "e",
          "label": "これだけでは不明"
        }
      ],
      "reading": [
        "指示圧力計が示すのは**圧力の状態**です。温度によって指示も変わります。",
        "二酸化炭素消火器など、**指示圧力計を備えない器種**もあります。圧力計がないことだけで異常と判断しません。"
      ],
      "pitfall": "緑色範囲の表示を「薬剤が十分に残っている証拠」と扱わないこと。"
    },
    {
      "id": "maintenance",
      "title": "点検から整備へ",
      "question": "外観の異常や年数は、次の確認にどうつながる？",
      "kind": "確認 → 条件別の対応",
      "topicIds": [
        13,
        14,
        15,
        16,
        17,
        18
      ],
      "nodes": [
        {
          "id": "a",
          "label": "外観・表示を確認",
          "hint": "損傷・腐食・製造年等",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "必要な点検を判断",
          "hint": "器種・年数\n異常の有無",
          "row": 1,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "c",
          "label": "内部・機能を確認",
          "hint": "規定に従い判定",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "耐圧性能を確認",
          "hint": "対象・条件を別に確認",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "結果に応じて対応",
          "hint": "整備・交換など",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "状態と年数を照合"
        },
        {
          "source": "b",
          "target": "c",
          "label": "該当する点検"
        },
        {
          "source": "b",
          "target": "d",
          "label": "該当する耐圧点検"
        },
        {
          "source": "c",
          "target": "e",
          "label": "不具合を判断"
        },
        {
          "source": "d",
          "target": "e",
          "label": "耐圧の結果を判断"
        }
      ],
      "reading": [
        "**外観点検の結果**と器種・製造年などから、必要な内部・機能点検や耐圧性能点検を判断します。",
        "整備は**加圧方式によって安全上の前提が異なる**ため、該当レッスンで手順と条件を確認します。"
      ],
      "pitfall": "この図は作業手順書ではありません。放射の確認と、水圧による耐圧性能の確認は別の点検です。"
    }
  ]
}
```


## 第5章 消火器の規格

```json
{
  "chapter": 5,
  "title": "消火器の規格",
  "source": "教材解説\\教材_第5章_消火器の規格.md",
  "topics": [
    {
      "id": 1,
      "name": "2つの省令",
      "lines": [
        "消火器本体と消火薬剤の規格",
        "構造・性能・性状を定める"
      ],
      "references": [
        "はじめに"
      ]
    },
    {
      "id": 2,
      "name": "検定の流れ",
      "lines": [
        "型式承認 → 型式適合検定",
        "適合した製品に検定合格表示"
      ],
      "references": [
        "はじめに"
      ]
    },
    {
      "id": 3,
      "name": "型式の失効",
      "lines": [
        "規格変更と承認の効力を確認",
        "旧型式の経過措置も区別する"
      ],
      "references": [
        "はじめに"
      ]
    },
    {
      "id": 4,
      "name": "能力単位",
      "lines": [
        "A・Bは能力を数字で表示",
        "電気火災は適応の有無を表示"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 5,
      "name": "大型の要件",
      "lines": [
        "能力単位と薬剤充てん量",
        "両方の要件を満たすことが必要"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 6,
      "name": "放射と温度",
      "lines": [
        "時間・距離・放射量を確保",
        "使用温度範囲で正常に機能"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 7,
      "name": "動作数",
      "lines": [
        "運搬方式・化学泡かどうかで区分",
        "数に含めない準備動作に注意"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 8,
      "name": "分かりやすさ",
      "lines": [
        "操作手順を見やすく表示",
        "容易・確実に放射を開始する"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 9,
      "name": "使う場所",
      "lines": [
        "自動車用は薬剤と振動を考慮",
        "住宅用は構造・表示の特例を確認"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 10,
      "name": "製品と使用情報",
      "lines": [
        "薬剤・加圧方式・能力・製造情報",
        "使用方法・注意・期限を確認"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 11,
      "name": "適応火災",
      "lines": [
        "普通＝白／油＝黄／電気＝青",
        "背景色と炎・閃光の色を区別"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 12,
      "name": "本体の塗色",
      "lines": [
        "原則25%以上を赤色にする",
        "二酸化炭素は緑色も確認",
        "ハロン1301・1211は灰色も確認"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 13,
      "name": "容器と放射経路",
      "lines": [
        "キャップ・弁・ホース・ノズル",
        "ろ過網・液面表示の役割を確認"
      ],
      "references": [
        "Lesson 04"
      ]
    },
    {
      "id": 14,
      "name": "安全と圧力源",
      "lines": [
        "安全栓・安全弁・ガス容器",
        "作動と漏れ防止の条件を確認"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 15,
      "name": "計器と調整器",
      "lines": [
        "指示圧力計＝圧力の状態を表示",
        "圧力調整器＝使用する圧力へ減圧"
      ],
      "references": [
        "Lesson 05"
      ]
    },
    {
      "id": 16,
      "name": "共通の性状",
      "lines": [
        "有害性・腐食性・変質を抑える",
        "液体と粉末で確認項目が異なる"
      ],
      "references": [
        "Lesson 06"
      ]
    },
    {
      "id": 17,
      "name": "薬剤別の性質",
      "lines": [
        "強化液・泡・ハロゲン化物",
        "成分・希釈・性状を整理する"
      ],
      "references": [
        "Lesson 06"
      ]
    },
    {
      "id": 18,
      "name": "粉末と容器",
      "lines": [
        "種類と色・粒径・沈降を対応",
        "薬剤容器の材質と表示も確認"
      ],
      "references": [
        "Lesson 06"
      ]
    }
  ],
  "diagrams": [
    {
      "id": "approval",
      "title": "品質はどう確認する？",
      "question": "型式承認と型式適合検定は、何を確認する制度？",
      "kind": "基準 → 承認 → 検定",
      "topicIds": [
        1,
        2,
        3,
        16,
        17,
        18
      ],
      "nodes": [
        {
          "id": "a",
          "label": "技術上の規格",
          "hint": "本体・薬剤の基準",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "型式承認",
          "hint": "型式が規格に適合",
          "row": 1,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "承認された型式",
          "hint": "その型式に従い製造",
          "row": 2,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "型式適合検定",
          "hint": "製品が承認型式に適合",
          "row": 3,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "合格の表示",
          "hint": "合格品に付す",
          "row": 4,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "総務大臣が承認"
        },
        {
          "source": "b",
          "target": "c",
          "label": "承認型式で製造"
        },
        {
          "source": "c",
          "target": "d",
          "label": "検定機関が確認"
        },
        {
          "source": "d",
          "target": "e",
          "label": "検定に合格"
        }
      ],
      "reading": [
        "**型式承認**は型式と規格を、**型式適合検定**は製品と承認された型式を照合します。",
        "消火器本体と消火薬剤には、それぞれ規格があります。型式失効や経過措置は、設置後の点検とは別に確認します。"
      ],
      "pitfall": "型式承認を受けただけで、すべての製品が検定合格になったと考えないこと。"
    },
    {
      "id": "performance",
      "title": "能力と表示を読む",
      "question": "能力の数値、火災への適応、塗色は同じ意味？",
      "kind": "表示の意味を分ける",
      "topicIds": [
        4,
        5,
        6,
        9,
        10,
        11,
        12
      ],
      "nodes": [
        {
          "id": "a",
          "label": "消火器の表示",
          "hint": "何を表す表示か確認",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "能力の数値",
          "hint": "A・Bの能力単位",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "適応する火災",
          "hint": "普通・油・電気の表示",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "必要な能力と比較",
          "hint": "大型は充てん量も確認",
          "row": 2,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "e",
          "label": "対象の火災と照合",
          "hint": "Cは電気火災への適応",
          "row": 2,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "f",
          "label": "性能と用途を確認",
          "hint": "温度・放射性能も照合",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "どれだけの能力？"
        },
        {
          "source": "a",
          "target": "c",
          "label": "何の火災に？"
        },
        {
          "source": "b",
          "target": "d",
          "label": "数値で比較"
        },
        {
          "source": "c",
          "target": "e",
          "label": "適応を照合"
        },
        {
          "source": "d",
          "target": "f",
          "label": "能力の条件"
        },
        {
          "source": "e",
          "target": "f",
          "label": "用途の条件"
        }
      ],
      "reading": [
        "**A・Bの数値**は能力単位、**C**は電気火災への適応です。同じ意味の数値として扱いません。",
        "適応火災の図柄の地色と、**本体容器の塗色**は別の規定です。大型消火器は能力と薬剤量の両方を確認します。"
      ],
      "pitfall": "本体が赤いから、すべての火災に使えるわけではありません。"
    },
    {
      "id": "parts",
      "title": "安全に放射する構造",
      "question": "操作・部品・安全装置は、何のために規格がある？",
      "kind": "働き → 規格の目的",
      "topicIds": [
        7,
        8,
        13,
        14,
        15
      ],
      "nodes": [
        {
          "id": "a",
          "label": "安全・確実な使用",
          "hint": "操作から\n放射までを見る",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "意図した操作",
          "hint": "安全栓・操作装置",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "圧力を安全に扱う",
          "hint": "容器・弁・圧力源",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "確実に作動",
          "hint": "誤作動を防ぎ操作する",
          "row": 2,
          "col": "l",
          "kind": "result"
        },
        {
          "id": "e",
          "label": "圧力を保持・制御",
          "hint": "部品ごとの規格",
          "row": 2,
          "col": "r",
          "kind": "result"
        },
        {
          "id": "f",
          "label": "薬剤を正しく放射",
          "hint": "ホース・ノズル等",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "人の操作"
        },
        {
          "source": "a",
          "target": "c",
          "label": "内部の圧力"
        },
        {
          "source": "b",
          "target": "d",
          "label": "動作・表示の規格"
        },
        {
          "source": "c",
          "target": "e",
          "label": "強さ・安全の規格"
        },
        {
          "source": "d",
          "target": "f",
          "label": "操作が伝わる"
        },
        {
          "source": "e",
          "target": "f",
          "label": "圧力で押し出す"
        }
      ],
      "reading": [
        "部品名だけでなく、**何を防ぎ、何を確実にするか**を結び付けると、規格を理解しやすくなります。",
        "指示圧力計は**圧力を示す**部品、減圧調整器は**圧力を調整する**器具です。"
      ],
      "pitfall": "操作の動作数には、準備動作の扱いや器種の違いがあります。見た目の動きをすべて数えないこと。"
    }
  ]
}
```


## 第6章 実技試験（鑑別等）関連

```json
{
  "chapter": 6,
  "title": "実技試験（鑑別等）関連",
  "source": "教材解説\\教材_第6章_実技試験(鑑別等)関連.md",
  "topics": [
    {
      "id": 1,
      "name": "圧力計を見る",
      "lines": [
        "計器あり → 蓄圧式の手掛かり",
        "CO₂・ハロン1301は計器なし"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 2,
      "name": "ノズルを見る",
      "lines": [
        "細い霧状・先広がり・発泡型",
        "大きいホーンはCO₂の手掛かり"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 3,
      "name": "特徴を組み合せる",
      "lines": [
        "押し金具・レバー・塗色を確認",
        "車輪あり → 車載式と判断"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 4,
      "name": "水系・泡",
      "lines": [
        "強化液のノズルと機械泡を比較",
        "化学泡は独特のキャップを持つ"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 5,
      "name": "粉末",
      "lines": [
        "圧力計と内部のガス容器を確認",
        "蓄圧式とガス加圧式を区別"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 6,
      "name": "二酸化炭素",
      "lines": [
        "緑と赤の塗分け・大きなホーン",
        "ホーン握り → 凍傷を防ぐ"
      ],
      "references": [
        "Lesson 01"
      ]
    },
    {
      "id": 7,
      "name": "圧力源と配管",
      "lines": [
        "ガス容器 → 放射の圧力源",
        "サイホン管 → 薬剤を導く"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 8,
      "name": "詰まり・流入防止",
      "lines": [
        "ろ過網 → 異物による詰まり防止",
        "粉上り防止用封板 → 流入防止"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 9,
      "name": "圧力計の表示",
      "lines": [
        "緑帯＝使用圧力範囲",
        "SUS＝圧力検出部がステンレス鋼"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 10,
      "name": "固定・開閉",
      "lines": [
        "クランプ台 → 本体容器を固定",
        "キャップスパナ → キャップ開閉"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 11,
      "name": "清掃・観察",
      "lines": [
        "エアーガン → 清掃・通気確認",
        "反射鏡 → 容器内部を観察"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 12,
      "name": "圧力を扱う",
      "lines": [
        "耐圧試験機 → 水圧試験",
        "圧力調整器 → ガスを減圧"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 13,
      "name": "指示・標準圧力計",
      "lines": [
        "指示＝正常範囲かを見る",
        "標準＝指示圧力計の精度を確認"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 14,
      "name": "圧力の基準",
      "lines": [
        "絶対圧力＝真空を0とする",
        "ゲージ圧力＝大気圧を0とする"
      ],
      "references": [
        "Lesson 02"
      ]
    },
    {
      "id": 15,
      "name": "計算へつなぐ",
      "lines": [
        "与えられた量と単位を確認",
        "第2章の設置数・第3章の式へ"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 16,
      "name": "正式名称",
      "lines": [
        "薬剤・加圧方式まで具体的に",
        "見分けた根拠と名称を一致させる"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 17,
      "name": "位置と目的",
      "lines": [
        "どこに付くか → 何を防ぐか",
        "役割を一文で説明する"
      ],
      "references": [
        "Lesson 03"
      ]
    },
    {
      "id": 18,
      "name": "練習の順序",
      "lines": [
        "外観 → 名称 → 方式 → 用途",
        "記述・記号選択で理由まで確認する"
      ],
      "references": [
        "Lesson 03"
      ]
    }
  ],
  "diagrams": [
    {
      "id": "identify",
      "title": "外観からどう絞る？",
      "question": "一つの特徴だけで、消火器の種類を断定していない？",
      "kind": "手掛かりを照合",
      "topicIds": [
        1,
        2,
        3,
        4,
        5,
        6
      ],
      "nodes": [
        {
          "id": "a",
          "label": "図と表示を見る",
          "hint": "特徴を複数拾う",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "圧力源の手掛かり",
          "hint": "圧力計・ガス容器",
          "row": 1,
          "col": "l",
          "kind": "condition"
        },
        {
          "id": "c",
          "label": "薬剤の手掛かり",
          "hint": "ノズル・表示・塗色",
          "row": 1,
          "col": "r",
          "kind": "condition"
        },
        {
          "id": "d",
          "label": "加圧方式の候補",
          "hint": "蓄圧式・ガス加圧式等",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "薬剤の候補",
          "hint": "水系・泡\n粉末・ガスなど",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "f",
          "label": "候補を照合する",
          "hint": "例外や矛盾を確認",
          "row": 3,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "g",
          "label": "名称と根拠を回答",
          "hint": "構造・表示に基づく",
          "row": 4,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "圧力はどこから？"
        },
        {
          "source": "a",
          "target": "c",
          "label": "何を放射する？"
        },
        {
          "source": "b",
          "target": "d",
          "label": "方式を絞る"
        },
        {
          "source": "c",
          "target": "e",
          "label": "薬剤を絞る"
        },
        {
          "source": "d",
          "target": "f",
          "label": "方式の証拠"
        },
        {
          "source": "e",
          "target": "f",
          "label": "薬剤の証拠"
        },
        {
          "source": "f",
          "target": "g",
          "label": "整合したら回答"
        }
      ],
      "reading": [
        "**圧力計の有無**だけで器種を断定せず、ノズル・容器・表示などを組み合わせます。",
        "ホーン状ノズルなどの特徴から候補を絞り、**表示や構造との整合**を確認して正式名称を答えます。"
      ],
      "pitfall": "指示圧力計がないことは、ガス加圧式であることの十分な根拠にはなりません。"
    },
    {
      "id": "function",
      "title": "部品・工具を見分ける",
      "question": "名前が思い出せないとき、どこから考える？",
      "kind": "位置・形 → 役割",
      "topicIds": [
        7,
        8,
        9,
        10,
        11,
        12,
        13
      ],
      "nodes": [
        {
          "id": "a",
          "label": "位置と形を確認",
          "hint": "どこにある／何に使う",
          "row": 0,
          "col": "c",
          "kind": "concept"
        },
        {
          "id": "b",
          "label": "消火器の部品",
          "hint": "流路・圧力・安全",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "点検・整備の器具",
          "hint": "固定・開閉・測定等",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "役割を言葉にする",
          "hint": "通す・止める・示す",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "用途を言葉にする",
          "hint": "固定する・圧力を測る",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "f",
          "label": "名称と理由を対応",
          "hint": "設問に合う\n形で答える",
          "row": 3,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "組み込まれた部品"
        },
        {
          "source": "a",
          "target": "c",
          "label": "作業に使う器具"
        },
        {
          "source": "b",
          "target": "d",
          "label": "働きをたどる"
        },
        {
          "source": "c",
          "target": "e",
          "label": "作業と結び付ける"
        },
        {
          "source": "d",
          "target": "f",
          "label": "役割から名称へ"
        },
        {
          "source": "e",
          "target": "f",
          "label": "用途から名称へ"
        }
      ],
      "reading": [
        "サイホン管・ガス導入管などは、**何がどちらへ流れるか**をたどると区別できます。",
        "同じ「圧力」に関係していても、**示す・測る・調整する**という働きの違いで名称を整理します。"
      ],
      "pitfall": "道具の名称を答える問題と、その用途を答える問題では、必要な回答が違います。"
    },
    {
      "id": "answer",
      "title": "根拠を答案にする",
      "question": "知っている内容を、設問に合う答えにできる？",
      "kind": "設問 → 根拠 → 答案",
      "topicIds": [
        14,
        15,
        16,
        17,
        18
      ],
      "nodes": [
        {
          "id": "a",
          "label": "設問を確認",
          "hint": "名称・理由\n計算を区別",
          "row": 0,
          "col": "c",
          "kind": "condition"
        },
        {
          "id": "b",
          "label": "名称・理由の問題",
          "hint": "図の位置や構造が根拠",
          "row": 1,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "c",
          "label": "計算の問題",
          "hint": "条件・単位\n基準を整理",
          "row": 1,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "d",
          "label": "語句を選ぶ",
          "hint": "正式名称＋必要な要点",
          "row": 2,
          "col": "l",
          "kind": "concept"
        },
        {
          "id": "e",
          "label": "適切な式で計算",
          "hint": "絶対圧・Kなどに注意",
          "row": 2,
          "col": "r",
          "kind": "concept"
        },
        {
          "id": "f",
          "label": "指定に沿って回答",
          "hint": "名称・記号\n数値と単位",
          "row": 3,
          "col": "c",
          "kind": "result"
        },
        {
          "id": "g",
          "label": "根拠を照合・復習",
          "hint": "不足した要点を確認",
          "row": 4,
          "col": "c",
          "kind": "result"
        }
      ],
      "edges": [
        {
          "source": "a",
          "target": "b",
          "label": "図から説明"
        },
        {
          "source": "a",
          "target": "c",
          "label": "量を求める"
        },
        {
          "source": "b",
          "target": "d",
          "label": "何のための部品？"
        },
        {
          "source": "c",
          "target": "e",
          "label": "何が一定か？"
        },
        {
          "source": "d",
          "target": "f",
          "label": "要点を文章にする"
        },
        {
          "source": "e",
          "target": "f",
          "label": "単位まで確認"
        },
        {
          "source": "f",
          "target": "g",
          "label": "解答例と照合"
        }
      ],
      "reading": [
        "理由を問われたら、名称だけで終わらず**構造と働きの関係**まで答えます。",
        "計算は第2章の**能力・本数**、第3章の**力・圧力・気体**へ戻って、使う条件から確認します。"
      ],
      "pitfall": "キーワードを並べるだけでは理由が伝わらないことがあります。「何が、どう働くか」を一文にします。"
    }
  ]
}
```
