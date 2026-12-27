const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { transformSync } = require('esbuild');

const read = file => fs.readFileSync(file, 'utf8');
const json = file => JSON.parse(read(file));
function load(source, dependencies = {}, globals = {}) {
  const module = { exports: {} };
  const { code } = transformSync(source, { loader: 'tsx', format: 'cjs', jsx: 'transform' });
  vm.runInNewContext(code, { module, exports: module.exports, require: id => dependencies[id], ...globals });
  return module.exports;
}

const access = load(read('src/data/studyAccess.ts'));
const { canReadLesson, canAccessPracticeQuestion, FREE_MOCK_COUNT, FREE_PRACTICE_QUESTIONS_PER_SECTION } = access;
const { parseLessons } = load(read('src/ui/lessons.ts'));
let freeQuestions = 0;
assert.equal(access.freeLessonLimit('7'), 0);
const chapters = json('content/practice/index.json').chapters.map(chapter => {
  const chapterData = json(`content/chapters/ch${chapter.number}.json`);
  const lessons = parseLessons(chapterData.bodyV4 ?? chapterData.bodyV3 ?? chapterData.bodyV2 ?? chapterData.body);
  const total = lessons.filter(l => /^l\d+$/.test(l.key)).length;
  const limit = [3, 2, 2, 2, 2, 1][chapter.number - 1];
  assert.equal(lessons.filter(l => l.key !== 'intro' && canReadLesson(l, String(chapter.number), false)).length, limit);
  for (const lesson of lessons) {
    const number = Number(lesson.label.match(/^Lesson (\d+)/)?.[1]);
    assert.equal(canReadLesson(lesson, String(chapter.number), false), lesson.key === 'intro' || (number >= 1 && number <= limit));
    assert.equal(canReadLesson(lesson, String(chapter.number), true), true);
  }
  const { sections } = json(chapter.file);
  assert.equal(sections.length, total);
  for (const section of sections) {
    section.questions.forEach((_, index) => assert.equal(canAccessPracticeQuestion(index + 1, false), index < 3));
    freeQuestions += Math.min(section.questions.length, FREE_PRACTICE_QUESTIONS_PER_SECTION);
  }
  return { ...chapter, sections };
});
assert.equal(FREE_MOCK_COUNT, 1);
assert.equal(freeQuestions, 147);
assert.equal(canAccessPracticeQuestion(4, true), true);
assert.equal(json('content/access-policy.json').enrollmentOpen, false);

