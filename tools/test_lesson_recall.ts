import assert from 'node:assert/strict';
import fs from 'node:fs';
import { parseMarkdown } from '../src/ui/markdown';
import { parseLessons } from '../src/ui/lessons';
import { chooseRecall, recallCandidates, recallInField, readingSections, unmask } from '../src/ui/recall';
import { canReadLesson } from '../src/data/studyAccess';

const sample = '先に**{{圧力::key}}**、次に{{10秒以上::num}}。{{以上::trap}}';
assert.equal(unmask(sample), '先に**圧力**、次に10秒以上。以上');
assert.deepEqual(recallInField(sample, 'b1').map(b => b.start), [4, 20, 35]);
const mixed = parseMarkdown('### {{見出し::key}}\n\n> - **{{用語::key}}**\n\n1. {{30::num}}\n\n{{用語::key}}と{{条件::trap}}');
const pool = recallCandidates(mixed);
assert.deepEqual(pool.map(b => b.answer), ['用語', '30', '条件']);
assert.equal(pool[0].id, 'b1:q0:3');
assert.equal(pool[1].id, 'b2:0');
assert.deepEqual(chooseRecall(pool, 0).map(b => b.answer), ['用語', '30', '条件']);
const many = Array.from({length: 30}, (_, i) => ({id: String(i), field: 'f' + Math.floor(i / 3), answer: String(i), category: 'key' as const, start: i}));
assert.equal(chooseRecall(many, 0).length, 10);
assert.ok(chooseRecall(many, 0).filter(b => b.field === 'f0').length <= 2);
assert.notDeepEqual(chooseRecall(many, 0), chooseRecall(many, 1));
assert.deepEqual(chooseRecall([], 9), []);
for (const malformed of [
  '@choice: 5\nQuestion\n1. A\n2. B', '@choice: 1\n1. A\n2. B',
  '@choice: 3\nQuestion\n1. A\n2. B', '@choice: 1\nQuestion\n1. A\n3. B',
  'Question\n@choice: 1\n1. A\n2. B',
]) assert.throws(() => parseMarkdown(`:::check Invalid\n${malformed}\n---\nAnswer\n:::`));
const multi = parseMarkdown(':::check 記述\n1. 名称は？\n2. 理由は？\n---\n1はA、2はB。\n:::')[0];
assert.equal(multi.choice, undefined, 'Numbered subquestions must remain written responses');

