import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { subjectColor } from '../theme/colors';

export function StudyListHeading({ title, detail, chapter }: { title: string; detail: string; chapter?: string }) {
  const s = useStyles();
  const { c } = useTheme();
  return <View style={s.viewHead}>
    {chapter && <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <View style={{ width: 16, height: 4, borderRadius: 2, backgroundColor: subjectColor(chapter, c) }} />
      <Text style={[s.eyebrow, { color: c.muted }]}>第{chapter}章</Text>
    </View>}
    <Text accessibilityRole="header" style={s.viewH2}>{title}</Text>
    <Text style={s.viewSub}>{detail}</Text>
  </View>;
}

type Props = {
  chapter: string; number: string | number; title: string; detail?: string;
  locked?: boolean; onPress: () => void; children?: React.ReactNode;
};
export function StudyListRow({ chapter, number, title, detail, locked, onPress, children }: Props) {
  const s = useStyles();
  const { c } = useTheme();
  const color = subjectColor(chapter, c);
  return <Pressable accessibilityRole="button" onPress={onPress}
    style={({ pressed }) => [s.ch, { borderLeftColor: color, borderLeftWidth: 4 }, pressed && s.pressed]}>
    <View style={[s.chNo, { backgroundColor: color + '24' }]}><Text style={[s.chNoTxt, { color: c.fg }]}>{number}</Text></View>
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text style={s.chTitle}>{title}</Text>
      {!!detail && <Text style={s.chSub}>{detail}</Text>}{children}
    </View>
    {locked ? <View style={s.proPill}><Text style={s.proPillTxt}>Pro</Text></View> : <Text style={s.chGo}>›</Text>}
  </Pressable>;
}

export function StudyChapterBar({ chapter, title, onBack }: { chapter: string; title: string; onBack: () => void }) {
  const s = useStyles();
  return <View style={s.readerBar}>
    <Pressable accessibilityRole="button" onPress={onBack} hitSlop={10} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}>
      <Text style={s.backTxt}>‹ 章の選択</Text>
    </Pressable>
    <Text style={s.qProgress} numberOfLines={1}>第{chapter}章 {title}</Text>
  </View>;
}