const baseline = json('content/extinguisher-atlas.json');
let catalogue = baseline;
const { getExtinguisherAtlas } = load(read('src/data/extinguisherAtlas.ts'), {
  '../../content/extinguisher-atlas.json': baseline, './contentStore': { getContent: () => catalogue },
});
const availableExtinguishers = pro => getExtinguisherAtlas(pro).entries;
assert.deepEqual(Array.from(availableExtinguishers(false), e => e.id), ['abc-stored', 'water']);
assert.equal(availableExtinguishers(true).length, baseline.entries.length);
for (const entry of baseline.entries) {
  assert.notEqual(entry.exterior.svg, entry.section.svg);
  assert.ok(entry.specs.agent && entry.specs.fires);
  assert.ok(entry.specs.standards.length >= 5 && entry.specs.limits.length >= 3);
  assert.ok(entry.specs.standards.some(row => row.label === '放射性能' && row.value.includes('20 ℃で10秒以上')));
  if (entry.specs.example) {
    assert.ok(entry.specs.example.model && entry.specs.example.source);
    assert.ok(entry.specs.example.rows.some(row => row.label === '放射距離'));
  }
  assert.equal('detailFigure' in entry, false);
  for (const view of [entry.exterior, entry.section]) {
    assert.ok(fs.existsSync('assets/figures/'+view.plate.asset+'.png'));
    assert.ok(fs.existsSync('assets/figures/'+view.figure+'.jpg'));
    assert.ok(view.plate.callouts.length >= 2);
    assert.ok(view.study.clue && view.study.trap && view.study.question && view.study.answer);
    for (const { label } of view.plate.callouts) {
      const part = getExtinguisherAtlas(true).parts[label];
      assert.ok(part?.role && part.exam, 'missing detail for ' + label);
    }
  }
}
const extra = { ...baseline.entries[0], id: 'ota-only', title: '更新機種', section: { ...baseline.entries[0].section, figure: 'new_cutaway' } };
catalogue = { schema:1, entries:[extra, ...baseline.entries] };
assert.equal(availableExtinguishers(true)[0].section.figure, 'new_cutaway');
assert.deepEqual(Array.from(availableExtinguishers(false), e => e.id), ['ota-only', 'abc-stored']);
const invalidPin = { label: '安全栓', x: 48, y: 12, row: 125, side: 'right' };
const invalidPlate = { ...extra.section, plate: { ...extra.section.plate, callouts: [invalidPin] } };
catalogue = { schema:1, entries:[{ ...extra, section: invalidPlate }] };
assert.equal(availableExtinguishers(true)[0].id, 'abc-stored');
const legacySection = { ...extra.section };
delete legacySection.plate;
catalogue = { schema:1, entries:[{ ...extra, section: legacySection }] };
assert.equal(availableExtinguishers(true)[0].id, 'ota-only');
const oldNoLessons = { ...extra, section: { ...legacySection } };
delete oldNoLessons.section.study;
const knownWithoutSpecs = { ...baseline.entries[0] };
delete knownWithoutSpecs.specs;
catalogue = { schema: 1, entries: [knownWithoutSpecs] };
assert.equal(availableExtinguishers(false)[0].specs.agent, baseline.entries[0].specs.agent);
const malformedSpecs = { ...knownWithoutSpecs, specs: { standards: [] } };
catalogue = { schema: 1, entries: [malformedSpecs] };
assert.equal(availableExtinguishers(true).length, baseline.entries.length);
catalogue = { schema: 1, entries: [oldNoLessons] };
assert.equal(availableExtinguishers(true)[0].id, 'ota-only');
assert.ok(getExtinguisherAtlas(true).parts['指示圧力計'].exam.includes('緑帯'));
const updatedPart = { role: '更新した機能', exam: '鑑別の手掛かり' };
catalogue = { schema: 1, entries: [extra], parts: { '指示圧力計': updatedPart } };
assert.equal(getExtinguisherAtlas(true).parts['指示圧力計'].role, updatedPart.role);
assert.ok(getExtinguisherAtlas(true).parts['安全栓'].role);
catalogue = { schema:1, entries:[{}] };
assert.equal(availableExtinguishers(true)[0].id, 'abc-stored');

const native = Object.fromEntries(['View', 'ScrollView', 'Text', 'Pressable'].map(tag => [tag, tag]));
const theme = { useStyles: () => ({}), useTheme: () => ({ c: {} }) };
function mount(factory, props) {
  const state = [];
  let cursor = 0;
  const hooks = {
    useState(init) {
      const index = cursor++;
      if (!(index in state)) state[index] = init;
      return [state[index], value => { state[index] = value; }];
    },
    useEffect() {}, useRef: value => ({ current: value }), useSyncExternalStore: (_subscribe, getSnapshot) => getSnapshot(),
  };
  const React = { ...hooks, Fragment: 'Fragment', createElement: (type, props, ...children) => ({ type, props: { ...props, children } }) };
  const Component = factory(React);
  function render(changes) {
    Object.assign(props, changes);
    cursor = 0;
    return Component(props);
  }
  return { render };
}
function descendants(node) {
  if (Array.isArray(node)) return node.flatMap(descendants);
  if (!node || typeof node !== 'object') return [];
  if (typeof node.type === 'function' && node.type.name !== 'PracticeExercise') return descendants(node.type(node.props));
  return [node, ...descendants(node.props.children)];
}
function text(node) {
  if (Array.isArray(node)) return node.map(text).join('');
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  return node?.props ? text(node.props.children) : '';
}
function tap(tree, pattern, index = 0) {
  const button = descendants(tree).filter(node => node.type === 'Pressable' && pattern.test(text(node)))[index];
  assert.ok(button && !button.props.disabled, String(pattern));
  button.props.onPress();
}

