const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const { transformSync } = require('esbuild');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
function load(file, mocks = {}) {
  const module = { exports: {} };
  vm.runInNewContext(transformSync(fs.readFileSync(file, 'utf8'), {
    loader: file.endsWith('.tsx') ? 'tsx' : 'ts', format: 'cjs',
  }).code, { module, exports: module.exports, Date, require(name) {
    if (name in mocks) return mocks[name]; throw new Error(name);
  } });
  return module.exports;
}
const rules = load('src/data/practical.ts');
const sets = JSON.parse(fs.readFileSync('content/quizzes.json', 'utf8')).sets.map(s => JSON.parse(fs.readFileSync(s.file, 'utf8')));
assert.equal(sets.length, 8);
const sections = JSON.parse(fs.readFileSync('content/practice/ch6.json', 'utf8')).sections;
const chapterGroups = sections.flatMap(s => [...s.questions, ...(s.retiredQuestions ?? [])]);
// Historical diagram answer keys also apply to cases opened from a saved bookmark.
const visualSets = sets.map((set, i) => set.map((q, j) =>
  chapterGroups.find(old => old.formerExam === i + 1 && old.formerNumber === j + 1) ?? q));
for (let exam = 9; exam <= 12; exam++) {
  const group = Array.from({ length: 5 }, (_, i) =>
    chapterGroups.find(q => q.formerMockIds?.includes(`m${exam}-${31 + i}-practical-v3`)));
  assert.ok(group.every(q => q?.practical));
  visualSets.push(group);
}
const reinspection = sets[7][32].practical.parts.find(part => part.id === 'record');
for (const response of ['使用圧力の範囲内', '緑帯内', '使用圧力範囲内']) {
  assert.equal(rules.partCorrect(reinspection, response), true, response);
}
for (const response of ['使用圧力範囲外', '緑帯より低い', '']) {
  assert.equal(rules.partCorrect(reinspection, response), false, response);
}

const ids = new Set();
let groups = 0, parts = 0;
for (const qs of sets) {
  assert.equal(qs.length, 35);
  assert.equal(qs.filter(q => q.practical).length, 5);
  for (const q of qs) {
    assert.equal(ids.has(q.id), false); ids.add(q.id);
    assert.ok(q.choices[q.answer]); // A valid legacy fallback remains for old clients.
    if (!q.practical) continue;
    groups++; parts += q.practical.parts.length;
    assert.ok(q.id.endsWith('-practical-v3')); // Revised questions must not reuse old answer history.
    assert.match(q.practical.image, /<svg[^>]+viewBox="0 0 [1-9][0-9]* [1-9][0-9]*"/);
    assert.ok(q.practical.parts.length >= 2);
    assert.ok(q.practical.parts.some(p => p.kind === 'text'));
    assert.ok(q.practical.parts.some(p => p.kind === 'symbol'));
    const draft = {};
    for (const part of q.practical.parts) {
      assert.equal(rules.partCorrect(part, ''), false);
      for (const answer of part.answers) assert.equal(rules.partCorrect(part, answer), true);
      if (part.kind === 'symbol') {
        const symbols = part.options.map(option => option.symbol);
        assert.equal(new Set(symbols).size, symbols.length);
        assert.equal(symbols.filter(symbol => rules.partCorrect(part, symbol)).length, 1);
      }
      draft[part.id] = part.answers[0];
    }
    assert.equal(rules.gradePractical(q, draft).earned, rules.practicalTotal(q));
    delete draft[q.practical.parts[0].id];
    assert.equal(rules.gradePractical(q, draft).earned, rules.practicalTotal(q) - 1);
  }
}
assert.equal(groups, 40);
const photoKeys = new Set(), plans = new Set(), sheets = new Set();
for (const set of visualSets) {
  const cases = set.filter(q => q.practical).map(q => q.practical);
  const photo = cases.filter(q => q.imageAsset?.startsWith('photo'));
  const floor = cases.filter(q => q.image.includes('同一階の平面図'));
  const sheet = cases.filter(q => q.caption.includes('点検記録'));
  assert.deepEqual([photo.length, sheet.length, floor.length], [1, 1, 1]);
  assert.ok(fs.existsSync('assets/figures/practical_' + photo[0].imageAsset + '.jpg'));
  photoKeys.add(photo[0].imageAsset); plans.add(floor[0].image); sheets.add(sheet[0].image);
}
assert.deepEqual([photoKeys.size, plans.size, sheets.size], [12,12,12]);
const co2 = sets[0][31];
assert.ok(![co2.practical.stem, ...co2.practical.parts.map(p => p.prompt)].join(' ').includes('二酸化炭素'));
const cold = co2.practical.parts.find(p => p.rubric);
assert.equal(rules.assessPart(cold, '放射時にホーンが低温になるので、手が凍傷にならないよう握り部を持つ。').earned, 2);
for (const disputed of ['放射時にホーンが低温にならない。凍傷を防ぐ。','放射時にホーンが高温になるので、凍傷を防ぐ。','放射でホーンが低温になるが、凍傷を防ぐ必要はない。']) {
  assert.equal(rules.assessPart(cold, disputed).earned, 0);
}
const ambiguous = { reason: '言い換えて書いた解答' };
const held = rules.gradePractical(co2, ambiguous);
assert.equal(held.pendingPoints, 2);
assert.equal(rules.sectionScores([co2], { [co2.id]: held }).practicalPending, 2);
for (const value of [0, 1, 2]) {
  const checked = rules.gradePractical(co2, ambiguous, {reason:value});
  assert.equal(checked.earned, value); assert.equal(checked.reviewCount, 0);
}
for (const invalid of [-1, 1.25, 3]) assert.equal(rules.gradePractical(co2, ambiguous, {reason:invalid}).reviewCount,1);
// Independent answer keys calculated from the published diagrams and records.
const walks = [23,28,15,27,27,22,14,24,14,18,14,17];
const records = ['ホース','店舗入口','上限','標識','3.7','22','C','安全栓の封',
  '指示圧力計','3.5','ホース','R2'];
