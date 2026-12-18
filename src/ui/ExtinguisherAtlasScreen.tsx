import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, SvgXml } from 'react-native-svg';
import { availableExtinguishers, type AtlasView } from '../data/extinguisherAtlas';
import { getFigureUri } from '../data/contentStore';
import { publishedFigureUrl } from '../data/contentOta';
import { useTheme } from '../theme/ThemeContext';
import type { Colors } from '../theme/colors';
import { ImageZoom } from './ImageZoom';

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
  ch4_f09: require('../../assets/figures/ch4_f09.jpg'),
};

function AtlasPlate({ view, label, section, styles: a, leaderColor, plateBackground }: {
  view: AtlasView; label: string; section: boolean; styles: ReturnType<typeof makeStyles>; leaderColor: string; plateBackground: string;
}) {
  const [failed, setFailed] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const candidates = ([['png', view.plate?.asset], ['jpg', view.figure]] as const).flatMap(([extension, asset]) => {
    if (!asset) return [];
    const bundled = bundledAtlas[asset];
    return [getFigureUri(asset), bundled ? Image.resolveAssetSource(bundled)?.uri : null, publishedFigureUrl(asset, extension)]
      .flatMap(uri => uri ? [{ uri, technical: extension === 'png' }] : []);
  });
  const source = candidates.find(({ uri }) => !failed.includes(uri));
  const callouts = source?.technical ? view.plate?.callouts ?? [] : [];
  const renderPlate = (onError: () => void) => source ? (
    <>
      <View style={source.technical ? a.cutout : StyleSheet.absoluteFill}>
        <Image source={{ uri: source.uri }} resizeMode="contain" style={a.plateImage} onError={onError} />
      </View>
      {source.technical && <View pointerEvents="none" style={StyleSheet.absoluteFill} accessible={false}>
        <Svg viewBox="0 0 100 100" width="100%" height="100%" style={StyleSheet.absoluteFill}>
          {callouts.map(({ label: name, x, y, row, side }) => {
            const start = side === 'left' ? 21 : 79;
            const jog = side === 'left' ? 25 : 75;
            return <React.Fragment key={name}>
              <Path d={`M ${start} ${row} H ${jog} L ${x} ${y}`} stroke={leaderColor} strokeWidth={0.33} fill="none" />
              <Circle cx={x} cy={y} r={0.82} fill={leaderColor} stroke={plateBackground} strokeWidth={0.29} />
            </React.Fragment>;
          })}
        </Svg>
        {callouts.map(pin => <View key={pin.label} style={[a.callout, { top: `${pin.row}%` }, pin.side === 'left' ? a.calloutLeft : a.calloutRight]}>
          <Text style={a.calloutText} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.78}>{pin.label}</Text>
        </View>)}
      </View>}
    </>
  ) : <SvgXml xml={view.svg} width="100%" height="100%" />;

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={label + 'を拡大'}
      accessibilityHint={callouts.map(pin => pin.label).join('、')} style={a.gallery} onPress={() => setOpen(true)}>
      <View pointerEvents="none" style={a.plate}>
        {renderPlate(() => {
          if (source) setFailed(previous => [...previous, source.uri]);
        })}
      </View>
      <View style={a.galleryFooter}>
        <Text style={a.caption}>{section ? '構造の再現図・内部色は識別用' : '外観の再現図'}</Text>
        <Text style={a.zoomLabel}>タップで拡大 ＋</Text>
      </View>
    </Pressable>
    {open && (source && !source.technical
      ? <ImageZoom uri={source.uri} onClose={() => setOpen(false)} followTheme />
      : <ImageZoom artwork={{ size: { width: 1, height: 1 }, render: renderPlate }}
          onClose={() => setOpen(false)} followTheme />)}
  </>;
}

function DetailPlate({ asset, styles: a }: { asset: string; styles: ReturnType<typeof makeStyles> }) {
  const [open, setOpen] = useState(false);
  const fallback = bundledAtlas[asset] ? Image.resolveAssetSource(bundledAtlas[asset])?.uri : undefined;
  const uri = getFigureUri(asset) ?? fallback ?? publishedFigureUrl(asset);
  return <>
    <Pressable accessibilityRole="button" style={a.more} onPress={() => setOpen(true)}><Text style={a.action}>詳しい部品図を拡大 ›</Text></Pressable>
    {open && <ImageZoom uri={uri} onClose={() => setOpen(false)} followTheme />}
  </>;
}

