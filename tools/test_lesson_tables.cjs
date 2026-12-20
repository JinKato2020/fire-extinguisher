const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const { transformSync } = require('esbuild');

const tables = require('../content/lesson-tables.json');
const { files } = require('../content/_manifest.json');

function load(file, dependencies = {}) {
  const module = { exports: {} };
  const loader = file.endsWith('.tsx') ? 'tsx' : 'ts';
  const { code } = transformSync(fs.readFileSync(file, 'utf8'), { loader, format: 'cjs', jsx: 'transform' });
  vm.runInNewContext(code, { module, exports: module.exports, require: id => dependencies[id] });
  return module.exports;
}

const host = tag => ({ children }) => React.createElement(tag, null, children);
const native = {
  Text: host('span'), View: host('div'), Pressable: host('button'), ScrollView: host('div'),
  TextInput: host('input'), Modal: host('dialog'),
  StyleSheet: { create: value => value, hairlineWidth: 1 },
  useWindowDimensions: () => ({ width: 390, fontScale: 1 }),
};
const shared = {
  react: React, 'react-native': native,
  '../theme/ThemeContext': { useTheme: () => ({ c: {}, resolved: 'light' }), useStyles: () => ({}) },
};
const study = load('src/ui/StudyBlocks.tsx', {
  ...shared, './emphasis': { emphasisStyle: () => ({}) }, './StudyRecallContext': { useStudyRecall: () => undefined },
});
const { parseMarkdown } = load('src/ui/markdown.ts');
const { parseLessons } = load('src/ui/lessons.ts');
const { Markdown } = load('src/ui/LessonMarkdown.tsx', {
  ...shared, './markdown': { parseMarkdown }, './recall': load('src/ui/recall.ts'), './StudyBlocks': study,
  '../data/contentStore': { getContent: () => tables, getFigureUri: asset => asset === 'ch3_f35' ? null : `figures/${asset}.jpg` },
  '../data/lessonFigureDisplay': load('src/data/lessonFigureDisplay.ts'),
  '../data/contentOta': { publishedFigureUrl: asset => `https://content.safa-lang.com/fire6/figures/${asset}.jpg` },
  './LessonFigure': { LessonFigure: ({ uri }) => React.createElement('figure', { 'data-uri': uri }) },
  './ImageZoom': { ImageZoom: host('dialog') },
});

const count = (html, text) => html.split(text).length - 1;
const compare = '一覧で比較する';
const expand = /全\d+項目を読む/g;
const legacy = /全体表を(?:表示|拡大)|比較用の画像|表の全体画像/;
const comparisonIds = new Set(['ch2_t09']);
const compactTables = [
  'ch1_t23', 'ch1_t24', 'ch1_t28', 'ch2_t01', 'ch2_t02', 'ch2_t05', 'ch3_t01', 'ch3_t02', 'ch3_t04',
  'ch3_t05', 'ch3_t06', 'ch3_t07', 'ch3_t10', 'ch4_t06', 'ch4_t07', 'ch4_t08', 'ch4_t10', 'ch4_t11', 'ch4_t12', 'ch4_t24', 'ch4_t25', 'ch4_t26', 'ch5_t10', 'ch5_t14',
];
let audited = 0;
for (let chapter = 1; chapter <= 6; chapter++) {
  const content = require(`../content/chapters/ch${chapter}.json`);
  const body = content.bodyV4 ?? content.bodyV3 ?? content.bodyV2 ?? content.body;
  const ids = [...parseMarkdown(body)].filter(block => block.type === 'fig').map(block => block.text.split('\u0001')[0]);
  const referencedTables = ids.map(asset => asset.replace(/_(?:full|\d+)$/, '')).filter(id => tables[id]).sort();
  assert.deepEqual(referencedTables, Object.keys(tables).filter(id => id.startsWith(`ch${chapter}_`)).sort());
  for (const id of ids) assert.ok(files[`figures/${id}.jpg`], `${id} must have a legacy or illustration asset`);
  for (const id of referencedTables) {
    const table = tables[id];
    const html = renderToStaticMarkup(React.createElement(study.StudyTable, { table }));
    const classification = ['項', '細区分'].includes(table.headers[0]) &&
      table.rows.every(row => ['特定', '非特定'].includes(row[2]));
    const previewLimit = table.headers[0] === '項' ? 11 : 6;
    assert.doesNotMatch(html, legacy, id);
    assert.equal(count(html, compare), comparisonIds.has(id) ? 1 : 0, id);
    assert.equal((html.match(expand) ?? []).length,
      classification && table.rows.length > previewLimit ? 1 : 0, id);
    if (!classification && !comparisonIds.has(id)) {
      // Every cell is available from the lesson, including the last column and last row.
      let cursor = 0;
      for (const row of [table.headers, ...table.rows]) {
        for (const cell of row) {
          const value = renderToStaticMarkup(React.createElement(study.Inline, { text: cell || '―' }));
          const token = '<span>' + value + '</span>';
          const next = html.indexOf(token, cursor);
          assert.notEqual(next, -1, id + ' missing or out of order: ' + cell);
          cursor = next + token.length;
        }
      }
    }
    audited++;
  }
  for (const version of [content.body, content.bodyV2, content.bodyV3, content.bodyV4].filter(Boolean)) assert.doesNotMatch(version, legacy);
}

