import React, { useMemo, useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { availableExtinguishers, type AtlasView } from '../data/extinguisherAtlas';
import { getFigureUri } from '../data/contentStore';
import { publishedFigureUrl } from '../data/contentOta';
import { useTheme } from '../theme/ThemeContext';
import type { Colors } from '../theme/colors';
import { ImageZoom } from './ImageZoom';

const bundledAtlas: Record<string, number> = {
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

function AtlasPlate({ view, label }: { view: AtlasView; label: string }) {
  const [failed, setFailed] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const asset = view.figure;
  const bundled = asset ? bundledAtlas[asset] : undefined;
  const uri = asset ? [
    getFigureUri(asset),
    bundled ? Image.resolveAssetSource(bundled)?.uri : null,
    publishedFigureUrl(asset),
  ].find(candidate => candidate && !failed.includes(candidate)) : undefined;

  if (!uri) {
    return <View accessible accessibilityRole="image" accessibilityLabel={label} style={StyleSheet.absoluteFill}>
      <SvgXml xml={view.svg} width="100%" height="100%" />
    </View>;
  }

  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={label + 'を拡大'} style={StyleSheet.absoluteFill}
      onPress={() => setOpen(true)}>
      <Image source={{ uri }} resizeMode="contain" style={{ width: '100%', height: '100%' }}
        onError={() => { setOpen(false); setFailed(previous => [...previous, uri]); }} />
    </Pressable>
    {open && <ImageZoom uri={uri} onClose={() => setOpen(false)} />}
  </>;
}

function DetailPlate({ asset, styles: a }: { asset: string; styles: ReturnType<typeof makeStyles> }) {
  const [open, setOpen] = useState(false);
  const fallback = bundledAtlas[asset] ? Image.resolveAssetSource(bundledAtlas[asset])?.uri : undefined;
  const uri = getFigureUri(asset) ?? fallback ?? publishedFigureUrl(asset);
  return <>
    <Pressable accessibilityRole="button" style={a.more} onPress={() => setOpen(true)}><Text style={a.action}>詳しい部品図を拡大 ›</Text></Pressable>
    {open && <ImageZoom uri={uri} onClose={() => setOpen(false)} />}
  </>;
}

export function ExtinguisherAtlasScreen({ pro, onClose, onPaywall }: { pro: boolean; onClose: () => void; onPaywall: () => void }) {
  const { c } = useTheme();
  const a = useMemo(() => makeStyles(c), [c]);
  const models = availableExtinguishers(pro);
  const [id, select] = useState(models[0].id);
  const [section, setSection] = useState(true);
  const entry = models.find(item => item.id === id) ?? models[0];
  const view = section ? entry.section : entry.exterior;
  return <View style={a.screen}>
    <View style={a.bar}><Pressable accessibilityRole="button" onPress={onClose} style={a.back}><Text style={a.action}>‹ ホーム</Text></Pressable>
      <Text style={a.barTitle}>消火器図鑑</Text></View>
    <ScrollView contentContainerStyle={a.page}>
      <Text style={a.label}>機種を選ぶ</Text>
      <View style={a.models}>{models.map(item => {
        const selected = entry.id === item.id;
        return <Pressable key={item.id} accessibilityRole="button" accessibilityState={{ selected }}
          onPress={() => select(item.id)} style={[a.model, selected && a.selected]}>
          <Text style={[a.modelTitle, selected && a.selectedText]}>{item.title}</Text>
          <Text style={a.sub}>{item.mechanism}</Text>
        </Pressable>;
      })}</View>
      <View style={a.head}><Text style={a.title} accessibilityRole="header">{entry.title}</Text>
        <Text style={a.kind}>{entry.mechanism}</Text></View>
      <View style={a.switch}>{[false, true].map(value =>
        <Pressable key={String(value)} accessibilityRole="tab" accessibilityState={{selected: section === value}}
          style={[a.mode, section === value && a.modeActive]} onPress={() => setSection(value)}>
          <Text style={section === value ? a.modeTextActive : a.modeText}>{value ? '断面図' : '外観図'}</Text>
        </Pressable>)}</View>
      <View style={[a.plate, section && a.sectionPlate]}>
        <AtlasPlate key={entry.id + (section ? ':section' : ':exterior')} view={view}
          label={entry.title + (section ? 'の断面図' : 'の外観図')} />
      </View>
      <Text style={a.caption}>{section
        ? '代表的な構造の再現図。内部の色は識別用です。'
        : '外観の再現図。実機の種類は銘板で確認します。'}</Text>
      <Text style={a.focus}>{section ? '内部のしくみ' : '外観の見どころ'}</Text>
      <Text style={a.explain}>{view.text}</Text>
      {entry.detailFigure && entry.detailFigure !== view.figure && <DetailPlate key={entry.id} asset={entry.detailFigure} styles={a} />}
      {!pro && <Pressable accessibilityRole="button" onPress={onPaywall} style={a.more}><Text style={a.action}>Proで図鑑の全機種を見る ›</Text></Pressable>}
    </ScrollView>
  </View>;
}

function makeStyles(c: Colors) {
  return StyleSheet.create({
    screen:{flex:1,backgroundColor:c.bg},bar:{paddingHorizontal:16,minHeight:50,flexDirection:'row',alignItems:'center',gap:20,borderBottomWidth:1,borderColor:c.line},
    back:{minHeight:44,justifyContent:'center'},barTitle:{fontSize:16,fontWeight:'700',color:c.fg},action:{fontSize:15,fontWeight:'700',color:c.accent2},
    page:{padding:16,paddingBottom:36},label:{fontSize:14,fontWeight:'700',color:c.muted,marginBottom:8},
    models:{flexDirection:'row',flexWrap:'wrap',gap:6},model:{borderRadius:8,borderWidth:1,borderColor:c.line,paddingVertical:7,paddingHorizontal:9,backgroundColor:c.card,minHeight:44},
    selected:{borderColor:c.accent2,backgroundColor:c.accentSoft},modelTitle:{fontSize:13,fontWeight:'700',color:c.fg},selectedText:{color:c.accent2},sub:{fontSize:11,color:c.muted},
    head:{marginTop:22,gap:3},title:{fontSize:25,fontWeight:'800',color:c.fg},kind:{fontSize:14,color:c.accent2},
    switch:{flexDirection:'row',alignSelf:'flex-start',marginTop:12,padding:3,borderRadius:9,backgroundColor:c.card2},mode:{paddingHorizontal:19,minHeight:40,justifyContent:'center',borderRadius:7},modeActive:{backgroundColor:c.accentSoft},modeText:{color:c.muted,fontWeight:'600'},modeTextActive:{color:c.accent2,fontWeight:'800'},
    plate:{width:'100%',aspectRatio:1,marginTop:10,borderRadius:12,overflow:'hidden',backgroundColor:c.card},
    sectionPlate:{aspectRatio:342/285},caption:{fontSize:12,color:c.muted,marginTop:4},
    focus:{fontSize:18,color:c.fg,fontWeight:'700',marginTop:18},explain:{fontSize:16,lineHeight:26,color:c.fg,marginTop:6},
    more:{marginTop:24,borderTopWidth:1,borderColor:c.line,paddingVertical:14},
  });
}
