import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AtlasPart, AtlasSpecRow, AtlasSpecs, AtlasView } from '../data/extinguisherAtlas';
import { useTheme } from '../theme/ThemeContext';
import type { Colors } from '../theme/colors';
import type { AtlasPalette } from './atlasPalette';

export function AtlasStudyPanel({ view, section, palette }: { view: AtlasView; section: boolean; palette: AtlasPalette }) {
  const { c } = useTheme();
  const a = useMemo(() => makeStyles(c, palette), [c, palette]);
  const [showAnswer, setShowAnswer] = useState(false);
  return <View style={a.study}>
    <Text accessibilityRole="header" style={a.heading}>{section ? '断面図で見分ける' : '外観図で見分ける'}</Text>
    <Text style={a.body}>{view.text}</Text>
    {view.study && <>
      <View style={[a.note, a.clue]}>
        <Text style={[a.kicker, a.clueText]}>鑑別で見る場所</Text>
        <Text style={a.body}>{view.study.clue}</Text>
      </View>
      <View style={[a.note, a.trap]}>
        <Text style={[a.kicker, a.trapText]}>間違いやすい点</Text>
        <Text style={a.body}>{view.study.trap}</Text>
      </View>
      <View style={a.question}>
        <Text style={a.kicker}>確認問題</Text>
        <Text style={a.body}>{view.study.question}</Text>
        <Pressable accessibilityRole="button" accessibilityState={{ expanded: showAnswer }}
          onPress={() => setShowAnswer(open => !open)} style={a.answerButton}>
          <Text style={a.answerLabel}>{showAnswer ? '答えを閉じる −' : '答えを見る ＋'}</Text>
        </Pressable>
        {showAnswer && <Text accessibilityLiveRegion="polite" style={a.body}>{view.study.answer}</Text>}
      </View>
    </>}
  </View>;
}

type SpecPage = 'standards' | 'limits' | 'example';

export function AtlasSpecsPanel({ specs, palette }: { specs: AtlasSpecs; palette: AtlasPalette }) {
  const { c } = useTheme();
  const a = useMemo(() => makeStyles(c, palette), [c, palette]);
  const [open, setOpen] = useState<SpecPage | null>(null);
  const summary = [{ label: '消火薬剤', value: specs.agent }, { label: '適応火災', value: specs.fires }];
  function renderRows(rows: AtlasSpecRow[]) {
    return <View style={a.specRows}>
      {rows.map(({ label, value }, index) => <View key={label} style={[a.specRow, index > 0 && a.specRowDivider]}>
        <Text style={a.specLabel}>{label}</Text>
        <Text style={a.specValue}>{value}</Text>
      </View>)}
    </View>;
  }
  function renderSection(key: SpecPage, title: string, rows: AtlasSpecRow[], note?: string) {
    const expanded = open === key;
    return <View style={a.specGroup}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded }}
        onPress={() => setOpen(previous => previous === key ? null : key)} style={a.specToggle}>
        <Text style={a.specToggleText}>{title}</Text>
        <Text aria-hidden style={a.specIndicator}>{expanded ? '−' : '＋'}</Text>
      </Pressable>
      {expanded && <>
        {renderRows(rows)}
        {note && <Text style={a.specSource}>{note}</Text>}
      </>}
    </View>;
  }
  return <View style={a.specs}>
    <Text accessibilityRole="header" style={a.heading}>性能・規格</Text>
    {renderRows(summary)}
    {renderSection('standards', '規格上の基準', specs.standards)}
    {renderSection('limits', '設置・点検の条件', specs.limits)}
    {specs.example && renderSection('example', '実機の仕様例 · ' + specs.example.model, specs.example.rows,
      'この型式のメーカー公表値。' + specs.example.source)}
  </View>;
}

