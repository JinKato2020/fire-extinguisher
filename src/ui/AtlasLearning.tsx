import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { AtlasPart, AtlasView } from '../data/extinguisherAtlas';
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
