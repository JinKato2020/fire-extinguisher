import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch5.json', 'utf8'));
const body: string = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', ...Array.from({ length: 6 }, (_, i) => `l${i}`), 'review']);
const checks = lessons.flatMap((lesson, i) => {
  const blocks = parseMarkdown(lesson.body).filter(b => b.type === 'check');
  assert.equal(blocks.length, lesson.key === 'review' ? 26 : 0);
  if (i > 0 && i < 7) assert.ok(lesson.body.includes('### 具体例で考える'));
  for (const b of blocks) {
    assert.ok(b.answer?.trim());
    assert.ok(!b.text.includes('**答え：'));
    for (const n of b.answer!.match(/→ Lesson ([\d・]+)/)![1].split('・').map(Number)) {
      assert.ok(lessons.some(l => new RegExp('^Lesson\\s+0*' + n + '\\s').test(l.label)));
    }
  }
  return blocks;
});
assert.equal(checks.length, 26);
assert.equal((data.body.match(/^> \[!NOTE\] 解答・解説/gm) || []).length, 26);
assert.ok(!data.body.includes(':::'));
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
const answer = (topic: string) => checks.find(c => c.title?.endsWith('　' + topic))!.answer!;
const review = parseMarkdown(lessons[lessons.length - 1].body);
const gaugeQuestion = review.findIndex(b => b.type === 'check' && b.title?.startsWith('問23　'));
assert.ok(gaugeQuestion > 0);
assert.equal(review[gaugeQuestion - 1].type, 'fig');
assert.equal(review[gaugeQuestion - 1].text.split('\u0001')[0], 'ch6_f09');
const nozzleQuestion = review.findIndex(b => b.type === 'check' && b.title?.startsWith('問24　'));
assert.ok(nozzleQuestion > 0);
assert.equal(review[nozzleQuestion - 1].type, 'fig');
assert.equal(review[nozzleQuestion - 1].text.split('\u0001')[0], 'ch5_f08');
assert.ok(answer('操作部の位置と運搬方式').startsWith('**答え：1はイ。2は据置式と背負式。3は0.3MPaを5分間。**'));
assert.ok(answer('ホース省略の境界').includes('乙と丙は省略できる'));
assert.ok(answer('銘板に必要な製造情報').includes('製造者名と型式番号は別の表示事項'));
assert.ok(answer('銘板の表示案を点検する').includes('動作数では放射時間の代わりにならない'));
assert.ok(answer('圧力計の試験記録を照合する').includes((9.8 * 0.1 * 2).toFixed(2) + 'MPa'));
assert.ok(answer('圧力計の試験記録を照合する').includes('30分以上'));
assert.ok(answer('A火災の能力単位').startsWith(`**答え：${2 * 3 + 1}。`));
assert.ok(answer('B火災の端数処理').startsWith(`**答え：${Math.floor((8 + 3 + 2 + 2) / 2)}。`));
assert.ok(answer('バルブを全開にする角度').startsWith(`**答え：${1 + 1 / 4}回転、${(1 + 1 / 4) * 360}°。`));
assert.ok(answer('ろ過網の計算').startsWith(`**答え：${8 * 3 / 4}mm以下、1,500mm²以上。`));
assert.ok(body.includes(`10×30＝**${10 * 30}mm²以上**`));
assert.ok(answer('小型窒素容器の試験').startsWith(`**答え：${12 * 5 / 3}MPaを2分間。`));
assert.ok(answer('泡の量').startsWith(`**答え：${6 * 5}L。`));
assert.ok(answer('半径と直径').startsWith(`**答え：${1.5 * 2}cm。`));
assert.ok(answer('100cm³ちょうどの封板').includes('破壊されてはいけない'));
const residentialRate = tables.ch5_t04.rows.find((row: string[]) => row[0] === '住宅用の読替え')[1];
assert.ok(residentialRate.includes('交換式を除く住宅用') && residentialRate.includes('85%以上'));
assert.deepEqual(tables.ch5_t23.rows.map((r: string[]) => r.slice(1).map(c => c.replace(/\*\*/g, ''))), [
  ['P×2.0', 'P×1.6', 'P×2.7'], ['P×1.6', 'P×1.3', 'P×2.1'],
  ['P×1.5', 'P×1.2', 'P×2.0'], ['P×1.2', 'P×1.0', 'P×1.6'],
  ['Q×2.0', 'Q×1.6', 'Q×3.0'], ['Q×1.6', 'Q×1.3', 'Q×2.4'],
]);
const figures = (s: string) => [...s.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
assert.deepEqual(figures(data.body), figures(body));
// Each numbered topic in lessons 4–6 has a single illustration alongside any data tables.
const topicalFigures = [[20, 21, 22, 23, 24], [25, 26, 27, 28, 29, 30, 31], [32, 33, 34, 35, 36, 37]];
for (const [index, expected] of topicalFigures.entries()) {
  const topics = lessons[index + 4].body.split(/^### /m).filter(section => /^\d+\. /.test(section));
  assert.deepEqual(topics.map(section => figures(section).filter(id => !id.includes('_t'))),
    expected.map(id => ['ch5_f' + id]));
}
assert.equal(figures(body).filter(id => id.startsWith('ch5_f')).length, 32);
assert.ok(figures(lessons[0].body).includes('ch1_f60'));
assert.deepEqual(figures(lessons[1].body).filter(id => !id.includes('_t')), [
  'ch5_f09', 'ch5_f19', 'ch5_f11', 'ch5_f12', 'ch4_f37', 'ch5_f13',
]);
assert.match(lessons[2].body, /^### 2\. 手提げ式消火器の操作に関する規格$/m);
assert.deepEqual(figures(lessons[2].body), [
  'ch5_f15', 'ch5_t08_01', 'ch5_t09_01', 'ch5_t10_full', 'ch5_f14', 'ch4_f31', 'ch5_t06_01', 'ch5_t07_01',
]);
const operations: string[][] = tables.ch5_t10.rows.map((row: string[]) => row.slice(1));
assert.deepEqual(tables.ch5_t10.rows.slice(5, 7).map((row: string[]) => row[0]), ['機械泡', '化学泡']);
assert.deepEqual(operations, [
  ['－', '－', '－', '－', '○'], ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'],
  ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'], ['○', '－', '－', '－', '－'],
  ['－', '－', '○', '○', '－'],
  ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'],
  ['○', '－', '－', '－', '－'], ['○', '○', '－', '－', '－'],
]);
assert.ok(lessons[1].body.indexOf('ch5_t02_01') < lessons[1].body.indexOf('### 2.'));
assert.match(lessons[2].body, /水・酸アルカリ・化学泡/);
assert.match(lessons[2].body, /棒状放射の強化液/);
assert.match(lessons[3].body, /学習用の整理/);
assert.match(lessons[3].body, /第1号から第19号/);
assert.deepEqual(figures(lessons[3].body), [
  'ch5_f03', 'ch5_f04', 'ch5_t11_01', 'ch5_t12_01', 'ch5_f17', 'ch5_t13_01', 'ch5_f18', 'ch5_t14_01',
]);
assert.deepEqual(tables.ch5_t13.rows.map((row: string[]) => row[1]), ['**赤25％**', '**緑50％**', '原則**ねずみ色50％**']);
assert.ok(answer('28kgと35kgの境界').endsWith('→ Lesson 02'));
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
console.log('PASS: chapter 5: 8 entries, 26 chapter-end checks, 23 canonical tables, 18 illustrated topics in lessons 4–6; pressure, nozzle and label checks verified');
