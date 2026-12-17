import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';

const data = JSON.parse(fs.readFileSync('content/chapters/ch6.json', 'utf8'));
const body: string = data.bodyV2;
const lessons = parseLessons(body);
assert.deepEqual(lessons.map(l => l.key), ['intro', 'l0', 'l1', 'l2', 'review']);
const checks = lessons.flatMap((lesson, i) => {
  const blocks = parseMarkdown(lesson.body).filter(b => b.type === 'check');
  assert.equal(blocks.length, lesson.key === 'review' ? 22 : 0);
  if (i > 0 && i < 4) assert.ok(lesson.body.includes('### 具体例で考える'));
  for (const b of blocks) {
    assert.ok(b.answer?.trim());
    assert.ok(!b.text.includes('**答え：'));
    for (const n of b.answer!.match(/→ Lesson ([\d・]+)/)![1].split('・').map(Number)) {
      assert.ok(lessons.some(l => new RegExp('^Lesson\\s+0*' + n + '\\s').test(l.label)));
    }
  }
  return blocks;
});
assert.equal(checks.length, 22);
assert.equal((data.body.match(/^> \[!NOTE\] 解答・解説/gm) || []).length, 22);
assert.ok(!data.body.includes(':::'));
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
const answer = (topic: string) => checks.find(c => c.title?.endsWith('　' + topic))!.answer!;
assert.ok(answer('ホースの不良をどう記録するか').startsWith('**答え：判定は1。'));
assert.ok(answer('圧力の基準を換える').startsWith(`**答え：${(0.8 + 0.1).toFixed(2)}MPa。`));
assert.ok(answer('総質量から薬剤量を求める').startsWith(`**答え：${(12.4 - 7.2).toFixed(1)}kg。`));
assert.ok(answer('名称・対象・網目の計算').includes(`3は${8 * 3 / 4}mm以下。`));
assert.ok(answer('圧力・倍率・材質').includes('2は0.7〜0.98MPa'));
assert.ok(answer('工具・測定器・質量差').includes(`2は${(13.6 - 7.8).toFixed(1)}kg。`));
assert.ok(answer('網目の合計面積').startsWith(`**答え：${15 * 30}mm²以上。`));
assert.ok(answer('圧力の単位換算').startsWith(`**答え：${0.85 * 1000}kPa。`));
assert.ok(answer('充てん比').startsWith(`**答え：${12 / 8}L/kg。`));
assert.ok(answer('仕事の計算').startsWith(`**答え：${50 * 0.4}J。`));
assert.ok(answer('大型の境界').startsWith('**答え：満たします。'));
assert.ok(answer('泡ができる場所と薬剤表示').startsWith('**答え：1は機械泡消火器。2は油の表面'));
assert.ok(answer('車輪のある消火器を分類する').startsWith('**答え：1は車載式。2は満たさない。3は第5種。**'));
assert.ok(answer('車輪のある消火器を分類する').includes('50kg以上'));
assert.ok(answer('車輪のある消火器を分類する').includes('B-20以上'));
assert.ok(answer('計器のない消火器の点検記録').startsWith('**答え：1は一括して記録できない。2は質量を測定する。**'));
assert.equal(tables.ch6_t11.rows.at(-1)[1], '**20kg以上**');
assert.ok(tables.ch6_t04.rows.some((r: string[]) => r[0] === '**ろ過網**' && r[1].includes('手動ポンプ式の水') && r[1].includes('ガラスびん')));
assert.ok(tables.ch6_t10.rows[4][2].includes('60%以上'));
assert.ok(tables.ch6_t01.rows[1][1].includes('二酸化炭素・ハロン1301'));
const exercises = checks.filter(c => c.title?.startsWith('練習'));
assert.equal(exercises.length, 6);
const reviewBody = lessons.at(-1)!.body;
const exerciseStart = reviewBody.indexOf('### 練習01');
const exerciseEnd = reviewBody.indexOf('### 外観と部品から判断する');
assert.ok(exerciseStart >= 0 && exerciseEnd > exerciseStart);
const exercisesBody = reviewBody.slice(exerciseStart, exerciseEnd);
const sets = exercisesBody.trim().split(/(?=^### 練習\d+)/m);
assert.equal(sets.length, 6);
for (const [i, set] of sets.entries()) {
  const blocks = parseMarkdown(set);
  const fig = blocks.findIndex(b => b.type === 'fig' && b.text.startsWith('ch6_f' + (20 + i) + '\u0001'));
  const question = blocks.findIndex(b => b.type === 'check' && b.title?.startsWith('練習' + String(i + 1).padStart(2, '0')));
  assert.ok(fig >= 0 && question > fig, 'Each diagram precedes its matching exercise');
}
const prompts = exercisesBody.replace(/\n---\n[\s\S]*?^:::/gm, '');
for (const leak of ['ホーン握り','部品名と凍傷を防ぐ理由','ガス加圧式の内部','内部構造と封板','ろ過網の働きと寸法','指示圧力計の読み取り','薬剤名の表示は「二酸化炭素」']) {
  assert.ok(!prompts.includes(leak), leak);
}
assert.equal(exercises.reduce((n, c) => n + (c.text.match(/^\d+\. /gm) || []).length, 0), 19);
assert.ok(exercises.filter(c => c.text.includes('記号で')).length >= 2);
const figures = (s: string) => [...s.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]);
const studyFigures = (s: string) => figures(s).filter(id => /^ch6_f(?:2[6-9]|[34][0-9])$/.test(id));
assert.deepEqual(figures(data.body), figures(body));
assert.deepEqual(figures(body).filter(id => id.startsWith('ch6_f')).sort(), Array.from({ length: 46 }, (_, i) => `ch6_f${String(i + 1).padStart(2, '0')}`));
assert.deepEqual(lessons.map(l => studyFigures(l.body).length), [1, 5, 9, 6, 0]);
for (const lesson of lessons.slice(1, 4)) {
  for (const section of lesson.body.split(/(?=^### )/m).slice(1)) {
    assert.ok(studyFigures(section).length > 0, section.split('\n', 1)[0]);
  }
}
for (const id of figures(body)) assert.ok(fs.existsSync(`assets/figures/${id}.jpg`), id);
console.log('PASS: chapter 6: 46 illustrations, including 21 new diagrams placed in every lesson section; 6 image exercises / 19 subquestions, 12 canonical tables');
