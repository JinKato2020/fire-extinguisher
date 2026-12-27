const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

function load(file, imports) {
  const module = { exports: {} };
  const code = transformSync(fs.readFileSync(file, 'utf8'), { loader: 'ts', format: 'cjs' }).code;
  vm.runInNewContext(code, { module, exports: module.exports, require: name => imports[name], Date });
  return module.exports;
}
const read = file => JSON.parse(fs.readFileSync(file, 'utf8'));
let disk = null, failOnce = false, day = '2026-12-11';
const mockHistory = new Map();
const history = { getRec: id => mockHistory.get(id) };
const storage = {
  async getItem() { return disk; },
  async setItem(_, value) { if (failOnce) { failOnce=false; throw Error('storage full'); } disk=value; },
};
const instance = () => load('src/data/chapterPractice.ts', {
  '@react-native-async-storage/async-storage': storage,
  './contentStore': { getContent: read }, './history': history,
  './studyActivity': { localDay: at => at === undefined ? day : new Date(at).toISOString().slice(0,10) },
});
(async () => {
  const store=instance(), grading=load('src/data/practical.ts',{});
  const chapters=store.getPracticeChapters();
  const questions=chapters.flatMap(ch => ch.sections.flatMap(section => section.questions));
  const moved = [5,6,7,8].flatMap(n => read('content/questions/mock'+n+'.json'));
  const ids = new Set(questions.map(q => q.id));
  assert.equal(ids.size, questions.length);
  const mapping = read('content/practice/mock-sections.json');
  assert.equal(Object.values(mapping).flat().length, 140);
  for (const source of moved) {
    const chapter = chapters.find(ch => String(ch.number) === source.chapter);
    const section = chapter.sections.find(s => s.questions.some(q => q.id === source.id));
    assert.ok(section && mapping[section.id].includes(source.id), source.id);
    const item = section.questions.find(q => q.id === source.id);
    assert.deepEqual([...item.formerMockIds], [source.id]);
    assert.equal(item.stem, source.practical?.stem ?? source.stem);
    for (const field of source.practical ? ['practical'] : ['choices','answer','explain','whyWrong']) {
      assert.deepEqual(item[field],source[field],source.id);
    }
    assert.ok(section.questions.indexOf(item) >= 3, 'preserve free question order');
  }
  console.log('Practice questions by chapter:', chapters.map(ch => ch.sections.reduce((sum,s)=>sum+s.questions.length,0)).join(', '), 'total', questions.length);
  const news=store.getNotices(chapters);
  const thousand = read('content/announcements.json').items.find(n => n.id === 'chapter-practice-1000');
  assert.ok(thousand && thousand.minQuestions === 1000 && thousand.destination === 'practice');
  assert.ok(!news.some(n => n.id === 'chapter-practice-931'));
  assert.equal(news.some(n => n.id === thousand.id), questions.length >= thousand.minQuestions);
  const forCount = n => store.getNotices([{sections:[{questions:Array(n)}]}]).map(item=>item.id);
  assert.ok(!forCount(999).includes(thousand.id));
  assert.ok(forCount(1000).includes(thousand.id));
  assert.ok(!store.getNotices([]).some(n => n.id === thousand.id));
  const qid=questions[0].id;
  await Promise.all([store.recordAnswer(qid,false),store.markNoticeRead(thousand.id)]);
  day='2026-12-12';
  await store.recordAnswer(qid,true);
  await store.recordAnswer(qid,false);
  const persisted=JSON.parse(disk);
  assert.deepEqual(persisted.answers[qid],[{correct:false,date:day},{correct:true,date:day}]);
  assert.deepEqual(persisted.totals[qid], {answered:3,correct:1});
  assert.deepEqual(persisted.read,[thousand.id]);
  const reopened=instance(); await reopened.loadProgress();
  assert.equal(reopened.counts(questions,reopened.progress().answers).wrong,1);
  failOnce=true;
  await assert.rejects(reopened.recordAnswer(qid,true));
  assert.equal(reopened.progress().answers[qid][0].correct,false);
  await reopened.recordAnswer(qid,true);
  assert.equal(reopened.progress().answers[qid][0].correct,true);
  const archive = questions.find(q => q.formerMockIds?.includes('m11-3'));
  assert.equal(archive.formerMockIds.length, 4);
  mockHistory.set('m9-2',{ seen:3,correct:1,lastCorrect:true,lastAt:'2026-12-09T03:00:00Z' });
  mockHistory.set('m11-3',{ seen:1,correct:0,lastCorrect:false,lastAt:'2026-12-10T03:00:00Z' });
  assert.deepEqual(Array.from(reopened.recentAnswers(archive,{}), a=>a.date),['2026-12-10','2026-12-09']);
  assert.equal(reopened.counts([archive],{}).wrong,1);
  const live = {id:'active',chapter:'1'};
  mockHistory.set(live.id,{seen:3,correct:1,pendingAttempts:1});
  const stats = load('src/data/stats.ts',{
    './questions': {getAllQuestions:()=>[live]}, './history':history,
    './chapterPractice':reopened,'@react-native-async-storage/async-storage':storage,
  });
  // Four local attempts (latest two retained), four former mock attempts and three active mock attempts.
  assert.deepEqual({...stats.chapterStats()['1']},{ answered:11,graded:10,correct:4,acc:40 });
  await reopened.recordAnswer(archive.id,true);
  assert.deepEqual(Array.from(reopened.recentAnswers(archive,reopened.progress().answers), a=>a.date),[day,'2026-12-10']);
  assert.equal(stats.currentAccMap()['1'],45);

  const transferred = questions.find(q => q.id === moved[0].id);
  mockHistory.set(transferred.id, { seen:1, correct:0, lastCorrect:false, lastAt:'2026-12-10T03:00:00Z' });
  assert.equal(reopened.counts([transferred], {}).wrong,1);
  const before = stats.chapterStats()['1'].answered;
  await reopened.recordAnswer(transferred.id,true);
  assert.equal(stats.chapterStats()['1'].answered,before+1);
  assert.equal(reopened.counts([transferred], reopened.progress().answers).correct,1);

  const bookmarkDisk = new Map([['fire6:bookmarks:v1',JSON.stringify(['m9-2','m11-3','active'])]]);
  const bookmarks = load('src/data/bookmarks.ts',{'@react-native-async-storage/async-storage':{
    async getItem(key) { return bookmarkDisk.get(key) ?? null; },
    async setItem(key,value) { bookmarkDisk.set(key,value); },
  }});
  await bookmarks.loadBookmarks();
  assert.deepEqual([...bookmarks.bookmarkedIds(chapters)].sort(),['active',archive.id].sort());
  assert.equal(bookmarks.isBookmarked(archive.id,archive.formerMockIds),true);
  await bookmarks.toggleBookmark(archive.id,archive.formerMockIds);
  assert.deepEqual(JSON.parse(bookmarkDisk.get('fire6:bookmarks:v1')),['active']);
  await Promise.all([bookmarks.toggleBookmark(archive.id,archive.formerMockIds),bookmarks.toggleBookmark(qid)]);
  assert.deepEqual([...bookmarks.bookmarkedIds(chapters)].sort(),['active',archive.id,qid].sort());

  const legacyDisk=JSON.parse(disk);
  delete legacyDisk.totals;
  disk=JSON.stringify(legacyDisk);
  const migrated=instance(); await migrated.loadProgress();
  assert.equal(migrated.progress().totals[qid].answered,2);
  assert.equal(migrated.progress().totals[qid].correct,1);
  let parts=0;
  for (const q of questions.filter(q=>q.practical)) {
    for (const part of q.practical.parts) {
      for (const accepted of part.answers) {
        const scored=grading.assessPart(part,accepted);
        assert.equal(scored.earned,scored.total,q.id+'/'+part.id);
      }
      const missing=grading.assessPart(part,'');
      assert.equal(missing.earned,0);
      if (part.kind==='symbol') for (const opt of part.options.filter(o=>!part.answers.includes(o.symbol))) {
        assert.equal(grading.assessPart(part,opt.symbol).earned,0);
      }
      parts++;
    }
  }
  console.log('PASS: transferred mock results and bookmarks, graded radar and lifetime totals, date-only history, read notices and '+parts+' practical subquestions');
})().catch(error=>{console.error(error);process.exitCode=1;});