let lessons = 0, blanks = 0, choices = 0, checks = 0;
const perChapter: object[] = [];
const recommendedOrder = [
  [2, 3, 1, 6, 7, 9, 8, 5, 10, 11, 12, 13, 14, 4, 15, 16, 17],
  [1, 3, 2, 5, 4],
  [1, 3, 2, 5, 4, 6],
];
for (let n = 1; n <= 6; n++) {
  const data = JSON.parse(fs.readFileSync(`content/chapters/ch${n}.json`, 'utf8'));
  const authored = data.bodyV4 ?? data.bodyV3;
  const blocks = parseMarkdown(authored);
  const entries = parseLessons(authored);
  const compatible = parseLessons(data.bodyV3);
  assert.deepEqual(compatible.map(l => l.key), parseLessons(data.bodyV2).map(l => l.key));
  const byKey = new Map(compatible.map(l => [l.key, l.body.trim()]));
  assert.equal(entries.length, compatible.length);
  for (const lesson of entries) assert.equal(lesson.body.trim(), byKey.get(lesson.key));
  const order = recommendedOrder[n - 1];
  if (order) {
    assert.ok(data.bodyV4);
    assert.deepEqual(entries.filter(l => /^l\d+$/.test(l.key)).map(l => l.key), order.map(num => 'l' + (num - 1)));
    assert.deepEqual(entries.filter(l => /^l\d+$/.test(l.key) && canReadLesson(l, false)).map(l => l.key).sort(), ['l0', 'l1', 'l2']);
  } else {
    assert.equal(data.bodyV4, undefined);
  }
  for (const content of [data.bodyV3, data.bodyV2, data.body]) {
    const versions = parseLessons(content);
    assert.deepEqual(versions.map(l => l.key), compatible.map(l => l.key));
    assert.equal(versions.some(entry => entry.key === 'review'), n > 3);
    if (n > 3) assert.equal(versions.at(-1)?.key, 'review');
    for (const entry of versions) {
      const questions = content === data.body ? /^#### (問|練習)\d/m : /^:::check /m;
      assert.equal(questions.test(entry.body), entry.key === 'review');
    }
  }
  for (const body of [data.bodyV2, data.body]) assert.ok(!/\{\{|\}\}|@choice/.test(body), 'Old readers must never display authoring syntax');
  assert.ok(!data.body.includes(':::'));
  assert.equal(data.bodyV2, unmask(data.bodyV3).replace(/^@choice: [1-4]\n/gm, ''));
  const source = fs.readdirSync('../教材解説').find(f => f.startsWith(`教材_第${n}章_`))!;
  assert.equal(fs.readFileSync(`../教材解説/${source}`, 'utf8').replace(/\r\n/g, '\n'), authored);
  assert.deepEqual(blocks.filter(b => b.type === 'fig').map(b => b.text).sort(), parseMarkdown(data.bodyV2).filter(b => b.type === 'fig').map(b => b.text).sort());
  let count = 0;
  for (const lesson of entries) {
    const bs = parseMarkdown(lesson.body), candidates = recallCandidates(bs), sections = readingSections(bs);
    assert.equal(sections.flatMap(s => s.blocks).length + sections.filter(s => s.title).length, bs.length);
    if (/^l\d+$/.test(lesson.key)) {
      lessons++; assert.ok(candidates.length >= 4, `ch${n}/${lesson.key}: insufficient recall practice`);
      assert.ok(bs.every(b => b.type !== 'check'), 'Reading lessons end without a question');
    } else assert.equal(candidates.length, 0, 'Introductions and review questions remain readable');
    for (const b of candidates) {
      assert.ok(b.answer.length <= 35, 'Keep useful surrounding context');
      const index = Number(b.field.match(/^b(\d+)/)![1]);
      assert.ok(!sections.find(s => s.blocks.some(item => item.index === index))?.title?.startsWith('具体例'), 'Examples remain hints');
    }
    const asked = new Set<string>();
    for (let round = 0; round < candidates.length; round++) {
      const selected = chooseRecall(candidates, round);
      assert.ok(selected.length <= 10);
      assert.equal(new Set(selected.map(b => b.id)).size, selected.length);
      for (const field of new Set(selected.map(b => b.field))) assert.ok(selected.filter(b => b.field === field).length <= 2);
      for (const b of selected) asked.add(b.id);
    }
    assert.equal(asked.size, candidates.length, 'Every authored cue is reachable without a filter');
    count += candidates.length;
  }
  const qs = blocks.filter(b => b.type === 'check');
  for (const b of qs) {
    if (!b.choice) continue;
    assert.ok(b.choice.prompt && b.choice.correct < b.choice.options.length);
    const token = b.answer!.match(/^\*\*答え[：:]\s*([1-4①②③④○×])/u)![1];
    const actual = '○×'.includes(token) ? (token === '○' ? 0 : 1) : '①②③④'.includes(token) ? '①②③④'.indexOf(token) : Number(token) - 1;
    assert.equal(b.choice.correct, actual, `${n}: ${b.title} answer mismatch`);
  }
  checks += qs.length; choices += qs.filter(b => b.choice).length; blanks += count;
  perChapter.push({chapter:n, lessons:entries.filter(l => /^l\d+$/.test(l.key)).length, blanks:count, checks:qs.length, choices:qs.filter(b => b.choice).length});
}
assert.equal(lessons, 49); assert.equal(blanks, 367); assert.equal(checks, 73); assert.equal(choices, 2);
console.table(perChapter);
console.log(`PASS: ${lessons} lessons, ${blanks} authored recall cues, ${checks} chapter-end checks, correct choice metadata, stable navigation and both legacy formats`);