const chapter1 = require('../content/chapters/ch1.json');
const definitions = parseLessons(chapter1.bodyV4 ?? chapter1.bodyV3).find(lesson => lesson.key === 'l0');
const lessonHtml = renderToStaticMarkup(React.createElement(Markdown, { body: definitions.body }));
assert.equal(count(lessonHtml, '防火対象物と消防対象物の範囲'), 1);
assert.match(lessonHtml, /若しくはこれらに属する物/);
assert.match(lessonHtml, /又は物件/);
assert.doesNotMatch(lessonHtml, expand);
assert.equal(count(lessonHtml, compare), 0);

const shortClassification = { ...tables.ch1_t05, rows: tables.ch1_t05.rows.slice(0, 8) };
const classificationHtml = renderToStaticMarkup(React.createElement(study.StudyTable, { table: shortClassification }));
assert.doesNotMatch(classificationHtml, expand);
assert.equal(count(classificationHtml, '特定</span>'), 8);
const hazardHtml = renderToStaticMarkup(React.createElement(study.StudyTable, { table: tables.ch1_t12 }));
assert.equal(count(hazardHtml, '性質</span>'), 1);
assert.equal(count(hazardHtml, '代表例</span>'), 1);
assert.equal((hazardHtml.match(/第[1-6]類<\/span>/g) ?? []).length, 6);
assert.doesNotMatch(hazardHtml, expand);
assert.equal(count(hazardHtml, compare), 0);
for (const id of compactTables) {
  const table = tables[id];
  const html = renderToStaticMarkup(React.createElement(study.StudyTable, { table }));
  for (const heading of table.headers) assert.equal(count(html, `>${heading}</span>`), 1, id);
  for (const [item] of table.rows) assert.match(html, new RegExp(`>${item}</span>`), id);
  assert.doesNotMatch(html, expand, id);
  assert.doesNotMatch(html, /項目・キーワードで検索/, id);
}
const residential = renderToStaticMarkup(React.createElement(study.StudyTable, { table: tables.ch5_t14 }));
assert.ok(residential.indexOf('>住宅用</span>') < residential.indexOf('>業務用</span>'));
assert.ok(residential.indexOf('>85％以上</span>') < residential.indexOf('>90％以上</span>'));
assert.equal(count(residential, '住宅用</span>'), 1);
assert.equal(count(residential, '業務用</span>'), 1);

const chapter3 = require('../content/chapters/ch3.json');
const chapter3Intro = parseLessons(chapter3.bodyV3)[0];
const chapter3Html = renderToStaticMarkup(React.createElement(Markdown, { body: chapter3Intro.body }));
assert.equal(count(chapter3Html, 'SIの7つの基本単位'), 1);
const workLesson = parseLessons(chapter3.bodyV3).find(lesson => lesson.key === 'l1');
const workHtml = renderToStaticMarkup(React.createElement(Markdown, { body: workLesson.body }));
assert.match(workHtml, /data-uri="https:\/\/content\.safa-lang\.com\/fire6\/figures\/ch3_f35\.jpg"/);
assert.match(workHtml, /data-uri="figures\/ch3_f17\.jpg"/);
console.log(`PASS: ${audited} tables across all six chapters, one control where needed, no legacy instructions or duplicate definition heading`);