let paywall = 0;
const onPaywall = () => { paywall++; };
const onBump = () => {};
const sample = chapters[0];
const [first, , third, premium] = sample.sections[5].questions;
const answers = { [first.id]: [{correct: false, date: '2026-12-15'}], [premium.id]: [{correct: false, date: '2026-12-15'}] };
const recentAnswers = question => answers[question.id] ?? [];
function counts(items) {
  const wrong = items.filter(q => recentAnswers(q).length).length;
  return { correct: 0, wrong, pending: items.length - wrong };
}
const practice = mount(React => load(read('src/ui/ChapterPracticeScreen.tsx'), {
  react: React, 'react-native': native, '../theme/ThemeContext': theme, '../data/studyAccess': access,
  './StudyList': load(read('src/ui/StudyList.tsx'), { react: React, 'react-native': native, '../theme/ThemeContext': theme, '../theme/colors': load(read('src/theme/colors.ts')) }),
  '../data/quizDrafts': { savedExercise: () => undefined },
  '../data/chapterPractice': { progress: () => ({ answers }), counts, recentAnswers },
  '../data/bookmarks': { isBookmarked: () => false }, '../data/stats': {}, '../data/practical': {}, './PracticalQuestion': {},
}).ChapterPracticeScreen, { chapters: [sample], pro: false, onPaywall, onBump });
assert.doesNotMatch(text(practice.render()), /‹ ホーム/);
tap(practice.render(), new RegExp(sample.title));
tap(practice.render(), new RegExp(sample.sections[5].title + '.*解答可能 3問'));
tap(practice.render(), /^問題3/);
const lastFree = practice.render();
assert.equal(lastFree.props.q.id, third.id);
assert.equal(lastFree.props.onNext, undefined);
lastFree.props.onBack();
assert.doesNotMatch(text(practice.render()), /問題4/);
tap(practice.render(), /^残り\d+問をProで解放する$/);
assert.equal(paywall, 1);
tap(practice.render(), /^‹ 節一覧$/);
tap(practice.render(), /^要復習の1問$/);
assert.equal(descendants(practice.render()).filter(node => node.type === 'Pressable' && /^問題/.test(text(node))).length, 1);
tap(practice.render(), /^問題1/);
let exercise = practice.render();
assert.equal(exercise.props.q.id, first.id);
assert.equal(exercise.props.onNext, undefined);
exercise.props.onBack();
tap(practice.render({ pro: true }), /^問題1/);
exercise = practice.render();
exercise.props.onNext();
assert.equal(practice.render().props.q.id, premium.id);
assert.notEqual(practice.render({ pro: false }).type.name, 'PracticeExercise');
tap(practice.render(), /^‹ 節一覧$/);
tap(practice.render(), /^‹ 節一覧$/);
const unanswered = sample.sections.reduce((n, section) => n + Math.min(3, section.questions.length), 0) - 1;
tap(practice.render(), new RegExp(`^未回答の${unanswered}問$`));
assert.equal(descendants(practice.render()).filter(node => node.type === 'Pressable' && /^問題/.test(text(node))).length, unanswered);

const illustrated = chapters[1].sections[1].questions.find(q => q.id === 'drill-lesson-review-c2-16');
const exerciseWithFigure = mount(React => load(read('src/ui/ChapterPracticeScreen.tsx'), {
  react: React, 'react-native': native, '../theme/ThemeContext': theme,
  '../data/bookmarks': { isBookmarked: () => false },
  '../data/contentStore': { getFigureUri: () => null },
  '../data/contentOta': { publishedFigureUrl: asset => `https://content.safa-lang.com/fire6/figures/${asset}.jpg` },
  './LessonFigure': { LessonFigure: 'LessonFigure' }, './ImageZoom': { ImageZoom: 'ImageZoom' },
}).PracticeExercise, { q: illustrated, number: 1 });
const layout = descendants(exerciseWithFigure.render()).find(el => el.props.onLayout);
layout.props.onLayout({ nativeEvent: { layout: { width: 320 } } });
const figure = descendants(exerciseWithFigure.render()).find(el => el.type === 'LessonFigure');
assert.equal(figure.props.uri, 'https://content.safa-lang.com/fire6/figures/ch2_f09.jpg');
assert.equal(figure.props.width, 320);
figure.props.onZoom(figure.props.uri);
assert.equal(descendants(exerciseWithFigure.render()).find(el => el.type === 'ImageZoom').props.uri, figure.props.uri);

