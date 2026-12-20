import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch2.json', 'utf8'));
const body = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', 'l0', 'l1', 'l2', 'l3', 'l4']);
for (const lesson of lessons.slice(1)) assert.ok(/^#{3,4} 具体例　.+/m.test(lesson.body));
assert.ok(!data.body.includes(':::'));
for (const version of [data.body, body, data.bodyV3]) {
  assert.ok(!parseMarkdown(version).some(b => b.type === 'check'));
  assert.doesNotMatch(version, /^## 復習|章末の「復習」|^#### 問\d+/m);
  const entries = parseLessons(version);
  assert.match(entries[0].body, /消火器具には何が含まれるか[\s\S]*ch2_f10[\s\S]*木材[\s\S]*油面[\s\S]*ch2_t16_01/);
  assert.match(entries[5].body, /### 設置基準の早見表/);
  assert.match(entries[3].body, /350÷100＝3.5単位以上[\s\S]*1.75本 → 2本以上/);
  assert.match(version, /### 根拠法令・確認資料/);
}
assert.deepEqual([...data.body.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [...body.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]));
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  const lesson = parseLessons(version)[1].body;
  assert.deepEqual([...lesson.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [
    'ch2_t01_full', 'ch2_f11', 'ch2_f12', 'ch2_f13', 'ch2_f14',
  ]);
  assert.match(lesson, /地階・無窓階・3階以上の階/);
  assert.match(lesson, /その階の.*床面積が50m²以上/);
  const lesson2 = parseLessons(version)[3].body;
  assert.deepEqual([...lesson2.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [
    'ch2_t02_01', 'ch2_f15', 'ch2_t03_01', 'ch2_f04', 'ch2_t05_01', 'ch2_f17', 'ch2_t04_01', 'ch2_f16',
  ]);
  assert.match(lesson2, /劇場は50m²、病院は100m²/);
  assert.match(lesson2, /専用バケツはいずれも1個8L以上/);
}

const source = fs.readFileSync('../教材解説/第2章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const matches = [...source.matchAll(/^## (ch2_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(matches.length, 16);
assert.equal(Object.keys(tables).filter(key => key.startsWith('ch2_')).length, 16);
for (const [, id, title, text] of matches) {
  const rows = text.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(s => s.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1);
}

// Independent oracle: 消防法施行令 別表第二, e-Gov law ID 336CO0000000037.
// All 195 cells checked against the current law XML on 2026-11-06.
// Columns: 水(棒/霧), 強化液(棒/霧), 泡, CO2, ハロゲン, 粉末(りん酸/炭酸/その他), 水槽, 砂, ひる石.
const official = [
  '1111100100100', '0101011110000', '0000000011011',
  '1111100100111', '0000000011011', '1111111110111',
  '1111100100111', '0000000011011', '1111100000111',
  '0001111110011', '1111100000111', '1111100100111',
  '1111111110111', '0001111110011', '1111100100100',
];
assert.equal(tables.ch2_t09.headers.length, 14);
assert.deepEqual(tables.ch2_t01.headers, ['区分', '設置基準', '主な用途']);
assert.deepEqual(tables.ch2_t01.rows.map((row: string[]) => row.slice(0, 2)), [
  ['①', '**面積を問わない**'], ['②', '**150m²以上**'], ['③', '**300m²以上**'],
]);
assert.deepEqual(tables.ch2_t02.rows.map((row: string[]) => row.slice(1)), [
  ['面積を問わない', '**50m²**'], ['面積を問わない', '**100m²**'],
  ['延べ150m²以上', '**100m²**'], ['延べ300m²以上', '**200m²**'],
]);
assert.deepEqual(tables.ch2_t05.rows.map((row: string[]) => row[1]), ['**5分間**', '**10分間**', '**20分間**']);
assert.deepEqual(tables.ch2_t09.rows.map((row: string[]) => row.slice(1).map(cell => cell.replace(/\*\*/g, '') === '○' ? '1' : '0').join('')), official);
for (const match of body.matchAll(/^\[\[fig:([^|]+)/gm)) assert.ok(fs.existsSync(`assets/figures/${match[1]}.jpg`), match[1]);
assert.ok(!body.includes('要原本確認'));
assert.ok(!body.includes('書き起こし'));
const bank = JSON.parse(fs.readFileSync('content/practice/ch2.json', 'utf8'));
type Drill = { id: string; stem: string; answer: number; choices: string[]; whyWrong: string[]; figure?: { asset: string } };
type Section = { questions: Drill[]; retiredQuestions: Drill[] };
const sections: Section[] = bank.sections;
const active = sections.flatMap(s => s.questions);
const migrated = sections.flatMap(s => [...s.questions, ...s.retiredQuestions])
  .filter(q => q.id.startsWith('drill-lesson-review-c2-')).map(q => Number(q.id.slice(-2))).sort((a,b) => a-b);
assert.deepEqual(migrated, Array.from({length:16}, (_,i) => i+1));
for (const q of active) {
  assert.equal(q.choices.length, 4, q.id);
  assert.equal(q.whyWrong.length, 4, q.id);
  q.whyWrong.forEach((why, i) => assert.equal(Boolean(why.trim()), i !== q.answer, q.id));
}
const hydrant = active.find(q => q.id === 'drill-extra-f440a142aa35e7')!;
assert.match(hydrant.stem, /地上3階/);
assert.equal(hydrant.choices[hydrant.answer], '12単位');
assert.match(tables.ch2_t08.rows[1][1], /その他のもの/);
const reduction = active.find(q => q.id === 'drill-lesson-review-c2-16')!;
assert.equal(reduction.figure?.asset, 'ch2_f09');
assert.equal(reduction.choices[reduction.answer], '13単位・15単位');
const route = active.find(q => q.figure?.asset === 'ch2_f22')!;
assert.equal(route.choices[route.answer], '候補Qのみ');
console.log('PASS: chapter 2 lessons, migrated IDs, choices and feedback, route diagram, 16 canonical tables and 195 matrix cells');