visualSets.forEach((set,i) => {
  const cases = set.filter(q => q.practical).map(q => q.practical);
  const walk = cases.find(q => q.parts.some(p => p.id === 'distance'));
  assert.equal(Number(walk.parts[0].answers[0]), walks[i]);
  const sheet = cases.find(q => q.parts[0].id === 'record');
  assert.equal(sheet.parts[0].answers[0], records[i]);
  assert.ok(sheet.parts.some(p => p.rubric && p.rubric.criteria.length));
});
const selectionPositions = new Map();
for (const q of visualSets.flat().filter(q => q.practical)) {
  for (const p of q.practical.parts.filter(p => p.kind === 'symbol')) {
    const key = p.id;
    if (!selectionPositions.has(key)) selectionPositions.set(key, new Set());
    selectionPositions.get(key).add(p.answers[0]);
  }
}
for (const key of ['function','purpose','conditions','decision']) assert.ok(selectionPositions.get(key).size >= 3, key);
assert.ok(selectionPositions.get('state').size >= 2);

assert.equal(rules.partCorrect({ answers: ['3kg'] }, '３ ｋｇ'), true);
assert.equal(rules.partCorrect({ answers: ['3'] }, '3.5'), false);
assert.equal(rules.partCorrect({ answers: ['安全栓'] }, '安全栓なし'), false);
const reason = sets[0].find(q => q.practical).practical.parts.find(p => p.rubric);
assert.equal(rules.assessPart(reason, '本体容器内に常時圧力を蓄える。').earned, 1);
assert.equal(rules.assessPart(reason, '本体容器内に常時圧力を蓄える。').needsReview, true);
assert.equal(rules.assessPart(reason, 'あらかじめ容器の内部にガスの圧力を蓄え、ガスの力で薬剤を押し出す。').earned, 2);
assert.equal(rules.assessPart(reason, reason.answers[0] + 'という説明は間違いです。').earned, 0);
assert.equal(rules.assessPart(reason, '圧力・容器・ガス・薬剤').earned, 0); // Keyword salad is not an explanation.
assert.equal(rules.assessPart(reason, '別の言い回しで説明した文章').needsReview, true);
assert.equal(rules.assessPart(reason, '').needsReview, false);
const qs = sets[0];
const perfect = Object.fromEntries(qs.map(q => [q.id, { earned: q.practical ? rules.practicalTotal(q) : 1, total: q.practical ? rules.practicalTotal(q) : 1 }]));
assert.equal(rules.practicePassed(qs, perfect), true);
const noPractical = Object.fromEntries(qs.map(q => [q.id, { ...perfect[q.id], earned: q.practical ? 0 : 1 }]));
assert.equal(rules.practicePassed(qs, noPractical), false); // Passing written alone never passes practical.
const noLaw = Object.fromEntries(qs.map(q => [q.id, { ...perfect[q.id], earned: ['1', '2'].includes(q.chapter) ? 0 : perfect[q.id].earned }]));
assert.equal(rules.practicePassed(qs, noLaw), false); // Subject minimum cannot be hidden by an overall percentage.
assert.equal(rules.sectionScores(qs, {}).practicalEarned, 0); // Timeout/unanswered subquestions score zero.
const actualPerfect = Object.fromEntries(qs.map(q => [q.id, q.practical ? rules.gradePractical(q, Object.fromEntries(q.practical.parts.map(p => [p.id, p.answers[0]]))) : { earned: 1, total: 1 }]));
const summary = rules.assessmentSummary(qs, actualPerfect);
assert.equal(summary.reviewCount, 0);
for (const entry of Object.values(summary.categories)) assert.equal(entry.earned, entry.total);
assert.equal(rules.assessmentSummary(qs, {}).categories.reason.earned, 0);
assert.ok(rules.assessmentSummary(qs, {}).categories.reason.total > 0);
const nameAnswers = new Set(visualSets.flatMap(set => set.flatMap(q => q.practical?.parts.filter(p => p.id === 'name').map(p => p.answers[0]) ?? [])));
for (const name of ['安全栓', '指示圧力計', 'ホース', 'ノズル', '本体容器', 'レバー', 'クランプ台', 'キャップスパナ', 'はかり', '標準圧力計']) assert.ok(nameAnswers.has(name), name);
for (const set of sets) {
  assert.equal(set.filter(q => !q.practical).length, 30);
  for (const q of set.filter(q => !q.practical)) assert.equal(q.choices.length, 4);
  assert.deepEqual(Object.fromEntries(['1','2','3','4','5','6'].map(ch => [ch,set.filter(q => q.chapter === ch).length])), {'1':6,'2':4,'3':5,'4':9,'5':6,'6':5});
}