const app = read('App.tsx');
for (const file of ['App.tsx','src/ui/ChapterPracticeScreen.tsx','src/ui/RelationMapScreen.tsx','src/data/purchases.ts']) {
  assert.doesNotMatch(read(file), /無料|無償|期限なく|期限なし/, file);
}
const sets = json('content/quizzes.json').sets;
const mockQuestions = sets.slice(0, 2).map(set => json(set.file)[0]);
const byFile = new Map(sets.slice(0,2).map((set, i) => [set.file, [mockQuestions[i]]]));
const mockData = { getQuizSets: () => sets, getQuestions: file => byFile.get(file) ?? [], getAllQuestions: () => mockQuestions };
const tabBarSource = app.slice(app.indexOf('function TabBar('), app.indexOf('function Main()'));
let openedTab;
const tabs = mount(React => load(tabBarSource + '\nmodule.exports = TabBar;', {}, {
  React, ...React, ...native, ...theme, Icon: 'Icon',
}), { tab: 'home', insetBottom: 0, onTab: key => { openedTab = key; } });
const buttons = descendants(tabs.render()).filter(node => node.props.accessibilityRole === 'tab');
assert.deepEqual(buttons.map(text), ['ホーム', '教材', '練習問題', '模試問題', '設定']);
tap(tabs.render(), /^練習問題$/);
assert.equal(openedTab, 'practice');

const bookmarksSource = app.slice(app.indexOf('function BookmarksScreen('), app.indexOf('type WrongQuestionReview'));
const curatedChapter = json('content/practice/ch4.json');
const retired = curatedChapter.sections.flatMap(s => s.retiredQuestions);
const retiredFree = retired.find(q => !q.formerExam && q.formerNumber <= 3);
const retiredPaid = retired.find(q => q.formerExam > 1);
assert.ok(retiredFree && retiredPaid);
const bookmarks = mount(React => load(bookmarksSource + '\nmodule.exports = BookmarksScreen;', {}, {
  React, ...React, ...native, ...theme, ...access, ...mockData,
  bookmarkedIds: () => new Set([retiredFree.id, retiredPaid.id, first.id, premium.id, ...mockQuestions.map(q => q.id)]),
  questionStem: q => q.stem, PracticeExercise: 'PracticeExercise', QuestionDetail: 'QuestionDetail',
}), { chapters: [sample, curatedChapter], pro: false, onPaywall, onBump });
tap(bookmarks.render(), /第1章.*問題4.*Pro/);
assert.equal(paywall, 2);
tap(bookmarks.render(), /第1章.*問題1/);
assert.equal(bookmarks.render().props.q.id, first.id);
bookmarks.render().props.onBack();
tap(bookmarks.render(), /^\d+.*Pro$/);
assert.equal(paywall, 3);
tap(bookmarks.render({ pro: true }), /第1章.*問題4/);
assert.equal(bookmarks.render().props.q.id, premium.id);
bookmarks.render().props.onBack();
tap(bookmarks.render({pro: false}), /改訂前の問題[123]/);
assert.equal(bookmarks.render().props.q.id, retiredFree.id);
bookmarks.render().props.onBack();
const beforeRetiredPaywall = paywall;
tap(bookmarks.render(), /旧版 第.*Pro/);
assert.equal(paywall, beforeRetiredPaywall + 1);
tap(bookmarks.render({pro: true}), /旧版 第/);
assert.equal(bookmarks.render().props.q.id, retiredPaid.id);