export function AtlasPartSheet({ name, part, palette, onClose }: {
  name: string; part: AtlasPart; palette: AtlasPalette; onClose: () => void;
}) {
  const { c } = useTheme();
  const insets = useSafeAreaInsets();
  const a = useMemo(() => makeStyles(c, palette), [c, palette]);
  return <Modal visible transparent animationType="fade" onRequestClose={onClose}>
    <View style={a.overlay}>
      <Pressable accessible={false} style={StyleSheet.absoluteFill} onPress={onClose} />
      <View accessibilityViewIsModal style={[a.sheet, { paddingBottom: Math.max(20, insets.bottom) }]}>
        <View style={a.sheetHeader}>
          <Text accessibilityRole="header" style={a.sheetTitle}>{name}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="部品解説を閉じる" style={a.close} onPress={onClose}>
            <Text style={a.answerLabel}>閉じる ×</Text>
          </Pressable>
        </View>
        <ScrollView bounces={false} style={a.sheetScroll} contentContainerStyle={a.sheetContent}>
          <Text style={[a.kicker, a.clueText]}>何をする部品？</Text>
          <Text style={a.body}>{part.role}</Text>
          <View style={[a.note, a.clue]}>
            <Text style={[a.kicker, a.clueText]}>鑑別・点検のポイント</Text>
            <Text style={a.body}>{part.exam}</Text>
          </View>
        </ScrollView>
      </View>
    </View>
  </Modal>;
}

function makeStyles(c: Colors, p: AtlasPalette) {
  return StyleSheet.create({
    specs: { marginTop: 20, gap: 7 },
    specRows: { backgroundColor: p.panel, borderRadius: 6, paddingHorizontal: 10 },
    specRow: { flexDirection: 'row', gap: 10, alignItems: 'flex-start', paddingVertical: 9 },
    specRowDivider: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: p.border },
    specLabel: { width: '31%', fontSize: 15, lineHeight: 23, fontWeight: '800', color: c.fg },
    specValue: { flex: 1, fontSize: 16, lineHeight: 24, color: c.fg },
    specGroup: { borderWidth: 1, borderColor: p.border, borderRadius: 7, overflow: 'hidden' },
    specToggle: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 44,
      backgroundColor: p.tag, paddingVertical: 8, paddingHorizontal: 10 },
    specToggleText: { flex: 1, fontSize: 16, fontWeight: '800', color: p.ink },
    specIndicator: { fontSize: 18, fontWeight: '800', color: p.ink },
    specSource: { fontSize: 12, lineHeight: 19, color: c.muted, paddingHorizontal: 10, paddingVertical: 8 },
    study: { marginTop: 20, gap: 12 },
    heading: { fontSize: 23, fontWeight: '900', color: c.fg },
    body: { fontSize: 17, lineHeight: 28, color: c.fg },
    kicker: { fontSize: 15, lineHeight: 23, fontWeight: '800', color: c.fg },
    note: { borderRadius: 8, padding: 12, borderLeftWidth: 3, backgroundColor: p.panel, gap: 4 },
    clue: { borderLeftColor: p.leader },
    clueText: { color: p.ink },
    trap: { borderLeftColor: p.warning },
    trapText: { color: p.warning },
    question: { borderColor: p.border, borderWidth: 1, borderRadius: 9, padding: 12, gap: 5 },
    answerButton: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center' },
    answerLabel: { color: p.ink, fontSize: 15, fontWeight: '800' },
    overlay: { flex: 1, justifyContent: 'flex-end', alignItems: 'center', backgroundColor: 'rgba(0,8,16,0.52)' },
    sheet: { width: '100%', maxWidth: 440, maxHeight: '80%', backgroundColor: p.background, borderColor: p.border,
      borderWidth: 1, borderTopWidth: 3, borderTopColor: p.leader, borderTopLeftRadius: 17, borderTopRightRadius: 17 },
    sheetHeader: { paddingHorizontal: 20, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12, borderBottomWidth: 1, borderColor: p.border },
    sheetTitle: { flex: 1, fontSize: 24, fontWeight: '900', color: c.fg, paddingVertical: 10 },
    close: { minHeight: 44, justifyContent: 'center' },
    sheetScroll: { flexGrow: 0, flexShrink: 1 },
    sheetContent: { padding: 20, gap: 10 },
  });
}
