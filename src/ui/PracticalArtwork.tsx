import React, { useState } from 'react';
import { Image, View, type ImageSourcePropType } from 'react-native';
import { SvgXml } from 'react-native-svg';
import type { Practical } from '../data/questions';

type Props = {
  practical: Practical; source?: ImageSourcePropType; zoom?: boolean; onError?: () => void;
};
export function PracticalArtwork({ practical, source, zoom, onError }: Props) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const width = zoom ? 960 : '100%';
  const height = zoom ? 640 : '100%';
  if (!source) return <SvgXml xml={practical.image} width={width} height={height} />;
  const crop = practical.imageCrop;
  if (!crop) return <Image source={source} onError={onError} accessibilityLabel="鑑別問題の図" resizeMode="contain"
    style={{ width: zoom ? 1536 : '100%', height: zoom ? 1024 : '100%' }} />;

  const scale = Math.min(size.width / crop.width, size.height / crop.height);
  return <View style={{ width, height, alignItems: 'center', justifyContent: 'center' }}
    onLayout={({nativeEvent: {layout}}) => setSize(prev => prev.width === layout.width && prev.height === layout.height
      ? prev : { width: layout.width, height: layout.height })}>
    {scale > 0 && <View style={{ width: crop.width * scale, height: crop.height * scale, overflow: 'hidden' }}>
      <Image source={source} onError={onError} accessibilityLabel="鑑別問題の観察範囲" resizeMode="stretch"
        style={{ position: 'absolute', left: -crop.x * scale, top: -crop.y * scale,
          width: crop.sourceWidth * scale, height: crop.sourceHeight * scale }} />
    </View>}
  </View>;
}