let catalogueSets = sets;
const store = load(read('src/data/contentStore.ts'), { './bundled.generated': { BUNDLED: {} } });
const papers = load(read('src/data/questions.ts'), {
  './contentStore': { ...store, getContent: file => file === 'content/quizzes.json' ? { sets: catalogueSets } : store.getContent(file) ?? json(file) },
});
const ids = group => Array.from(group, set => set.id);
assert.deepEqual(ids(papers.getPaperGroups().recent), ['mock1', 'mock2', 'mock3', 'mock4']);
assert.deepEqual(ids(papers.getPaperGroups().earlier), []);
const originalQuestions = sets.flatMap(set => json(set.file));
assert.equal(originalQuestions.length, 280);
assert.equal(new Set(originalQuestions.map(q => q.id)).size, 280);
assert.deepEqual(Array.from(papers.getAllQuestions()), originalQuestions.slice(0, 140));
catalogueSets = [...sets.map(set => ({ ...set, title: '過去問対策 第1回' })), { id: 'mock9' }];
assert.equal(papers.getPaperGroups().recent[0].title, '模試問題 第1回');
assert.equal(papers.getPaperGroups().earlier.length, 0);
catalogueSets = [...sets, { id: 'new', publishedYM: 202612 }];
assert.deepEqual(ids(papers.getPaperGroups().recent), ['new', 'mock1', 'mock2', 'mock3']);
assert.equal(papers.getPaperGroups().earlier[0].id, 'mock4');
assert.equal(access.canAccessPaper('new', false), false);
catalogueSets = [...sets, { id: 'archive-01', publishedYM: 202511, practiceOnly: true }];
assert.deepEqual(ids(papers.getPaperGroups().recent), ['mock1', 'mock2', 'mock3', 'mock4']);
assert.ok(ids(papers.getPaperGroups().earlier).includes('archive-01'));
catalogueSets = sets;
const sampleFiles = [201404, 201410, 201502].map(ym => ['content/questions/' + ym + '.json',
  [{ ...originalQuestions[0], id: 'past-' + ym + '-1', source: 'test' }]]);
store.setOverrides(Object.fromEntries(sampleFiles));
assert.deepEqual(ids(papers.getPaperGroups().recent), ['mock1', 'mock2', 'mock3', 'mock4']);
const archives = papers.archiveYears(papers.getPaperGroups().earlier);
assert.deepEqual([...archives.keys()], ['2015年', '2014年']);
assert.deepEqual(ids(archives.get('2014年')), ['past-201410', 'past-201404']);
const scoreSource = app.slice(app.indexOf('type PaperScreenProps'), app.indexOf('function WrittenFigure('));
const records = [];
const library = load(read('src/data/chapterPractice.ts'), {
  './contentStore': { getContent: json },
}).getPracticeChapters();
const scoring = load(read('src/data/practical.ts'));
const getRec = id => id === originalQuestions[0].id || id === originalQuestions[140].id
  ? { seen: 1, correct: Number(id === originalQuestions[0].id) } : undefined;
