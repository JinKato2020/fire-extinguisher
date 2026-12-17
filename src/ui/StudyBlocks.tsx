import React, { useMemo, useState } from 'react';
import { Alert, Keyboard, Linking, Modal, Pressable, ScrollView, StyleSheet, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeContext';
import { useStudyRecall } from './StudyRecallContext';
import type { MarkdownBlock } from './markdown';
import { emphasisStyle, type EmphasisKind } from './emphasis';

/** Only authored HTTPS links are interactive; emphasis remains native scalable text. */
export function Inline({ text, field, offset = 0 }: { text: string; field?: string; offset?: number }) {
  const { c, resolved } = useTheme();
  const recall = useStudyRecall();
  let cursor = 0;
  return <>{text.split(/(\*\*.+?\*\*|\{\{[^{}\n]+?::(?:key|num|trap)\}\}|`[^`]+`|\[[^\]]+\]\(https:\/\/[^\s)]+\))/g).map((part, i) => {
    const start = cursor; cursor += part.length;
    const blank = part.match(/^\{\{(.+?)::(key|num|trap)\}\}$/);
    if (blank) {
      const id = `${field}:${offset + start}`;
      const selected = field ? recall?.selected.get(id) : undefined;
      const shown = recall?.revealed.has(id);
      const number = selected && recall ? [...recall.selected.keys()].indexOf(id) + 1 : 0;
      if (selected) return <Text key={i} accessibilityRole="button"
        accessibilityLabel={shown ? `空欄${number}の答え ${blank[1]}。タップで隠す` : `空欄${number}、${blank[2] === 'num' ? '数値' : blank[2] === 'trap' ? '条件・例外' : '用語・式'}の答えを表示`}
        onPress={() => recall?.toggle(id)} style={{ color: c.accent2, backgroundColor: c.accentSoft, fontWeight: '800', textDecorationLine: 'underline' }}>
        {shown ? `【${blank[1]}】` : `【${number} ${blank[2] === 'num' ? '数値' : blank[2] === 'trap' ? '条件' : '用語'}？】`}
      </Text>;
      return <Text key={i} style={blank[1].length <= 32 ? emphasisStyle(resolved === 'dark', blank[2] as EmphasisKind) : { fontWeight: '800' }}>{blank[1]}</Text>;
    }
    const link = part.match(/^\[([^\]]+)\]\((https:\/\/[^\s)]+)\)$/);
    if (link) return <Text key={i} accessibilityRole="link" style={{ color: c.accent2, textDecorationLine: 'underline' }}
      onPress={() => Linking.openURL(link[2]).catch(() => Alert.alert('リンクを開けませんでした', '通信環境を確認して、もう一度お試しください。'))}>{link[1]}</Text>;
    if (part.startsWith('**') && part.endsWith('**')) return <Text key={i} style={part.length <= 28 && !part.includes('{{') ? emphasisStyle(resolved === 'dark', 'key') : { fontWeight: '800' }}><Inline text={part.slice(2, -2)} field={field} offset={offset + start + 2} /></Text>;
    return part.startsWith('`') && part.endsWith('`') ? part.slice(1, -1) : part;
  })}</>;
}

export type StudyTableData = { title: string; headers: string[]; rows: string[][] };

type TablePreviewProps = { table: StudyTableData; hideTitle: boolean };

type CompactColumns = {
  firstWidth?: number; middleWidth?: number; lastWidth?: number; emphasizedItem?: string; matrix?: boolean;
};

const compactColumns = new Map<string, CompactColumns>([
  ['類別|性質|代表例', { firstWidth: 48, emphasizedItem: '第4類' }],
  ['類別|対象設備|除外部分', { firstWidth: 48, lastWidth: 90 }],
  ['類別|甲種|乙種', { firstWidth: 64 }],
  ['作業|対象外となる例|条件・範囲', { firstWidth: 70, lastWidth: 90 }],
  ['区分|設置基準|主な用途', { firstWidth: 30, middleWidth: 78 }],
  ['区分・用途|設置義務|算定基準面積', { middleWidth: 78, lastWidth: 90 }],
  ['材料|加熱時間|仕上げの例', { firstWidth: 68, middleWidth: 54 }],
  ['量|単位名|記号', { lastWidth: 58 }],
  ['記号|接頭語|倍率', { firstWidth: 44, middleWidth: 88 }],
  ['点|名称|見分け方', { firstWidth: 28, middleWidth: 86 }],
  ['分類|成分の目安|主な特徴', { firstWidth: 61 }],
  ['熱処理|加熱・冷却|目的', { firstWidth: 72 }],
  ['用語|見分ける言葉|具体例', { firstWidth: 56, lastWidth: 90 }],
  ['材料|主な組成|特徴・用途', { firstWidth: 75, lastWidth: 90 }],
  ['容器|主成分', { firstWidth: 78 }],
  ['場所|薬剤の状態', { firstWidth: 88 }],
  ['確認項目|要点', { firstWidth: 86 }],
  ['消火器|下限（L/kg）', { firstWidth: 112 }],
  ['薬剤|主成分|適応火災', { firstWidth: 36, lastWidth: 64 }],
  ['項目|住宅用|業務用', { firstWidth: 64 }],
  ['機種・条件|レバー|打つ|転倒|開→倒|上下', { matrix: true }],
]);

const tableTitle = (title: string) => title.replace(/^\d+\.\s+/, '').trim();

export function isApplicabilityMatrix(table: StudyTableData) {
  return table.headers.length > 6 && table.rows.length > 0 && table.rows.every(row =>
    row.length === table.headers.length && row.slice(1).every(cell => /^(○|－)$/.test(cell.replace(/\*\*/g, ''))));
}

export function StudyTable({ table, sectionTitle }: { table: StudyTableData; sectionTitle?: string }) {
  const [showFull, setShowFull] = useState(false);
  const matrix = isApplicabilityMatrix(table);
  const hideTitle = sectionTitle !== undefined && tableTitle(sectionTitle) === tableTitle(table.title);
  const onShowFull = () => {
    Keyboard.dismiss();
    setShowFull(true);
  };
  return <>
    {matrix ? <StudyMatrix table={table} hideTitle={hideTitle} onShowFull={onShowFull} /> :
      <StudyTableGrid table={table} hideTitle={hideTitle} />}
    {showFull ? <FullStudyTable table={table} matrix={matrix} onClose={() => setShowFull(false)} /> : null}
  </>;
}

/** A wide legal matrix stays readable without shrinking text or hiding columns. */
function StudyMatrix({ table, hideTitle, onShowFull }: TablePreviewProps & { onShowFull: () => void }) {
  const { c, resolved } = useTheme();
  const [selected, setSelected] = useState(0);
  const [choosing, setChoosing] = useState(false);
  const [query, setQuery] = useState('');
  const row = table.rows[selected] ?? table.rows[0];
  const clean = (text: string) => text.replace(/\*\*/g, '');
  const needle = query.trim().normalize('NFKC').toLocaleLowerCase();
  const options = table.rows.map((cells, index) => ({ label: clean(cells[0]), index }))
    .filter(option => option.label.normalize('NFKC').toLocaleLowerCase().includes(needle));
  const yes = table.headers.slice(1).filter((_, index) => clean(row[index + 1]) === '○');
  const no = table.headers.slice(1).filter((_, index) => clean(row[index + 1]) === '－');
  return <View style={{ marginVertical: 12, borderRadius: 14, borderWidth: 1, borderColor: c.line, backgroundColor: c.card, padding: 14, gap: 12 }}>
    {hideTitle ? null : <Text accessibilityRole="header" style={{ color: c.fg, fontSize: 16, lineHeight: 27, fontWeight: '800' }}>{table.title}</Text>}
    <Text style={{ color: c.muted, fontSize: 14, lineHeight: 24 }}>対象物を1つ選ぶと、消火器具の適応性を確認できます。</Text>
    <Text style={{ color: c.fg, fontSize: 17, lineHeight: 28, fontWeight: '800' }}><Inline text={row[0]} /></Text>
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: choosing }} accessibilityLabel="適応性を確認する対象物を選ぶ"
      onPress={() => { setChoosing(value => !value); setQuery(''); }}
      style={({ pressed }) => ({ minHeight: 48, padding: 12, borderRadius: 10, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ color: c.accent2, fontSize: 15, lineHeight: 24, fontWeight: '700', textAlign: 'center' }}>{choosing ? '対象物の一覧を閉じる −' : '対象物を変更する ＋'}</Text>
    </Pressable>
    {choosing ? <View style={{ gap: 8 }}>
      <TextInput value={query} onChangeText={setQuery} accessibilityLabel="適応性表の対象物を検索" placeholder="例：電気、第4類、指定可燃物"
        placeholderTextColor={c.muted} returnKeyType="search"
        style={{ color: c.fg, backgroundColor: c.card2, borderColor: c.line, borderWidth: 1, borderRadius: 10, padding: 12, minHeight: 48, fontSize: 16 }} />
      {!options.length ? <Text accessibilityLiveRegion="polite" style={{ color: c.muted, fontSize: 15, lineHeight: 25 }}>一致する対象物がありません。</Text> : null}
      {options.map(option => <Pressable key={option.index} accessibilityRole="button" accessibilityState={{ selected: selected === option.index }}
        onPress={() => { setSelected(option.index); setChoosing(false); setQuery(''); }}
        style={({ pressed }) => ({ minHeight: 48, padding: 12, borderWidth: 1, borderColor: selected === option.index ? c.accent2 : c.line,
          borderRadius: 10, backgroundColor: c.card2, opacity: pressed ? 0.7 : 1 })}>
        <Text style={{ color: c.fg, fontSize: 16, lineHeight: 27 }}>{option.label}{selected === option.index ? ' ✓' : ''}</Text>
      </Pressable>)}
    </View> : null}
    <View accessibilityLiveRegion="polite" style={{ gap: 12 }}>
      <View style={{ backgroundColor: c.goodSoft, borderRadius: 10, padding: 12, gap: 6 }}>
        <Text style={{ color: resolved === 'light' ? '#167443' : c.good, fontWeight: '800', fontSize: 15, lineHeight: 25 }}>○ 適応する</Text>
        {yes.map(label => <Text key={label} style={{ color: c.fg, fontSize: 16, lineHeight: 27 }}>・{label}</Text>)}
      </View>
      <View style={{ backgroundColor: c.card2, borderRadius: 10, padding: 12, gap: 6 }}>
        <Text style={{ color: c.fg, fontWeight: '800', fontSize: 15, lineHeight: 25 }}>－ 適応の表示なし</Text>
        {no.map(label => <Text key={label} style={{ color: c.fg, fontSize: 16, lineHeight: 27 }}>・{label}</Text>)}
      </View>
    </View>
    <TableComparisonButton title={table.title} onPress={onShowFull} />
  </View>;
}

function StudyTableGrid({ table, hideTitle }: TablePreviewProps) {
  const { c } = useTheme();
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');
  const detailedUse = table.headers[0] === '細区分';
  const useClassification = (table.headers[0] === '項' || detailedUse) && table.headers.length === 3 &&
    table.rows.every(row => row[2] === '特定' || row[2] === '非特定');
  const compactGrid = compactColumns.get(table.headers.join('|'));
  const needle = query.trim().normalize('NFKC').toLocaleLowerCase();
  const filtered = useMemo(() => table.rows.filter(row => {
    if (useClassification && (needle === '特定' || needle === '非特定')) return row[2] === needle;
    return !needle || row.join(' ').normalize('NFKC').toLocaleLowerCase().includes(needle);
  }), [table, needle, useClassification]);
  const previewCount = useClassification && !detailedUse ? 11 : 3;
  const large = useClassification && table.rows.length > Math.max(6, previewCount);
  const visible = large && !expanded && !needle ? filtered.slice(0, previewCount) : filtered;
  const hasMore = visible.length < filtered.length;
  return <View style={classificationStyles.panel}>
    {hideTitle ? null : <Text accessibilityRole="header" style={{ color: c.fg, fontSize: 16, lineHeight: 26, fontWeight: '800' }}><Inline text={tableTitle(table.title)} /></Text>}
    {!compactGrid && table.rows.length > 10 ? <TextInput accessibilityLabel={table.title + 'の項目を検索'} value={query} onChangeText={setQuery}
      placeholder="項目・キーワードで検索" placeholderTextColor={c.muted} returnKeyType="search"
      style={{ color: c.fg, backgroundColor: c.card2, borderColor: c.line, borderWidth: 1, borderRadius: 10, padding: 12, minHeight: 48, fontSize: 16 }} /> : null}
    {large ? <Text accessibilityLiveRegion="polite" style={{ color: c.muted, fontSize: 13, lineHeight: 21 }}>{needle ? `${filtered.length}件の検索結果` : `${visible.length} / ${table.rows.length}項目を表示`}</Text> : null}
    {useClassification && visible.length > 0 ? <UseClassificationTable itemHeader={table.headers[0]} rows={visible} /> : null}
    {!useClassification && visible.length > 0 ? <CompactTable headers={table.headers} rows={visible} {...compactGrid} /> : null}
    {!filtered.length ? <Text style={{ color: c.muted, fontSize: 15, lineHeight: 25 }}>一致する項目がありません。別のキーワードで検索してください。</Text> : null}
    {hasMore ? <Pressable onPress={() => setExpanded(true)} accessibilityRole="button" accessibilityState={{ expanded: false }}
      style={({ pressed }) => ({ padding: 12, minHeight: 48, borderRadius: 10, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ color: c.accent2, fontSize: 15, lineHeight: 24, fontWeight: '700', textAlign: 'center' }}>{`全${table.rows.length}項目を読む ＋`}</Text>
    </Pressable> : null}
  </View>;
}

function TableComparisonButton({ title, onPress }: { title: string; onPress: () => void }) {
  const { c } = useTheme();
  return <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={tableTitle(title) + 'を一覧で比較'}
    style={({ pressed }) => ({ minHeight: 44, paddingVertical: 10, borderRadius: 8, backgroundColor: c.card2, opacity: pressed ? 0.7 : 1 })}>
    <Text style={{ color: c.accent2, fontSize: 14, lineHeight: 24, fontWeight: '700', textAlign: 'center' }}>一覧で比較する</Text>
  </Pressable>;
}

function FullStudyTable({ table, matrix, onClose }: { table: StudyTableData; matrix: boolean; onClose: () => void }) {
  const { c } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const available = Math.max(1, width - insets.left - insets.right - 24);
  const minimums = table.headers.map((_, i) => {
    const minimum = matrix ? (i === 0 ? 160 : 92) : 136;
    return minimum * Math.max(1, fontScale);
  });
  const minWidth = minimums.reduce((sum, min) => sum + min, 0);
  const extra = Math.max(0, available - minWidth);
  const widths = minimums.map(min => min + extra / minimums.length);
  const grid = <View style={{ width: Math.max(available, minWidth) }}>
    {[table.headers, ...table.rows].map((row, rowIndex) => <View key={rowIndex} style={{ flexDirection: 'row',
      backgroundColor: rowIndex % 2 === 0 ? c.card2 : c.card, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.line }}>
      {table.headers.map((_, columnIndex) => <Text key={columnIndex} accessibilityRole={rowIndex === 0 ? 'header' : undefined}
        style={{ width: widths[columnIndex], color: c.fg, paddingHorizontal: 8, paddingVertical: 7,
          borderLeftWidth: columnIndex === 0 ? 0 : StyleSheet.hairlineWidth, borderColor: c.line,
          fontSize: 15, lineHeight: 23, fontWeight: rowIndex === 0 || columnIndex === 0 ? '700' : '400',
          textAlign: matrix && rowIndex > 0 && columnIndex > 0 ? 'center' : 'left' }}>
        <Inline text={row[columnIndex] || '―'} />
      </Text>)}
    </View>)}
  </View>;

  return <Modal visible onRequestClose={onClose} animationType="fade" supportedOrientations={['portrait', 'landscape']}>
    <View accessibilityViewIsModal style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top,
      paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, backgroundColor: c.panel }}>
        <Text accessibilityRole="header" style={{ flex: 1, color: c.fg, fontSize: 18, lineHeight: 26, fontWeight: '800' }}>
          <Inline text={tableTitle(table.title)} />
        </Text>
        <Pressable accessibilityRole="button" onPress={onClose} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}>
          <Text style={{ color: c.accent2, fontSize: 15, fontWeight: '700' }}>閉じる</Text>
        </Pressable>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 16 }}>
        {minWidth > available ? <>
          <Text style={{ color: c.muted, fontSize: 13, marginBottom: 8 }}>横にスクロールして続きの列を表示</Text>
          <ScrollView horizontal nestedScrollEnabled>{grid}</ScrollView>
        </> : grid}
      </ScrollView>
    </View>
  </Modal>;
}

function UseClassificationTable({ itemHeader, rows }: { itemHeader: string; rows: string[][] }) {
  const { c, resolved } = useTheme();
  const { fontScale } = useWindowDimensions();
  const detailed = itemHeader === '細区分';
  const itemColumn = { width: (detailed ? 62 : 50) * fontScale, maxWidth: '27%' } as const;
  const classColumn = { width: 44 * fontScale, maxWidth: '25%' } as const;
  const header = { color: c.muted, fontSize: 13, fontWeight: '700' } as const;
  const nonSpecificInk = resolved === 'light' ? '#184775' : '#B9D9F9';
  const s = classificationStyles;

  return <View style={[s.grid, { borderColor: c.line }]}>
    <View style={[s.row, s.columns, { backgroundColor: c.card2 }]}>
      <Text style={[itemColumn, header]}>{itemHeader}</Text>
      <Text style={[s.use, header]}>{detailed ? '用途・条件' : '用途'}</Text>
      <Text style={[classColumn, s.classification, header]}>区分</Text>
    </View>
    {rows.map(([item, use, classification], index) => {
      const wide = detailed && use.length > 32;
      const description = <Text style={[!wide && s.use, s.description, { color: c.fg }]}>
        <Inline text={use.replace(/　(?=（ｉ{1,2}）)/g, '\n')} />
      </Text>;
      return <View key={item} style={[s.row, s.rule, {
        borderTopColor: c.line, backgroundColor: index % 2 === 0 ? c.card : c.card2,
      }]}>
        <View style={[s.columns, wide && s.spread]}>
          <Text style={[itemColumn, s.item, { color: c.fg }]}>{item}</Text>
          {wide ? null : description}
          <Text style={[classColumn, s.classification, s.label, { color: classification === '特定' ? c.accent2 : nonSpecificInk }]}>{classification}</Text>
        </View>
        {wide ? description : null}
      </View>;
    })}
  </View>;
}

function CompactTable({ headers, rows, firstWidth, middleWidth, lastWidth, emphasizedItem, matrix }:
  CompactColumns & { headers: string[]; rows: string[][] }) {
  const { c } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const [measured, setMeasured] = useState(0);
  const available = Math.max(1, (measured || width - 64) - 2);
  const scale = Math.max(1, fontScale);
  const widths = useMemo(() => {
    const preferences = [firstWidth, middleWidth, lastWidth];
    const targets = headers.map((heading, i) => {
      if (matrix) return i === 0 ? 110 : 38;
      if (headers.length <= 3 && preferences[i]) return preferences[i]!;
      // Estimate Japanese and Latin text widths separately, so symbols and units
      // leave more of the line available to definitions and worked examples.
      const lengths = [heading, ...rows.map(row => row[i] ?? '')].map(text =>
        Array.from(text.replace(/\*\*|`/g, '')).reduce((n, ch) => n + (ch.charCodeAt(0) <= 127 ? 8 : 15), 0));
      lengths.sort((a, b) => a - b);
      return Math.max(44, Math.min(260, lengths[Math.floor(lengths.length * 0.8)] + 12));
    });
    const minimums = targets.map(target => Math.min(target, matrix ? 75 : headers.length >= 4 ? 112 : 82) * scale);
    const minimum = minimums.reduce((a, b) => a + b, 0);
    const extra = Math.max(0, available - minimum);
    const desires = targets.map((target, i) => Math.max(0, target * scale - minimums[i]));
    const desired = desires.reduce((a, b) => a + b, 0);
    return minimums.map((min, i) => min + (desired ? Math.min(extra, desired) * desires[i] / desired : 0)
      + Math.max(0, extra - desired) / headers.length);
  }, [headers, rows, available, scale, matrix, firstWidth, middleWidth, lastWidth]);
  const total = widths.reduce((a, b) => a + b, 0);
  const scrolls = total > available + 0.5;
  const s = classificationStyles;
  const grid = <View style={{ width: total }}>
    {[headers, ...rows].map((row, ri) => {
      const heading = ri === 0;
      const important = !heading && row[0] === emphasizedItem;
      return <View key={ri} style={{ flexDirection: 'row', backgroundColor: ri % 2 ? c.card : c.card2,
        borderTopWidth: heading ? 0 : StyleSheet.hairlineWidth, borderColor: c.line }}>
        {headers.map((_, i) => {
          const value = row[i] || '―';
          const highlight = (important && i === 0) || (matrix && value === '○');
          return <View key={i} style={{ width: widths[i], paddingVertical: 5, paddingHorizontal: matrix && i > 0 ? 2 : 5,
            borderLeftWidth: i ? StyleSheet.hairlineWidth : 0, borderColor: c.line }}>
            <Text accessibilityRole={heading ? 'header' : undefined} style={{
              color: highlight ? c.accent2 : c.fg, fontSize: heading ? 13 : 15, lineHeight: heading ? 20 : 22,
              fontWeight: heading || i === 0 || highlight ? '700' : '400', textAlign: matrix && i > 0 ? 'center' : 'left',
            }}><Inline text={value} /></Text>
          </View>;
        })}
      </View>;
    })}
  </View>;
  return <View onLayout={e => setMeasured(e.nativeEvent.layout.width)}>
    {scrolls ? <Text style={{ color: c.muted, fontSize: 13, lineHeight: 21 }}>横にスクロールして続きの列を表示</Text> : null}
    <View style={[s.grid, { borderColor: c.line }]}>
      {scrolls ? <ScrollView horizontal nestedScrollEnabled>{grid}</ScrollView> : grid}
    </View>
  </View>;
}

