import React from 'react';
import { Alert, Linking, Text, View } from 'react-native';
import { getAllQuestions } from '../data/questions';
import { getPracticeChapters } from '../data/chapterPractice';
import { useStyles, useTheme } from '../theme/ThemeContext';

export function PracticalPhotoCredits() {
  const { c } = useTheme();
  const s = useStyles();
  const credits = new Map<string, { caption: string; url: string }>();
  const practice = getPracticeChapters().flatMap(ch => ch.sections.flatMap(s => s.questions));
  for (const { practical } of [...getAllQuestions(), ...practice]) {
    if (practical?.sourceUrl) {
      const { sourceUrl: url, caption } = practical;
      credits.set(JSON.stringify([url, caption]), { url, caption });
    }
  }
  if (!credits.size) return null;
  return <View style={{ padding: 16, gap: 6 }}>
    <Text style={s.setLabel}>鑑別問題の写真</Text>
    {Array.from(credits, ([key, { caption, url }]) => <Text key={key} style={[s.guideBody, { color: c.muted }]}>
      {caption}{' '}
      <Text accessibilityRole="link" style={{ color: c.accent2, textDecorationLine: 'underline' }}
        onPress={() => Linking.openURL(url).catch(() => Alert.alert('資料を開けませんでした', '通信環境を確認して、もう一度お試しください。'))}>原資料を開く</Text>
    </Text>)}
  </View>;
}
