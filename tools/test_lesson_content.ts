import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

assert.equal(parseMarkdown('> [!IMPORTANT] Empty\n\nText').some(b => b.type === 'quote'), false);
assert.throws(() => parseMarkdown(':::check Q\nQuestion\n---\nAnswer'), /閉じ記号/);
assert.throws(() => parseMarkdown(':::check Q\nQuestion\n:::'), /解答/);
const check = parseMarkdown(':::check Q\r\nQuestion\r\n---\r\nAnswer\r\n:::')[0];
assert.equal(check.text, 'Question');
assert.equal(check.answer, 'Answer');
assert.deepEqual(parseMarkdown(':::steps Flow\n1. A\n2. B\n:::')[0].items, ['A', 'B']);

const data = JSON.parse(fs.readFileSync('content/chapters/ch1.json', 'utf8'));
const body = data.bodyV2;
assert.equal(typeof body, 'string');
assert.ok(!data.body.includes(':::'));
assert.doesNotMatch(data.body, /^#### 問|^> \[!NOTE\] 解答・解説/m);
// Both delivery orders are safe: old JS sees regular Markdown; new JS prefers bodyV2.
assert.deepEqual([...data.body.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [...body.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]));
const lessons = parseLessons(body);
assert.equal(lessons.length, 17); // Intro and 16 lessons.
assert.equal(lessons[0].key, 'intro');
assert.match(lessons[0].body, /「練習問題」タブで第1章/);
assert.match(lessons[16].body, /### 参照資料/);
for (let n = 1; n <= 16; n++) {
  assert.equal(lessons[n].key, 'l' + (n - 1));
  assert.equal(parseMarkdown(lessons[n].body).filter(b => b.type === 'check').length, 0);
  assert.ok(parseMarkdown(lessons[n].body).some(b => b.type === 'fig'), 'Missing illustration or table in lesson ' + n);
}
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  assert.deepEqual(parseLessons(version).map(l => l.key), lessons.map(l => l.key));
  assert.doesNotMatch(version, /^:::check |章末の復習|章末の「復習」/m);
  const [, definitions, uses] = parseLessons(version);
  const figureIds = [...definitions.body.matchAll(/^\[\[fig:([^|]+)/gm)].map(match => match[1]);
  assert.deepEqual(figureIds.slice(0, 3), ['ch1_f05', 'ch1_f06', 'ch1_t03_01']);
  assert.match(uses.body, /ゲームセンター[\s\S]*ダンスホール[\s\S]*スチームサウナ[\s\S]*ドライサウナ[\s\S]*ch1_f28/);
  const roles = definitions.body.split('### 関係者は誰か')[1].split('### 条文')[0];
  assert.match(roles, /図の三者[^\n]*\n\n\[\[fig:ch1_f24\|/);
  for (const role of ['所有者', '管理者', '占有者']) assert.ok(roles.includes(role));
  const topics = uses.body.split(/^### /m);
  assert.equal(topics.length, 4);
  assert.match(topics[1], /別表第一で用途を調べる[\s\S]*特定防火対象物[\s\S]*ch1_t05_full/);
  assert.match(topics[2], /地下街と準地下街[\s\S]*ch1_f29[\s\S]*その地下道[\s\S]*用途を含む/);
  assert.match(topics[3], /複数の用途[\s\S]*ch1_f07/);
  const lesson4 = parseMarkdown(parseLessons(version)[13].body);
  const positions: [string, RegExp, RegExp][] = [
    ['ch1_f24', /権原を有する者とは/, /所有や契約/],
    ['ch1_f08', /危険な行為・物件への命令/, /屋外の火災予防措置/],
    ['ch1_f25', /建物への改修・使用禁止等の命令/, /第5条の措置命令.*第5条の2/],
    ['ch1_f09', /立入検査の注意点/, /立入検査や質問は消防職員/],
  ];
  for (const [asset, heading, introduction] of positions) {
    const index = lesson4.findIndex(block => block.type === 'fig' && block.text.split('\u0001')[0] === asset);
    assert.ok(index > 1, asset);
    assert.match(lesson4[index - 2].text, heading);
    assert.match(lesson4[index - 1].text, introduction);
  }
}
// Generated card cells must be exactly the canonical table cells, with no missing rows.
const source = fs.readFileSync('../教材解説/第1章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const matches = [...source.matchAll(/^## (ch1_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(matches.length, 16);
assert.equal(Object.keys(tables).filter(key => key.startsWith('ch1_')).length, 16);
for (const [, id, title, text] of matches) {
  const rows = text.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(s => s.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1, 'Each complete table renders once');
}
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  const lesson8 = parseLessons(version)[7].body;
  assert.deepEqual([...lesson8.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f40', 'ch1_f41', 'ch1_f13', 'ch1_f39']);
  assert.match(lesson8, /300人以上.*10人以上.*30人以上/);
  const lesson9 = parseLessons(version)[6].body;
  assert.deepEqual([...lesson9.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [
    'ch1_t12_full', 'ch1_f42', 'ch1_f43', 'ch1_t13_01', 'ch1_f44', 'ch1_f45', 'ch1_f46',
  ]);
  assert.match(lesson9, /高さ31m超/);
  assert.match(lesson9, /指定数量未満/);
  const lesson10 = parseLessons(version)[9].body;
  assert.deepEqual([...lesson10.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [
    'ch1_f47', 'ch1_f48', 'ch1_t15_full', 'ch1_f49',
  ]);
  assert.match(lesson10, /性能基準に基づく代替.*消防長または消防署長/);
  assert.match(lesson10, /特殊消防用設備等.*総務大臣.*防火対象物ごと.*設備等設置維持計画/);
  const lesson11 = parseLessons(version)[10].body;
  assert.deepEqual([...lesson11.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f16', 'ch1_f17', 'ch1_f18', 'ch1_f50', 'ch1_f51']);
  assert.match(lesson11, /840㎡・520㎡・320㎡/);
  assert.match(lesson11, /準耐火構造.*防火構造/);
  assert.match(lesson11, /防火戸の付いた出入口も開口部/);
  assert.match(lesson11, /第8条第2号/);
  assert.match(parseLessons(version)[13].body, /設置命令違反.*1年以下の拘禁刑または100万円以下の罰金/);
  assert.match(parseLessons(version)[13].body, /維持命令違反.*30万円以下の罰金または拘留/);
  const lesson12 = parseLessons(version)[10].body;
  assert.deepEqual([...lesson12.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f16', 'ch1_f17', 'ch1_f18', 'ch1_f50', 'ch1_f51']);
  assert.match(lesson12, /事務所をホテルに変えると.*ホテルの基準を適用/);
  assert.match(lesson12, /1,000m²以上.*1\/2以上/);
  const lesson13 = parseLessons(version)[11].body;
  assert.deepEqual([...lesson13.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f53', 'ch1_f52']);
  assert.match(lesson13, /水バケツ.*乾燥砂/);
  assert.match(lesson13, /携帯用拡声器.*手動式サイレン/);
  assert.match(lesson13, /甲種消防設備士.*10日前.*消防長または消防署長/);
  const lesson14 = parseLessons(version)[12].body;
  assert.deepEqual([...lesson14.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f55', 'ch1_f54', 'ch1_f56']);
  assert.match(lesson14, /1,000㎡以上で.*消防長または消防署長の指定/);
  assert.match(lesson14, /消火器具は機器点検のみ/);
  assert.match(lesson14, /乙種第6類消防設備士.*第1種消防設備点検資格者/);
  const lesson15 = parseLessons(version)[14].body;
  assert.deepEqual([...lesson15.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f57', 'ch1_f58', 'ch1_f59', 'ch1_f60']);
  assert.match(lesson15, /二酸化炭素消火器の製品本体.*検定対象/);
  assert.match(lesson15, /型式試験を担当した.*型式適合検定/);
  assert.match(lesson15, /承認通知から2年以内.*引き続き2年以上/);
  assert.match(lesson15, /すでに受けた型式適合検定の合格の効力も失われます/);
  const lesson16 = parseLessons(version)[15].body;
  assert.deepEqual([...lesson16.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [
    'ch1_t23_full', 'ch1_f61', 'ch1_t24_01', 'ch1_f62', 'ch1_t28_01',
  ]);
  const lesson17 = parseLessons(version)[16].body;
  assert.deepEqual([...lesson17.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), ['ch1_f63', 'ch1_f64', 'ch1_f65']);
  assert.match(lesson17, /発見から.*10日以内.*再交付をした知事/);
  assert.match(lesson17, /2027年4月1日.*2029年3月31日/);
}
// The definition in Order 4-2-2 also governs both installation inspection and qualified inspection.
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  const lessons = parseLessons(version);
  for (const n of [11, 12]) {
    assert.match(lessons[n].body, /1階・2階/);
    assert.match(lessons[n].body, /避難上有効な開口部のない壁/);
  }
  assert.match(lessons[16].body, /転居だけで書換えは生じません/);
}
const practice = JSON.parse(fs.readFileSync('content/practice/ch1.json', 'utf8'));
const active = practice.sections.flatMap((section: { questions: object[] }) => section.questions);
const correct = (pattern: string) => {
  const question = active.find((q: { pattern: string }) => q.pattern === pattern);
  assert.ok(question, pattern);
  return question.choices[question.answer];
};
assert.match(correct('related-place'), /防火対象物または消防対象物/);
assert.match(correct('work-exclusion'), /第1類・配管部分は独占対象外/);
assert.ok(active.every((q: { stem: string }) => !q.stem.includes('①、②の順に判定')));
assert.equal(tables.ch1_t11, undefined);
assert.equal(tables.ch1_t14, undefined);
assert.equal(tables.ch1_t16, undefined);
assert.equal(tables.ch1_t17, undefined);
assert.equal(tables.ch1_t18, undefined);
assert.equal(tables.ch1_t19, undefined);
assert.equal(tables.ch1_t20, undefined);
assert.equal(tables.ch1_t21, undefined);
assert.equal(tables.ch1_t22, undefined);
assert.equal(tables.ch1_t25, undefined);
assert.equal(tables.ch1_t26, undefined);
assert.deepEqual(tables.ch1_t23.rows.map(([category, , exclusion]: string[]) => [category, exclusion.replace(/\*\*/g, '')]), [
  ['特類', '電源・水源・配管'], ['第1類', '電源・水源・配管'], ['第2類', '電源'], ['第3類', '電源'],
  ['第4類', '電源'], ['第5類', '部位の除外なし'], ['第6類', '部位の除外なし'], ['第7類', '部位の除外なし'],
]);
assert.deepEqual(tables.ch1_t24.headers, ['類別', '甲種', '乙種']);
assert.equal(tables.ch1_t24.rows[0][2], '該当なし');
assert.equal(tables.ch1_t24.rows[2][1], '該当なし');
assert.deepEqual(tables.ch1_t12.headers, ['類別', '性質', '代表例']);
assert.deepEqual(tables.ch1_t12.rows.map((row: string[]) => row.slice(0, 2)), [
  ['第1類', '酸化性固体'], ['第2類', '可燃性固体'], ['第3類', '自然発火性物質及び禁水性物質'],
  ['第4類', '引火性液体'], ['第5類', '自己反応性物質'], ['第6類', '酸化性液体'],
]);
assert.deepEqual(tables.ch1_t15.headers, ['区分', '主な例']);
assert.deepEqual(tables.ch1_t15.rows.map((row: string[]) => row[0].replace(/\*\*/g, '')), [
  '消火設備', '警報設備', '避難設備', '消防用水', '消火活動上必要な施設',
]);
const useRows = tables.ch1_t05.rows as string[][];
assert.equal(useRows.length, 35);
assert.equal(new Set(useRows.map(([item]) => item)).size, 35);
assert.deepEqual(useRows.slice(0, 2), [
  ['(1)イ', '劇場、映画館、演芸場又は観覧場', '特定'],
  ['(1)ロ', '公会堂又は集会場', '特定'],
]);
// Fire Service Act 17-2-5(2)(iv), Enforcement Order 34-4 and Appended Table 1.
const specificUse = /^(?:\([1-4]\)[イロハニ]?|\(6\)[イロハニ]|\([59]\)イ|\(16\)イ|\(16の[23]\))$/;
for (const [item, , classification] of useRows) {
  assert.equal(classification, specificUse.test(item) ? '特定' : '非特定', item);
}
assert.equal(useRows.filter(([, , classification]) => classification === '特定').length, 18);
assert.equal(tables.ch1_t27, undefined);
assert.ok(!body.includes('ch1_t27'));
assert.ok(useRows.every(([, description]) => !description.includes('細区分表')));
for (let n = 2; n <= 6; n++) {
  const other = JSON.parse(fs.readFileSync(`content/chapters/ch${n}.json`, 'utf8')).body;
  assert.equal(parseLessons(other).filter(l => /^l\d+$/.test(l.key)).length, (other.match(/^## Lesson /gm) || []).length);
}
console.log('PASS: 17 entries without a chapter-end review, 16 canonical tables, and verified illustration order and classifications');
