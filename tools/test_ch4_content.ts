import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch4.json', 'utf8'));
const body: string = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', ...Array.from({length: 12}, (_, i) => `l${i}`), 'review']);
const checks = lessons.flatMap((lesson, i) => {
  const blocks = parseMarkdown(lesson.body).filter(b => b.type === 'check');
  assert.equal(blocks.length, lesson.key === 'review' ? 25 : 0);
  if (i > 0 && i < 13) assert.ok(lesson.body.includes('### 具体例で考える'));
  for (const b of blocks) {
    assert.ok(b.answer?.trim());
    assert.ok(!b.text.includes('**答え：'));
    for (const n of b.answer!.match(/→ Lesson ([\d・]+)/)![1].split('・').map(Number)) {
      assert.ok(lessons.some(l => new RegExp('^Lesson\\s+0*' + n + '\\s').test(l.label)));
    }
  }
  return blocks;
});
assert.equal(checks.length, 25);
assert.equal((data.body.match(/^> \[!NOTE\] 解答・解説/gm) || []).length, 25);
assert.ok(!data.body.includes(':::'));
for (const unwanted of ['要原本確認', '```', '[[fig:ch4_f17|']) assert.ok(!body.includes(unwanted));

const source = fs.readFileSync('../教材解説/第4章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const entries = [...source.matchAll(/^## (ch4_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(entries.length, 18);
assert.equal(Object.keys(tables).filter(k => k.startsWith('ch4_')).length, 18);
for (const [, id, title, text] of entries) {
  const rows = text.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(c => c.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1);
}
// Independently transcribed from FDMA inspection procedure, appendix 1:
// water/strong-liquid/mechanical-foam pressurized & chemical-foam: all / >=10%;
// gas-pressurized powder & stored-pressure: sample / >=50% of sample.
assert.deepEqual(tables.ch4_t20.rows.slice(0, 4).map((r: string[]) => r.slice(1)), [
  ['**全数**', '**全数の10%以上**'], ['**全数**', '**全数の10%以上**'],
  ['**抜取り可能**', '**抜取り数の50%以上**'], ['**抜取り可能**', '**抜取り数の50%以上**'],
]);
assert.deepEqual(tables.ch4_t10.rows.map((r: string[]) => r[1]), ['**1.5以上**', '**0.9以上**', '**0.7以上**']);
assert.deepEqual(tables.ch4_t03.rows, [
  ['**28 kg以下**', '手さげ式・据置式・背負式'],
  ['**28 kg超35 kg以下**', '据置式・車載式・背負式'],
  ['**35 kg超**', '車載式'],
]);
for (const id of ['ch4_t04', 'ch4_t05']) {
  assert.deepEqual(tables[id].rows.map((row: string[]) => row[0]), ['薬剤', '作用', '適応火災']);
}
assert.deepEqual(tables.ch4_t06.rows.map((row: string[]) => row[0]), ['外筒のA剤', '内筒のB剤']);
assert.deepEqual(tables.ch4_t07.rows.map((row: string[]) => row[0]), ['本体・ホース', '発泡ノズル']);
assert.deepEqual(tables.ch4_t11.rows.map(([agent, , fires]: string[]) => [agent, fires]), [
  ['ABC', '**A・B・C**'], ['Na', 'B・C'], ['K', 'B・C'], ['KU', 'B・C'],
]);
assert.deepEqual(tables.ch4_t12.rows.map((row: string[]) => row[0]), ['圧力源', '指示圧力計']);
assert.deepEqual(tables.ch4_t22.rows[2], ['2以上5未満', '**−100g**', '**＋300g**']);
assert.ok(checks.find(c => c.title?.endsWith('　使用済表示装置の対象'))!.answer!.startsWith('**答え：乙・丙。**'));
assert.ok(checks.find(c => c.title?.endsWith('　指示圧力計が緑帯の外にあるとき'))!.answer!.startsWith('**答え：圧力計の作動は甲・乙の両方、薬剤量は甲。**'));
assert.ok(checks.find(c => c.title?.endsWith('　総質量の許容範囲'))!.answer!.startsWith(`**答え：${(6.2 - 0.1).toFixed(2)}〜${(6.2 + 0.3).toFixed(2)}kg。範囲外は甲。**`));
assert.ok(checks.find(c => c.title?.endsWith('　内容積から薬剤量の上限を逆算する'))!.answer!.startsWith(`**答え：最大${(10500 / 1000 / 1.5).toFixed(1)} kg。7,200 gは条件を満たさない。**`));
assert.ok(checks.find(c => c.title?.endsWith('　充てん比の計算'))!.answer!.startsWith(`**答え：${6 / 4}で`));
assert.ok(checks.find(c => c.title?.endsWith('　過充てんの判定'))!.answer!.includes(`6÷5＝${6 / 5}`));
assert.ok(checks.find(c => c.title?.endsWith('　放射試料の母数'))!.answer!.startsWith(`**答え：${Math.ceil(2 * .5)}本`));
assert.ok(checks.find(c => c.title?.endsWith('　全数確認する加圧式の放射数'))!.answer!.startsWith(`**答え：${Math.ceil(20 * .1)}本`));
for (const [i, t] of [0, -20, -30].entries()) {
  const p = (0.98 + 0.101325) * (t + 273.15) / 313.15 - 0.101325;
  assert.ok(tables.ch4_t14.rows[i + 1][1].includes(p.toFixed(3)));
}
const figures = (s: string) => [...s.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
assert.deepEqual(figures(data.body), figures(body));
assert.equal(figures(body).filter(id => id.startsWith('ch4_f')).length, 31);
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  const [intro, classification, liquids, foams, gases, powder] = parseLessons(version);
  assert.deepEqual(figures(intro.body), ['ch4_f01', 'ch4_f02', 'ch4_f28']);
  assert.match(intro.body, /A・B・Cすべての表示があれば、3種類に適応/);
  assert.deepEqual(figures(classification.body), ['ch4_f29', 'ch4_f30', 'ch4_f31', 'ch4_t03_01']);
  assert.deepEqual(figures(liquids.body), ['ch4_t04_01', 'ch4_f32', 'ch4_t05_01', 'ch4_f03', 'ch4_f33']);
  assert.match(liquids.body, /### 水消火器\n[\s\S]*### 強化液消火器\n/);
  assert.deepEqual(figures(foams.body), ['ch4_f04', 'ch4_t06_01', 'ch4_f05', 'ch4_t07_01', 'ch4_f06']);
  assert.match(foams.body, /### 化学泡消火器 ― 容器の中で泡を作る[\s\S]*### 機械泡消火器 ― 発泡ノズルで泡を作る/);
  assert.deepEqual(figures(gases.body), ['ch4_t08_01', 'ch4_f08', 'ch4_f09', 'ch4_f34', 'ch4_t10_01']);
  assert.deepEqual(figures(powder.body), ['ch4_f35', 'ch4_t11_01', 'ch4_t12_01', 'ch4_f11', 'ch4_f36', 'ch4_f12']);
}
const review = parseMarkdown(lessons.at(-1)!.body);
const pressureIndex = review.findIndex(b => b.type === 'check' && b.title?.endsWith('　指示圧力計が緑帯の外にあるとき'));
assert.ok(pressureIndex > 0);
assert.equal(review[pressureIndex - 1].type, 'fig');
assert.equal(review[pressureIndex - 1].text.split('\u0001')[0], 'ch4_f27');
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
const glossary = fs.readFileSync('content/glossary.json', 'utf8');
assert.ok(!glossary.includes('ch4_f17'));
console.log('PASS: chapter 4: 14 entries, 25 chapter-end checks, 18 canonical tables, 31 diagrams; agent classifications, filling ratio, pressure and inspection thresholds verified');
