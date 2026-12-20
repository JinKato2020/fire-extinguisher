import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch5.json', 'utf8'));
const body: string = data.bodyV2 ?? data.body;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', ...Array.from({ length: 6 }, (_, i) => `l${i}`)]);
for (const lesson of lessons) assert.ok(parseMarkdown(lesson.body).every(b => b.type !== 'check'));
const bank = JSON.parse(fs.readFileSync('content/practice/ch5.json', 'utf8'));
// Include independently checked questions accessible through existing bookmarks.
for (const section of bank.sections) {
  for (const old of (section.retiredQuestions ?? []).filter((q: { formerExam?: number }) => !q.formerExam)) {
    section.questions.splice(old.formerNumber - 1, 0, old);
  }
}
type Migrated = { id: string; stem: string; explain?: string; figure?: {asset: string}; practical?: { imageAsset: string; parts: { prompt: string; answers: string[]; explain: string }[] } };
const moved: Migrated[] = bank.sections.flatMap((s: { questions: Migrated[] }) => s.questions).filter((q: Migrated) => q.id.startsWith('drill-c5-review-'));
assert.equal(moved.length, 26);
// A lower bound may be exceeded. The feedback must not call a compliant value invalid.
const minimum = bank.sections[0].questions.find((q: Migrated) => q.id === 'drill-q-m1-25');
for (const label of ['2単位', '5単位']) {
  assert.match(minimum.whyWrong[minimum.choices.indexOf(label)], /規格に適合/);
}
const diagrams = bank.sections.flatMap((section: { questions: Migrated[] }) => section.questions)
  .filter((q: Migrated) => ['drill-c5-review-23', 'drill-c5-review-24'].includes(q.id));
assert.equal(diagrams.length, 2);
for (const q of diagrams) {
  assert.ok(q.figure.alt?.trim(), q.id);
  assert.doesNotMatch(q.figure.caption, /イはノズル|9\.8|0\.98/, q.id);
}
const question = (key: string) => moved.find(q => q.id === 'drill-c5-review-' + key)!;
const answer = (key: string) => question(key).explain!;

for (const unwanted of ['要原本確認', '市販テキスト', '㊿', '現行製品なし', '確実な得点源']) assert.ok(!body.includes(unwanted));

