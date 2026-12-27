const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

const files = new Map();
let fail = false, writes = 0;
const storage = {
  getItem: async key => files.get(key),
  setItem: async (key, value) => {
    if (fail) throw Error('disk full');
    if (key.includes('history')) writes++;
    files.set(key, value);
  },
};
function load(name, deps = {}) {
  const module = { exports: {} };
  const require = id => id.includes('async-storage') ? storage : deps[id];
  const source = fs.readFileSync('src/data/' + name + '.ts', 'utf8');
  vm.runInNewContext(transformSync(source, { loader: 'ts', format: 'cjs' }).code,
    { module, exports: module.exports, require });
  return module.exports;
}
const questions = JSON.parse(fs.readFileSync('content/questions/mock1.json'));
const [first, second] = questions;
const drafts = () => load('quizDrafts', { './studyActivity': load('studyActivity') });
const { ExamAttempt } = load('examAttempt', { './practical': load('practical') });

(async () => {
  let db = drafts();
  await db.loadDrafts();
  const timed = new ExamAttempt(questions, 7300, 1000);
  timed.update(first.id, { choice: (first.answer + 1) % 4, flagged: true }, 2000);
  const practice = new ExamAttempt(questions, null, 3000);
  practice.update(first.id, { choice: first.answer }, 3001);
  practice.confirm(first.id);
  const q = questions.find(q => q.practical?.parts.some(p => p.rubric));
  const part = q.practical.parts.find(p => p.rubric);
  practice.update(q.id, { text: { [part.id]: '確認' } }, 3002);
  practice.confirm(q.id);
  practice.reviewPart(q.id, part.id, part.rubric.criteria.length);
  await Promise.all([
    db.saveExam('timed', 'timed', 1, timed),
    db.saveExam('untimed', 'untimed', 0, practice),
    db.saveExercise({ kind: 'chapter', key: 'chapter:ch1', index: 0, title: 'chapter',
      items: [first.id, second.id], tag: db.questionTag(first), questionId: first.id,
      response: { pick: 1, draft: {}, self: {}, revealed: true, stored: true } }),
  ]);
  db = drafts();
  await db.loadDrafts();
  assert.equal(db.savedDrafts().length, 3);
  const saved = db.savedExam('timed', questions);
  assert.equal(saved.index, 1);
  const resumed = ExamAttempt.resume(questions, saved);
  assert.equal(resumed.startedAt, 1000);
  assert.equal(resumed.expired(7299), false);
  assert.equal(resumed.update(first.id, { choice: first.answer }, 7300), false);
  assert.equal(resumed.answers[first.id].flagged, true);
  const other = ExamAttempt.resume(questions, db.savedExam('untimed', questions));
  assert.equal(other.update(first.id, { choice: 2 }, 7400), false);
  assert.equal(other.confirmed[q.id].selfReviewed[part.id], part.rubric.criteria.length);
  assert.equal(db.savedExercise('chapter:ch1', questions).response.stored, true);
  for (const patch of [{ stem: '変更' }, { choices: [...first.choices].reverse() }, { answer: (first.answer + 1) % 4 }]) {
    const changed = [{ ...first, ...patch }, ...questions.slice(1)];
    assert.equal(db.savedExam('timed', changed), undefined);
    assert.equal(db.savedExercise('chapter:ch1', changed), undefined);
  }
  await db.discardDraft('untimed');
  assert.equal(db.savedDrafts().length, 2);
  let history = load('history');
  await history.loadHistory();
  fail = true;
  await assert.rejects(history.recordExam(resumed), /disk full/);
  assert.equal(history.getRec(first.id), undefined);
  fail = false;
  assert.equal(await history.recordExam(resumed), true);
  assert.equal(writes, 1);
  history = load('history');
  await history.loadHistory();
  assert.equal(await history.recordExam(ExamAttempt.resume(questions, saved)), false);
  assert.equal(writes, 1);
  assert.equal(history.getRec(first.id).lastAnswered, true);
  assert.equal(history.getRec(second.id).lastAnswered, false);
  await history.recordExam(other);
  assert.equal(history.getRec(first.id).pastMistake, true);
  assert.equal(history.getRec(first.id).pastBlank, false);
  assert.equal(history.getRec(second.id).pastBlank, true);
  assert.equal(history.getRec(second.id).pastMistake, false);
  assert.equal(history.overallStats().answered, questions.length * 2);
  console.log('PASS: independent drafts, deadlines, self-review, changed content, atomic retry and historical blanks');
})().catch(error => { console.error(error); process.exitCode = 1; });
