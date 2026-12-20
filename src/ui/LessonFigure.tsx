import React, { useEffect, useState } from 'react';
import { Image, Pressable, Text, View } from 'react-native';
import { useTheme } from '../theme/ThemeContext';

/** Preserve natural proportions: tall tables must not shrink inside a landscape slot. */
export function LessonFigure({ uri, caption, alt, width, onZoom, captionSize = 12 }: {
  uri: string | null; caption: string; alt?: string; width: number; onZoom?: (uri: string) => void; captionSize?: number;
}) {
  const { c } = useTheme();
  const [ratio, setRatio] = useState(1.5);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    setRatio(1.5);
    setStatus('loading');
  }, [uri]);
  const imageStyle = { width, height: width / ratio, backgroundColor: '#fff', borderRadius: 10 };
  const ready = status === 'ready';
  const figure = uri && status !== 'failed' ? <>
    <Image source={{ uri }} style={imageStyle} resizeMode="contain"
      accessible={!onZoom} accessibilityLabel={onZoom ? undefined : alt || caption || '教材の図'}
      onLoad={e => {
        const { width: w, height: h } = e.nativeEvent.source;
        if (w > 0 && h > 0) setRatio(w / h);
        setStatus('ready');
      }}
      onError={() => setStatus('failed')} />
    {(!ready || onZoom) && <Text
      style={{ color: ready ? c.accent2 : c.muted, fontSize: captionSize, lineHeight: captionSize + 8, fontWeight: '700', marginTop: 5 }}>
      {ready ? 'タップして拡大・ピンチで細部を確認' : '図を読み込み中…'}
    </Text>}
  </> : null;
  return <View style={{ marginVertical: 12, alignSelf: 'center', maxWidth: '100%' }}>
    {figure ? uri && onZoom
      ? <Pressable disabled={!ready} onPress={() => onZoom(uri)} accessibilityRole="button"
          accessibilityLabel={`${alt || caption || '図表'}${ready ? 'を全画面で拡大' : 'を読み込み中'}`}
          accessibilityHint={ready ? '拡大後はピンチ操作で文字や矢印を確認できます' : undefined}>
          {figure}
        </Pressable>
      : figure : <View style={[imageStyle, { backgroundColor: c.card, borderWidth: 1, borderColor: c.line, alignItems: 'center', justifyContent: 'center' }]}>
      <Text style={{ color: c.muted, fontSize: 13 }}>{status === 'failed' ? '図を読み込めませんでした' : '図は未取得です'}</Text>
    </View>}
    {caption ? <Text style={{ color: c.muted, fontSize: captionSize, lineHeight: captionSize + 8, marginTop: 4 }}>{'図：' + caption}</Text> : null}
  </View>;
}
