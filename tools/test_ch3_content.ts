import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch3.json', 'utf8'));
const body: string = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', 'l0', 'l1', 'l2', 'l3', 'l4', 'l5', 'review']);
const checks = lessons.flatMap((lesson, index) => {
  const list = parseMarkdown(lesson.body).filter(b => b.type === 'check');
  assert.equal(list.length, lesson.key === 'review' ? 23 : 0);
  if (index > 0 && index < 7) assert.ok(lesson.body.includes('### 具体例で考える'));
  for (const check of list) {
    assert.ok(check.answer?.trim());
    assert.ok(!check.text.includes('**答え：'));
    for (const number of check.answer!.match(/→ Lesson ([\d・]+)/)![1].split('・').map(Number)) {
      assert.ok(lessons.some(l => new RegExp('^Lesson\\s+0*' + number + '\\s').test(l.label)));
    }
  }
  return list;
});
assert.equal(checks.length, 23);
assert.ok(!data.body.includes(':::'));
assert.equal((data.body.match(/^> \[!NOTE\] 解答・解説/gm) || []).length, 23);
assert.ok(!body.includes('要原本確認'));
assert.ok(!body.includes('```'), 'Formulae must reflow as text, not fixed-width code');

// Independently recompute the examples that distinguish correct units/conditions.
const expected: [string, number, string][] = [
  ['質量から重さへ', 6 * 9.8, 'N'], ['単位換算と応力', 2000 / (0.5 * 100), 'MPa'],
  ['モーメント', 80 * (25 / 100), 'N·m'], ['動摩擦力と仕事', 0.2 * 150 * 4, 'J'],
  ['安全率', 300 / 5, 'MPa'], ['水深と圧力', 1000 * 9.8 * 0.2, 'Pa'],
  ['温度が変わる密閉気体', (0.8 + 0.1) * (57 + 273) / (27 + 273) - 0.1, 'MPa'],
];
const answer = (topic: string) => checks.find(c => c.title?.endsWith('　' + topic))!.answer!;
for (const [topic, value, unit] of expected) {
  assert.ok(answer(topic).startsWith(`**答え：${Number(value.toFixed(8))} ${unit}。**`), topic);
}
assert.ok(answer('直角な2力').includes('10 N'));
assert.ok(answer('静止摩擦力と最大値').includes('摩擦力は20 N'));
assert.ok(answer('フックの法則の条件').includes('比例限度内'));
assert.ok(answer('滑車の力と引く距離').startsWith(`**答え：3本分、${450 / 3} N、${(0.30 * 3).toFixed(2)} m。**`));
const thinBar = 7850 / (3.14 * 5 ** 2);
assert.ok(answer('直径の異なる丸棒の引張応力').startsWith(`**答え：直径10 mmは${thinBar} MPa、直径20 mmは${thinBar / 4} MPa。**`));
const review = parseMarkdown(lessons.at(-1)!.body);
const pulleyQuestion = review.findIndex(b => b.type === 'check' && b.title?.startsWith('問20　'));
assert.ok(pulleyQuestion > 0);
assert.equal(review[pulleyQuestion - 1].type, 'fig');
assert.equal(review[pulleyQuestion - 1].text.split('\u0001')[0], 'ch3_f36');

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
assert.equal(figures(body).filter(id => id.startsWith('ch3_f')).length, 36);
for (const version of [data.body, data.bodyV2, data.bodyV3]) {
  const versionLessons = parseLessons(version);
  const intro = versionLessons[0].body;
  assert.match(intro, /重力の大きさ（重さ）は \*\*m × g\*\*/);
  assert.deepEqual(figures(intro), ['ch3_f37', 'ch3_t01_01', 'ch3_t02_full', 'ch3_t08_01']);
  const materialLesson = versionLessons.find(lesson => lesson.key === 'l3')!;
  assert.deepEqual(figures(materialLesson.body), [
    'ch3_f38', 'ch3_f39', 'ch3_f23', 'ch3_f40', 'ch3_f41', 'ch3_f24', 'ch3_f25', 'ch3_t04_full', 'ch3_f42',
  ]);
  const pressureLesson = versionLessons.find(lesson => lesson.key === 'l4')!;
  assert.deepEqual(figures(pressureLesson.body).slice(-2), ['ch3_f43', 'ch3_f44']);
  const metalsLesson = versionLessons.find(lesson => lesson.key === 'l5')!;
  assert.deepEqual(figures(metalsLesson.body), [
    'ch3_f45', 'ch3_f46', 'ch3_t05_01', 'ch3_f33', 'ch3_f47', 'ch3_t10_01', 'ch3_f48',
    'ch3_t06_01', 'ch3_f49', 'ch3_f50', 'ch3_t07_01',
  ]);
}
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
console.log('PASS: chapter 3 has 8 entries, 23 chapter-end checks with verified calculations, 10 canonical tables, 36 diagrams, readable legacy fallback');