export function ExtinguisherAtlasScreen({ pro, onClose, onPaywall }: { pro: boolean; onClose: () => void; onPaywall: () => void }) {
  const { c, resolved } = useTheme();
  const palette = resolved === 'dark' ? darkPlate : lightPlate;
  const a = useMemo(() => makeStyles(c, palette), [c, palette]);
  const models = availableExtinguishers(pro);
  const [id, select] = useState(models[0].id);
  const [section, setSection] = useState(true);
  const entry = models.find(item => item.id === id) ?? models[0];
  const view = section ? entry.section : entry.exterior;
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
      <AtlasPlate key={entry.id + (section ? ':section' : ':exterior')} view={view} section={section} styles={a}
        leaderColor={palette.leader} plateBackground={palette.background}
        label={entry.title + (section ? 'の断面図' : 'の外観図')} />
      <Text style={a.focus}>{section ? '内部のしくみ' : '外観の見どころ'}</Text>
      <Text style={a.explain}>{view.text}</Text>
      {entry.detailFigure && entry.detailFigure !== view.figure && <DetailPlate key={entry.id} asset={entry.detailFigure} styles={a} />}
      {!pro && <Pressable accessibilityRole="button" onPress={onPaywall} style={a.more}><Text style={a.action}>Proで図鑑の全機種を見る ›</Text></Pressable>}
    </ScrollView>
  </View>;
}

const darkPlate = {
  background: '#0C0E12', ink: '#A9F5D1', leader: '#72C9AA', tag: '#132720', border: '#283D3C',
};
const lightPlate = {
  background: '#FFFFFF', ink: '#075B48', leader: '#307D69', tag: '#EAF5F0', border: '#C8DDD5',
};

function makeStyles(c: Colors, palette: typeof darkPlate) {
  return StyleSheet.create({
    screen:{flex:1,backgroundColor:palette.background},bar:{paddingHorizontal:16,minHeight:50,flexDirection:'row',alignItems:'center',gap:20,borderBottomWidth:1,borderColor:c.line},
    back:{minHeight:44,justifyContent:'center'},barTitle:{fontSize:16,fontWeight:'700',color:c.fg},action:{fontSize:15,fontWeight:'700',color:c.accent2},
    page:{padding:16,paddingBottom:36},label:{fontSize:14,fontWeight:'700',color:c.muted,marginBottom:8},
    models:{gap:8,paddingVertical:1},model:{borderRadius:8,borderWidth:1,borderColor:c.line,paddingVertical:7,paddingHorizontal:9,backgroundColor:c.card,minHeight:44},
    selected:{borderColor:palette.leader,backgroundColor:palette.tag},modelTitle:{fontSize:13,fontWeight:'700',color:c.fg},selectedText:{color:palette.ink},sub:{fontSize:11,color:c.muted},
    head:{marginTop:18,gap:6,borderLeftWidth:3,borderLeftColor:palette.leader,paddingLeft:10},title:{fontSize:25,fontWeight:'800',color:c.fg},kind:{fontSize:13,fontWeight:'700',color:palette.ink},
    switch:{flexDirection:'row',marginTop:13,marginBottom:10,padding:3,borderRadius:9,backgroundColor:c.card2},mode:{flex:1,minHeight:38,justifyContent:'center',alignItems:'center',borderRadius:7},modeActive:{backgroundColor:palette.tag},modeText:{color:c.muted,fontWeight:'600'},modeTextActive:{color:palette.ink,fontWeight:'800'},
    gallery: { borderWidth: 1, borderColor: palette.border, borderRadius: 12, overflow: 'hidden', backgroundColor: palette.background },
    plate: { width: '100%', aspectRatio: 1 },
    plateImage: { width: '100%', height: '100%' },
    cutout: { position: 'absolute', left: '13%', right: '13%', top: '5%', bottom: '5%' },
    callout: { position: 'absolute', width: '19.5%', transform: [{ translateY: -11 }], minHeight: 22,
      justifyContent: 'center', alignItems: 'center', paddingHorizontal: 2, backgroundColor: palette.tag,
      borderWidth: StyleSheet.hairlineWidth, borderColor: palette.border, borderRadius: 4 },
    calloutLeft: { left: '1.5%' },
    calloutRight: { right: '1.5%' },
    calloutText: { color: palette.ink, fontSize: 10, lineHeight: 12, fontWeight: '800', textAlign: 'center' },
    galleryFooter: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: palette.border, paddingHorizontal: 10, paddingVertical: 7 },
    caption: { fontSize: 11, color: c.muted },
    zoomLabel: { fontSize: 12, fontWeight: '800', color: palette.ink },
    focus:{fontSize:18,color:c.fg,fontWeight:'700',marginTop:18},explain:{fontSize:16,lineHeight:26,color:c.fg,marginTop:6},
    more:{marginTop:24,borderTopWidth:1,borderColor:c.line,paddingVertical:14},
  });
}
