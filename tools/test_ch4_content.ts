import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';
import { canReadLesson } from '../src/data/studyAccess';

const data = JSON.parse(fs.readFileSync('content/chapters/ch4.json', 'utf8'));
const body: string = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', ...Array.from({length: 11}, (_, i) => `l${i}`), 'review']);
for (const [i, lesson] of lessons.entries()) {
  assert.ok(parseMarkdown(lesson.body).every(block => block.type !== 'check'), lesson.key);
  if (i > 0 && i < 12) assert.ok(/^### 具体例　.+/m.test(lesson.body));
}
assert.doesNotMatch(data.body, /^> \[!NOTE\] 解答・解説/gm);
assert.ok(!data.body.includes(':::'));
for (const unwanted of ['要原本確認', '```', '[[fig:ch4_f17|']) assert.ok(!body.includes(unwanted));

const source = fs.readFileSync('../教材解説/第4章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const entries = [...source.matchAll(/^## (ch4_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(entries.length, 21);
assert.equal(Object.keys(tables).filter(k => k.startsWith('ch4_')).length, 21);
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
const practice = JSON.parse(fs.readFileSync('content/practice/ch4.json', 'utf8'));
// Include independently checked questions accessible through existing bookmarks.
for (const section of practice.sections) {
  for (const old of (section.retiredQuestions ?? []).filter((q: { formerExam?: number }) => !q.formerExam)) {
    section.questions.splice(old.formerNumber - 1, 0, old);
  }
}
const item = (section: number, number: number) => practice.sections[section - 1].questions[number - 1];
const keyed = (section: number, number: number) => {
  const q = item(section, number);
  return q.choices[q.answer];
};
assert.equal(keyed(1, 1), 'ガス加圧式');
assert.doesNotMatch(JSON.stringify(practice), /水消火器は蓄圧式のみ/);
assert.equal(keyed(8, 1), '乙だけ');
assert.match(item(8, 1).stem, /甲は2年11か月、乙はちょうど3年/);
assert.match(keyed(11, 6), /内圧/);
assert.match(keyed(11, 13), /総質量/);
assert.equal(keyed(11, 14), '許容差4 g、下限を1 g下回る');
assert.match(tables.ch4_t24.rows.at(-1)[1], /第8節/);
assert.ok(tables.ch4_t19.rows.some(([agent]: string[]) => agent === 'ハロン1211'));
for (const [s, n, asset] of [[2,13,58], [3,22,57], [6,14,59], [7,9,62], [8,28,60], [10,12,61]]) {
  const figure = item(s,n).figure;
  assert.equal(figure.asset, 'ch4_f' + asset);
  assert.ok(figure.alt && fs.existsSync('assets/figures/' + figure.asset + '.jpg'));
}
type ReviewQuestion = {id: string; choices: string[]; answer: number; figure?: {asset: string; caption: string}};
const expectedSections = [1, 5, 2, 3, 3, 5, 5, 4, 6, 6, 7, 7, 7, 7, 8, 8, 8, 8, 11, 10, 11, 9, 6, 10, 5];
const migrated = new Map<number, ReviewQuestion>();
for (const section of practice.sections) {
  for (const question of section.questions as ReviewQuestion[]) {
    const match = question.id.match(/^drill-lesson-review-c4-(\d+)$/);
    if (!match) continue;
    const number = Number(match[1]);
    assert.equal(section.id, 'c4-s' + String(expectedSections[number - 1]).padStart(2, '0'));
    assert.ok(!migrated.has(number));
    migrated.set(number, question);
  }
}
assert.equal(migrated.size, expectedSections.length);
const correct = (number: number) => {
  const question = migrated.get(number)!;
  return question.choices[question.answer];
};
assert.equal(correct(6), (6 / 4).toFixed(2) + ' L/kgで下限以上');
assert.equal(correct(7), (6 / 5).toFixed(2) + ' L/kgで、下限を下回る');
assert.equal(correct(11), '乙・丙');
assert.equal(correct(16), Math.ceil(2 * .5) + '本');
assert.equal(correct(17), '内部20本・放射' + Math.ceil(20 * .1) + '本');
assert.equal(correct(23), '圧力計は甲・乙、薬剤量は甲');
assert.equal(correct(24), (6.2 - 0.1).toFixed(2) + '〜' + (6.2 + 0.3).toFixed(2) + ' kg、甲のみ');
assert.equal(correct(25), '最大' + (10500 / 1000 / 1.5).toFixed(1) + ' kg、7,200 gは範囲外');
assert.equal(migrated.get(23)!.figure?.asset, 'ch4_f27');
assert.ok(fs.existsSync('assets/figures/ch4_f27.jpg'));
for (const [i, t] of [10, -10, -20].entries()) {
  const p = (0.900 + 0.101325) * (t + 273.15) / 303.15 - 0.101325;
  assert.ok(tables.ch4_t14.rows[i + 1][1].includes(p.toFixed(3)));
}
const figures = (s: string) => [...s.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
assert.deepEqual(figures(data.body), figures(body));
assert.equal(figures(body).filter(id => id.startsWith('ch4_f')).length, 49);
const authored = parseLessons(data.bodyV3);
assert.deepEqual(authored.map(l => l.key), lessons.map(l => l.key));
assert.deepEqual(authored.filter(l => canReadLesson(l, '4', false)).map(l => l.key), ['intro', 'l0', 'l1']);
assert.deepEqual([...figures(data.bodyV3)].sort(), [...figures(body)].sort());
const glossaryData = JSON.parse(fs.readFileSync('content/glossary.json', 'utf8'));
const chapterTerms = glossaryData.terms.filter((term: { chapter: string }) => term.chapter === '4');
assert.equal(chapterTerms.length, 33);
const seal = chapterTerms.find((term: { id: string }) => term.id === 'sado-fuban');
assert.equal(seal.lesson, 4);
for (const version of [data.body, body, data.bodyV3]) {
  const entries = new Map(parseLessons(version).map(l => [l.key, l.body]));
  assert.match(entries.get('intro')!, /A・B・Cすべての表示があれば、3種類に適応/);
  assert.deepEqual(figures(entries.get('intro')!), ['ch4_f28', 'ch4_f01', 'ch4_f02']);
  assert.deepEqual(figures(entries.get('l0')!), ['ch4_f29', 'ch4_f30', 'ch4_f31', 'ch4_t03_01']);
  assert.deepEqual(figures(entries.get('l1')!), ['ch4_f32', 'ch4_t04_01', 'ch4_f03', 'ch4_f33', 'ch4_t05_01']);
  assert.match(entries.get('l1')!, /### 水消火器\n[\s\S]*### 強化液消火器\n/);
  assert.deepEqual(figures(entries.get('l2')!), ['ch4_f05', 'ch4_f06', 'ch4_t07_01', 'ch4_f04', 'ch4_t06_01']);
  assert.match(entries.get('l2')!, /### 機械泡消火器[\s\S]*### 化学泡消火器/);
  assert.deepEqual(figures(entries.get('l4')!), ['ch4_f08', 'ch4_t08_01', 'ch4_f09', 'ch4_f34', 'ch4_t10_01']);
  assert.deepEqual(figures(entries.get('l3')!), ['ch4_f35', 'ch4_t11_01', 'ch4_f12', 'ch4_f36', 'ch4_f11', 'ch4_t12_01']);
  assert.deepEqual(figures(entries.get('l9')!), ['ch4_t22_01', 'ch4_f50', 'ch4_f19', 'ch4_f20', 'ch4_t24_01', 'ch4_f51', 'ch4_f21']);
  assert.match(entries.get('l9')!, /### 蓄圧ガスを充てんする[\s\S]*### 気密試験と復旧/);
  assert.deepEqual(figures(entries.get('l10')!), ['ch4_f52', 'ch4_f22', 'ch4_f53', 'ch4_f23', 'ch4_t25_01', 'ch4_f54', 'ch4_f24']);
  assert.deepEqual(figures(entries.get('l8')!), ['ch4_f55', 'ch4_f25', 'ch4_f56', 'ch4_t26_01', 'ch4_f26']);
  assert.match(entries.get('l8')!, /液面を確認した後に再組立て/);
  assert.deepEqual(figures(entries.get('l6')!), ['ch4_f42', 'ch4_t16_01', 'ch4_f40', 'ch4_f41', 'ch4_f43', 'ch4_f44', 'ch4_t17_01']);
  assert.deepEqual(figures(entries.get('review')!), ['ch4_t19_full']);
  for (const term of chapterTerms) assert.ok(entries.has('l' + (term.lesson - 1)), term.id);
  assert.match(entries.get('l' + (seal.lesson - 1))!, /作動封板[\s\S]+ガスは/);
}
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
const glossary = fs.readFileSync('content/glossary.json', 'utf8');
assert.ok(!glossary.includes('ch4_f17'));
console.log('PASS: chapter 4: 13 entries, 25 migrated practice questions, 21 canonical tables, 49 lesson diagrams; agent classifications, filling ratio, pressure and inspection thresholds verified');