const stats = load(read('src/data/stats.ts'), {
  './history': { getRec }, './chapterPractice': { getPracticeChapters: () => library, progress: () => ({ totals: {} }) }, './questions': papers,
});
function screen(name, props = {}) {
  return mount(React => load(scoreSource + '\nmodule.exports = ' + name + ';', {}, {
    React, ...React, ...native, ...theme, ...access, ...papers, ...scoring, ...stats, getRec,
    savedExam: () => undefined, savedExercise: () => undefined,
    isLaunchFreeActive: () => true, useStudyFeedback() {}, useMemo: fn => fn(),
    selectReview: () => ({ weak: [], unseen: [] }), EXAM_DURATION_SECONDS: 6300,
    mockStat: () => ({ answered: 1, total: 35, assessment: {}, scores: {} }),
    Switch: 'Switch',
    recordAnswer: async (...args) => records.push(args),
    CHAPTER_SHORT: { '1': '法令共通' }, ChapterPracticeScreen: 'ChapterPracticeScreen',
    PracticeExercise: 'PracticeExercise', WrittenFigure: 'WrittenFigure',
    Icon: 'Icon', Ring: 'Ring', QuizPlayer: 'QuizPlayer', MockResult: 'MockResult',
  }), { pro: false, onPaywall, onBump, ...props });
}
const byYear = screen('PracticeScreen', { chapters, pro: true });
assert.match(descendants(byYear.render()).map(text).join(''), /2015年2月公表分/);
tap(byYear.render(), /2014年/);
assert.match(descendants(byYear.render()).map(text).join(''), /2014年10月公表分.*2014年4月公表分/);
assert.doesNotMatch(descendants(byYear.render()).map(text).join(''), /2015年2月公表分/);
store.setOverrides({});
const mocks = screen('MockScoreScreen');
const recentText = descendants(mocks.render()).filter(node => node.type === 'Text').map(text);
assert.deepEqual(recentText.filter(t => /^模試問題 第/.test(t)), sets.slice(0,4).map(s => s.title));
assert.ok(recentText.includes('分野別の正答率') && recentText.includes('50%'));
assert.match(recentText.join(''), /時間配分を身につけよう.*全35問.*筆記30問を60分.*鑑別5問を35分.*見直しに10分.*105分で自動提出/);
assert.doesNotMatch(recentText.join(''), /成績を確認する|過去問|消防試験研究センター|全機能を無料で利用できます/);
const beforeLockedExam = paywall;
tap(mocks.render(), /^🔒 模試問題を解く$/);
assert.equal(paywall, beforeLockedExam + 1);
tap(mocks.render(), /^模試問題を解く$/);
assert.equal(mocks.render().type, 'QuizPlayer');
assert.equal(mocks.render().props.title, sets[0].title);
assert.equal(mocks.render().props.limitSeconds, 6300);
mocks.render().props.onExit();
descendants(mocks.render()).find(node => node.type === 'Switch').props.onValueChange(false);
tap(mocks.render(), /^模試問題を解く$/);
assert.equal(mocks.render().props.limitSeconds, undefined);
mocks.render().props.onExit();
tap(mocks.render({ pro: true }), /^模試問題 第2回/);
assert.equal(mocks.render().type, 'MockResult');
assert.equal(mocks.render().props.set.id, sets[1].id);
assert.notEqual(mocks.render({ pro: false }).type, 'MockResult');

const earlier = screen('PracticeScreen', { chapters });
const earlierText = descendants(earlier.render()).filter(node => node.type === 'Text').map(text);
assert.doesNotMatch(earlierText.join(''), /過去問|第[5-8]回|章別練習用|練習を始める/);
assert.equal(earlier.render().type, 'ChapterPracticeScreen');
// Additional dated files retain the existing paywall and per-question exercise.
store.setOverrides(Object.fromEntries(sampleFiles));
tap(earlier.render(), /^🔒 練習を始める$/);
assert.equal(paywall, beforeLockedExam + 2);
tap(earlier.render({ pro: true }), /^練習を始める$/);
assert.equal(earlier.render().props.set.id, 'past-201502');
assert.equal(earlier.render({ pro: false }).type, 'ChapterPracticeScreen');
store.setOverrides({});
const session = screen('PaperPractice', { set: sets[4] });
tap(session.render(), /^問題1 ・/);
const written = session.render().props;
assert.equal(written.q.id, originalQuestions[140].id);
assert.deepEqual(written.q.choices, originalQuestions[140].choices);
written.onRecord(true, {}, {});
assert.equal(records[0][0], written.q.id);
written.onNext();
assert.equal(session.render().props.number, 2);
written.onBack();
tap(session.render(), /^問題31 ・/);
const practical = session.render().props;
assert.deepEqual(practical.q.practical, originalQuestions[170].practical);
practical.onRecord(false, {}, {});
assert.equal(records[1][0], practical.q.id);
assert.equal(records[1][3].evaluationVersion, 3);

console.log('PASS: study access, mock grouping, timing guidance, shared scores, full question data, practice and review');
