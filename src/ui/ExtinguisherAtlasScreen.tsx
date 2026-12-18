import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Defs, Path, Pattern, RadialGradient, Rect, Stop, SvgXml } from 'react-native-svg';
import { getExtinguisherAtlas, type AtlasCallout, type AtlasPart, type AtlasView } from '../data/extinguisherAtlas';
import { getFigureUri } from '../data/contentStore';
import { publishedFigureUrl } from '../data/contentOta';
import { useTheme } from '../theme/ThemeContext';
import type { Colors } from '../theme/colors';
import { AtlasPartSheet, AtlasSpecsPanel, AtlasStudyPanel } from './AtlasLearning';
import { darkAtlas, lightAtlas, type AtlasPalette } from './atlasPalette';

const bundledAtlas: Record<string, number> = {
  atlas_abc_stored_exterior_cutout: require('../../assets/figures/atlas_abc_stored_exterior_cutout.png'),
  atlas_abc_stored_section_cutout: require('../../assets/figures/atlas_abc_stored_section_cutout.png'),
  atlas_water_exterior_cutout: require('../../assets/figures/atlas_water_exterior_cutout.png'),
  atlas_water_section_cutout: require('../../assets/figures/atlas_water_section_cutout.png'),
  atlas_powder_cartridge_exterior_cutout: require('../../assets/figures/atlas_powder_cartridge_exterior_cutout.png'),
  atlas_powder_cartridge_section_cutout: require('../../assets/figures/atlas_powder_cartridge_section_cutout.png'),
  atlas_enhanced_exterior_cutout: require('../../assets/figures/atlas_enhanced_exterior_cutout.png'),
  atlas_enhanced_section_cutout: require('../../assets/figures/atlas_enhanced_section_cutout.png'),
  atlas_enhanced_cartridge_exterior_cutout: require('../../assets/figures/atlas_enhanced_cartridge_exterior_cutout.png'),
  atlas_enhanced_cartridge_section_cutout: require('../../assets/figures/atlas_enhanced_cartridge_section_cutout.png'),
  atlas_mechanical_foam_exterior_cutout: require('../../assets/figures/atlas_mechanical_foam_exterior_cutout.png'),
  atlas_mechanical_foam_section_cutout: require('../../assets/figures/atlas_mechanical_foam_section_cutout.png'),
  atlas_chemical_foam_exterior_cutout: require('../../assets/figures/atlas_chemical_foam_exterior_cutout.png'),
  atlas_chemical_foam_section_cutout: require('../../assets/figures/atlas_chemical_foam_section_cutout.png'),
  atlas_carbon_dioxide_exterior_cutout: require('../../assets/figures/atlas_carbon_dioxide_exterior_cutout.png'),
  atlas_carbon_dioxide_section_cutout: require('../../assets/figures/atlas_carbon_dioxide_section_cutout.png'),
  atlas_halon_1211_exterior_cutout: require('../../assets/figures/atlas_halon_1211_exterior_cutout.png'),
  atlas_halon_1211_section_cutout: require('../../assets/figures/atlas_halon_1211_section_cutout.png'),
  atlas_halon_exterior_cutout: require('../../assets/figures/atlas_halon_exterior_cutout.png'),
  atlas_halon_section_cutout: require('../../assets/figures/atlas_halon_section_cutout.png'),
  atlas_abc_stored_exterior: require('../../assets/figures/atlas_abc_stored_exterior.jpg'),
  atlas_water_exterior: require('../../assets/figures/atlas_water_exterior.jpg'),
  atlas_powder_cartridge_exterior: require('../../assets/figures/atlas_powder_cartridge_exterior.jpg'),
  atlas_enhanced_exterior: require('../../assets/figures/atlas_enhanced_exterior.jpg'),
  atlas_enhanced_cartridge_exterior: require('../../assets/figures/atlas_enhanced_cartridge_exterior.jpg'),
  atlas_mechanical_foam_exterior: require('../../assets/figures/atlas_mechanical_foam_exterior.jpg'),
  atlas_chemical_foam_exterior: require('../../assets/figures/atlas_chemical_foam_exterior.jpg'),
  atlas_carbon_dioxide_exterior: require('../../assets/figures/atlas_carbon_dioxide_exterior.jpg'),
  atlas_halon_1211_exterior: require('../../assets/figures/atlas_halon_1211_exterior.jpg'),
  atlas_halon_exterior: require('../../assets/figures/atlas_halon_exterior.jpg'),
  atlas_halon_1211_section: require('../../assets/figures/atlas_halon_1211_section.jpg'),
  atlas_halon_section: require('../../assets/figures/atlas_halon_section.jpg'),
  ch4_f11: require('../../assets/figures/ch4_f11.jpg'),
  ch4_f32: require('../../assets/figures/ch4_f32.jpg'),
  ch4_f12: require('../../assets/figures/ch4_f12.jpg'),
  ch4_f03: require('../../assets/figures/ch4_f03.jpg'),
  ch4_f33: require('../../assets/figures/ch4_f33.jpg'),
  ch4_f05: require('../../assets/figures/ch4_f05.jpg'),
  ch4_f04: require('../../assets/figures/ch4_f04.jpg'),
  ch4_f08: require('../../assets/figures/ch4_f08.jpg'),
};

