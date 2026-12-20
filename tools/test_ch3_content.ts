import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch3.json', 'utf8'));
const body: string = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', 'l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'l6', 'l7']);
for (const lesson of lessons.slice(1)) assert.ok(/^### 具体例　.+/m.test(lesson.body));
assert.ok(!data.body.includes(':::'));
for (const version of [data.body, body, data.bodyV3]) {
  assert.ok(!parseMarkdown(version).some(b => b.type === 'check'));
  assert.doesNotMatch(version, /^## 復習|章末の「復習」|^#### 問\d+/m);
  assert.match(version, /### 迷ったときの公式早見表/);
  assert.match(version, /### 確認に使える資料/);
}
assert.ok(!body.includes('要原本確認'));
assert.ok(!body.includes('```'), 'Formulae must reflow as text, not fixed-width code');

const bank = JSON.parse(fs.readFileSync('content/practice/ch3.json', 'utf8'));
// Include independently checked questions accessible through existing bookmarks.
for (const section of bank.sections) {
  for (const old of (section.retiredQuestions ?? []).filter((q: { formerExam?: number }) => !q.formerExam)) {
    section.questions.splice(old.formerNumber - 1, 0, old);
  }
}
type MovedQuestion = { id: string; choices: string[]; answer: number; figure?: { asset: string } };
const migrated = (section: { questions: MovedQuestion[] }) => section.questions.filter(q => q.id.startsWith('drill-lesson-review-c3-'));
const migratedNumbers = (section: { questions: MovedQuestion[] }) => migrated(section).map(q => Number(q.id.slice(-2)));
assert.deepEqual(bank.sections.map(migratedNumbers), [[1, 2, 3], [7, 8, 9, 10, 20], [4, 5, 6], [18, 19], [16, 17], [11, 12, 13, 14, 21], [15, 22], [23]]);
const moved: MovedQuestion[] = bank.sections.flatMap(migrated);
const question = (number: number) => moved.find(q => q.id.endsWith('-' + String(number).padStart(2, '0')))!;
const answer = (number: number) => question(number).choices[question(number).answer];
// Independently recompute transferred calculation questions.
const expected: [number, number, string][] = [
  [1, 6 * 9.8, 'N'], [11, 2000 / (0.5 * 100), 'MPa'],
  [4, 80 * (25 / 100), 'N·m'], [10, 0.2 * 150 * 4, 'J'],
  [14, 300 / 5, 'MPa'], [17, 1000 * 9.8 * 0.2, 'Pa'],
  [19, (0.8 + 0.1) * (57 + 273) / (27 + 273) - 0.1, 'MPa'],
];
for (const [number, value, unit] of expected) assert.equal(answer(number).replaceAll(',', ''), `${Number(value.toFixed(8))} ${unit}`);
assert.equal(answer(2), '10 N');
assert.equal(answer(8), '20 N');
assert.equal(answer(13), '荷重4 kN・伸び0.2 mm');
assert.equal(question(13).figure?.asset, 'ch3_f53');
assert.equal(answer(20), `3本分／${450 / 3} N／${(0.30 * 3).toFixed(2)} m`);
assert.equal(question(20).figure?.asset, 'ch3_f36');
const thinBar = 7850 / (3.14 * 5 ** 2);
assert.equal(answer(21), `${thinBar} MPa／${thinBar / 4} MPa`);

// Keep the units, inverse calculations and figure keys aligned with the authored questions.
const at = (section: number, number: number) => bank.sections[section - 1].questions[number - 1];
const key = (section: number, number: number) => {
  const q = at(section, number);
  return q.choices[q.answer];
};
assert.deepEqual(bank.sections.map((s: { questions: unknown[] }) => s.questions.length), [20, 25, 31, 21, 9, 34, 13, 13]);
assert.equal(key(2, 6), (240 * (18 / 3.6) ** 2 / 2 / 1000) + ' kJ');
assert.equal(key(2, 15), Math.sqrt(2 * 900 / 18) + ' m/s');
assert.equal(key(3, 22), (60 * 0.21) + ' N·m');
assert.match(at(3, 25).stem, /鉛直下向き/);
assert.equal(key(3, 25), (20 * 0.2 / 0.5) + ' N');
assert.equal(key(4, 13), (0.5 * 4.2 * (36 - 20)) + ' kJ');
assert.equal(key(5, 4), (18 * 24 / 4) + ' N');
assert.equal(key(6, 11), (12000 / 48) + ' mm²');
assert.equal(key(6, 25), (18000 / 60 / 100).toFixed(1) + ' cm²');
for (const [section, number, figure] of [[1, 11, 52], [3, 22, 51], [6, 19, 54], [6, 32, 53]]) {
  const q = at(section, number);
  assert.equal(q.figure?.asset, 'ch3_f' + figure);
  assert.ok(q.figure.alt && fs.existsSync('assets/figures/' + q.figure.asset + '.jpg'));
}

const source = fs.readFileSync('../教材解説/第3章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const entries = [...source.matchAll(/^## (ch3_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(entries.length, 10);
assert.equal(Object.keys(tables).filter(key => key.startsWith('ch3_')).length, 10);
for (const chapter of [1, 2]) {
  const chapterSource = fs.readFileSync(`../教材解説/第${chapter}章_図表データ.md`, 'utf8');
  const canonicalIds = [...chapterSource.matchAll(/^## (ch\d+_t\d+)\|/gm)].map(m => m[1]);
  assert.deepEqual(Object.keys(tables).filter(id => id.startsWith(`ch${chapter}_`)).sort(), canonicalIds.sort());
}
for (const [, id, title, text] of entries) {
  const rows = text.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(s => s.trim().replaceAll('<br>', '\n')))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1);
}
const gasRows: string[][] = tables.ch3_t09.rows;
assert.deepEqual(gasRows.map(row => row[1]), Array(4).fill('p₁V₁/T₁＝p₂V₂/T₂'));
assert.deepEqual(gasRows.map(row => row[2].split('\n').at(-1)), [
  '**p₁V₁＝p₂V₂**', '**V₁/T₁＝V₂/T₂**', '**p₁/T₁＝p₂/T₂**', '**V₂＝V₁×(p₁/p₂)×(T₂/T₁)**',
]);
const figures = (text: string) => [...text.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
assert.deepEqual(figures(data.body), figures(body));
assert.equal(figures(body).filter(id => id.startsWith('ch3_f')).length, 35);
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  const versionLessons = parseLessons(version);
  const intro = versionLessons[0].body;
  assert.match(intro, /重力の大きさ（重さ）は \*\*m × g\*\*/);
  assert.deepEqual(figures(intro), ['ch3_f37', 'ch3_t01_01', 'ch3_t02_full', 'ch3_t08_01']);
  const materialLesson = versionLessons.find(lesson => lesson.key === 'l5')!;
  assert.deepEqual(figures(materialLesson.body), [
    'ch3_f38', 'ch3_f39', 'ch3_f23', 'ch3_f42', 'ch3_f40', 'ch3_f41', 'ch3_f24', 'ch3_f25', 'ch3_t04_full',
  ]);
  const pressureLesson = versionLessons.find(lesson => lesson.key === 'l3')!;
  assert.deepEqual(figures(pressureLesson.body), ['ch3_t09_01', 'ch3_f31', 'ch3_f44']);
  assert.deepEqual(figures(versionLessons[5].body), ['ch3_f43', 'ch3_f27', 'ch3_f28']);
  const metalsLesson = versionLessons[7];
  assert.deepEqual(figures(metalsLesson.body), [
    'ch3_f46', 'ch3_t05_01', 'ch3_f33', 'ch3_f47', 'ch3_f45', 'ch3_t10_01', 'ch3_t07_01',
  ]);
  assert.deepEqual(figures(versionLessons[8].body), ['ch3_f48',
    'ch3_t06_01', 'ch3_f49', 'ch3_f50', 'ch3_t11_01',
  ]);
}
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
console.log('PASS: chapter 3, 23 review questions moved into practice, verified calculations, 10 canonical tables and 35 lesson diagrams');