// Render the actual component through lightweight HTML host adapters for content/visual QA.
function style(value) {
  const result = Object.assign({}, ...[value].flat(10).filter(Boolean));
  if (result.lineHeight) result.lineHeight += 'px';
  if (result.paddingHorizontal != null) { result.paddingLeft = result.paddingRight = result.paddingHorizontal; delete result.paddingHorizontal; }
  if (result.paddingVertical != null) { result.paddingTop = result.paddingBottom = result.paddingVertical; delete result.paddingVertical; }
  if (result.marginVertical != null) { result.marginTop = result.marginBottom = result.marginVertical; delete result.marginVertical; }
  delete result.alignSelf;
  return result;
}
const host = tag => ({ children, style: styles, value, placeholder, editable, ...props }) => React.createElement(tag, {
  style: style(styles), defaultValue: value, placeholder, readOnly: editable === false,
  'aria-label': props.accessibilityLabel, role: props.accessibilityRole,
}, children);
const colors = load('src/theme/colors.ts');
const styles = load('src/ui/styles.ts', { 'react-native': { StyleSheet: { create: s => s } } });
let theme = colors.light;
const cachedFigures = new Map();
const bundledAssets = Object.fromEntries(fs.readdirSync('assets/figures').filter(name => name.endsWith('.jpg'))
  .map(name => ['../../assets/figures/' + name, '../assets/figures/' + name]));