const calloutHeight = 44;
const calloutFontSize = 16;
const calloutWidth = 28;
const sideInset = 1.5;
const calloutPadding = 3;
const markerSize = 24;

function spaceCallouts(callouts: AtlasCallout[], plateWidth: number, height: number) {
  const halfHeight = (height / 2 / plateWidth) * 100;
  const spacing = ((height + 5) / plateWidth) * 100;

  // The plate is square, so both label height and row positions use its width.
  return (['left', 'right'] as const).flatMap(side => {
    const column = callouts.map((pin, index) => ({ ...pin, number: index + 1 }))
      .filter(pin => pin.side === side).sort((a, b) => a.row - b.row);
    let nextRow = halfHeight;
    return column.map((pin, index) => {
      const lastRow = 100 - halfHeight - spacing * (column.length - index - 1);
      const row = Math.min(lastRow, Math.max(nextRow, pin.row));
      nextRow = row + spacing;
      return { ...pin, row };
    });
  });
}

function AtlasBackdrop({ palette }: { palette: AtlasPalette }) {
  return <Svg pointerEvents="none" accessible={false} viewBox="0 0 100 100" style={StyleSheet.absoluteFill}>
    <Defs>
      <RadialGradient id="atlas-surface" cx="50%" cy="42%" rx="65%" ry="65%">
        <Stop offset="0" stopColor={palette.wash} />
        <Stop offset="1" stopColor={palette.plate} />
      </RadialGradient>
      <Pattern id="atlas-grid" width={5} height={5} patternUnits="userSpaceOnUse">
        <Path d="M5 0H0V5" fill="none" stroke={palette.grid} strokeWidth={0.17} />
      </Pattern>
    </Defs>
    <Rect width={100} height={100} fill="url(#atlas-surface)" />
    <Rect width={100} height={100} fill="url(#atlas-grid)" />
    <Path d="M2.5 13V6L6 2.5H20 M80 2.5H94L97.5 6V13 M2.5 87V94L6 97.5H20 M80 97.5H94L97.5 94V87"
      fill="none" stroke={palette.leader} strokeWidth={0.65} opacity={0.85} />
    <Path d="M31 97.5H69 M31 2.5H69 M41 93H59L65 87" fill="none" stroke={palette.leader} strokeWidth={0.38} opacity={0.42} />
  </Svg>;
}

