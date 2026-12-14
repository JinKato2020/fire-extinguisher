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
assert.equal((data.body.match(/^#### 問/gm) || []).length, 15);
assert.equal((data.body.match(/^> \[!NOTE\] 解答・解説/gm) || []).length, 15);
// Both delivery orders are safe: old JS sees regular Markdown; new JS prefers bodyV2.
assert.deepEqual([...data.body.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]), [...body.matchAll(/^\[\[fig:([^|]+)/gm)].map(m => m[1]));
const lessons = parseLessons(body);
assert.equal(lessons.length, 19); // Intro, 17 lessons, separately reachable review.
assert.equal(lessons[0].key, 'intro');
assert.equal(lessons.at(-1)?.key, 'review');
for (let n = 1; n <= 17; n++) {
  assert.equal(lessons[n].key, 'l' + (n - 1));
  assert.equal(parseMarkdown(lessons[n].body).filter(b => b.type === 'check').length, 0);
  assert.ok(lessons[n].body.includes('### 具体例で考える'));
}
const review = parseMarkdown(lessons.at(-1)!.body);
assert.equal(review.filter(b => b.type === 'check').length, 15);
for (const block of parseMarkdown(body).filter(b => b.type === 'check')) {
  assert.ok(block.answer?.trim());
  assert.ok(!block.text.includes('**答え：'), 'Answers must not leak into the question');
}
for (const block of review.filter(b => b.type === 'check')) {
  const refs = block.answer!.match(/→ Lesson ([\d・]+)/)![1].split('・').map(Number);
  for (const ref of refs) assert.ok(lessons.some(l => new RegExp('^Lesson\\s+0*' + ref + '\\s').test(l.label)));
}

// Generated card cells must be exactly the canonical table cells, with no missing rows.
const source = fs.readFileSync('../教材解説/第1章_図表データ.md', 'utf8').replace(/\r\n/g, '\n');
const tables = JSON.parse(fs.readFileSync('content/lesson-tables.json', 'utf8'));
const matches = [...source.matchAll(/^## (ch1_t\d+)\|([^\n]+)\n\n(.*?)(?=^## |$(?![\s\S]))/gms)];
assert.equal(matches.length, 27);
assert.equal(Object.keys(tables).filter(key => key.startsWith('ch1_')).length, 27);
for (const [, id, title, text] of matches) {
  const rows = text.split('\n').filter(line => line.startsWith('|')).map(line => line.split('|').slice(1, -1).map(s => s.trim()))
    .filter(row => !row.every(cell => /^:?-+:?$/.test(cell)));
  assert.equal(tables[id].title, title);
  assert.deepEqual(tables[id].headers, rows[0]);
  assert.deepEqual(tables[id].rows, rows.slice(1));
  assert.equal([...body.matchAll(new RegExp('^\\[\\[fig:' + id + '_(?:full|\\d+)\\|', 'gm'))].length, 1, 'Each complete table renders once');
}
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
const detailedUses = tables.ch1_t27.rows as string[][];
assert.deepEqual(detailedUses.map(([item]) => item), [
  '(6)イ(1)', '(6)イ(2)', '(6)イ(3)', '(6)イ(4)',
  '(6)ロ(1)', '(6)ロ(2)', '(6)ロ(3)', '(6)ロ(4)', '(6)ロ(5)',
  '(6)ハ(1)', '(6)ハ(2)', '(6)ハ(3)', '(6)ハ(4)', '(6)ハ(5)',
]);
assert.ok(detailedUses.every(([, description, classification]) => description && classification === '特定'));
assert.match(detailedUses[1][1], /四人以上の患者を入院させるための施設/);
assert.match(detailedUses.at(-1)![1], /就労選択支援/);
for (let n = 2; n <= 6; n++) {
  const other = JSON.parse(fs.readFileSync(`content/chapters/ch${n}.json`, 'utf8')).body;
  assert.equal(parseLessons(other).filter(l => /^l\d+$/.test(l.key)).length, (other.match(/^## Lesson /gm) || []).length);
}
console.log('PASS: 19 entries, 15 chapter-end checks, 27 canonical tables, all 35 use classifications and 14 detailed clauses');
