import React, { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { availableExtinguishers, type AtlasView } from '../data/extinguisherAtlas';
import { getFigureUri } from '../data/contentStore';
import { publishedFigureUrl } from '../data/contentOta';
import { ImageZoom } from './ImageZoom';

const bundledDetails: Record<string, number> = {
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

function AtlasPlate({ view }: { view: AtlasView }) {
  const [failed, setFailed] = useState('');
  const uri = view.figure ? getFigureUri(view.figure) ?? publishedFigureUrl(view.figure) : undefined;
  return uri && uri !== failed
    ? <Image source={{ uri }} resizeMode="contain" style={{ width:'100%', height:'100%' }} onError={() => setFailed(uri)} />
    : <SvgXml xml={view.svg} width="100%" height="100%" />;
}

function DetailPlate({ asset }: { asset: string }) {
  const [open, setOpen] = useState(false);
  const fallback = bundledDetails[asset] ? Image.resolveAssetSource(bundledDetails[asset])?.uri : undefined;
  const uri = getFigureUri(asset) ?? fallback ?? publishedFigureUrl(asset);
  return <>
    <Pressable accessibilityRole="button" style={a.more} onPress={() => setOpen(true)}><Text style={a.action}>詳しい部品図を拡大 ›</Text></Pressable>
    {open && <ImageZoom uri={uri} onClose={() => setOpen(false)} />}
  </>;
}

export function ExtinguisherAtlasScreen({ pro, onClose, onPaywall }: { pro: boolean; onClose: () => void; onPaywall: () => void }) {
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
      <View accessible accessibilityRole="image" accessibilityLabel={entry.title+'の'+(section?'断面図。':'外観図。')+view.text}
        style={a.plate}><AtlasPlate view={view} /></View>
      <Text style={a.caption}>代表的な構造を示す模式図。内部の色は識別用です。</Text>
      <Text style={a.focus}>{section ? '内部のしくみ' : '外観の見どころ'}</Text>
      <Text style={a.explain}>{view.text}</Text>
      {entry.detailFigure && <DetailPlate key={entry.id} asset={entry.detailFigure} />}
      {!pro && <Pressable accessibilityRole="button" onPress={onPaywall} style={a.more}><Text style={a.action}>Proで図鑑の全機種を見る ›</Text></Pressable>}
    </ScrollView>
  </View>;
}

const a = StyleSheet.create({
  screen:{flex:1,backgroundColor:'#0e1b21'},bar:{paddingHorizontal:16,minHeight:50,flexDirection:'row',alignItems:'center',gap:20,borderBottomWidth:1,borderColor:'#314149'},
  back:{minHeight:44,justifyContent:'center'},barTitle:{fontSize:16,fontWeight:'700',color:'#edf4f2'},action:{fontSize:15,fontWeight:'700',color:'#91ddd0'},
  page:{padding:16,paddingBottom:36},label:{fontSize:14,fontWeight:'700',color:'#b4c8cd',marginBottom:8},
  models:{flexDirection:'row',flexWrap:'wrap',gap:6},model:{borderRadius:8,borderWidth:1,borderColor:'#32464d',paddingVertical:7,paddingHorizontal:9,backgroundColor:'#17272d',minHeight:44},
  selected:{borderColor:'#7acabb',backgroundColor:'#203d3e'},modelTitle:{fontSize:13,fontWeight:'700',color:'#e4eceb'},selectedText:{color:'#a9eee0'},sub:{fontSize:11,color:'#b4c8cd'},
  head:{marginTop:22,gap:3},title:{fontSize:25,fontWeight:'800',color:'#f2f5ed'},kind:{fontSize:14,color:'#9ad5c9'},
  switch:{flexDirection:'row',alignSelf:'flex-start',marginTop:12,padding:3,borderRadius:9,backgroundColor:'#23343a'},mode:{paddingHorizontal:19,minHeight:40,justifyContent:'center',borderRadius:7},modeActive:{backgroundColor:'#b8e5d9'},modeText:{color:'#d2dcdf',fontWeight:'600'},modeTextActive:{color:'#122d30',fontWeight:'800'},
  plate:{width:'100%',aspectRatio:342/285,marginTop:10},caption:{fontSize:12,color:'#a8bec3',marginTop:4},
  focus:{fontSize:18,color:'#edf3ee',fontWeight:'700',marginTop:18},explain:{fontSize:16,lineHeight:26,color:'#d5e2e2',marginTop:6},
  more:{marginTop:24,borderTopWidth:1,borderColor:'#32464d',paddingVertical:14},
});