const imageModule = load('src/data/practicalImages.ts', bundledAssets);
const cropped = chapterGroups.map(q => q.practical).find(p => p?.imageCrop);
assert.ok(cropped && imageModule.practicalImages[cropped.imageAsset]);
assert.equal(imageModule.practicalFigureKey(cropped.imageAsset), cropped.imageAsset);
assert.equal(imageModule.practicalFigureKey('photo01'), 'practical_photo01');
let inspectZoom = false;
const artworkImports = {
  react: React,
  'react-native': { Image: ({ source, style: st }) => React.createElement('img', { src: source.uri ?? source, style: style(st) }), View: host('div'), Text: host('div'), Pressable: host('div'), ScrollView: host('div'), TextInput: props => props.multiline ? host('textarea')(props) : host('input')(props), Modal: ({ visible, children }) => visible || inspectZoom ? children : null },
  'react-native-svg': { SvgXml: ({ xml, height }) => React.createElement('div', { style: { height }, dangerouslySetInnerHTML: { __html: xml.replace('<svg ', '<svg width="100%" height="100%" ') } }) },
  '../data/practical': rules,
  '../data/contentStore': { getFigureUri: key => cachedFigures.get(key) ?? null },
  '../data/practicalImages': imageModule,
  '../theme/ThemeContext': { useTheme: () => ({ c: theme }), useStyles: () => styles.makeStyles(theme) },
};
const { PracticalQuestion } = load('src/ui/PracticalQuestion.tsx', { ...artworkImports, './PracticalArtwork': load('src/ui/PracticalArtwork.tsx', artworkImports) });
const practical = qs.find(q => q.practical).practical;
const render = props => renderToStaticMarkup(React.createElement(PracticalQuestion, { practical, ...props }));
const initial = render({});
assert.ok(initial.includes('<img'));
const figureKey = 'practical_' + practical.imageAsset;
cachedFigures.set(figureKey, 'file:///updated-figure.jpg');
assert.ok(render({}).includes('src="file:///updated-figure.jpg"'));
cachedFigures.delete(figureKey);
assert.ok(render({}).includes('src="../assets/figures/' + figureKey + '.jpg"'));
assert.ok(initial.includes('<input'));
assert.ok(!initial.includes('◯ 正解'));
assert.ok(!initial.includes('解答例：'));
assert.ok(!initial.includes('常時、容器内に圧力を蓄える')); // Do not leak the rubric before submission.
const answered = render({ revealed: true, draft: Object.fromEntries(practical.parts.map(p => [p.id, p.answers[0]])) });
assert.ok(answered.includes('◯ 正解'));
assert.ok(render({ review: true }).includes('解答例'));
assert.ok(!render({ review: true }).includes('<input'));
assert.ok(render({ review: true, draft: { reason: '保存した説明文' } }).includes('保存した説明文'));
const requireReview = { practical: co2.practical, draft: ambiguous, onSelfReview() {} };
assert.ok(!render(requireReview).includes('採点保留'));
assert.ok(render({ ...requireReview, review:true }).includes('採点保留'));
assert.ok(render({ ...requireReview, review:true, selfReviewed:{reason:1} }).includes('自己確認済み'));
const originalPhotos = visualSets.flat().map(q => q.practical).filter(p => /^photo\d{2}$/.test(p?.imageAsset ?? ''));
assert.equal(originalPhotos.length, 12);
for (const photo of originalPhotos) {
  assert.ok(!photo.sourceUrl);
  const key = 'practical_' + photo.imageAsset;
  inspectZoom = true;
  assert.equal(render({ practical: photo }).split('src="../assets/figures/' + key + '.jpg"').length - 1, 2);
  cachedFigures.set(key, 'file:///download/' + key + '.jpg');
  assert.equal(render({ practical: photo }).split('src="file:///download/' + key + '.jpg"').length - 1, 2);
  inspectZoom = false;
  cachedFigures.delete(key);
  for (const mode of [{}, { revealed: true }, { review: true }]) {
    const screen = render({ practical: photo, ...mode });
    assert.ok(screen.includes(photo.caption) && !screen.includes('原資料を開く'));
    assert.ok(screen.includes(photo.parts[0].prompt));
  }
}
const plan = sets[0].find(q => q.practical?.caption.includes('縮尺')).practical;
assert.ok(render({ practical: plan }).includes(plan.caption));
const { PracticalAssessment } = load('src/ui/PracticalAssessment.tsx', { react: React, 'react-native': { View: host('div'), Text: host('div') }, '../data/practical': rules, '../theme/ThemeContext': { useStyles: () => styles.makeStyles(theme) } });
const report = renderToStaticMarkup(React.createElement(PracticalAssessment, { summary }));
assert.ok(report.includes('理由・働きの説明'));
assert.ok(report.includes('文章の自己確認：'));
theme = colors.dark;
const dark = render({});
fs.mkdirSync('tmp', { recursive: true });
fs.writeFileSync('tmp/practical-ui-preview.html', `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{font-family:Meiryo,sans-serif;background:#e8edf2;margin:20px}main{display:flex;gap:24px}section{width:390px;padding:16px;border-radius:18px;background:#f4f6f9}section:last-child{background:#0c0e12;color:white}h1{font-size:22px}svg{max-width:100%}input,textarea,img{width:100%}</style><h1>実装コンポーネントの表示確認（実機撮影ではありません）</h1><main><section><h2>解答前</h2>${initial}</section><section><h2>採点後</h2>${answered}${report}</section><section><h2>ダーク表示</h2>${dark}</section></main>`);