const source = fs.readFileSync('../教材解説/第5章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const entries = [...source.matchAll(/^## (ch5_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(entries.length, 23);
assert.equal(Object.keys(tables).filter(k => k.startsWith('ch5_')).length, 23);
for (const [, id, title, text] of entries) {
  const rows = text.split('\n').filter(l => l.startsWith('|')).map(l => l.split('|').slice(1, -1).map(c => c.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1);
}

// Independent numeric oracles from the regulation: avoid the former 1/4-turn error,
// mixing different pressure tests, and rounding B capability instead of flooring it.
assert.equal(question('23').figure?.asset, 'ch6_f09');
assert.equal(question('24').figure?.asset, 'ch5_f08');
assert.ok(answer('24').startsWith('答え：1はイ。2は据置式と背負式。3は0.3MPaを5分間。'));
assert.ok(answer('10').includes('乙と丙は省略できる'));
assert.ok(answer('25').includes('製造者名と型式番号は別の表示事項'));
assert.ok(answer('26').includes('動作数では放射時間の代わりにならない'));
assert.ok(answer('23').includes((9.8 * 0.1 * 2).toFixed(2) + 'MPa'));
assert.ok(answer('23').includes('30分以上'));
assert.ok(answer('01').startsWith(`答え：${2 * 3 + 1}。`));
assert.ok(answer('02').startsWith(`答え：${Math.floor((10 + 4 + 5) / 2)}。`));
assert.ok(answer('11').startsWith(`答え：${1 + 1 / 4}回転、${(1 + 1 / 4) * 360}°。`));
assert.ok(answer('12').startsWith(`答え：${8 * 3 / 4}mm以下、1,500mm²以上。`));
assert.ok(body.includes(`10×30＝**${10 * 30}mm²以上**`));
assert.ok(answer('17').startsWith(`答え：${12 * 5 / 3}MPaを2分間。`));
assert.ok(answer('18').startsWith(`答え：${6 * 5}L。`));
assert.ok(answer('08').startsWith(`答え：${1.5 * 2}cm。`));
assert.ok(answer('14').includes('破壊されてはいけない'));
assert.deepEqual(tables.ch5_t04.rows.map((row: string[]) => row[0]), [
  '放射時間（何秒）', '放射量（どれだけ）', '放射距離（どこまで）',
]);
assert.match(tables.ch5_t04.rows[1][1], /90%以上.*化学泡・住宅用.*85%以上.*交換式は収納容器に結合/);
assert.ok(!body.includes('[[fig:ch5_f12|'));
assert.deepEqual(tables.ch5_t23.rows.map((r: string[]) => r.slice(1).map(c => c.replace(/\*\*/g, ''))), [
  ['P×2.0', 'P×1.6', 'P×2.7'], ['P×1.6', 'P×1.3', 'P×2.1'],
  ['P×1.5', 'P×1.2', 'P×2.0'], ['P×1.2', 'P×1.0', 'P×1.6'],
  ['Q×2.0', 'Q×1.6', 'Q×3.0'], ['Q×1.6', 'Q×1.3', 'Q×2.4'],
]);
const figures = (s: string) => [...s.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
assert.deepEqual(figures(data.body), figures(body));
const topic = (lesson: number, prefix: string) => {
  const section = lessons[lesson].body.split(/^### /m).find(s => s.startsWith(prefix));
  assert.ok(section, prefix);
  return section;
};
assert.ok(figures(topic(4, '2. 口金')).includes('practical_cap'));
assert.ok(figures(topic(4, '3. 液面')).includes('ch4_f56'));
assert.match(topic(4, '3. 液面'), /30°/);
assert.ok(figures(topic(4, '4. 放射経路')).includes('ch5_f38'));
assert.ok(figures(topic(5, '2. 安全栓')).includes('ch4_f41'));
const gasContainer = topic(5, '3. 加圧用ガス容器');
assert.match(gasContainer, /具体例　100cm³と101cm³の違い/);
assert.match(gasContainer, /ch5_f05/);
assert.doesNotMatch(body, /^### 具体例で考える$/m);
assert.match(lessons[1].body, /住宅用・交換式を除く消火器.*能力単位が\*\*1以上/);
assert.match(lessons[1].body, /3\.6÷4×100＝\*\*90%/);
assert.match(lessons[2].body, /操作部の表示[\s\S]*操作部には.*消えないように/);
assert.match(lessons[3].body, /自動車用の追加表示.*型式番号.*合格証貼付欄/);
assert.match(lessons[3].body, /直径が2cmなら半径は1cm/);
assert.match(lessons[6].body, /6×5＝\*\*30L以上.*6×7＝\*\*42L以上/);
assert.match(lessons[4].body, /### 2\. 口金・パッキンとバルブ/);
assert.match(lessons[4].body, /### 3\. 液面表示と化学泡の内筒/);
assert.match(lessons[4].body, /栓をした開放式ノズル.*使用温度範囲で漏れず/);
assert.match(lessons[5].body, /指示圧力計付きの蓄圧式・バルブがないもの・手動ポンプ式の水消火器/);
assert.match(gasContainer, /内装形.*表示や塗料がはがれない/);
assert.match(gasContainer, /外装形.*外部の衝撃から保護/);
assert.match(lessons[5].body, /毎分15回の割合で1,000回/);
assert.match(lessons[6].body, /不溶解分は\*\*1質量％以下/);
assert.match(lessons[6].body, /相対湿度60%で48時間以上.*相対湿度80%でさらに48時間/);
assert.match(tables.ch5_t19.rows[2][2], /発泡前の水溶液の25%.*1分以上/);
assert.ok(!figures(body).includes('ch5_f31'));
assert.ok(figures(lessons[0].body).includes('ch1_f60'));
assert.deepEqual(figures(lessons[1].body).filter(id => !id.includes('_t')), [
  'ch5_f19',
]);
assert.match(lessons[2].body, /^### 2\. 手提げ式消火器の操作に関する規格$/m);
assert.deepEqual(figures(lessons[2].body), [
  'ch5_f15', 'ch5_t08_01', 'ch5_t09_01', 'ch5_t10_full', 'ch5_f14', 'ch5_t06_01', 'ch5_t07_01',
]);
const operations: string[][] = tables.ch5_t10.rows.map((row: string[]) => row.slice(1));
assert.deepEqual(tables.ch5_t10.rows.slice(5, 8).map((row: string[]) => row[0]), ['泡（規格）', '機械泡の代表例', '化学泡の代表例']);
assert.deepEqual(operations, [
  ['－', '－', '－', '－', '○'], ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'],
  ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'], ['○', '－', '○', '○', '－'],
  ['例', '', '', '', ''], ['', '', '例', '例', ''],
  ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'],
  ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'],
]);
assert.ok(lessons[1].body.indexOf('ch5_t02_01') < lessons[1].body.indexOf('### 3.'));
assert.match(lessons[2].body, /水・酸アルカリ・化学泡/);
assert.match(lessons[2].body, /棒状放射の強化液/);
assert.match(lessons[3].body, /学習用の整理/);
assert.match(lessons[3].body, /第1号から第19号/);
assert.deepEqual(figures(lessons[3].body), [
  'ch5_t14_01', 'ch5_f03', 'ch5_f04', 'ch5_t11_01', 'ch5_t12_01', 'ch5_t13_01',
]);
assert.deepEqual(tables.ch5_t13.rows.map((row: string[]) => row[1]), ['**赤25％**', '**緑50％**', '原則**ねずみ色50％**']);
assert.ok(bank.sections[1].questions.some((q: Migrated) => q.id === question('04').id));
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
console.log('PASS: chapter 5: 7 entries, 26 migrated drills, 23 canonical tables; lesson 4 fittings, filter location, and liquid level verified');