const classificationStyles = StyleSheet.create({
  panel: { marginVertical: 8, gap: 8 },
  grid: { borderWidth: 1, borderRadius: 8, overflow: 'hidden' },
  row: { paddingHorizontal: 8, paddingVertical: 5 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
  spread: { justifyContent: 'space-between' },
  rule: { borderTopWidth: StyleSheet.hairlineWidth },
  use: { flex: 1, minWidth: 0 },
  item: { fontSize: 14, lineHeight: 22, fontWeight: '800' },
  description: { fontSize: 15, lineHeight: 22 },
  classification: { textAlign: 'center' },
  label: { fontSize: 13, lineHeight: 22, fontWeight: '800' },
});

export function StudyCheck({ title, question, answer, choice, checkId = title, onLessonLink }: { title: string; question: string; answer: string; choice?: MarkdownBlock['choice']; checkId?: string; onLessonLink?: (lesson: number) => void }) {
  const { c, resolved } = useTheme();
  const recall = useStudyRecall();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<number | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const answerInk = resolved === 'light' ? '#167443' : c.good;
  const warnInk = resolved === 'light' ? '#A93226' : '#FFB3A6';
  const links = onLessonLink ? answer.match(/→ Lesson ([\d・]+)/)?.[1].split('・').map(Number) ?? [] : [];
  const toggleExplanation = () => {
    if (!open && !submitted && choice && selected !== null) {
      setSubmitted(true);
      recall?.report(checkId, selected === choice.correct ? 'correct' : 'incorrect');
    }
    setOpen(!open);
  };
  return <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 14, backgroundColor: c.card, padding: 16, marginBottom: 16, gap: 12 }}>
    {choice ? <Text style={{ color: c.muted, fontSize: 13, lineHeight: 22 }}>選んで確認</Text> : null}
    <Text accessibilityRole="header" style={{ color: c.accent2, fontWeight: '800', fontSize: 15, lineHeight: 25 }}>{title}</Text>
    {(choice?.prompt ?? question).split('\n').map((line, i) => <Text key={i} style={{ color: c.fg, fontSize: 16, lineHeight: 28 }}><Inline text={line} /></Text>)}
    {choice ? <View accessibilityRole="radiogroup" accessibilityLabel={title + 'の選択肢'} style={{ gap: 8 }}>
      {choice.options.map((option, index) => <Pressable key={index} accessibilityRole="radio" accessibilityLabel={`${index + 1} ${option}`}
        accessibilityState={{ checked: selected === index, disabled: open || submitted }} disabled={open || submitted} onPress={() => setSelected(index)}
        style={{ minHeight: 48, borderWidth: selected === index ? 2 : 1, borderColor: selected === index ? c.accent2 : c.line,
          backgroundColor: submitted && index === choice.correct ? c.goodSoft : selected === index ? c.accentSoft : c.card2, borderRadius: 10, padding: 12 }}>
        <Text style={{ color: c.fg, fontSize: 16, lineHeight: 27 }}><Inline text={`${index + 1}. ${option}`} />{submitted && index === choice.correct ? '　✓ 正解' : ''}</Text>
      </Pressable>)}
    </View> : null}
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} accessibilityLabel={title + (open ? 'の解答・解説を閉じる' : 'の解答・解説を開く')}
      onPress={toggleExplanation} style={({ pressed }) => ({ backgroundColor: c.accentSoft, padding: 12, minHeight: 48, borderRadius: 10, opacity: pressed ? 0.7 : 1 })}>
      <Text style={{ color: c.accent2, fontSize: 15, lineHeight: 24, fontWeight: '700', textAlign: 'center' }}>{open ? '解答・解説を閉じる −' : '解答・解説を開く ＋'}</Text>
    </Pressable>
    {open ? <View style={{ borderLeftWidth: 3, borderLeftColor: answerInk, backgroundColor: c.goodSoft, padding: 12, borderRadius: 8 }}>
      {submitted && choice ? <Text accessibilityLiveRegion="polite" style={{ color: selected === choice.correct ? answerInk : warnInk, fontSize: 16, lineHeight: 27, fontWeight: '800' }}>
        {selected === choice.correct ? '✓ 正解です' : '不正解です'}
      </Text> : null}
      <Text style={{ color: c.fg, fontSize: 16, lineHeight: 28 }}><Inline text={links.length ? answer.replace(/→ Lesson [\d・]+/, '').trim() : answer} /></Text>
      {links.map(number => <Pressable key={number} accessibilityRole="button" onPress={() => onLessonLink?.(number)} style={{ minHeight: 44, paddingTop: 12 }}>
        <Text style={{ color: c.accent2, fontSize: 15, lineHeight: 25, fontWeight: '700' }}>{`Lesson ${String(number).padStart(2, '0')}で復習する ›`}</Text>
      </Pressable>)}
      {submitted ? <Pressable accessibilityRole="button" accessibilityLabel={title + 'をもう一度解く'} onPress={() => { setSelected(null); setSubmitted(false); setOpen(false); recall?.report(checkId, null); }} style={{ minHeight: 44, paddingVertical: 10 }}>
        <Text style={{ color: c.accent2, fontSize: 15, lineHeight: 24 }}>もう一度解く ↻</Text>
      </Pressable> : null}
    </View> : null}
  </View>;
}

export function StudySteps({ title, items }: { title: string; items: string[] }) {
  const { c, resolved } = useTheme();
  const ink = resolved === 'light' ? '#153852' : '#9BCBF2';
  return <View style={{ borderWidth: 1, borderColor: c.line, borderRadius: 14, padding: 14, marginVertical: 12, backgroundColor: c.card }}>
    <Text accessibilityRole="header" style={{ color: ink, fontSize: 16, lineHeight: 27, fontWeight: '800', marginBottom: 14 }}>{title}</Text>
    {items.map((item, i) => <React.Fragment key={i}>
      {i ? <Text accessibilityElementsHidden importantForAccessibility="no" style={{ color: ink, textAlign: 'center', fontSize: 24, lineHeight: 32 }}>↓</Text> : null}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 10, padding: 12, backgroundColor: c.card2, borderRadius: 10 }}>
        <Text style={{ color: ink, fontSize: 16, lineHeight: 27, fontWeight: '800' }}>{i + 1}</Text>
        <Text style={{ flex: 1, color: c.fg, fontSize: 16, lineHeight: 27 }}><Inline text={item} /></Text>
      </View>
    </React.Fragment>)}
  </View>;
}