(async () => {
  let saved;
  const history = load('src/data/history.ts', { '@react-native-async-storage/async-storage': {
    async setItem(_key, value) { saved = value; }, async getItem() { return saved ?? null; },
  } });
  await history.recordAnswer('practical-test', false, false, { earned: 1, total: 3 });
  await history.loadHistory();
  assert.equal(history.getRec('practical-test').lastPoints.earned, 1);
  assert.equal(history.getRec('practical-test').seen, 1);
  assert.equal(history.isWeak('practical-test'), true);
  await history.recordAnswer('written-test', true, false);
  assert.equal(history.getRec('written-test').lastCorrect, true);
  await history.recordAnswer('old-client-practical-v1', true, false);
  assert.equal(history.getRec('old-client-practical-v1'), undefined);
  assert.equal(history.selectReview(['old-client-practical-v1']).unseen.length, 1);
  await history.recordAnswer('old-client-practical-v1', false, false, { earned: 1, total: 2 });
  assert.equal(history.getRec('old-client-practical-v1').seen, 1);
  assert.equal(history.getRec('old-client-practical-v1').lastPoints.total, 2);
  await history.recordAnswer('old-client-practical-v2', true, false, { earned: 2, total: 2 });
  assert.equal(history.getRec('old-client-practical-v2'), undefined); // Old JS cannot supply the new rubric version.
  const evaluation = rules.gradePractical(qs.find(q => q.practical), { reason: '本体容器内に常時圧力を蓄える。' });
  await history.recordAnswer(co2.id, false, false, held);
  assert.equal(history.isWeak(co2.id), false);
  const checked = rules.gradePractical(co2, ambiguous, { reason: 2 });
  assert.equal(await history.updateReviewedPoints(co2.id, held, checked), true);
  assert.equal(await history.updateReviewedPoints(co2.id, held, checked), false);
  assert.equal(history.getRec(co2.id).seen, 1);
  await history.loadHistory();
  assert.equal(history.getRec(co2.id).lastPoints.selfReviewed.reason, 2);
  await history.recordAnswer('old-client-practical-v2', false, false, evaluation);
  await history.loadHistory();
  assert.equal(history.getRec('old-client-practical-v2').seen, 1);
  assert.equal(history.getRec('old-client-practical-v2').lastPoints.reviewCount, 1);
  assert.equal(history.getRec('old-client-practical-v2').lastPoints.categories.reason.earned, 1);
  assert.equal(history.getRec('old-client-practical-v2').lastPoints.answers.reason, '本体容器内に常時圧力を蓄える。');
  console.log(`PASS: 8 mocks, ${groups} image groups/${parts} subquestions, 20 relocated groups, partial credit, history persistence and rendering`);
})().catch(error => { console.error(error); process.exitCode = 1; });
