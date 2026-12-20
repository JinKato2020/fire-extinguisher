import assert from 'node:assert/strict';
import fs from 'node:fs';
import { assessPart } from '../src/data/practical';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch6.json', 'utf8'));
const body: string = data.bodyV2 ?? data.body;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', 'l0', 'l1', 'l2']);
for (const lesson of lessons) assert.ok(parseMarkdown(lesson.body).every(b => b.type !== 'check'));
const bank = JSON.parse(fs.readFileSync('content/practice/ch6.json', 'utf8'));
// Include independently checked questions accessible through existing bookmarks.
for (const section of bank.sections) {
  for (const old of (section.retiredQuestions ?? []).filter((q: { formerExam?: number }) => !q.formerExam)) {
    section.questions.splice(old.formerNumber - 1, 0, old);
  }
}
type Migrated = { id: string; stem: string; explain?: string; figure?: {asset: string}; practical?: { image: string; imageAsset?: string; parts: { prompt: string; answers: string[]; explain: string }[] } };
const moved: Migrated[] = bank.sections.flatMap((s: { questions: Migrated[] }) => s.questions).filter((q: Migrated) => q.id.startsWith('drill-c6-review-'));
assert.equal(moved.length, 22);
const question = (key: string) => moved.find(q => q.id === 'drill-c6-review-' + key)!;
const answer = (key: string) => question(key).explain!;

for (const block of parseMarkdown(body)) assert.ok(!/\[![A-Z]+\]/.test(block.text), 'Callout markup leaked into visible text');
for (const unwanted of ['要原本確認', '市販テキスト', '満点を取れる', 'すべて連鎖的に落とします', 'ここでは断定しません']) assert.ok(!body.includes(unwanted));

const source = fs.readFileSync('../教材解説/第6章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const entries = [...source.matchAll(/^## (ch6_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(entries.length, 12);
assert.equal(Object.keys(tables).filter(k => k.startsWith('ch6_')).length, 12);
for (const [, id, title, text] of entries) {
  const rows = text.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(c => c.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1);
}

// Independent oracles for numerical exercises and the formerly incorrect boundaries.
assert.ok(answer('13').startsWith('答え：判定は1。'));
assert.ok(answer('06').startsWith(`答え：${(0.8 + 0.1).toFixed(2)}MPa。`));
assert.ok(answer('08').startsWith(`答え：${(12.4 - 7.2).toFixed(1)}kg。`));
assert.ok(answer('09').startsWith(`答え：${15 * 30}mm²以上。`));
assert.ok(answer('07').startsWith(`答え：${0.85 * 1000}kPa。`));
assert.ok(answer('10').startsWith(`答え：${12 / 8}L/kg。`));
assert.ok(answer('11').startsWith(`答え：${50 * 0.4}J。`));
assert.ok(answer('02').startsWith('答え：満たします。'));
assert.ok(answer('14').startsWith('答え：1は機械泡消火器。2は油の表面'));
assert.ok(answer('15').startsWith('答え：1は車載式。2は満たさない。3は第5種。'));
assert.ok(answer('15').includes('50kg以上'));
assert.ok(answer('15').includes('B-20以上'));
assert.ok(answer('16').startsWith('答え：1は一括して記録できない。2は質量を測定する。'));
assert.equal(tables.ch6_t11.rows.at(-1)[1], '**20kg以上**');
assert.ok(tables.ch6_t04.rows.some((r: string[]) => r[0] === '**ろ過網**' && r[1].includes('手動ポンプ式の水') && r[1].includes('ガラスびん')));
assert.ok(tables.ch6_t10.rows[4][2].includes('60%以上'));
assert.ok(tables.ch6_t01.rows[1][1].includes('二酸化炭素・ハロン1301'));
const figuresInOrder = ['3台の指示位置', '4種類の器具', '三つの火災現場', 'キャップ側壁', '放射経路の亀裂', '計量対象と放射部'];
const sets = figuresInOrder.map((asset,i) => {
  const q = question('fig-' + String(i + 1).padStart(2,'0'));
  assert.ok(q.practical?.image.includes(asset));
  assert.ok(q.stem.length > 20);
  return q.practical!.parts;
});
assert.deepEqual(sets.map(parts => parts.length), [3,3,3,3,3,5]);
assert.ok(sets[0][1].answers.join('').includes('Aは下限未満、Cは上限超過'));
assert.ok(sets[1][1].answers.includes('C、5.5kg'));
assert.ok(sets[3][0].answers.includes('B、減圧孔'));
const exercise = (section: number, number: number) => bank.sections[section - 1].questions[number - 1].practical;
assert.equal(assessPart(exercise(3, 50).parts[3], '１．５０ L/kg').earned, 1);
assert.equal(assessPart(exercise(3, 50).parts[3], '1.5 kg/L').earned, 0);
assert.equal(assessPart(exercise(2, 53).parts[0], '減圧孔、B').earned, 0);
assert.equal(assessPart(exercise(1, 8).parts[0], 'ホーン握り').earned, 1);
assert.equal(assessPart(exercise(1, 8).parts[0], '放射ホーン').earned, 0);
assert.equal(assessPart(exercise(3, 28).parts[0], 'A').earned, 1);
for (const marker of ['A','B','C']) assert.ok(exercise(3, 50).image.includes('>' + marker + '</text>'));
const figures = (s: string) => [...s.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
assert.deepEqual(figures(data.body), figures(body));
assert.ok(figures(lessons[1].body).includes('ch6_f27'));
assert.ok(figures(lessons[1].body).includes('ch6_f28'));
assert.ok(figures(lessons[2].body).includes('ch6_f33'));
assert.ok(figures(lessons[3].body).includes('ch6_f45'));
assert.ok(!figures(body).includes('ch6_f43'));
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
console.log('PASS: chapter 6: 6 migrated image exercises / 20 subquestions, 12 canonical tables, revised identification and scoring');