function AtlasPlate({ view, label, section, styles: a, palette, parts }: {
  view: AtlasView; label: string; section: boolean; styles: ReturnType<typeof makeStyles>;
  palette: AtlasPalette; parts: Record<string, AtlasPart>;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const [selectedPart, setSelectedPart] = useState<string | null>(null);
  const [plateWidth, setPlateWidth] = useState(0);
  const { fontScale } = useWindowDimensions();
  const candidates = ([['png', view.plate?.asset], ['jpg', view.figure]] as const).flatMap(([extension, asset]) => {
    if (!asset) return [];
    const bundled = bundledAtlas[asset];
    return [getFigureUri(asset), bundled ? Image.resolveAssetSource(bundled)?.uri : null, publishedFigureUrl(asset, extension)]
      .flatMap(uri => uri ? [{ uri, technical: extension === 'png' }] : []);
  });
  const source = candidates.find(({ uri }) => !failed.includes(uri));
  const callouts = view.plate?.callouts ?? [];
  const labelWidth = plateWidth * calloutWidth / 100 - (calloutPadding + 1) * 2;
  const charsPerLine = Math.floor(labelWidth / calloutFontSize);
  const inline = source?.technical && plateWidth >= 260 && fontScale <= 1
    && callouts.every(pin => pin.label.length <= charsPerLine * 2);
  const numbered = source?.technical && !inline && plateWidth > 0;
  const showLabelsBelow = !source?.technical || numbered;
  const positioned = inline || numbered ? spaceCallouts(callouts, plateWidth, inline ? calloutHeight : markerSize) : [];
  const lineInset = inline ? sideInset + calloutWidth : (markerSize / 2 + 5) / plateWidth * 100;
  const startX = (side: AtlasCallout['side']) => side === 'left' ? lineInset : 100 - lineInset;
  const hasPart = (name: string) => Object.prototype.hasOwnProperty.call(parts, name);
  const part = selectedPart ? parts[selectedPart] : undefined;
  function partButton(name: string, style: StyleProp<ViewStyle>, number?: number) {
    const title = <>
      {number !== undefined && <Text accessible={false} allowFontScaling={false} style={a.keyNumber}>{number}</Text>}
      <Text style={[a.calloutText, showLabelsBelow && a.keyText]}>{name}</Text>
    </>;
    if (!hasPart(name)) return <View key={name} style={style}>{title}</View>;
    return <Pressable key={name} accessibilityRole="button" accessibilityLabel={name + 'の解説'}
      onPress={() => setSelectedPart(name)} style={style}>
      {title}
    </Pressable>;
  }
  return <View style={a.gallery}>
    <View style={a.plate} onLayout={event => setPlateWidth(event.nativeEvent.layout.width)}>
      <AtlasBackdrop palette={palette} />
      {source ? <>
        <View pointerEvents="none" style={source.technical ? a.cutout : StyleSheet.absoluteFill}>
          <Image source={{ uri: source.uri }} resizeMode="contain" style={a.plateImage}
            accessible accessibilityLabel={label} onError={() => setFailed(previous => [...previous, source.uri])} />
        </View>
        {(inline || numbered) && <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
          <Svg pointerEvents="none" accessible={false} viewBox="0 0 100 100" width="100%" height="100%" style={StyleSheet.absoluteFill}>
            {positioned.map(({ label: name, x, y, row, side }) => {
              return <React.Fragment key={name}>
                <Path d={`M ${startX(side)} ${row} L ${x} ${y}`} stroke={palette.leader} strokeWidth={0.44} fill="none" />
                <Circle cx={x} cy={y} r={0.82} fill={palette.leader} stroke={palette.plate} strokeWidth={0.29} />
              </React.Fragment>;
            })}
          </Svg>
          {positioned.filter(pin => hasPart(pin.label)).map(pin => (
            <Pressable key={pin.label + '-anchor'} accessible={false} style={[a.pin, { left: `${pin.x}%`, top: `${pin.y}%` }]}
              onPress={() => setSelectedPart(pin.label)} />
          ))}
          {positioned.map(pin => inline ? partButton(pin.label, [a.callout, { top: `${pin.row}%` },
            pin.side === 'left' ? a.calloutLeft : a.calloutRight])
            : <View key={pin.label} pointerEvents="none" accessible={false}
              style={[a.pin, a.numberPin, { left: `${startX(pin.side)}%`, top: `${pin.row}%` }]}>
              <Text accessible={false} allowFontScaling={false} style={a.keyNumber}>{pin.number}</Text>
            </View>)}
        </View>}
      </> : <View accessible accessibilityRole="image" accessibilityLabel={label} style={StyleSheet.absoluteFill}>
        <SvgXml xml={view.svg} width="100%" height="100%" />
      </View>}
    </View>
    {showLabelsBelow && callouts.length > 0 && <View style={a.calloutKey}>
      {callouts.map((pin, index) => partButton(pin.label, a.keyButton, numbered ? index + 1 : undefined))}
    </View>}
    <View style={a.galleryFooter}>
      <Text style={a.caption}>{section ? '構造の再現図・内部色は識別用' : '外観の再現図'}</Text>
      {callouts.some(pin => hasPart(pin.label)) && <Text style={a.caption}>部品名をタップすると解説を表示</Text>}
    </View>
    {selectedPart && part && <AtlasPartSheet name={selectedPart} part={part} palette={palette} onClose={() => setSelectedPart(null)} />}
  </View>;
}

export function ExtinguisherAtlasScreen({ pro, onClose, onPaywall }: { pro: boolean; onClose: () => void; onPaywall: () => void }) {
  const { c, resolved } = useTheme();
  const palette = resolved === 'dark' ? darkAtlas : lightAtlas;
  const a = useMemo(() => makeStyles(c, palette), [c, palette]);
  const { entries: models, parts } = getExtinguisherAtlas(pro);
  const [id, select] = useState(models[0].id);
  const [section, setSection] = useState(true);
  const entry = models.find(item => item.id === id) ?? models[0];
  const view = section ? entry.section : entry.exterior;
  const viewKey = entry.id + (section ? ':section' : ':exterior');
  return <View style={a.screen}>
    <View style={a.bar}><Pressable accessibilityRole="button" onPress={onClose} style={a.back}><Text style={a.action}>‹ ホーム</Text></Pressable>
      <Text style={a.barTitle}>消火器図鑑</Text></View>
    <ScrollView contentContainerStyle={a.page} showsVerticalScrollIndicator={false}>
      <Text style={a.label}>機種を選ぶ</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={a.models}>{models.map(item => {
        const selected = entry.id === item.id;
        return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected }}
          onPress={() => select(item.id)} style={[a.model, selected && a.selected]}>
          <Text style={[a.modelTitle, selected && a.selectedText]}>{item.title}</Text>
          <Text style={a.sub}>{item.mechanism}</Text>
        </Pressable>;
      })}</ScrollView>
      <View style={a.head}><Text style={a.title} accessibilityRole="header">{entry.title}</Text>
        <Text style={a.kind}>{entry.mechanism}</Text></View>
      <View style={a.switch}>{[false, true].map(value =>
        <Pressable key={String(value)} accessibilityRole="tab" accessibilityState={{selected: section === value}}
          style={[a.mode, section === value && a.modeActive]} onPress={() => setSection(value)}>
          <Text style={section === value ? a.modeTextActive : a.modeText}>{value ? '断面図' : '外観図'}</Text>
        </Pressable>)}</View>
      <AtlasPlate key={viewKey} view={view} section={section} styles={a} palette={palette} parts={parts}
        label={entry.title + (section ? 'の断面図' : 'の外観図')} />
      {entry.specs && <AtlasSpecsPanel key={entry.id} specs={entry.specs} palette={palette} />}
      <AtlasStudyPanel key={viewKey} view={view} section={section} palette={palette} />
      {!pro && <Pressable accessibilityRole="button" onPress={onPaywall} style={a.more}><Text style={a.action}>Proで図鑑の全機種を見る ›</Text></Pressable>}
    </ScrollView>
  </View>;
}

