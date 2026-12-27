import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';
import { useStyles, useTheme } from '../theme/ThemeContext';
import { counts, loadProgress, markNoticeRead, progress, recentAnswers, recordAnswer, subscribeProgress, type DrillChapter, type DrillQuestion, type DrillSection, type Notice } from '../data/chapterPractice';
import { savedExercise, saveExercise, discardDraft, questionTag, type ExerciseState } from '../data/quizDrafts';
import type { Question } from '../data/questions';
import { isBookmarked, toggleBookmark } from '../data/bookmarks';
import { bumpDaily, recordSnapshotIfNeeded } from '../data/stats';
import { assessPart } from '../data/practical';
import { canAccessPracticeQuestion, FREE_PRACTICE_QUESTIONS_PER_SECTION } from '../data/studyAccess';
import { PracticalQuestion } from './PracticalQuestion';
import { getFigureUri } from '../data/contentStore';
import { publishedFigureUrl } from '../data/contentOta';
import { LessonFigure } from './LessonFigure';
import { StudyChapterBar, StudyListHeading, StudyListRow } from './StudyList';
import { ImageZoom } from './ImageZoom';

function useProgress() {
  useEffect(() => { void loadProgress().catch(() => {}); }, []);
  return useSyncExternalStore(subscribeProgress, progress);
}
function Action({ title, onPress, disabled = false }: { title: string; onPress: () => void; disabled?: boolean }) {
  const s = useStyles();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
    style={[s.ghostBtn, { minHeight: 44, justifyContent: 'center', opacity: disabled ? 0.45 : 1 }]}>
    <Text style={s.ghostBtnTxt}>{title}</Text></Pressable>;
}
function Row({ title, detail, onPress, children }: { title: string; detail?: string; onPress: () => void; children?: React.ReactNode }) {
  const s = useStyles();
  return <Pressable accessibilityRole="button" onPress={onPress} style={({pressed}) => [s.card, pressed && s.pressed]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={[s.cardTitle, { flex: 1 }]}>{title}</Text>
      <Text style={s.backTxt}>›</Text>
    </View>{detail ? <Text style={s.guideBody}>{detail}</Text> : null}{children}
  </Pressable>;
}
export function HomeNotice({ notices, onOpen }: { notices: Notice[]; onOpen: () => void }) {
  const state = useProgress(), s = useStyles();
  if (!notices.length) return null;
  const unread = notices.filter(n => !state.read.includes(n.id)).length;
  return <View style={{ marginBottom: 12 }}><Row title={'お知らせ' + (unread ? '　未読 '+unread+'件' : '')} onPress={onOpen}>
    <Text style={s.guideBody}>{notices[0].title}</Text></Row></View>;
}
export function NoticeScreen({ notices, onClose, onPractice }: { notices: Notice[]; onClose: () => void; onPractice: () => void }) {
  const [id,setId] = useState<string | null>(null);
  const state = useProgress(), s = useStyles();
  const item = notices.find(n => n.id === id);
  function open(n: Notice) {
    setId(n.id);
    void markNoticeRead(n.id).catch(() => Alert.alert('既読状態を保存できませんでした', 'もう一度お知らせを開くと保存を再試行します。'));
  }
  return <ScrollView key={item?.id ?? 'list'} contentContainerStyle={{ padding: 16, gap: 12 }}>
    <Action title={item ? '‹ お知らせ一覧' : '‹ ホーム'} onPress={item ? () => setId(null) : onClose} />
    <Text style={s.viewH2}>{item?.title ?? 'お知らせ'}</Text>
    {item ? <><Text style={s.eyebrow}>{item.date.replace(/-/g,'/')}</Text><Text style={s.guideBody}>{item.body}</Text>
      {item.destination === 'practice' && <Action title="練習問題を開く" onPress={onPractice} />}</> :
      notices.length ? notices.map(n => <Row key={n.id} title={n.title} detail={n.date.replace(/-/g,'/') + (state.read.includes(n.id) ? '　既読' : '　未読')} onPress={() => open(n)} />)
      : <Text style={s.guideBody}>現在のお知らせはありません。</Text>}
  </ScrollView>;
}
type Filter = 'all' | 'wrong' | 'pending';

function accessibleQuestions(section: DrillSection, pro: boolean): DrillQuestion[] {
  return pro ? section.questions : section.questions.slice(0, FREE_PRACTICE_QUESTIONS_PER_SECTION);
}
function Summary({ items }: {items: DrillQuestion[]}) {
  const s = useStyles(), { c } = useTheme();
  const score = counts(items, useProgress().answers);
  return <View style={{gap: 5, marginTop: 5}}>
    <View style={{height: 4, borderRadius: 4, backgroundColor:c.line, overflow:'hidden'}}>
      <View style={{height:4, backgroundColor:c.good, width:`${items.length ? 100*score.correct/items.length : 0}%`}} />
    </View><Text style={s.guideBody}>○ 正解 {score.correct}　× 要復習 {score.wrong}　未回答 {score.pending}</Text>
  </View>;
}
export function PracticeExercise({ q, number, onBack, onNext, onBump, backLabel = '問題一覧', onRecord, children, session, initial, retryOnly }: {
  session?: { key: string; kind: 'chapter' | 'archive'; title: string; index: number; items: string[]; question: DrillQuestion | Question };
  initial?: ExerciseState; retryOnly?: boolean;
  q: DrillQuestion; number: number; onBack: () => void; onNext?: () => void; onBump: () => void; backLabel?: string;
  onRecord?: (correct: boolean, draft: Record<string,string>, self: Record<string,number>) => Promise<void>;
  children?: React.ReactNode;
}) {
  const s = useStyles(), { c } = useTheme();
  const [pick,setPick] = useState<number | undefined>(initial?.pick);
  const [draft,setDraft] = useState<Record<string,string>>(initial?.draft ?? {});
  const [self,setSelf] = useState<Record<string,number>>(initial?.self ?? {});
  const [revealed,setRevealed] = useState(initial?.revealed ?? false);
  const [stored,setStored] = useState(initial?.stored ?? false);
  const [busy,setBusy] = useState(false);
  const [figureWidth, setFigureWidth] = useState(0);
  const [zoom, setZoom] = useState<string | null>(null);
  const lock = useRef(false);
  const [saveFailed, setSaveFailed] = useState(false);
  function persist() {
    if (!session) return Promise.resolve();
    const { question, ...info } = session;
    if (stored && !onNext) return discardDraft(info.key);
    return saveExercise({ ...info, tag: questionTag(question), questionId: q.id, response: { pick, draft, self, revealed, stored } });
  }
  useEffect(() => {
    void persist().then(() => setSaveFailed(false), () => setSaveFailed(true));
  }, [pick, draft, self, revealed, stored]);
  function back() {
    if (!session) return onBack();
    if (stored) {
      void discardDraft(session.key).then(onBack, () => setSaveFailed(true));
      return;
    }
    Alert.alert('学習を中断しますか？', 'この問題の入力内容と続きの問題を保存できます。', [
      { text: '続ける', style: 'cancel' },
      { text: '保存して中断', onPress: () => void persist().then(onBack, () => setSaveFailed(true)) },
      { text: '解答を破棄', style: 'destructive', onPress: () => void discardDraft(session.key).then(onBack, () => setSaveFailed(true)) },
    ]);
  }
  const practical = q.practical;
  const assessments = practical?.parts.map(p => assessPart(p,draft[p.id] ?? '')) ?? [];
  const ready = !!practical || pick !== undefined;
  const hasBlanks = practical?.parts.some(p => !draft[p.id]?.trim());
  const pending = practical?.parts.some((p,i) => assessments[i].needsReview && self[p.id] === undefined);
  const ok = practical ? practical.parts.every((p,i) => (self[p.id] ?? assessments[i].earned) === assessments[i].total) : pick === q.answer;
  async function submit() {
    if (lock.current || stored || !ready) return;
    setRevealed(true);
    if (pending) return;
    if (retryOnly) { setStored(true); return; }
    lock.current = true;
    setBusy(true);
    try {
      if (onRecord) await onRecord(ok, draft, self);
      else await recordAnswer(q.id, ok);
      setStored(true);
      await bumpDaily();
      await recordSnapshotIfNeeded();
      onBump();
    }
    catch { lock.current = false; Alert.alert('履歴を保存できませんでした', '「正誤を記録する」から、同じ解答をもう一度保存できます。'); }
    finally { setBusy(false); }
  }
  return <ScrollView contentContainerStyle={{padding:16,gap:12,paddingBottom:40}} keyboardShouldPersistTaps="handled">
    <Action title={'‹ '+backLabel} onPress={back} disabled={busy} />
    {saveFailed && <Text style={s.guideBody}>中断データを保存できませんでした。</Text>}
    {retryOnly && <Text style={s.guideBody}>解き直しは成績に加算されません。</Text>}
    <Text style={s.viewH2}>問題{number}</Text>
    <Action title={isBookmarked(q.id, q.formerMockIds) ? '★ ブックマークを解除' : '☆ ブックマークに追加'}
      onPress={() => { void toggleBookmark(q.id, q.formerMockIds).then(onBump).catch(() => Alert.alert('ブックマークを保存できませんでした', 'もう一度お試しください。')); }} />
    <Text style={s.qStem}>{q.stem}</Text>
    {children}
    {q.figure ? <View onLayout={e => setFigureWidth(e.nativeEvent.layout.width)}>
      {figureWidth > 0 ? <LessonFigure uri={getFigureUri(q.figure.asset) ?? publishedFigureUrl(q.figure.asset)}
        caption={q.figure.caption} alt={q.figure.alt} width={figureWidth} onZoom={setZoom} /> : null}
    </View> : null}
    {practical ? <>{!retryOnly && <Text style={s.guideBody}>全小問に正解すると「正解」、復習する小問があれば「要復習」に記録します。</Text>}
      <PracticalQuestion practical={practical} draft={draft} onChange={(id,v)=>setDraft(d=>({...d,[id]:v}))}
        revealed={revealed} review={revealed} selfReviewed={self}
        onSelfReview={stored ? undefined : (id,n) => setSelf(prev=>({...prev,[id]:n}))} /></> :
      q.choices?.map((v,i) => <Pressable key={i} accessibilityRole="radio" accessibilityState={{checked:pick===i,disabled:revealed}}
        disabled={revealed} onPress={()=>setPick(i)} style={[s.choice,pick===i&&s.choiceSel,revealed&&i===q.answer&&s.choiceCorrect,revealed&&pick===i&&i!==q.answer&&s.choiceWrong]}>
        <Text style={s.choiceNum}>{i+1}</Text><Text style={s.choiceTxt}>{v}</Text></Pressable>)}
    {revealed && !practical && <View style={s.card}><Text style={[s.cardTitle,s.vOk]}>正答　{(q.answer ?? 0)+1}. {q.choices?.[q.answer ?? 0]}</Text>
      <Text style={s.guideBody}>{q.explain}</Text>{pick!==q.answer && pick!==undefined && !!q.whyWrong?.[pick] && <Text style={[s.guideBody,s.vNg]}>選んだ肢　{q.whyWrong[pick]}</Text>}</View>}
    {stored ? <><Text style={[s.cardTitle,{color:ok?c.good:c.warn}]}>{ok?'○ 正解':'× 不正解 · 要復習'}{!retryOnly && '　記録済み'}</Text>
      {onNext && <Action title="次の問題へ ›" onPress={onNext} disabled={busy} />}<Action title={backLabel+'へ'} onPress={back} disabled={busy}/></> :
      <Action title={busy?'記録中…':revealed?(retryOnly?'自己確認を完了する':'正誤を記録する'):hasBlanks?'未回答を含めて採点する':'採点する'} onPress={()=>void submit()} disabled={!ready || busy || (revealed && pending)} />}
    {zoom ? <ImageZoom uri={zoom} onClose={() => setZoom(null)} /> : null}
  </ScrollView>;
}
export function ChapterPracticeScreen({ chapters, pro, onPaywall, onBump, children, resumeKey }: {
  resumeKey?: string;
  chapters: DrillChapter[]; pro: boolean; onPaywall: () => void; onBump: () => void;
  children?: React.ReactNode;
}) {
  const s = useStyles(), { c } = useTheme(), state = useProgress();
  const [chapterID,setChapter] = useState(''), [sectionID,setSection] = useState('');
  const [filter,setFilter] = useState<Filter>('all');
  const [selection,setSelection] = useState<{items: DrillQuestion[]; at:number} | null>(null);
  const ch=chapters.find(x=>x.id===chapterID), sec=ch?.sections.find(x=>x.id===sectionID);
  const key = 'chapter:' + chapterID;
  function resume(chapter: DrillChapter) {
    const available = chapter.sections.flatMap(group => accessibleQuestions(group, pro));
    const saved = savedExercise('chapter:' + chapter.id, available);
    if (!saved) return;
    const byId = new Map(available.map(q => [q.id, q]));
    const items = saved.items.map(id => byId.get(id)).filter((q): q is DrillQuestion => !!q);
    const at = items.findIndex(q => q.id === saved.questionId);
    if (at < 0) return;
    setChapter(chapter.id);
    setSection(chapter.sections.find(group => group.questions.some(q => q.id === saved.questionId))?.id ?? '');
    setSelection({ items, at });
  }
  useEffect(() => {
    const target = chapters.find(chapter => 'chapter:' + chapter.id === resumeKey);
    if (target) resume(target);
  }, []);
  const batch = !!ch && !sec && filter!=='all';
  const scroll = useRef<ScrollView>(null);
  const offsets = useRef<Record<string,number>>({});
  const location=[chapterID,sectionID,filter].join('/');
  const all = ch?.sections.flatMap(section => accessibleQuestions(section, pro)) ?? [];
  const saved = ch ? savedExercise(key, all) : undefined;
  const questions = sec ? accessibleQuestions(sec, pro) : all;
  const lockedCount = sec ? sec.questions.length - questions.length : 0;
  function matches(q: DrillQuestion) {
    if (filter === 'all') return true;
    const last = recentAnswers(q, state.answers)[0];
    return filter === 'wrong' ? last?.correct === false : !last;
  }
  const visible = questions.filter(matches);
  function back() {
    if(selection)setSelection(null);
    else if(sec){setSection('');setFilter('all');}
    else if(batch)setFilter('all');
    else if(ch)setChapter('');
  }
  function questionList(group:DrillSection) {
    return accessibleQuestions(group, pro).filter(matches).map(q=>{
      const attempts = recentAnswers(q, state.answers);
      const mark = isBookmarked(q.id, q.formerMockIds) ? '　★' : '';
      return <Row key={q.id} title={'問題'+(group.questions.indexOf(q)+1)+mark} onPress={()=>setSelection({items:visible,at:visible.indexOf(q)})}>
        {attempts.length ? attempts.map((a,i)=><Text key={i} style={{color:a.correct?c.good:c.warn}}>{i?'前々回':'前回'}　{a.correct?'○ 正解':'× 不正解'}　{a.date.replace(/-/g,'/')}</Text>) : <Text style={s.guideBody}>未回答</Text>}
        <Text numberOfLines={1} style={s.guideBody}>{q.stem}</Text></Row>;
    });
  }
  if(selection){
    const q=selection.items[selection.at];
    const group = ch?.sections.find(section => section.questions.some(question => question.id === q.id));
    const index = group?.questions.findIndex(question => question.id === q.id) ?? -1;
    if (ch && index >= 0 && canAccessPracticeQuestion(index + 1, pro)) {
      const next = selection.items.findIndex((item, index) => index > selection.at && all.some(question => question.id === item.id));
      return <PracticeExercise key={q.id} q={q} number={index + 1} onBack={back} onBump={onBump}
        session={{ key, kind: 'chapter', title: '第' + ch.number + '章 ' + ch.title, index: selection.at, items: selection.items.map(item => item.id), question: q }}
        initial={saved?.questionId === q.id ? saved.response : undefined}
        onNext={next >= 0 ? () => setSelection({...selection,at:next}) : undefined}/>;
    }
  }
  const score=counts(questions,state.answers);
  const sectionList = !!ch && !sec && !batch;
  return <View style={{flex:1}}>
    {sectionList && <StudyChapterBar chapter={String(ch.number)} title={ch.title} onBack={back} />}
    <ScrollView key={location} ref={scroll} onScroll={e=>{offsets.current[location]=e.nativeEvent.contentOffset.y;}} scrollEventThrottle={80}
    onContentSizeChange={()=>{const y=offsets.current[location];if(y)scroll.current?.scrollTo({y,animated:false});}}
    contentContainerStyle={{padding:16,gap:10,paddingBottom:34}}>
    {ch && !sectionList && <Action title={sec || batch ? '‹ 節一覧' : '‹ 章一覧'} onPress={back} />}
    {(sec || batch) ? <>
      <Text style={s.eyebrow}>第{ch?.number}章{sec ? ' · 第'+sec.number+'節' : ''}</Text>
      <Text style={s.viewH2}>{sec?.title ?? (filter==='wrong'?'要復習の問題':'未回答の問題')}</Text>
    </> : <StudyListHeading chapter={ch ? String(ch.number) : undefined} title={ch?.title ?? '練習問題'}
      detail={ch ? '練習する節を選んでください。' : `全${chapters.length}章 · ${chapters.reduce((n,v)=>n+v.sections.reduce((a,t)=>a+t.questions.length,0),0)}問。${pro ? '練習したい章を選んでください。' : `各節の${FREE_PRACTICE_QUESTIONS_PER_SECTION + 1}問目以降はProが必要です。`}`} />}
    {!ch && chapters.map(v => {
      const items = v.sections.flatMap(section => accessibleQuestions(section, pro));
      const draft = savedExercise('chapter:' + v.id, items);
      const { correct, wrong } = counts(items, state.answers);
      const total = v.sections.reduce((n,t)=>n+t.questions.length,0);
      return <StudyListRow key={v.id} chapter={String(v.number)} number={v.number} title={v.title}
        detail={`${v.sections.length}節 · 全${total}問 · 回答済み ${correct+wrong}問${draft ? ' · 中断中' : ''}`}
        onPress={()=>{setChapter(v.id);setFilter('all');}} />;
    })}
    {!ch && children}
    {ch && saved && !sec && !batch && <Action title={'前回の続きから　' + (saved.index + 1) + '/' + saved.items.length + '問'} onPress={() => resume(ch)} />}
    {ch && !sec && !batch && <><Summary items={all}/><Action title={'要復習の'+score.wrong+'問'} onPress={()=>setFilter('wrong')} disabled={!score.wrong}/>
      <Action title={'未回答の'+score.pending+'問'} onPress={()=>setFilter('pending')} disabled={!score.pending}/>
      {ch.sections.map(section => {
        const available = accessibleQuestions(section, pro);
        const answered = available.length - counts(available, state.answers).pending;
        const freeCount = pro ? '' : ' · 解答可能 ' + available.length + '問';
        return <StudyListRow key={section.id} chapter={String(ch.number)} number={section.number} title={section.title}
          detail={'全'+section.questions.length+'問'+freeCount+' · 回答済み '+answered+'問'}
          onPress={() => setSection(section.id)} />;
      })}</>}
    {sec && <><View style={{flexDirection:'row',gap:8,flexWrap:'wrap'}}>{(['all','wrong','pending'] as const).map((v,i)=>
      <Action key={v} title={(filter===v?'✓ ':'')+['すべて','要復習','未回答'][i]} onPress={()=>setFilter(v)}/>)}</View>{questionList(sec)}
      {filter === 'all' && lockedCount > 0 && <Action title={`残り${lockedCount}問をProで解放する`} onPress={onPaywall} />}</>}
    {batch && ch.sections.filter(t => accessibleQuestions(t, pro).some(matches)).map(t=><View key={t.id} style={{gap:8}}>
      <Text style={s.cardTitle}>第{t.number}節　{t.title}</Text>{questionList(t)}</View>)}
    {(sec||batch)&&!visible.length&&<Text style={s.guideBody}>該当する問題はありません。</Text>}
  </ScrollView></View>;
}