function makeStyles(c: Colors, palette: AtlasPalette) {
  return StyleSheet.create({
    screen:{flex:1,backgroundColor:palette.background},bar:{paddingHorizontal:16,minHeight:50,flexDirection:'row',alignItems:'center',gap:20,borderBottomWidth:1,borderColor:c.line},
    back:{minHeight:44,justifyContent:'center'},barTitle:{fontSize:16,fontWeight:'700',color:c.fg},action:{fontSize:15,fontWeight:'700',color:c.accent2},
    page:{padding:16,paddingBottom:36},label:{fontSize:14,fontWeight:'700',color:c.muted,marginBottom:8},
    models:{gap:8,paddingVertical:1},model:{borderRadius:8,borderWidth:1,borderColor:c.line,paddingVertical:7,paddingHorizontal:9,backgroundColor:palette.panel,minHeight:48},
    selected:{borderColor:palette.leader,backgroundColor:palette.active},modelTitle:{fontSize:15,fontWeight:'700',color:c.fg},selectedText:{color:palette.ink},sub:{fontSize:12,color:c.muted},
    head:{marginTop:18,gap:6,borderLeftWidth:3,borderLeftColor:palette.leader,paddingLeft:10},title:{fontSize:27,fontWeight:'800',color:c.fg},kind:{fontSize:13,fontWeight:'700',color:palette.ink},
    switch:{flexDirection:'row',marginTop:13,marginBottom:10,padding:3,borderRadius:9,backgroundColor:c.card2},mode:{flex:1,minHeight:44,justifyContent:'center',alignItems:'center',borderRadius:7},modeActive:{backgroundColor:palette.active},modeText:{color:c.muted,fontWeight:'600'},modeTextActive:{color:palette.ink,fontWeight:'800'},
    gallery: { borderWidth: 1, borderColor: palette.border, borderRadius: 9, overflow: 'hidden', backgroundColor: palette.panel },
    plate: { width: '100%', aspectRatio: 1 },
    plateImage: { width: '100%', height: '100%' },
    cutout: { position: 'absolute', left: '13%', right: '13%', top: '5%', bottom: '5%' },
    callout: { position: 'absolute', width: `${calloutWidth}%`, transform: [{ translateY: -calloutHeight / 2 }],
      minHeight: calloutHeight, justifyContent: 'center', alignItems: 'center', paddingHorizontal: calloutPadding,
      backgroundColor: palette.tag, borderWidth: 1, borderColor: palette.border, borderRadius: 5 },
    calloutLeft: { left: `${sideInset}%` },
    calloutRight: { right: `${sideInset}%` },
    calloutText: { color: palette.ink, fontSize: calloutFontSize, lineHeight: 20, fontWeight: '800', textAlign: 'center' },
    pin: { position: 'absolute', width: markerSize, height: markerSize,
      transform: [{ translateX: -markerSize / 2 }, { translateY: -markerSize / 2 }] },
    numberPin: { borderRadius: markerSize / 2, borderWidth: 1, borderColor: palette.leader, backgroundColor: palette.tag,
      justifyContent: 'center', alignItems: 'center' },
    calloutKey: { padding: 10, gap: 6, borderTopWidth: StyleSheet.hairlineWidth, borderColor: palette.border },
    keyButton: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10,
      paddingVertical: 8, borderRadius: 5, backgroundColor: palette.tag },
    keyNumber: { minWidth: 24, textAlign: 'center', color: palette.ink, fontSize: 14, fontWeight: '800' },
    keyText: { flex: 1, textAlign: 'left' },
    galleryFooter: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', borderTopWidth: 1, borderColor: palette.border, padding: 10, gap: 8 },
    caption: { fontSize: 14, color: c.muted },
    more:{marginTop:24,borderTopWidth:1,borderColor:c.line,paddingVertical:14},
  });
}
