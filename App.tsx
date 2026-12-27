import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View, Text, ScrollView, Pressable, Image, TextInput,
  useWindowDimensions, PanResponder, Alert, ActivityIndicator, Modal, Switch, AppState,
} from 'react-native';
import type { PurchasesPackage } from 'react-native-purchases';
import { initPurchases, isProActive, subscribePro, getProPackage, purchasePro, restorePro, canUseFreePreview, isFreePreviewEnabled, setFreePreviewEnabled } from './src/data/purchases';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BUILD_NUMBER } from './src/buildInfo';
import * as Application from 'expo-application';
import { initLaunchAccess, isLaunchFreeActive, launchAccessStatus } from './src/data/launchAccess';
import { canAccessPaper, canAccessPracticeQuestion, canReadLesson, freeLessonLimit, FREE_GLOSSARY_TERMS_PER_CHAPTER, FREE_MOCK_COUNT, FREE_PRACTICE_QUESTIONS_PER_SECTION } from './src/data/studyAccess';
import { initFeedback, openAppReview, feedbackDevToolsAvailable, triggerReviewForDevelopment } from './src/data/feedback';
import { FeedbackCard } from './src/ui/FeedbackCard';
import { useStudyFeedback } from './src/ui/useStudyFeedback';
import { startStudyFeedback, blockStudyFeedback, noteFeedbackInteraction } from './src/data/studyFeedback';
import { ExamDateScreen, DeveloperMessage } from './src/ui/HomeScreen';
import { ExamGuideScreen } from './src/ui/ExamGuideScreen';
import { activityState, bodyTag, initActivity, rememberLesson } from './src/data/studyActivity';
import { useReadingActivity } from './src/ui/useStudyActivity';
import { PracticalAssessment } from './src/ui/PracticalAssessment';
import { PracticalQuestion } from './src/ui/PracticalQuestion';
import { ChapterPracticeScreen, HomeNotice, NoticeScreen, PracticeExercise } from './src/ui/ChapterPracticeScreen';
import { getNotices, getPracticeChapters, loadProgress, type DrillChapter, type Notice } from './src/data/chapterPractice';
import { assessmentSummary, gradePractical, type Points, questionStem, sectionScores, practicePassed } from './src/data/practical';
import { ExamAttempt, type ExamAnswer } from './src/data/examAttempt';
import { EXAM_DURATION_SECONDS, remainingSeconds, formatExamTime } from './src/data/examTiming';
import { initContent } from './src/data/initContent';
import { getChapters, type Chapter } from './src/data/chapters';
import { getFigureUri } from './src/data/contentStore';
import { ImageZoom } from './src/ui/ImageZoom';
import { LessonStudy } from './src/ui/LessonStudy';
import { parseLessons } from './src/ui/lessons';
import { archiveYears, getPaperGroups, getQuizSets, getQuestions, getAllQuestions, type Question, type QuizSet } from './src/data/questions';
import { loadDrafts, savedDrafts, savedExam, savedExercise, discardDraft, saveExam, type StudyDraft, type ExamDraft } from './src/data/quizDrafts';
import { loadHistory, recordExam, recordAnswer, updateReviewedPoints, selectReview, getRec } from './src/data/history';
import { GlossaryScreen } from './src/ui/GlossaryScreen';
import {
  loadBookmarks, isBookmarked, toggleBookmark, bookmarkedIds,
} from './src/data/bookmarks';
import { loadExamDate, daysLeft, examDateText } from './src/data/examDate';
import {
  loadStats, bumpDaily, chapterStats, currentAccMap, recentDaily, studyStreak,
  recordSnapshotIfNeeded, snapAsOf,
} from './src/data/stats';
import { ThemeProvider, useTheme, useStyles } from './src/theme/ThemeContext';
import type { Mode } from './src/theme/ThemeContext';
import { CHAPTER_SHORT, subjectColor } from './src/theme/colors';
import { SvgXml, Svg, Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Icon, Ring, RadarChart, StreakBars, Segmented, type RadarAxis, type RadarSeries } from './src/ui/components';
import { ExtinguisherAtlasScreen } from './src/ui/ExtinguisherAtlasScreen';
import { StudyChapterBar, StudyListHeading, StudyListRow } from './src/ui/StudyList';
import { RelationMapScreen } from './src/ui/RelationMapScreen';

type TabKey = 'home' | 'learn' | 'practice' | 'mock' | 'set';
type ScreenKey = TabKey | 'terms';
type ModalKey = 'bookmarks' | 'atlas' | 'relation' | 'guide' | 'paywall' | 'examdate' | 'news' | null;

const QLABEL = ['1', '2', '3', '4', '5'];

// ---- 分野別レーダー(現在+2週前+1ヶ月前) ----
function SubjectRadar({ compact, stats }: { compact?: boolean; stats: ReturnType<typeof chapterStats> }) {
  const { c } = useTheme();
  const s = useStyles();
  const answered = Object.values(stats).reduce((a, x) => a + x.graded, 0);
  if (answered === 0) {
    return <Text style={s.radarEmpty}>{'問題を解くと、分野別の正答率が\nここにレーダーで表示されます。'}</Text>;
  }
  const axes: RadarAxis[] = ['1', '2', '3', '4', '5', '6'].map((k) => ({
    key: k, label: CHAPTER_SHORT[k], color: subjectColor(k, c),
  }));
  const cur = currentAccMap(stats);
  const w2 = snapAsOf(14);
  const m1 = snapAsOf(30);
  const series: RadarSeries[] = [];
  if (m1) series.push({ map: m1, color: c.faint, dotted: true, width: 1.5 });
  if (w2) series.push({ map: w2, color: c.muted, dashed: true, width: 1.5 });
  series.push({ map: cur, color: c.accent, width: 2.4 });

  return (
    <View style={{ alignItems: 'center' }}>
      <RadarChart axes={axes} series={series} size={compact ? 210 : 240} />
      <View style={s.radarLegend}>
        <View style={s.legendItem}><View style={[s.legendDash, { borderTopColor: c.accent, width: 16 }]} /><Text style={s.legendTxt}>現在</Text></View>
        {w2 ? <View style={s.legendItem}><View style={[s.legendDash, { borderColor: c.muted, borderStyle: 'dashed', width: 16 }]} /><Text style={s.legendTxt}>2週前</Text></View> : null}
        {m1 ? <View style={s.legendItem}><View style={[s.legendDash, { borderColor: c.faint, borderStyle: 'dotted', width: 16 }]} /><Text style={s.legendTxt}>1ヶ月前</Text></View> : null}
        <View style={s.legendItem}><View style={[s.legendDash, { borderTopColor: c.good, borderStyle: 'dashed', width: 16 }]} /><Text style={s.legendTxt}>合格目安60%</Text></View>
      </View>
    </View>
  );
}

// ---- 教材(章一覧 / リーダー) ----
// ---- Pro誘導カード(無料範囲の先で表示) ----
function ProCut({ onPaywall, title, sub }: { onPaywall: () => void; title: string; sub: string }) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <Pressable onPress={onPaywall} style={({ pressed }) => [s.proCut, pressed && s.pressed]}>
      <View style={s.proCutIcon}><Icon name="flame" size={22} color={c.accent} /></View>
      <Text style={s.proCutTitle}>{title}</Text>
      <Text style={s.proCutSub}>{sub}</Text>
      <View style={s.proCutBtn}><Text style={s.proCutBtnTxt}>Proにアップグレード ›</Text></View>
    </Pressable>
  );
}

// ---- ホーム ----
function HomeScreen({ resume, onResume, onGo, onModal, onTerms, ver, notices, practiceChapters }: { resume?: StudyDraft; onResume: (draft: StudyDraft) => void; onGo: (t: TabKey) => void; onModal: (m: ModalKey) => void; onTerms: (favorites: boolean) => void; ver: number; notices: Notice[]; practiceChapters: DrillChapter[] }) {
  const { c, resolved } = useTheme();
  const s = useStyles();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const heroW = Math.min(width, 440);
  const heroH = heroW * (888 / 853);
  const [heroUnderStatusBar, setHeroUnderStatusBar] = useState(true);

  const left = useMemo(() => daysLeft(), [ver]);
  const dateText = useMemo(() => examDateText(), [ver]);
  const streak = useMemo(() => studyStreak(), [ver]);
  const recent = useMemo(() => recentDaily(14), [ver]);
  const bmCount = useMemo(() => bookmarkedIds(practiceChapters).size, [ver, practiceChapters]);
  const cs = useMemo(() => chapterStats(practiceChapters), [ver, practiceChapters]);
  const subjectScores = Object.values(cs);
  const answered = subjectScores.reduce((sum, ch) => sum + ch.answered, 0);
  const graded = subjectScores.reduce((sum, ch) => sum + ch.graded, 0);
  const correct = subjectScores.reduce((sum, ch) => sum + ch.correct, 0);
  const guideImg = resolved === 'light'
    ? require('./assets/examguide-light.png')
    : require('./assets/examguide-dark.png');

  return (
    <>
    <StatusBar style={heroUnderStatusBar || resolved === 'dark' ? 'light' : 'dark'} />
    <ScrollView style={{ flex: 1 }} contentInsetAdjustmentBehavior="never" automaticallyAdjustContentInsets={false}
      onScroll={(event) => {
        noteFeedbackInteraction();
        // The clock sits near the middle of the top inset. Switch to the theme's
        // text color when that point reaches the opaque end of the hero fade.
        setHeroUnderStatusBar(event.nativeEvent.contentOffset.y < heroH - insets.top / 2 - 10);
      }} scrollEventThrottle={200} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <View>
        <Image source={require('./assets/hero.jpg')} style={{ width: heroW, height: heroH }} resizeMode="cover" />
        {/* ヒーロー下端を背景色へグラデーションで溶け込ませる(クレーン流儀) */}
        <View style={s.heroFade} pointerEvents="none">
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id="heroFade" x1="0" y1="0" x2="0" y2="1">
                {/* 上側は透明のまま消火器を見せ、下端だけ勾配強め(急)で背景へ溶かす */}
                <Stop offset="0" stopColor={c.bg} stopOpacity={0} />
                <Stop offset="0.4" stopColor={c.bg} stopOpacity={0} />
                <Stop offset="0.82" stopColor={c.bg} stopOpacity={0.92} />
                <Stop offset="1" stopColor={c.bg} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroFade)" />
          </Svg>
        </View>
      </View>

      <View style={s.pad}>
        {/* 試験日カウントダウン */}
        {resume && <Pressable style={[s.card, { marginBottom: 12 }]} accessibilityRole="button" onPress={() => onResume(resume)}>
          <Text style={s.backTxt}>前回の続きから ›</Text>
          <Text style={s.cardTitle}>{resume.title}　問{resume.index + 1}</Text>
          {resume.kind === 'exam' && resume.deadline !== null && <Text style={s.guideBody}>
            {resume.deadline <= Date.now() ? '時間切れのため再開時に採点します' : '中断中も制限時間は進みます'}
          </Text>}
        </Pressable>}
        <HomeNotice notices={notices} onOpen={() => onModal('news')} />
        <Pressable accessibilityRole="button" accessibilityLabel="試験日を設定" style={({ pressed }) => [s.countCard, pressed && s.pressed]} onPress={() => onModal('examdate')}>
          <Icon name="calendar" size={30} color={c.accent} />
          <View style={s.countLeft}>
            <Text style={s.countLabel}>試験日まで</Text>
            {left === null ? (
              <Text style={[s.countBig, { marginTop: 4 }]}>日付を設定</Text>
            ) : left >= 0 ? (
              <View style={s.countRow}><Text style={s.countNum}>{left}</Text><Text style={s.countUnit}>日</Text></View>
            ) : (
              <Text style={[s.countBig, { marginTop: 4 }]}>試験おつかれさま</Text>
            )}
            <Text style={s.countSub}>{dateText ?? 'タップして試験日を登録'}</Text>
          </View>
          <View style={s.countSetBtn}><Text style={s.countSetTxt}>設定</Text></View>
        </Pressable>

        {/* 分野別レーダー */}
        <View style={s.radarCard}>
          <View style={s.radarHead}>
            <Text style={s.cardTitle}>分野別の正答率</Text>
            {graded > 0 ? (
              <View style={[s.radarBadge, { backgroundColor: c.card2 }]}>
                <Text style={[s.radarBadgeTxt, { color: c.fg }]}>全体正答率 {Math.round(100 * correct / graded)}%</Text>
              </View>
            ) : null}
          </View>
          <SubjectRadar compact stats={cs} />
          <Text style={s.radarHelp}>模試問題と練習問題で、採点が確定した解答の正答率を表示します。</Text>
        </View>

        {/* メニュー6カード(2列×3段) */}
        <View style={s.grid}>
          <MenuTile icon="book" title="教材で学ぶ" sub={'基礎から\nしっかり学ぶ'} onPress={() => onGo('learn')} />
          <MenuTile icon="terms" title="用語集" sub={'重要用語を\n確認する'} onPress={() => onTerms(false)} />
          <MenuTile icon="pencil" title="練習問題" sub={'苦手分野の\n集中トレーニング'} badge="新機能" onPress={() => onGo('practice')} />
          <MenuTile icon="extinguisher" title="消火器図鑑" sub={'外観と断面から\n構造を読み解く'} badge="新機能" onPress={() => onModal('atlas')} />
          <MenuTile icon="star" title="お気に入りの用語" sub={'★をつけた\n用語を見返す'} onPress={() => onTerms(true)} />
          <MenuTile icon="bookmark" title="ブックマーク" sub={'気になる問題を\n見返す'} badge={bmCount > 0 ? String(bmCount) : undefined} onPress={() => onModal('bookmarks')} />
        </View>

        {/* 試験総合解説カード */}
        <Pressable accessibilityRole="button" accessibilityLabel="試験の総合解説" style={({ pressed }) => [s.guideCard, pressed && s.pressed]} onPress={() => onModal('guide')}>
          <Image source={guideImg} style={s.guideImg} resizeMode="cover" />
          {/* 下側だけグラデーション(画像の上部は明るいまま・文字は下で読める) */}
          <View style={s.guideScrim} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="guideFade" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor="#000" stopOpacity={0} />
                  <Stop offset="1" stopColor="#000" stopOpacity={0.62} />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#guideFade)" />
            </Svg>
          </View>
          <View style={s.guideOverlay}>
            <Text style={s.guideEyebrow}>EXAM GUIDE</Text>
            <Text style={s.guideTitle}>試験の総合解説</Text>
            <Text style={s.guideSub}>出題のしくみ・合格基準・学び方(公式情報ベース)</Text>
          </View>
        </Pressable>

        {/* 学習ストリーク */}
        <View style={s.streakCard}>
          <View style={s.streakTop}>
            <View>
              <Text style={s.streakLbl}>学習の継続</Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Text style={s.streakNum}>{streak}</Text><Text style={s.streakLbl}>日連続</Text>
              </View>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <Text style={s.streakLbl}>のべ解答</Text>
              <Text style={s.streakNum}>{answered}</Text>
            </View>
          </View>
          <StreakBars data={recent} />
          <View style={s.streakAxis}><Text style={s.streakAxisTxt}>14日前</Text><Text style={s.streakAxisTxt}>今日</Text></View>
          <Text style={s.streakHelp}>解いた問題数の推移。毎日つづけて、連続日数をのばそう。</Text>
        </View>

        <View style={s.motiv}>
          <View style={s.motivRule}>
            <View style={s.motivLine} />
            <Icon name="flame" size={15} color={c.accent} />
            <View style={s.motivLine} />
          </View>
          <Text style={s.motivMain}>最初の一本で、火を制す。</Text>
          <Text style={s.motivKicker}>THE FIRST LINE OF DEFENSE</Text>
        </View>
      </View>
    </ScrollView>
    {!heroUnderStatusBar && <View pointerEvents="none" accessible={false}
      style={{ position: 'absolute', top: 0, left: 0, right: 0, height: insets.top, backgroundColor: c.bg }} />}
    </>
  );
}

function MenuTile({ icon, title, sub, onPress, badge, soon }: { icon: string; title: string; sub: string; onPress: () => void; badge?: string; soon?: boolean }) {
  const { c } = useTheme();
  const s = useStyles();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={badge ? title+'、'+badge : title} style={({ pressed }) => [s.tile, pressed && s.pressed]} onPress={onPress}>
      <View style={s.tileIco}><Icon name={icon} size={20} color={c.accent} /></View>
      <Text style={s.tileTitle}>{title}</Text>
      <Text style={s.tileSub}>{sub}</Text>
      {badge ? <View style={s.tileBadge}><Text style={s.tileBadgeTxt}>{badge}</Text></View> : null}
      {soon ? <View style={s.tileSoon}><Text style={s.tileSoonTxt}>準備中</Text></View> : null}
      <Text style={s.tileGo}>›</Text>
    </Pressable>
  );
}


function LearnScreen({ chapters, onOpen, onRelation, onAtlas, onTerms }: { onAtlas: () => void; onTerms: () => void; onRelation: () => void; chapters: Chapter[]; onOpen: (c: Chapter) => void }) {
  const s = useStyles();
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <View style={s.pad}>
        <StudyListHeading title="教材" detail="章を選んで、本文と図解で学びましょう。" />
        <View style={{ flexDirection: 'row', gap: 10, marginTop: 16 }}>
          <Pressable style={[s.ghostBtn, { flex: 1 }]} onPress={onTerms}><Text style={s.ghostBtnTxt}>用語集 ›</Text></Pressable>
          <Pressable style={[s.ghostBtn, { flex: 1 }]} onPress={onAtlas}><Text style={s.ghostBtnTxt}>消火器図鑑 ›</Text></Pressable>
        </View>
        <View style={{ gap: 10, marginTop: 16 }}>
          {chapters.map(ch => <StudyListRow key={ch.no} chapter={ch.no} number={ch.no} title={ch.title}
            detail={ch.sub} onPress={() => onOpen(ch)} />)}
        </View>
        <Pressable accessibilityRole="button" onPress={onRelation} style={[s.ghostBtn, { marginTop: 16 }]}><Text style={s.ghostBtnTxt}>用語の相関図を見る ›</Text></Pressable>
      </View>
    </ScrollView>
  );
}

// ---- レッスン選択画面(章の中のレッスン一覧。左右スワイプで隣の章へ) ----
function LessonListScreen({ chapter, chapters, onOpenLesson, onBack, onNavChapter, pro, onPaywall }: { chapter: Chapter; chapters: Chapter[]; onOpenLesson: (key: string) => void; onBack: () => void; onNavChapter: (no: string) => void; pro: boolean; onPaywall: () => void }) {
  const s = useStyles();
  const lessons = useMemo(() => parseLessons(chapter.body ?? ''), [chapter.body]);
  const review = lessons.find(l => l.key === 'review');
  const reviewChecks = (review?.body.match(/^:::check /gm) || []).length;
  const reviewLocked = !!review && !canReadLesson(review, chapter.no, pro);
  const idx = chapters.findIndex((x) => x.no === chapter.no);
  const prev = idx > 0 ? chapters[idx - 1] : null;
  const next = idx >= 0 && idx < chapters.length - 1 ? chapters[idx + 1] : null;
  const navRef = useRef<{ prev: Chapter | null; next: Chapter | null; go: (no: string) => void }>({ prev, next, go: onNavChapter });
  navRef.current = { prev, next, go: onNavChapter };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
      onPanResponderRelease: (_e, g) => {
        const { prev: p, next: n, go } = navRef.current;
        if (g.dx <= -60 && n) go(n.no);
        else if (g.dx >= 60 && p) go(p.no);
      },
    }),
  ).current;

  return (
    <View style={{ flex: 1 }} {...pan.panHandlers}>
      <StudyChapterBar chapter={chapter.no} title={chapter.title} onBack={onBack} />
      <ScrollView key={chapter.no} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
        <View style={s.pad}>
          <StudyListHeading title={chapter.title} chapter={chapter.no}
            detail={pro ? 'レッスンを選んでください。左右スワイプで隣の章に移動できます。' : `第${freeLessonLimit(chapter.no)}節まで無料で読めます。`} />
          {review && reviewChecks > 0 ? <Pressable accessibilityRole="button"
            onPress={() => reviewLocked ? onPaywall() : onOpenLesson(review.key)}
            style={({ pressed }) => [s.readerNavBtn, { marginTop: 16, flex: 0 }, pressed && s.pressed]}>
            <Text style={s.readerNavTxt}>{reviewLocked ? '章末の復習 · Pro' : '章末の復習へ ›'}</Text>
            <Text style={[s.readerNavSub, { fontSize: 13, lineHeight: 22 }]}>{`応用問題 ${reviewChecks}問`}</Text>
          </Pressable> : null}
          {lessons.length === 0 ? (
            <View style={s.soon}><Text style={s.soonBig}>準備中</Text><Text style={s.soonTxt}>{'第' + chapter.no + '章の解説はこれから追加します。'}</Text></View>
          ) : (
            <View style={{ gap: 10, marginTop: 16 }}>
              {lessons.map((l, i) => {
                const locked = !canReadLesson(l, chapter.no, pro);
                return (
                  <StudyListRow key={l.key} chapter={chapter.no}
                    number={l.key === 'intro' ? '序' : l.key === 'review' ? (reviewChecks ? '復' : '表') : l.label.match(/^Lesson\s+(\d+)/i)?.[1] ?? i + 1}
                    title={l.label.replace(/^Lesson\s+\d+\s+/i, '')} locked={locked}
                    onPress={() => (locked ? onPaywall() : onOpenLesson(l.key))} />
                );
              })}
            </View>
          )}
          <View style={s.readerNav}>
            <Pressable disabled={!prev} onPress={() => prev && onNavChapter(prev.no)} style={({ pressed }) => [s.readerNavBtn, !prev && s.btnDisabled, pressed && s.pressed]}>
              {prev ? <><Text style={s.readerNavTxt}>‹ 前の章</Text><Text style={s.readerNavSub} numberOfLines={1}>{prev.title}</Text></> : null}
            </Pressable>
            <Pressable disabled={!next} onPress={() => next && onNavChapter(next.no)} style={({ pressed }) => [s.readerNavBtn, { alignItems: 'flex-end' }, !next && s.btnDisabled, pressed && s.pressed]}>
              {next ? <><Text style={s.readerNavTxt}>次の章 ›</Text><Text style={s.readerNavSub} numberOfLines={1}>{next.title}</Text></> : null}
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

// ---- レッスン本文(左右スワイプで隣のレッスンへ。章をまたいで連続) ----
function LessonReader({ chapters, chapterNo, lessonKey, onBack, onNav, pro, onPaywall, backLabel = 'レッスン一覧' }: { chapters: Chapter[]; chapterNo: string; lessonKey: string; onBack: () => void; onNav: (chapterNo: string, lessonKey: string) => void; pro: boolean; onPaywall: () => void; backLabel?: string }) {
  const s = useStyles();
  const chapter = chapters.find((x) => x.no === chapterNo) ?? null;
  const lessons = useMemo(() => parseLessons(chapter?.body ?? ''), [chapter?.body]);
  const lessonIndex = lessons.findIndex(entry => entry.key === lessonKey);
  const lesson = lessons[lessonIndex] ?? null;
  const locked = !!lesson && !canReadLesson(lesson, chapterNo, pro);
  useStudyFeedback('lesson:' + chapterNo + ':' + lessonKey, !locked && !!lesson);
  const studyId = chapterNo + ':' + (lesson?.key ?? '');
  useReadingActivity('lessons', studyId, !locked && !!lesson);
  const tag = useMemo(() => bodyTag(lesson?.body ?? ''), [lesson?.body]);
  const initialOffset = useMemo(() => {
    const r = activityState().resume;
    return r?.chapterNo === chapterNo && r.lessonKey === lesson?.key && r.bodyTag === tag ? r.offset : 0;
  }, [chapterNo, lesson?.key, tag]);
  const offset = useRef(initialOffset);
  useEffect(() => {
    if (locked || !lesson) return;
    offset.current = initialOffset;
    const save = () => { void rememberLesson({ chapterNo, lessonKey: lesson.key, label: lesson.label, offset: offset.current, bodyTag: tag, at: Date.now() }); };
    save();
    const sub = AppState.addEventListener('change', state => { if (state !== 'active') save(); });
    return () => { sub.remove(); save(); };
  }, [chapterNo, lesson?.key, tag, locked]);
  const chIdx = chapters.findIndex((x) => x.no === chapterNo);

  const prevTarget = (() => {
    if (lessonIndex > 0) return { no: chapterNo, key: lessons[lessonIndex - 1].key };
    for (let k = chIdx - 1; k >= 0; k--) { const previous = parseLessons(chapters[k].body ?? '').at(-1); if (previous) return { no: chapters[k].no, key: previous.key }; }
    return null;
  })();
  const nextTarget = (() => {
    if (lessonIndex < lessons.length - 1) return { no: chapterNo, key: lessons[lessonIndex + 1].key };
    for (let k = chIdx + 1; k < chapters.length; k++) { const [next] = parseLessons(chapters[k].body ?? ''); if (next) return { no: chapters[k].no, key: next.key }; }
    return null;
  })();

  const navRef = useRef({ prev: prevTarget, next: nextTarget, go: onNav });
  navRef.current = { prev: prevTarget, next: nextTarget, go: onNav };
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > 24 && Math.abs(g.dx) > Math.abs(g.dy) * 1.8,
      onPanResponderRelease: (_e, g) => {
        const { prev: p, next: n, go } = navRef.current;
        if (g.dx <= -60 && n) go(n.no, n.key);
        else if (g.dx >= 60 && p) go(p.no, p.key);
      },
    }),
  ).current;

  return (
    <View style={{ flex: 1 }} {...pan.panHandlers}>
      <View style={s.readerBar}>
        <Pressable onPress={onBack} hitSlop={10} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}>
          <Text style={s.backTxt}>{'‹ ' + backLabel}</Text>
        </Pressable>
        <Text style={s.qProgress} numberOfLines={1}>{(chapter ? '第' + chapter.no + '章' : '') + (lesson ? '・' + (lessonIndex + 1) + '/' + lessons.length : '')}</Text>
      </View>
      <LessonStudy key={studyId} studyId={studyId} initialScrollOffset={initialOffset} onScrollPosition={y => { offset.current = y; }} body={!locked ? lesson?.body : undefined} onLessonLink={number => {
        const target = lessons.find(l => l.key === 'l' + (number - 1));
        if (target) onNav(chapterNo, target.key);
      }}>
        {locked
          ? <ProCut onPaywall={onPaywall} title="この教材はProで読めます" sub={`この章は第${freeLessonLimit(chapterNo)}節まで無料で読めます。`} />
          : lesson ? null : <View style={s.soon}><Text style={s.soonBig}>準備中</Text></View>}
        <View style={s.readerNav}>
          <Pressable disabled={!prevTarget} onPress={() => prevTarget && onNav(prevTarget.no, prevTarget.key)} style={({ pressed }) => [s.readerNavBtn, !prevTarget && s.btnDisabled, pressed && s.pressed]}>
            {prevTarget ? <Text style={s.readerNavTxt}>‹ 前のレッスン</Text> : null}
          </Pressable>
          <Pressable disabled={!nextTarget} onPress={() => nextTarget && onNav(nextTarget.no, nextTarget.key)} style={({ pressed }) => [s.readerNavBtn, { alignItems: 'flex-end' }, !nextTarget && s.btnDisabled, pressed && s.pressed]}>
            {nextTarget ? <Text style={s.readerNavTxt}>{nextTarget.no === chapterNo && nextTarget.key === 'review' ? (lessons[lessonIndex + 1]?.label === '消火器の比較早見表' ? '消火器の比較早見表へ ›' : '章末の復習へ ›') : '次のレッスン ›'}</Text> : null}
          </Pressable>
        </View>
      </LessonStudy>
    </View>
  );
}

// ---- 用語集 ----
// ---- 模試問題 ----
// その回の問題群に対する現在の成績(最新の正誤で集計)。
function mockStat(questions: Question[]) {
  let answered = 0, graded = 0, correct = 0, blanks = 0;
  const perCh: Record<string, [number, number]> = {};
  const wrong: Question[] = [];
  for (const q of questions) {
    const r = getRec(q.id);
    if (!r || r.seen === 0) continue;
    answered++;
    if (r.lastAnswered === false) blanks++;
    if (r.lastPoints?.reviewCount) continue;
    graded++;
    const ok = r.lastCorrect ? 1 : 0;
    correct += ok;
    const e = perCh[q.chapter] ?? [0, 0];
    e[0] += ok; e[1] += 1; perCh[q.chapter] = e;
    if (!r.lastCorrect) wrong.push(q);
  }
  const pct = graded > 0 ? Math.round((correct / graded) * 100) : 0;
  const points = Object.fromEntries(questions.map(q => {
    const r = getRec(q.id);
    return [q.id, r?.lastPoints ?? { earned: r?.lastCorrect ? 1 : 0, total: 1 }];
  }));
  return { answered, blanks, graded, correct, pct, total: questions.length, perCh, wrong, assessment: assessmentSummary(questions, points), scores: sectionScores(questions, points), passed: practicePassed(questions, points) };
}

// ---- 回ごとの解答・復習 ----
function MockResult({ set, onBack, onBump }: { set: QuizSet; onBack: () => void; onBump: () => void }) {
  const { c } = useTheme();
  const s = useStyles();
  const [detail, setDetail] = useState<Question | null>(null);
  const qs = useMemo(() => getQuestions(set.file), [set.file]);
  const st = mockStat(qs);
  const reviewIndex = detail ? st.wrong.findIndex(q => q.id === detail.id) : -1;
  const pass = st.passed;
  const chapters = Object.keys(st.perCh).sort();
  const weak = chapters
    .map((ch) => { const [cc, aa] = st.perCh[ch]; return { ch, p: aa ? Math.round((cc / aa) * 100) : 0 }; })
    .filter((x) => x.p < 70)
    .sort((a, b) => a.p - b.p);
  return (
    <View style={{ flex: 1 }}>
      {/* Keep the results mounted at their original size so returning preserves the exact scroll position. */}
      <View style={{ flex: 1, opacity: detail ? 0 : 1 }} pointerEvents={detail ? 'none' : 'auto'}
        accessibilityElementsHidden={!!detail} importantForAccessibility={detail ? 'no-hide-descendants' : 'auto'}>
      <View style={s.readerBar}>
        <Pressable onPress={onBack} hitSlop={10} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}><Text style={s.backTxt}>‹ 一覧へ</Text></Pressable>
        <Text style={s.qProgress} numberOfLines={1}>{set.title} 成績</Text>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.pad, { paddingBottom: 40 }]} showsVerticalScrollIndicator={false}>
        {st.answered === 0 ? (
          <View style={s.soon}><Text style={s.soonBig}>未受験</Text><Text style={s.soonTxt}>この回はまだ解いていません。</Text></View>
        ) : (
          <>
            <View style={s.resultHero}>
              <Ring pct={st.pct} label="全問正解率" />
              <Text style={[s.verdict, pass ? s.vOk : s.vNg, { marginTop: 10, textAlign: 'center' }]}>
                {st.answered < st.total ? '全問の解答後に合格目安を表示します' :
                  st.assessment.reviewCount ? '合格目安の判定は記述の自己確認後に表示します' :
                  pass ? '練習用の合格目安を満たしています' : '分野別・鑑別の得点を確認して復習しましょう'}
              </Text>
            </View>
            <View style={s.statRow}>
              <View style={s.statCell}><Text style={s.statCellV}>{st.correct}/{st.graded}</Text><Text style={s.statCellK}>正答数</Text></View>
              <View style={s.statCell}><Text style={[s.statCellV, { color: c.accent }]}>{st.pct}%</Text><Text style={s.statCellK}>大問の全問正解率</Text></View>
              <View style={s.statCell}><Text style={s.statCellV}>{st.total - st.answered + st.blanks}</Text><Text style={s.statCellK}>未解答</Text></View>
            </View>
            <Text style={s.guideBody}>筆記：{st.scores.writtenEarned}/{st.scores.writtenTotal}問・{st.scores.writtenPct ?? 0}%</Text>
            {st.scores.practicalTotal ? <Text style={s.guideBody}>鑑別：{st.scores.practicalEarned}{st.scores.practicalPending ? '〜' + (st.scores.practicalEarned + st.scores.practicalPending) : ''}/{st.scores.practicalTotal}点（練習用採点）</Text> : null}
            <Text style={s.guideBody}>鑑別は名称・数値・記号各1点、文章説明は要点ごとに1点。本番の配点・採点基準とは異なります。</Text>
            <PracticalAssessment summary={st.assessment} />
            <Text style={s.sectionHead}>分野別の正答率（大問単位）</Text>
            <View style={s.barBox}>
              {chapters.map((ch) => {
                const [cc, aa] = st.perCh[ch];
                const p = aa ? Math.round((cc / aa) * 100) : 0;
                return (
                  <View key={ch} style={s.barRow}>
                    <Text style={s.barLabel}>{CHAPTER_SHORT[ch]}</Text>
                    <View style={s.barTrack}><View style={[s.barFill, { width: `${p}%` as `${number}%`, backgroundColor: p >= 60 ? c.good : c.accent }]} /></View>
                    <Text style={s.barPct}>{p}%</Text>
                  </View>
                );
              })}
            </View>
            {weak.length ? (
              <>
                <Text style={s.sectionHead}>弱点分析</Text>
                <View style={{ gap: 10 }}>
                  {weak.map((w) => (
                    <View key={w.ch} style={s.weakCard}>
                      <View style={[s.mockPill, s.mockPillWarn]}><Text style={[s.mockPillTxt, s.mockPillWarnTxt]}>{CHAPTER_SHORT[w.ch]}</Text></View>
                      <Text style={s.weakTxt}>{'正答率 ' + w.p + '%。この分野を重点的に復習しましょう。'}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}
            {st.assessment.reviewCount ? <View style={{ gap: 10 }}>
              <Text style={s.sectionHead}>記述の自己確認</Text>
              {qs.map((q, i) => getRec(q.id)?.lastPoints?.reviewCount ? <Pressable key={q.id} onPress={() => setDetail(q)} style={s.wrongCard}>
                <Text style={s.wrongStem}>問{i + 1}　解答例と照合する ›</Text></Pressable> : null)}
            </View> : null}
            {st.wrong.length ? (
              <>
                <Text style={s.sectionHead}>{'間違えた問題（' + st.wrong.length + '問）'}</Text>
                <View style={{ gap: 10 }}>
                  {st.wrong.map((q) => (
                    <Pressable key={q.id} onPress={() => setDetail(q)} style={({ pressed }) => [s.wrongCard, pressed && s.pressed]}>
                      <View style={[s.mockPill, s.mockPillWarn, { alignSelf: 'flex-start' }]}><Text style={[s.mockPillTxt, s.mockPillWarnTxt]}>要復習</Text></View>
                      <Text style={s.wrongStem} numberOfLines={2}>{questionStem(q)}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : null}
            <Pressable onPress={onBack} style={({ pressed }) => [s.submitBtn, { marginTop: 20 }, pressed && s.pressed]}><Text style={s.submitTxt}>完了</Text></Pressable>
          </>
        )}
      </ScrollView>
      </View>
      {detail ? <View accessibilityViewIsModal style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: c.bg }}>
        <QuestionDetail key={detail.id} question={detail} onBack={() => setDetail(null)} onBump={onBump}
          review={reviewIndex < 0 ? undefined : {
            position: reviewIndex + 1,
            total: st.wrong.length,
            questionNumber: qs.findIndex(q => q.id === detail.id) + 1,
            onPrevious: reviewIndex > 0 ? () => setDetail(st.wrong[reviewIndex - 1]) : undefined,
            onNext: reviewIndex < st.wrong.length - 1 ? () => setDetail(st.wrong[reviewIndex + 1]) : undefined,
          }} />
      </View> : null}
    </View>
  );
}

type PaperScreenProps = { resumeKey?: string; onBump: () => void; pro: boolean; onPaywall: () => void };

function PaperList({ sets, practice, pro, onPaywall, onStart, onReview }: {
  sets: QuizSet[]; practice: boolean; pro: boolean; onPaywall: () => void;
  onStart: (set: QuizSet) => void; onReview: (set: QuizSet) => void;
}) {
  const s = useStyles();
  const { c } = useTheme();
  return <View style={{ gap: 12 }}>
    {sets.map(set => {
      const locked = !canAccessPaper(set.id, pro);
      const questions = getQuestions(set.file);
      if (!questions.length || questions.length !== set.count) {
        return <View key={set.id} style={s.mockCard}>
          <Text style={s.mockTitle}>{set.title}</Text>
          <Text style={s.guideBody}>初回は通信が必要です。取得できない場合は設定の「教材・問題を更新」をお試しください。</Text>
        </View>;
      }
      const draft = locked ? undefined : practice ? savedExercise('archive:' + set.id, questions) : savedExam(set.id, questions);
      const st = mockStat(questions);
      const taken = !locked && st.answered > 0;
      const passed = st.answered === st.total && st.passed && !st.assessment.reviewCount;
      const score = practice
        ? `回答済み ${st.answered}/${st.total}問`
        : `筆記 ${st.scores.writtenPct ?? 0}%・鑑別 ${st.assessment.reviewCount ? '自己確認待ち' : (st.scores.practicalPct ?? 0) + '%'}`;
      return <View key={set.id} style={[s.mockCard, locked && s.chLocked]}>
        <Pressable disabled={!taken} onPress={() => onReview(set)} style={s.mockHead}
          accessibilityRole={taken ? 'link' : undefined} accessibilityHint={taken ? '解答を振り返る' : undefined}>
          <View style={s.mockNo}><Icon name={practice ? 'pencil' : 'doc'} size={21} color={c.accent} /></View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={s.mockTitle}>{set.title}</Text>
            <Text style={s.mockMeta}>全{st.total}問 ・ {practice ? '時間制限なし' : '本番形式'}</Text>
            {draft?.kind === 'exam' && <Text style={s.guideBody}>{draft.deadline === null ? '時間制限なしで中断中' :
              draft.deadline <= Date.now() ? '時間切れ・再開時に自動採点' : '中断中も時間は進みます'}</Text>}
            <View style={s.mockPillRow}>
              {locked ? (
                <View style={[s.mockPill, s.mockPillPro]}><Text style={[s.mockPillTxt, s.mockPillProTxt]}>Proで解放</Text></View>
              ) : taken ? (
                <View style={[s.mockPill, passed ? s.mockPillPass : s.mockPillWarn]}>
                  <Text style={[s.mockPillTxt, passed ? s.mockPillPassTxt : s.mockPillWarnTxt]}>{score}</Text>
                </View>
              ) : (
                <View style={[s.mockPill, s.mockPillNew]}><Text style={[s.mockPillTxt, s.mockPillNewTxt]}>{practice ? '未回答' : '未受験'}</Text></View>
              )}
            </View>
          </View>
          {taken && <Text style={s.chGo}>›</Text>}
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => locked ? onPaywall() : onStart(set)}
          style={({ pressed }) => [s.mockStart, pressed && s.pressed]}>
          <Text style={s.mockStartTxt}>{locked ? '🔒 ' : ''}{draft ? '問' + (draft.index + 1) + 'から再開' : practice ? '練習を始める' : '模試問題を解く'}</Text>
        </Pressable>
      </View>;
    })}
  </View>;
}

function PaperPractice({ set, onBack, onBump }: { set: QuizSet; onBack: () => void; onBump: () => void }) {
  const s = useStyles();
  const questions = useMemo(() => getQuestions(set.file), [set.file]);
  const key = 'archive:' + set.id;
  const saved = savedExercise(key, questions);
  const [index, setIndex] = useState<number | null>(saved ? questions.findIndex(q => q.id === saved.questionId) : null);
  useStudyFeedback('practice:' + set.id, index !== null);
  if (index !== null) {
    const q = questions[index];
    return <PracticeExercise key={q.id} q={{ ...q, stem: questionStem(q), figure: undefined }}
      session={{ key, kind: 'archive', title: set.title, index, items: questions.map(item => item.id), question: q }}
      initial={saved?.questionId === q.id ? saved.response : undefined}
      number={index + 1} onBack={() => setIndex(null)} onBump={onBump}
      onNext={index + 1 < questions.length ? () => setIndex(index + 1) : undefined}
      onRecord={(correct, draft, self) => {
        const points = q.practical ? gradePractical(q, draft, self) : { earned: Number(correct), total: 1 };
        return recordAnswer(q.id, correct, false, points);
      }}>
      <WrittenFigure question={q} />
      {set.publishedYM && q.source ? <Text style={s.chSub}>出典　{q.source}</Text> : null}
    </PracticeExercise>;
  }
  return <ScrollView contentContainerStyle={[s.pad, { paddingBottom: 36, gap: 12 }]}>
    <Pressable onPress={onBack} style={s.backBtn}><Text style={s.backTxt}>‹ 練習問題</Text></Pressable>
    <Text style={s.viewH2}>{set.title}</Text>
    <Text style={s.guideBody}>問題を選ぶと、1問ずつ採点と解説を確認できます。</Text>
    {questions.map((q, i) => {
      const rec = getRec(q.id);
      const status = !rec?.seen ? '未回答' : rec.lastPoints?.reviewCount ? '自己確認待ち' : rec.lastCorrect ? '○ 正解' : '× 要復習';
      return <Pressable key={q.id} accessibilityRole="button" onPress={() => setIndex(i)}
        style={({ pressed }) => [s.ch, pressed && s.pressed]}>
        <View style={{ flex: 1 }}>
          <Text style={s.chSub}>問題{i + 1} ・ {CHAPTER_SHORT[q.chapter]} ・ {status}</Text>
          <Text style={s.chTitle} numberOfLines={2}>{questionStem(q)}</Text>
        </View>
        <Text style={s.chGo}>›</Text>
      </Pressable>;
    })}
  </ScrollView>;
}

function PracticeScreen({ chapters, pro, onPaywall, onBump, resumeKey }: PaperScreenProps & { chapters: DrillChapter[] }) {
  const s = useStyles();
  const { recent, earlier } = getPaperGroups();
  const target = earlier.find(set => resumeKey === 'archive:' + set.id);
  const [selection, setSelection] = useState<{ set: QuizSet; review: boolean } | null>(target ? { set: target, review: false } : null);
  const [year, setYear] = useState(target?.publishedYM ? Math.floor(target.publishedYM / 100) + '年' : target ? '練習問題' : '');
  const [history, setHistory] = useState(false);
  const groups = archiveYears(earlier);
  const current = groups.has(year) ? year : Array.from(groups.keys())[0];
  if (selection && canAccessPaper(selection.set.id, pro)) {
    const props = { set: selection.set, onBack: () => setSelection(null), onBump };
    return selection.review ? <MockResult {...props} /> : <PaperPractice {...props} />;
  }
  if (history) return <PaperRetryList sets={[...recent, ...earlier]} pro={pro} onBump={onBump} onBack={() => setHistory(false)} />;
  const list = earlier.length > 0 && <>
    <Text style={s.sectionHead}>{groups.size === 1 && current === '練習問題' ? '追加の練習問題' : '公表年別の練習問題'}（{earlier.length}回分）</Text>
    <Text style={s.guideBody}>時間制限なしで、1問ずつ解説を確認できます。取得した問題はオフラインでも解けます。</Text>
    {(groups.size > 1 || current !== '練習問題') && <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
      {Array.from(groups.keys()).map(label => <Pressable key={label} accessibilityRole="button"
        accessibilityState={{ selected: current === label }} onPress={() => setYear(label)}
        style={[s.ghostBtn, current === label && s.choiceSel]}><Text style={s.ghostBtnTxt}>{current === label ? '✓ ' : ''}{label}</Text></Pressable>)}
    </View>}
    <PaperList sets={groups.get(current) ?? []} practice pro={pro} onPaywall={onPaywall}
      onStart={set => setSelection({ set, review: false })} onReview={set => setSelection({ set, review: true })} />
  </>;
  return <ChapterPracticeScreen chapters={chapters} pro={pro} onPaywall={onPaywall} onBump={onBump} resumeKey={resumeKey}>
    <Pressable onPress={() => setHistory(true)} style={s.ghostBtn}><Text style={s.ghostBtnTxt}>模試問題の誤答・未回答を復習 ›</Text></Pressable>
    {list}
  </ChapterPracticeScreen>;
}

function PaperRetryList({ sets, pro, onBump, onBack }: { sets: QuizSet[]; pro: boolean; onBump: () => void; onBack: () => void }) {
  const s = useStyles();
  const [id, setId] = useState('');
  const [mode, setMode] = useState<'wrong' | 'blank'>('wrong');
  const items = sets.filter(set => canAccessPaper(set.id, pro)).flatMap(set =>
    getQuestions(set.file).map((q, i) => ({ q, number: i + 1, set })).filter(({ q }) => {
      const r = getRec(q.id);
      if (!r) return false;
      return mode === 'blank' ? r.pastBlank || r.lastAnswered === false
        : r.pastMistake || (r.lastAnswered === true && !r.lastCorrect && !r.lastPoints?.pendingPoints);
    }));
  const item = items.find(v => v.q.id === id);
  if (item) return <PaperRetry q={item.q} number={item.number} onBack={() => setId('')} onBump={onBump} />;
  return <ScrollView contentContainerStyle={[s.pad, { gap: 12, paddingBottom: 40 }]}>
    <Pressable onPress={onBack} style={s.backBtn}><Text style={s.backTxt}>‹ 練習問題</Text></Pressable>
    <Text style={s.viewH2}>模試問題の復習</Text>
    <Text style={s.guideBody}>過去に間違えた問題や、提出時に未回答だった問題です。旧版で区別できない解答は含みません。</Text>
    <Segmented<typeof mode> value={mode} onChange={setMode} options={[{ key: 'wrong', label: '誤答' }, { key: 'blank', label: '未回答' }]} />
    {!items.length && <Text style={s.radarEmpty}>該当する問題はありません。</Text>}
    {items.map(({ q, set, number }) => <Pressable key={q.id} onPress={() => setId(q.id)} style={s.card}>
      <Text style={s.chSub}>{set.title}　問{number}</Text>
      <Text style={s.chTitle} numberOfLines={2}>{questionStem(q)}</Text>
    </Pressable>)}
  </ScrollView>;
}

function PaperRetry({ q, number, onBack, onBump }: { q: Question; number: number; onBack: () => void; onBump: () => void }) {
  return <PracticeExercise retryOnly q={{ ...q, stem: questionStem(q), figure: undefined }} number={number}
    onBack={onBack} onBump={onBump}><WrittenFigure question={q} /></PracticeExercise>;
}

function MockScoreScreen({ onBump, pro, onPaywall, resumeKey }: PaperScreenProps) {
  const [session, setSession] = useState<{ title: string; questions: Question[]; proOnly: boolean; draftKey?: string; resume?: ExamDraft; limitSeconds?: number } | null>(null);
  const [timed, setTimed] = useState(true);
  const [resultSet, setResultSet] = useState<QuizSet | null>(null);
  const { c } = useTheme();
  const s = useStyles();
  const { recent } = getPaperGroups();

  useEffect(() => {
    const target = recent.find(set => set.id === resumeKey && canAccessPaper(set.id, pro));
    if (target && savedExam(target.id, getQuestions(target.file))) startSet(target);
  }, []);

  if (session && (pro || !session.proOnly)) {
    return <QuizPlayer {...session} onExit={() => { setSession(null); onBump(); }} onBump={onBump} />;
  }
  if (resultSet && canAccessPaper(resultSet.id, pro)) {
    return <MockResult set={resultSet} onBack={() => { setResultSet(null); onBump(); }} onBump={onBump} />;
  }

  const all = recent.flatMap(set => getQuestions(set.file));
  const { weak } = selectReview(all.map(q => q.id));
  const byChapter = chapterStats();
  const { graded, correct } = Object.values(byChapter).reduce((total, stat) => ({
    graded: total.graded + stat.graded, correct: total.correct + stat.correct,
  }), { graded: 0, correct: 0 });

  function startSet(set: QuizSet) {
    const proOnly = !canAccessPaper(set.id, false);
    const questions = getQuestions(set.file);
    const resume = savedExam(set.id, questions);
    setSession({
      title: set.title, questions, proOnly, draftKey: set.id, resume,
      limitSeconds: (resume ? resume.deadline !== null : timed) ? EXAM_DURATION_SECONDS : undefined,
    });
  }
  const startReview = () => {
    if (!pro) { onPaywall(); return; }
    const byId: Record<string, Question> = {};
    for (const qq of all) byId[qq.id] = qq;
    setSession({ title: '弱点復習', questions: weak.map((id) => byId[id]).filter(Boolean), proOnly: true });
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <View style={s.pad}>
        <View style={s.viewHead}>
          <Text style={s.eyebrow}>MOCK EXAMS</Text>
          <Text style={s.viewH2}>模試問題</Text>
        </View>

        <View style={[s.card, { marginTop: 16, marginBottom: 8, gap: 10 }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Icon name="stopwatch" size={22} color={c.accent2} />
            <Text style={[s.cardTitle, { color: c.accent2, flex: 1 }]}>時間配分を身につけよう</Text>
          </View>
          <Text style={s.guideBody}>本番で時間切れにならないよう、時間を測って全35問を解いてみましょう。</Text>
          <Text style={[s.guideBody, { color: c.accent2, fontWeight: '700' }]}>例えば、筆記30問を60分、鑑別5問を35分で解くと、見直しに10分残せます。</Text>
          <View style={{ height: 1, backgroundColor: c.line }} />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={[s.cardTitle, { flex: 1 }]}>時間制限（105分）</Text>
            <Switch accessibilityLabel="時間制限（105分）" value={timed} onValueChange={setTimed} />
          </View>
          {recent.some(set => savedExam(set.id, getQuestions(set.file))) &&
            <Text style={[s.guideBody, { color: c.accent2 }]}>中断中の回は開始時の時間設定で再開します。</Text>}
          <Text style={s.guideBody}>{timed
            ? '105分で自動提出します。未回答は0点です。正解と解説は提出後に表示します。'
            : '1問ごとに解答を確定すると、正解と解説を確認できます。'}</Text>
        </View>
        <Text style={s.sectionHead}>本番形式・全{recent.length}回</Text>
        <Text style={s.mockHint}>出題傾向をもとに作成したオリジナル問題です。{!pro && '第1回は無料です。'}</Text>
        <PaperList sets={recent} practice={false} pro={pro} onPaywall={onPaywall} onStart={startSet} onReview={setResultSet} />

        <Text style={s.sectionHead}>分野別の正答率</Text>
        <View style={s.scoreTop}>
          <Ring pct={graded ? Math.round(100 * correct / graded) : 0} label="正答率" />
          <View style={s.statNums}>
            <View style={s.stat}>
              <Text style={s.statLbl}>採点対象</Text>
              <Text style={s.statNum}>{graded}<Text style={s.statUnit}> 問</Text></Text>
            </View>
            <View style={s.vdiv} />
            <View style={s.stat}>
              <Text style={s.statLbl}>正解</Text>
              <Text style={s.statNum}>{correct}<Text style={s.statUnit}> 問</Text></Text>
            </View>
          </View>
        </View>

        <View style={s.barBox}>
          {Object.entries(CHAPTER_SHORT).map(([chapter, label]) => {
            const stat = byChapter[chapter];
            const pct = stat?.graded ? stat.acc : null;
            return <View key={chapter} style={s.barRow}>
              <Text style={s.barLabel}>{label}</Text>
              <View style={s.barTrack}><View style={[s.barFill, { width: `${pct ?? 0}%`, backgroundColor: (pct ?? 0) >= 60 ? c.good : c.accent }]} /></View>
              <Text style={s.barPct}>{pct === null ? '—' : pct + '%'}</Text>
            </View>;
          })}
        </View>
        <Text style={s.radarHelp}>ホームと同じく練習問題と模試問題を合算します。提出時の未回答は不正解に含め、自己確認待ちと復習だけの解き直しは除きます。</Text>

        {/* Proアップグレード導線(未購入時のみ) */}
        {!pro ? (
          <Pressable onPress={onPaywall} style={({ pressed }) => [s.upgradeCard, pressed && s.pressed]}>
            <View style={s.upgradeIcon}><Icon name="flame" size={20} color={c.accent} /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={s.upgradeTitle}>Proですべての機能を解放</Text>
              <Text style={s.upgradeSub}>模試問題全{recent.length}回・全レッスン・章ごとの全問題・弱点復習</Text>
            </View>
            <Text style={s.chGo}>›</Text>
          </Pressable>
        ) : null}

        {/* 弱点復習 */}
        <Pressable
          disabled={pro && weak.length === 0}
          onPress={startReview}
          style={({ pressed }) => [s.reviewBtn, pro && weak.length === 0 && s.btnDisabled, pressed && s.pressed]}
        >
          <View style={s.reviewBtnHead}>
            <Text style={s.reviewBtnTitle}>弱点復習</Text>
            {!pro ? <View style={s.proPill}><Text style={s.proPillTxt}>Pro</Text></View> : null}
          </View>
          <Text style={s.reviewBtnSub}>
            {!pro ? 'Proで解放 ・ 誤答や自信なしを集中復習' : (weak.length > 0 ? `要復習 ${weak.length} 問` : '誤答・自信なしが貯まると出題されます')}
          </Text>
        </Pressable>

      </View>
    </ScrollView>
  );
}

function WrittenFigure({ question }: { question: Question }) {
  if (!question.figure?.startsWith('<svg')) return null;
  return <View style={{ aspectRatio: 2, backgroundColor: 'white', borderRadius: 8, overflow: 'hidden' }}>
    <SvgXml xml={question.figure} width="100%" height="100%" />
  </View>;
}

function WrittenExplanation({ question, choice }: { question: Question; choice?: number }) {
  const s = useStyles();
  const correct = choice === question.answer;
  const reason = choice === undefined ? undefined : question.whyWrong?.[choice];
  return <View style={[s.explainBox, { gap: 8 }]}>
    <Text accessibilityLiveRegion="polite" style={[s.verdict, correct ? s.vOk : s.vNg]}>
      {correct ? '○ 正解' : choice === undefined ? '未解答' : '× 不正解'}
    </Text>
    <Text style={[s.cardTitle, s.vOk]}>正解：{QLABEL[question.answer]}　{question.choices[question.answer]}</Text>
    <Text style={s.guideBody}>{question.explain}</Text>
    {!correct && choice !== undefined && <>
      <Text style={[s.cardTitle, s.vNg, { textDecorationLine: 'underline' }]}>あなたの解答：{QLABEL[choice]}　{question.choices[choice]}</Text>
      {!!reason && <Text style={s.guideBody}>{reason}</Text>}
    </>}
  </View>;
}

function QuizPlayer({ title, questions, limitSeconds, onExit, onBump, draftKey, resume }: {
  title: string; questions: Question[]; limitSeconds?: number; onExit: () => void; onBump: () => void;
  draftKey?: string; resume?: ExamDraft;
}) {
  const { c } = useTheme();
  const s = useStyles();
  const [idx, setIdx] = useState(resume?.index ?? 0);
  const attempt = useRef<ExamAttempt>(null!);
  if (!attempt.current) attempt.current = resume ? ExamAttempt.resume(questions, resume) : new ExamAttempt(questions, limitSeconds ? Date.now() + limitSeconds * 1000 : null);
  const [revision, redraw] = useState(0);
  const [result, setResult] = useState<Record<string, Points> | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(remainingSeconds(attempt.current.deadline, Date.now()));
  const [saving, setSaving] = useState(false);
  const [reviewIdx, setReviewIdx] = useState<number | null>(null);
  const [saveFailed, setSaveFailed] = useState(false);
  const [showNumbers, setShowNumbers] = useState(false);
  const [filter, setFilter] = useState<'missed' | 'blank' | 'all'>('missed');
  const [elapsed, setElapsed] = useState(0);
  const scroll = useRef<ScrollView>(null);
  const revealOnLayout = useRef<string | null>(null);
  const finished = result !== null;
  const unanswered = questions.filter(q => !attempt.current.answered(q.id));
  useStudyFeedback('quiz:' + title, !finished && questions.length > 0);

  const persistDraft = () => draftKey && !attempt.current.result
    ? saveExam(draftKey, title, idx, attempt.current) : Promise.resolve();
  useEffect(() => {
    if (finished) return;
    void persistDraft().then(
      () => { if (!attempt.current.result) setSaveFailed(false); },
      () => { if (!attempt.current.result) setSaveFailed(true); },
    );
  }, [idx, revision, finished]);
  const saveResult = async () => {
    setSaving(true);
    setSaveFailed(false);
    try {
      if (!draftKey) return;
      const added = await recordExam(attempt.current);
      if (added) await bumpDaily(questions.length);
      await discardDraft(draftKey);
      await recordSnapshotIfNeeded();
      onBump();
    } catch {
      setSaveFailed(true);
    } finally { setSaving(false); }
  };
  const finish = (timeout = false) => {
    const current = attempt.current;
    if (current.result) return;
    const points = current.finish();
    const seconds = Math.max(0, Math.floor((Date.now() - current.startedAt) / 1000));
    setElapsed(Math.min(limitSeconds ?? seconds, seconds));
    setRemaining(remainingSeconds(current.deadline, Date.now()));
    setFilter(questions.some(q => current.answered(q.id) && !points[q.id].reviewCount && points[q.id].earned < points[q.id].total)
      ? 'missed' : unanswered.length ? 'blank' : 'all');
    setTimedOut(timeout);
    setResult(points);
    void saveResult();
  };

  const finishRef = useRef(finish);
  finishRef.current = finish;
  useEffect(() => {
    if (finished || questions.length === 0 || !limitSeconds) return;
    const tick = () => {
      const left = remainingSeconds(attempt.current.deadline, Date.now());
      setRemaining(left);
      if (left === 0) finishRef.current(true);
    };
    tick();
    const timer = setInterval(tick, 1000);
    const subscription = AppState.addEventListener('change', state => { if (state === 'active') tick(); });
    return () => { clearInterval(timer); subscription.remove(); };
  }, [finished, questions.length, limitSeconds]);

  const expired = () => {
    if (!attempt.current.expired(Date.now())) return false;
    finish(true); return true;
  };
  const submit = () => {
    if (finished || expired()) return;
    Alert.alert('解答を提出しますか？', unanswered.length ? `未回答の${unanswered.length}問は0点になります。` : '全問に解答済みです。提出後は変更できません。', [
      { text: 'キャンセル', style: 'cancel' },
      ...(unanswered.length ? [{ text: `未回答の${unanswered.length}問を見直す`, onPress: () => navigate(questions.indexOf(unanswered[0])) }] : []),
      { text: '提出して採点', onPress: () => { if (!expired()) finish(false); } },
    ]);
  };
  const exit = () => {
    if (!draftKey) { onExit(); return; }
    if (expired()) return;
    Alert.alert('学習を中断しますか？', limitSeconds ? '中断中も残り時間は減ります。時間切れの場合は再開時に自動採点します。' : '解答と現在の問題を保存して再開できます。', [
      { text: '続ける', style: 'cancel' },
      { text: '保存して中断', onPress: async () => {
        if (expired()) return;
        try { await persistDraft(); if (!expired()) onExit(); }
        catch { Alert.alert('中断データを保存できませんでした', '端末の空き容量を確認して再試行してください。'); }
      } },
      { text: '解答を破棄', style: 'destructive', onPress: async () => {
        if (expired()) return;
        try { await discardDraft(draftKey); onExit(); }
        catch { Alert.alert('中断データを削除できませんでした'); }
      } },
    ]);
  };

  const reset = () => {
    if (saving) return;
    attempt.current = new ExamAttempt(questions, limitSeconds ? Date.now() + limitSeconds * 1000 : null);
    setShowNumbers(false); setIdx(0); setResult(null); setTimedOut(false); setReviewIdx(null); setRemaining(limitSeconds ?? null);
  };
  const navigate = (index: number) => {
    if (expired()) return;
    revealOnLayout.current = null;
    scroll.current?.scrollTo({ y: 0, animated: false });
    setShowNumbers(false);
    setIdx(index);
  };

  if (!questions.length) return <View style={s.soon}><Text style={s.soonBig}>対象なし</Text><Pressable onPress={onExit}><Text style={s.backTxt}>‹ 一覧へ</Text></Pressable></View>;
  if (result) {
    const scores = sectionScores(questions, result);
    const answered = questions.filter(q => attempt.current.answered(q.id)).length;
    const summary = assessmentSummary(questions, result);
    const missed = questions.filter(q => attempt.current.answered(q.id) && !result[q.id].reviewCount && result[q.id].earned < result[q.id].total);
    const visible = filter === 'missed' ? missed : filter === 'blank' ? unanswered : questions;
    return <View style={{ flex: 1 }}>
      <View style={s.readerBar}><Pressable disabled={saving} onPress={onExit}><Text style={s.backTxt}>‹ 一覧へ</Text></Pressable></View>
      <ScrollView contentContainerStyle={[s.pad, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
        <Text style={s.viewH2}>{timedOut ? '制限時間になりました' : '採点結果'}</Text>
        <Text style={s.guideBody}>解答済み {answered}問・未解答 {questions.length - answered}問</Text>
        {scores.writtenTotal ? <Text style={s.guideBody}>筆記：{scores.writtenEarned}/{scores.writtenTotal}問・{scores.writtenPct}%</Text> : null}
        {scores.practicalTotal ? <Text style={s.guideBody}>鑑別：{scores.practicalEarned}{scores.practicalPending ? '〜' + (scores.practicalEarned + scores.practicalPending) : ''}/{scores.practicalTotal}点（参考採点）</Text> : null}
        <Text style={s.guideBody}>未解答は0点です。時間切れの場合は、直前まで入力した解答を採点しています。</Text>
        <Text style={s.guideBody}>所要時間 {formatExamTime(elapsed)}</Text>
        {draftKey && <View style={s.card}>
          <Text style={s.cardTitle}>合格の目安　{summary.reviewCount ? '自己確認待ち' : practicePassed(questions, result) ? '基準を達成' : '基準未達'}</Text>
          <Text style={s.guideBody}>筆記全体と鑑別はそれぞれ60%以上、筆記は各科目40%以上が目安です。</Text>
        </View>}
        <PracticalAssessment summary={summary} />
        <Text style={s.guideBody}>{!draftKey ? '弱点復習は成績に加算されません。' : saving ? '成績を保存しています…' : saveFailed ? '保存に失敗しました。' : '成績を保存しました。'}</Text>
        {saveFailed && <Pressable onPress={saveResult} style={s.ghostBtn}><Text style={s.ghostBtnTxt}>保存を再試行</Text></Pressable>}
        <Text style={s.sectionHead}>今回の解答</Text>
        <Segmented<typeof filter> options={[
          { key: 'missed', label: '誤答 ' + missed.length },
          { key: 'blank', label: '未回答 ' + unanswered.length },
          { key: 'all', label: '全問 ' + questions.length },
        ]} value={filter} onChange={value => { setFilter(value); setReviewIdx(null); }} />
        {summary.reviewCount > 0 && <Text style={s.guideBody}>記述の自己確認が必要な問題は「全問」の「要確認」から開けます。</Text>}
        {!visible.length && <Text style={s.radarEmpty}>該当する問題はありません。</Text>}
        <View style={{ gap: 8, marginTop: 12 }}>
          {visible.map(q => {
            const i = questions.indexOf(q);
            const review = reviewIdx === i ? q : null;
            const p = result[q.id];
            const chosen = attempt.current.answers[q.id]?.choice;
            const mark = !attempt.current.answered(q.id) ? '未回答' : p.reviewCount ? '要確認' : p.earned === p.total ? '○ 正解' : '× 誤答';
            return <React.Fragment key={q.id}><Pressable accessibilityRole="button" accessibilityLabel={`問${i + 1}の解説`}
              onPress={() => setReviewIdx(reviewIdx === i ? null : i)} style={[s.ch, reviewIdx === i && s.choiceSel]}>
              <Text style={[s.chTitle, { flex: 1 }]}>問{i + 1}　{mark}</Text>
              <Text style={[s.chSub, { flexShrink: 1 }]}>{q.practical ? `${p.earned}/${p.total}点` : `あなた ${chosen === undefined ? '—' : QLABEL[chosen]}　正解 ${QLABEL[q.answer]}`} ›</Text>
            </Pressable>
            {review ? <View style={[s.card, { marginTop: 16 }]}>
                <Text style={s.cardTitle}>問{i + 1}</Text><Text style={s.qStem}>{questionStem(review)}</Text>
                <WrittenFigure question={review} />
                {review.practical ? <PracticalQuestion practical={review.practical} draft={attempt.current.answers[review.id]?.text ?? {}} review
                  selfReviewed={result[review.id].selfReviewed} onSelfReview={saving || saveFailed ? undefined : async (id, n) => {
                    const previous = result[review.id];
                    const next = gradePractical(review, previous.answers ?? {}, { ...previous.selfReviewed, [id]: n });
                    try {
                      if (!draftKey || await updateReviewedPoints(review.id, previous, next)) {
                        setResult(current => current && ({ ...current, [review.id]: next })); onBump();
                      }
                    } catch { Alert.alert('自己確認の結果を保存できませんでした', 'もう一度得点を選んでください。'); }
                  }} /> : <>
                  {review.choices.map((choice, i) => <Text key={i} style={s.guideBody}>{QLABEL[i]}　{choice}</Text>)}
                  <WrittenExplanation question={review} choice={attempt.current.answers[review.id]?.choice} />
                </>}
              </View> : null}
            </React.Fragment>;
          })}
        </View>
        <Pressable disabled={saving || saveFailed} onPress={reset} style={[s.submitBtn, { marginTop: 18 }]}><Text style={s.submitTxt}>もう一度受験する</Text></Pressable>
      </ScrollView>
    </View>;
  }
  const q = questions[idx];
  const answer = attempt.current.answers[q.id] ?? {};
  const confirmed = attempt.current.confirmed[q.id];
  const confirmAnswer = () => {
    if (!attempt.current.confirm(q.id)) return;
    revealOnLayout.current = q.id;
    redraw(n => n + 1);
  };
  const update = (patch: Partial<ExamAnswer>) => {
    if (expired()) return;
    if (attempt.current.update(q.id, patch, Date.now())) redraw(n => n + 1);
  };
  return <View style={{ flex: 1 }}>
    <View style={s.readerBar}>
      <Pressable hitSlop={8} onPress={exit}><Text style={s.backTxt}>{draftKey ? '中断' : '戻る'}</Text></Pressable>
      <Text style={[s.qProgress, { flexShrink: 1 }]} numberOfLines={1}>{title}</Text>
      <Pressable hitSlop={8} onPress={submit}><Text style={s.backTxt}>提出</Text></Pressable>
    </View>
    <View style={[s.quizTimerBar, remaining !== null && remaining <= 600 && s.quizTimerWarning]}>
      <Text accessibilityRole="timer" style={s.quizTimerText}>{remaining === null ? '時間制限なし' : `残り ${formatExamTime(remaining)}`}</Text>
      <Text style={s.quizTimerHint}>{limitSeconds ? '採点・解説は提出後。解答は提出まで変更できます。' : '1問ごとに解答を確定して解説を確認できます。確定した解答は変更できません。'}</Text>
    </View>
    <ScrollView ref={scroll} contentContainerStyle={[s.pad, { paddingBottom: 40 }]} keyboardShouldPersistTaps="handled">
      {saveFailed && <Text style={s.guideBody}>中断データを保存できませんでした。</Text>}
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: showNumbers }} style={s.ghostBtn}
        onPress={() => setShowNumbers(v => !v)}>
        <Text style={s.ghostBtnTxt}>問{idx + 1}/{questions.length}　未回答 {unanswered.length}問　一覧 {showNumbers ? '▴' : '▾'}</Text>
      </Pressable>
      {showNumbers && <><Text style={s.guideBody}>問題番号から移動できます。✓ 解答あり／★ 見直し</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 12 }}>
        {questions.map((item, i) => <Pressable key={item.id} onPress={() => navigate(i)} accessibilityLabel={`問${i + 1}${attempt.current.answered(item.id) ? ' 解答あり' : ' 未解答'}`} style={[s.ghostBtn, i === idx && { borderColor: c.accent }, { minWidth: 44 }]}><Text style={s.ghostBtnTxt}>{i + 1}{attempt.current.answers[item.id]?.flagged ? '★' : attempt.current.answered(item.id) ? '✓' : ''}</Text></Pressable>)}
      </View></>}
      <Text style={s.qStem}>問{idx + 1}　{questionStem(q)}</Text>
      <WrittenFigure question={q} />
      {confirmed ? <View key={'explanation-' + q.id} onLayout={event => {
        if (revealOnLayout.current !== q.id) return;
        revealOnLayout.current = null;
        scroll.current?.scrollTo({ y: event.nativeEvent.layout.y, animated: true });
      }}>
        <Text style={s.sectionHead}>問{idx + 1}の解説</Text>
        {q.practical ? <PracticalQuestion practical={q.practical} draft={confirmed.answers} review
          selfReviewed={confirmed.selfReviewed} onSelfReview={(id, score) => {
            attempt.current.reviewPart(q.id, id, score);
            redraw(n => n + 1);
          }} /> : <WrittenExplanation question={q} choice={answer.choice} />}
      </View> : q.practical ? <PracticalQuestion key={q.id} practical={q.practical} draft={answer.text ?? {}} onChange={(id, value) => update({ text: { ...attempt.current.answers[q.id]?.text, [id]: value } })} /> : <View style={{ gap: 9, marginTop: 14 }}>
        {q.choices.map((choice, i) => <Pressable key={i} onPress={() => update({ choice: i })} accessibilityRole="radio" accessibilityState={{ checked: answer.choice === i }} style={[s.choice, answer.choice === i && s.choiceSel]}><Text style={s.choiceNum}>{QLABEL[i]}</Text><Text style={s.choiceTxt}>{choice}</Text></Pressable>)}
        <Pressable onPress={() => update({ choice: undefined })}><Text style={s.backTxt}>解答を取り消す</Text></Pressable>
      </View>}
      {!limitSeconds && !confirmed && <Pressable accessibilityRole="button" onPress={confirmAnswer}
        disabled={!attempt.current.answered(q.id)} style={[s.submitBtn, !attempt.current.answered(q.id) && s.btnDisabled]}>
        <Text style={s.submitTxt}>解答を確定して解説を見る</Text>
      </Pressable>}
      <Pressable onPress={() => update({ flagged: !answer.flagged })} style={[s.confToggle, answer.flagged && s.confOn]}><Text style={s.confTxt}>{answer.flagged ? '☑' : '☐'} あとで見直す</Text></Pressable>
      <View style={{ flexDirection: 'row', gap: 10, marginVertical: 16 }}>
        <Pressable disabled={idx === 0} onPress={() => navigate(idx - 1)} style={[s.ghostBtn, idx === 0 && s.btnDisabled]}><Text style={s.ghostBtnTxt}>‹ 前の問題</Text></Pressable>
        {idx < questions.length - 1 && (limitSeconds || confirmed) ? <Pressable onPress={() => navigate(idx + 1)} style={s.ghostBtn}><Text style={s.ghostBtnTxt}>次の問題 ›</Text></Pressable> : null}
      </View>
      {limitSeconds || (confirmed && idx === questions.length - 1) ? <Pressable onPress={submit} style={s.submitBtn}><Text style={s.submitTxt}>提出して採点</Text></Pressable> : null}
    </ScrollView>
  </View>;
}

// ---- 設定 ----
function SettingsScreen({ onModal, onSync, syncing, pro }: { onModal: (m: ModalKey) => void; onSync: () => void; syncing: boolean; pro: boolean }) {
  const { c, mode, setMode, resolved, textSize, setTextSize } = useTheme();
  const s = useStyles();
  const [restoring, setRestoring] = useState(false);
  const [showDev, setShowDev] = useState(isFreePreviewEnabled());
  const [freePreview, setFreePreview] = useState(isFreePreviewEnabled());
  const [feedbackDev, setFeedbackDev] = useState(__DEV__);
  const [requestPreview, setRequestPreview] = useState(false);
  useEffect(() => {
    let mounted = true;
    void feedbackDevToolsAvailable().then(available => { if (mounted) setFeedbackDev(available); });
    return () => { mounted = false; };
  }, []);
  const doRestore = async () => {
    if (restoring) return;
    setRestoring(true);
    try {
      const ok = await restorePro();
      Alert.alert(ok ? '復元しました' : '購入が見つかりません', ok ? 'Proが有効になりました。' : '復元できる購入がありませんでした。');
    } catch {
      Alert.alert('復元できませんでした', '時間をおいて、もう一度お試しください。');
    } finally { setRestoring(false); }
  };
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 28 }} showsVerticalScrollIndicator={false}>
      <View style={s.pad}>
        <View style={s.viewHead}>
          <Text style={s.eyebrow}>SETTINGS</Text>
          <Text style={s.viewH2}>設定</Text>
        </View>

        <View style={s.setGroup}>
          <Text style={s.setGroupTitle}>利用状態</Text>
          {pro ? (
            <View style={s.setRow}>
              <Text style={s.setLabel}>ステータス</Text>
              <Text style={[s.setValue, { color: resolved === 'light' ? '#246547' : '#81D9A4' }]}>{isLaunchFreeActive() ? 'Pro（無料・期限なし）' : '購入済み'}</Text>
            </View>
          ) : (
            <Pressable style={({ pressed }) => [s.setRow, pressed && s.pressed]} onPress={() => onModal('paywall')}>
              <Text style={s.setLabel}>Proにアップグレード</Text>
              <Text style={[s.setValue, { color: c.accent }]}>全機能を解放 ›</Text>
            </Pressable>
          )}
          {isLaunchFreeActive() ? <Text style={[s.guideBody, { padding: 12 }]}>このインストールでは、すべてのPro機能を期限なく無料で使えます。アプリを削除・再インストールした場合や機種変更後は、無料利用権の引き継ぎは保証されません。</Text> : null}
          {launchAccessStatus() !== 'ready' ? <Pressable style={s.setRow} onPress={() => { void initLaunchAccess(); }}>
            <Text style={s.setLabel}>{launchAccessStatus() === 'checking' ? '無料Proの対象を確認中…' : '無料Proの対象を再確認'}</Text>
          </Pressable> : null}
          <Pressable disabled={restoring || freePreview} style={({ pressed }) => [s.setRow, pressed && s.pressed, (restoring || freePreview) && s.btnDisabled]} onPress={doRestore}>
            <Text style={s.setLabel}>購入を復元</Text>
            <Text style={s.setValue}>{restoring ? '復元中…' : '実行 ›'}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" style={({ pressed }) => [s.setRow, pressed && s.pressed]} onPress={() => { void openAppReview(); }}>
            <Text style={s.setLabel}>アプリを評価する</Text>
            <Text style={s.setValue}>App Store ›</Text>
          </Pressable>
        </View>

        <View style={s.setGroup}>
          <Text style={s.setGroupTitle}>アプリについて</Text>
          <DeveloperMessage />
          <Pressable style={s.setRow} delayLongPress={1500} onLongPress={() => { if (feedbackDev || canUseFreePreview()) setShowDev(true); }}>
            <Text style={s.setLabel}>バージョン</Text>
            <Text style={s.setValue}>{Application.nativeApplicationVersion ?? "開発版"} · Build {Application.nativeBuildVersion ?? BUILD_NUMBER}</Text>
          </Pressable>
        </View>

        <View style={s.setGroup}>
          <Text style={s.setGroupTitle}>表示</Text>
          <View style={[s.setRow, { flexDirection: 'column', alignItems: 'stretch', gap: 12 }]}>
            <Text style={s.setLabel}>外観</Text>
            <Segmented<Mode>
              options={[{ key: 'system', label: 'システム' }, { key: 'light', label: 'ライト' }, { key: 'dark', label: 'ダーク' }]}
              value={mode}
              onChange={setMode}
            />
            <Text style={s.setLabel}>教材・問題の文字サイズ</Text>
            <Segmented<typeof textSize> value={textSize} onChange={setTextSize} options={[
              { key: 'system', label: '端末設定' }, { key: 'large', label: '大きめ' }, { key: 'extra', label: '特大' },
            ]} />
            <Text style={s.guideBody}>教材の本文や問題、解説をこの大きさで表示します。</Text>
          </View>
        </View>

        <View style={s.setGroup}>
          <Text style={s.setGroupTitle}>学習</Text>
          <Pressable style={({ pressed }) => [s.setRow, pressed && s.pressed]} onPress={() => onModal('guide')}>
            <Text style={s.setLabel}>試験の総合解説</Text>
            <Text style={s.setValue}>見る ›</Text>
          </Pressable>
        </View>

        <View style={s.setGroup}>
          <Text style={s.setGroupTitle}>データ</Text>
          <Pressable disabled={syncing} style={({ pressed }) => [s.setRow, pressed && s.pressed, syncing && s.btnDisabled]} onPress={onSync}>
            <Text style={s.setLabel}>教材・問題を更新</Text>
            <Text style={s.setValue}>{syncing ? '更新中…' : '今すぐ確認 ›'}</Text>
          </Pressable>
        </View>

        {showDev && (feedbackDev || canUseFreePreview()) ? <View style={s.setGroup}>
          <Text style={s.setGroupTitle}>開発用</Text>
          {feedbackDev ? <>
            <Pressable accessibilityRole="button" style={s.setRow} onPress={() => { void triggerReviewForDevelopment(); }}>
              <Text style={s.setLabel}>評価画面を表示</Text><Text style={s.setValue}>テスト ›</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={s.setRow} onPress={() => setRequestPreview(true)}>
              <Text style={s.setLabel}>リクエスト画面を表示</Text><Text style={s.setValue}>テスト ›</Text>
            </Pressable>
            <Text style={[s.guideBody, { padding: 12 }]}>表示予定日を待たずに確認できます。通常の表示間隔には影響しません。Appleの標準評価画面はTestFlightでは表示されません。</Text>
          </> : null}
          {canUseFreePreview() ? <><View style={s.setRow}>
            <Text style={s.setLabel}>無料ユーザーとして確認</Text>
            <Switch accessibilityLabel="無料ユーザーとして確認" value={freePreview} onValueChange={value => {
              setFreePreviewEnabled(value);
              setFreePreview(isFreePreviewEnabled());
            }} />
          </View>
          <Text style={[s.radarEmpty, { marginTop: 8 }]}>購入履歴を残したまま、無料版の表示と制限を確認します。オフにするかアプリを完全に終了すると、本来の購入状態に戻ります。購入ボタンからテスト購入に進めます。購入成功時は無料確認を解除します。</Text>
          </> : null}
        </View> : null}
        <Modal visible={requestPreview && feedbackDev} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setRequestPreview(false)}>
          <View style={{ flex: 1, backgroundColor: c.bg }}>
            <View style={s.modalBar}>
              <Pressable accessibilityRole="button" onPress={() => setRequestPreview(false)} style={s.backBtn}><Text style={s.backTxt}>‹ 閉じる</Text></Pressable>
              <Text style={s.modalTitle}>リクエスト画面の確認</Text>
            </View>
            <ScrollView contentContainerStyle={{ padding: 20 }}>
              <Text style={s.guideBody}>開発用プレビューです。メールボタンは実際にメールアプリを開きます。送信はご自身で行ってください。</Text>
              {requestPreview ? <FeedbackCard preview onDismiss={() => setRequestPreview(false)} /> : null}
            </ScrollView>
          </View>
        </Modal>
      </View>
    </ScrollView>
  );
}

// ---- モーダル: ブックマーク一覧 ----
function BookmarksScreen({ chapters, pro, onPaywall, onClose, onBump }: {
  chapters: DrillChapter[]; pro: boolean; onPaywall: () => void; onClose: () => void; onBump: () => void;
}) {
  const s = useStyles();
  const [detail, setDetail] = useState<Question | null>(null);
  const all = getAllQuestions();
  const ids = bookmarkedIds(chapters);
  const list = all.filter((q) => ids.has(q.id));
  const freeMockIds = new Set(getQuizSets().filter(set => canAccessPaper(set.id, false)).flatMap(set => getQuestions(set.file).map(q => q.id)));
  const [drillID, setDrillID] = useState<string | null>(null);
  const practice = chapters.flatMap(ch => ch.sections.flatMap(sec => {
    const active = sec.questions.map((question, i) => ({
      question, number: i + 1, label: `第${ch.number}章 · ${sec.title} · 問題${i + 1}`,
      accessible: canAccessPracticeQuestion(i + 1, pro),
    }));
    const retired = (sec.retiredQuestions ?? []).map(question => ({
      question, number: question.formerNumber,
      label: question.formerExam
        ? `旧版 第${question.formerExam}回 · 問題${question.formerNumber}`
        : `第${ch.number}章 · ${sec.title} · 改訂前の問題${question.formerNumber}`,
      accessible: question.formerExam ? pro || question.formerExam <= FREE_MOCK_COUNT
        : canAccessPracticeQuestion(question.formerNumber, pro),
    }));
    return [...active, ...retired].filter(item => ids.has(item.question.id));
  }));

  const drill = practice.find(item => item.question.id === drillID);
  if (drill?.accessible) return <PracticeExercise q={drill.question} number={drill.number} onBack={() => setDrillID(null)}
    backLabel="ブックマーク一覧" onBump={onBump} />;
  if (detail && (pro || freeMockIds.has(detail.id))) return <PaperRetry q={detail}
    number={getQuizSets().map(set => getQuestions(set.file).findIndex(q => q.id === detail.id) + 1).find(Boolean) ?? 1} onBack={() => setDetail(null)} onBump={onBump} />;

  return (
    <View style={{ flex: 1 }}>
      <View style={s.modalBar}>
        <Pressable onPress={onClose} hitSlop={10} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}><Text style={s.backTxt}>‹ 閉じる</Text></Pressable>
        <Text style={s.modalTitle}>ブックマーク</Text>
        <View style={{ width: 56 }} />
      </View>
      {list.length === 0 && practice.length === 0 ? (
        <View style={s.soon}><Text style={s.soonBig}>まだありません</Text><Text style={s.soonTxt}>問題を解くときに「ブックマーク」を押すと、ここに集まります。</Text></View>
      ) : (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.pad, { paddingTop: 12, paddingBottom: 28, gap: 10 }]} showsVerticalScrollIndicator={false}>
          {practice.length > 0 && <Text style={s.cardTitle}>練習問題</Text>}
          {practice.map(item => {
            const locked = !item.accessible;
            return <Pressable key={item.question.id} accessibilityRole="button"
              style={({ pressed }) => [s.ch, locked && s.chLocked, pressed && s.pressed]} onPress={() => locked ? onPaywall() : setDrillID(item.question.id)}>
              <View style={{ flex: 1 }}><Text style={s.chSub}>{item.label}</Text>
                {!locked && <Text style={s.chTitle} numberOfLines={2}>{item.question.stem}</Text>}</View>
              {locked ? <View style={s.proPill}><Text style={s.proPillTxt}>Pro</Text></View> : <Text style={s.chGo}>›</Text>}
            </Pressable>;
          })}
          {list.length > 0 && <Text style={s.cardTitle}>模試問題</Text>}
          {list.map((q) => {
            const locked = !pro && !freeMockIds.has(q.id);
            return <Pressable key={q.id} accessibilityRole="button" style={({ pressed }) => [s.ch, locked && s.chLocked, pressed && s.pressed]} onPress={() => locked ? onPaywall() : setDetail(q)}>
              <View style={s.chNo}><Text style={s.chNoTxt}>{q.chapter}</Text></View>
              <View style={{ flex: 1, minWidth: 0 }}>
                {q.topic ? <Text style={s.chSub}>{q.topic}</Text> : null}
                {!locked && <Text style={s.chTitle} numberOfLines={2}>{questionStem(q)}</Text>}
              </View>
              {locked ? <View style={s.proPill}><Text style={s.proPillTxt}>Pro</Text></View> : <Text style={s.chGo}>›</Text>}
            </Pressable>;
          })}
        </ScrollView>
      )}
    </View>
  );
}

type WrongQuestionReview = {
  position: number; total: number; questionNumber: number;
  onPrevious?: () => void; onNext?: () => void;
};

function QuestionDetail({ question: q, onBack, onBump, review }: {
  question: Question; onBack: () => void; onBump: () => void; review?: WrongQuestionReview;
}) {
  useStudyFeedback('question:' + q.id, true);
  const { c } = useTheme();
  const s = useStyles();
  const marked = isBookmarked(q.id);
  const rec = getRec(q.id);
  const previous = rec?.lastPoints;
  const [, setTick] = useState(0);
  const imageZoomOpen = useRef(false);
  const swipeCancelled = useRef(false);
  const reviewRef = useRef(review);
  reviewRef.current = review;
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponderCapture: (_event, gesture) => {
      if (imageZoomOpen.current || gesture.numberActiveTouches !== 1) return false;
      const navigation = reviewRef.current;
      return Math.abs(gesture.dx) > 24 && Math.abs(gesture.dx) > Math.abs(gesture.dy) * 1.8
        && !!(gesture.dx < 0 ? navigation?.onNext : navigation?.onPrevious);
    },
    onPanResponderGrant: () => { swipeCancelled.current = false; },
    onPanResponderMove: (_event, gesture) => {
      if (gesture.numberActiveTouches !== 1) swipeCancelled.current = true;
    },
    onPanResponderRelease: (_event, gesture) => {
      if (swipeCancelled.current || imageZoomOpen.current || Math.abs(gesture.dx) <= Math.abs(gesture.dy) * 1.8) return;
      if (gesture.dx <= -60) reviewRef.current?.onNext?.();
      else if (gesture.dx >= 60) reviewRef.current?.onPrevious?.();
    },
  })).current;
  return (
    <View style={{ flex: 1 }}>
      <View style={s.modalBar}>
        <Pressable accessibilityRole="button" onPress={onBack} hitSlop={10} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}><Text style={s.backTxt}>{review ? '‹ 一覧へ' : '‹ 戻る'}</Text></Pressable>
        <Text accessibilityRole="header" style={s.modalTitle}>{review ? `復習 ${review.position} / ${review.total}` : '問題'}</Text>
        <View style={{ width: review ? 72 : 56 }} />
      </View>
      <View style={{ flex: 1 }} {...(review ? pan.panHandlers : {})}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.pad, { paddingTop: 10, paddingBottom: 40 }]} showsVerticalScrollIndicator={false}>
        {review ? <Text style={[s.qTopic, { color: c.muted }]}>間違えた問題 · 問{review.questionNumber}</Text> : null}
        {q.topic ? <Text style={s.qTopic}>{q.topic}</Text> : null}
        <Text style={s.qStem}>{questionStem(q)}</Text>
        <WrittenFigure question={q} />
        {q.practical ? <PracticalQuestion practical={q.practical} draft={previous?.answers ?? {}} review selfReviewed={previous?.selfReviewed}
          onSelfReview={previous ? async (id, n) => {
            const next = gradePractical(q, previous.answers ?? {}, { ...previous.selfReviewed, [id]: n });
            try {
              if (await updateReviewedPoints(q.id, previous, next)) { setTick(t => t + 1); onBump(); }
            } catch { Alert.alert('自己確認の結果を保存できませんでした', 'もう一度得点を選んでください。'); }
          } : undefined}
          onZoomChange={open => { imageZoomOpen.current = open; }} /> : <><View style={{ gap: 9, marginTop: 14 }}>
          {q.choices.map((ch, i) => (
            <View key={i} style={[s.choice, i === q.answer && s.choiceCorrect]}>
              <Text style={s.choiceNum}>{QLABEL[i]}</Text>
              <Text style={s.choiceTxt}>{ch}</Text>
            </View>
          ))}
        </View>
        {rec?.lastChoice !== undefined || rec?.lastAnswered === false ? <WrittenExplanation question={q} choice={rec.lastChoice} /> :
        <View style={s.explainBox}>
          <Text style={[s.verdict, s.vOk]}>正解：{QLABEL[q.answer]}</Text>
          {q.explain ? <Text style={s.explainTxt}>{q.explain}</Text> : null}
        </View>}
        </>}
        <Pressable
          onPress={() => { void toggleBookmark(q.id).then(() => { setTick((t) => t + 1); onBump(); }).catch(() => Alert.alert('ブックマークを保存できませんでした', 'もう一度お試しください。')); }}
          style={[s.bmBtn, marked && s.bmBtnOn]}
        >
          <Icon name="bookmark" size={15} color={marked ? c.accent : c.muted} />
          <Text style={[s.bmBtnTxt, marked && s.bmBtnTxtOn]}>{marked ? 'ブックマーク解除' : 'ブックマーク'}</Text>
        </Pressable>
      </ScrollView>
      </View>
      {review ? <View style={{ paddingHorizontal: 18, paddingTop: 10, paddingBottom: 12, borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.bg, gap: 8 }}>
        <View style={{ flexDirection: 'row', gap: 12 }}>
          <Pressable accessibilityRole="button" accessibilityLabel="前の間違えた問題へ"
            accessibilityState={{ disabled: !review.onPrevious }} disabled={!review.onPrevious} onPress={review.onPrevious}
            style={({ pressed }) => [s.bmBtn, { flex: 1, marginTop: 0, minHeight: 48, justifyContent: 'center', opacity: review.onPrevious ? 1 : 0.35 }, pressed && s.pressed]}>
            <Text style={[s.submitTxt, { color: c.fg }]}>‹ 前へ</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="次の間違えた問題へ"
            accessibilityState={{ disabled: !review.onNext }} disabled={!review.onNext} onPress={review.onNext}
            style={({ pressed }) => [s.submitBtn, { flex: 1, marginTop: 0, minHeight: 48, justifyContent: 'center', opacity: review.onNext ? 1 : 0.35 }, pressed && s.pressed]}>
            <Text style={s.submitTxt}>次へ ›</Text>
          </Pressable>
        </View>
        <Text style={{ color: c.muted, fontSize: 12, textAlign: 'center' }}>{review.total === 1 ? 'この回の復習対象は1問です' : review.position === review.total ? '最後の問題です · 右スワイプで前へ' : '左右スワイプでも移動できます'}</Text>
      </View> : null}
    </View>
  );
}

// ---- モーダル: Pro(買い切り)ペイウォール ----
function PaywallScreen({ onClose, onBump }: { onClose: () => void; onBump: () => void }) {
  const { c } = useTheme();
  const s = useStyles();
  const [pkg, setPkg] = useState<PurchasesPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void getProPackage().then((p) => { if (alive) { setPkg(p); setLoading(false); } });
    return () => { alive = false; };
  }, []);

  const price = pkg?.product?.priceString ?? '';

  const buy = async () => {
    if (!pkg || busy) return;
    setBusy(true);
    try {
      const ok = await purchasePro(pkg);
      if (ok) { onBump(); Alert.alert('ありがとうございます', 'Proが有効になりました。すべての機能が使えます。'); onClose(); }
    } catch {
      Alert.alert('購入できませんでした', '時間をおいて、もう一度お試しください。');
    } finally { setBusy(false); }
  };
  const restore = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const ok = await restorePro();
      if (ok) { onBump(); Alert.alert('復元しました', 'Proが有効になりました。'); onClose(); }
      else Alert.alert('購入が見つかりません', '復元できる購入がありませんでした。');
    } catch {
      Alert.alert('復元できませんでした', '時間をおいて、もう一度お試しください。');
    } finally { setBusy(false); }
  };

  if (isLaunchFreeActive() || launchAccessStatus() !== 'ready') {
    const free = isLaunchFreeActive();
    return <View style={{ flex: 1 }}>
      <View style={s.modalBar}><Pressable onPress={onClose} style={s.backBtn}><Text style={s.backTxt}>‹ 閉じる</Text></Pressable></View>
      <View style={[s.pad, { marginTop: 24 }]}>
        <Text style={s.viewH2}>{free ? 'Proの利用状況' : '無料Proの対象を確認'}</Text>
        <Text style={[s.guideBody, { marginTop: 12 }]}>{free ? 'このインストールでは期限なく利用できます。アプリの再インストールや機種変更後は、無料利用権の引き継ぎは保証されません。' : '端末の情報と無料開放の状況を確認します。確認できない場合は、通信環境を確認してから再試行してください。'}</Text>
        {!free ? <Pressable onPress={() => { void initLaunchAccess(); }} style={s.submitBtn}><Text style={s.submitTxt}>再確認する</Text></Pressable> : null}
        <Pressable onPress={restore} style={s.payRestore}><Text style={s.payRestoreTxt}>購入を復元</Text></Pressable>
      </View>
    </View>;
  }

  const features = [
    '模試問題の全回を解放',
    '全レッスン・章ごとの全問題を解放',
    '用語集の全用語・全章の相関図を解放',
    '消火器図鑑の全機種を解放',
    '弱点復習で、誤答や自信なしを集中特訓',
    '買い切り・1回のお支払いでずっと使える',
  ];

  return (
    <View style={{ flex: 1 }}>
      <View style={s.modalBar}>
        <Pressable onPress={onClose} hitSlop={10} style={({ pressed }) => [s.backBtn, pressed && s.pressed]}><Text style={s.backTxt}>‹ 閉じる</Text></Pressable>
        <Text style={s.modalTitle}>Pro</Text>
        <View style={{ width: 56 }} />
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={[s.pad, { paddingBottom: 40 }]} showsVerticalScrollIndicator={false}>
        <View style={s.payHero}>
          <View style={s.payHeroIcon}><Icon name="flame" size={30} color={c.accent} /></View>
          <Text style={s.payTitle}>Proにアップグレード</Text>
          <Text style={s.paySub}>無料で使えるのは、教材が第1章のレッスン{freeLessonLimit('1')}まで、第2〜5章の各レッスン{freeLessonLimit('2')}まで、第6章のレッスン{freeLessonLimit('6')}まで。用語は各章{FREE_GLOSSARY_TERMS_PER_CHAPTER}語、練習問題は各節の先頭{FREE_PRACTICE_QUESTIONS_PER_SECTION}問、模試問題は第{FREE_MOCK_COUNT}回までです。</Text>
        </View>

        <View style={s.payCard}>
          {features.map((f, i) => (
            <View key={i} style={s.payLi}>
              <Text style={s.payCheck}>✓</Text>
              <Text style={s.payLiTxt}>{f}</Text>
            </View>
          ))}
        </View>

        {loading ? (
          <View style={{ paddingVertical: 24, alignItems: 'center' }}><ActivityIndicator color={c.accent} /></View>
        ) : pkg ? (
          <Pressable onPress={buy} disabled={busy} style={({ pressed }) => [s.payBuy, busy && s.btnDisabled, pressed && s.pressed]}>
            {busy ? <ActivityIndicator color="#fff" /> : (
              <Text style={s.payBuyTxt}>{price ? `${price} で購入（買い切り）` : 'Proを購入（買い切り）'}</Text>
            )}
          </Pressable>
        ) : (
          <Text style={[s.radarEmpty, { marginTop: 16 }]}>いま商品を読み込めませんでした。通信環境を確認して、もう一度お試しください。</Text>
        )}

        <Pressable onPress={restore} disabled={busy} style={({ pressed }) => [s.payRestore, pressed && s.pressed]}>
          <Text style={s.payRestoreTxt}>購入を復元</Text>
        </Pressable>

        <Text style={s.payNote}>お支払いは App Store を通じて行われます。買い切り（非消耗型）のため自動更新はありません。同じ Apple ID なら「購入を復元」で再び有効にできます。</Text>
      </ScrollView>
    </View>
  );
}

// ---- タブバー ----
function TabBar({ tab, onTab, insetBottom }: { tab: TabKey; onTab: (t: TabKey) => void; insetBottom: number }) {
  const { c } = useTheme();
  const s = useStyles();
  const items: { key: TabKey; icon: string; label: string }[] = [
    { key: 'home', icon: 'home', label: 'ホーム' },
    { key: 'learn', icon: 'book', label: '教材' },
    { key: 'practice', icon: 'pencil', label: '練習問題' },
    { key: 'mock', icon: 'doc', label: '模試問題' },
    { key: 'set', icon: 'gear', label: '設定' },
  ];
  return (
    <View style={[s.tabbar, { paddingBottom: insetBottom || 6 }]}>
      {items.map((it) => {
        const active = it.key === tab;
        return (
          <Pressable key={it.key} accessibilityRole="tab" accessibilityState={{ selected: active }} style={s.tab} onPress={() => onTab(it.key)}>
            {active ? <View style={s.tabDot} /> : null}
            <Icon name={it.icon} size={22} color={active ? c.accent : c.faint} />
            <Text style={[s.tabLabel, { color: active ? c.accent : c.faint }]}>{it.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function latestStudy(chapters: DrillChapter[], pro: boolean) {
  const { recent, earlier } = getPaperGroups();
  return savedDrafts().find(d => {
    if (d.kind === 'chapter') {
      const ch = chapters.find(item => 'chapter:' + item.id === d.key);
      return ch && savedExercise(d.key, ch.sections.flatMap(group =>
        group.questions.filter((_, i) => canAccessPracticeQuestion(i + 1, pro))));
    }
    const set = d.kind === 'exam' ? recent.find(item => item.id === d.key)
      : earlier.find(item => 'archive:' + item.id === d.key);
    if (!set || !canAccessPaper(set.id, pro)) return false;
    const questions = getQuestions(set.file);
    return questions.length === set.count && (d.kind === 'exam' ? savedExam(d.key, questions) : savedExercise(d.key, questions));
  });
}

function Main() {
  const { c, resolved } = useTheme();
  const s = useStyles();
  const insets = useSafeAreaInsets();
  const [contentVersion, setContentVersion] = useState(0);
  const [dataVersion, setDataVersion] = useState(0);
  const [tab, setTab] = useState<ScreenKey>('home');
  const [ready, setReady] = useState(false);
  const [resumeKey, setResumeKey] = useState<string>();
  const [termsOrigin, setTermsOrigin] = useState<TabKey>('home');
  const [termsFav, setTermsFav] = useState(false);
  const [openNo, setOpenNo] = useState<string | null>(null);
  const [lessonKey, setLessonKey] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalKey>(null);
  const [syncing, setSyncing] = useState(false);
  const [pro, setPro] = useState(isProActive());
  useEffect(() => startStudyFeedback(), []);
  useEffect(() => { if (modal !== null || tab === 'set') return blockStudyFeedback(); }, [modal, tab]);
  const { width } = useWindowDimensions();

  const bump = () => setDataVersion((v) => v + 1);

  useEffect(() => {
    void (async () => {
      await Promise.all([loadDrafts(), loadHistory(), loadBookmarks(), loadExamDate(), loadStats(), initActivity(), loadProgress().catch(() => {})]);
      setReady(true);
      bump();
      await recordSnapshotIfNeeded();
    })();
    initContent(() => setContentVersion((v) => v + 1));
  }, []);

  useEffect(() => {
    const unsub = subscribePro(() => { setPro(isProActive()); bump(); });
    void initPurchases();
    void initFeedback();
    return unsub;
  }, []);

  const chapters = useMemo(() => getChapters(), [contentVersion]);
  const practiceChapters = useMemo(() => getPracticeChapters(), [contentVersion]);
  const notices = useMemo(() => getNotices(practiceChapters), [practiceChapters]);
  const openChapter = openNo ? (chapters.find((x) => x.no === openNo) ?? null) : null;

  const goTab = (t: TabKey) => { setResumeKey(undefined); setTab(t); if (t !== 'learn') { setOpenNo(null); setLessonKey(null); } };
  const goTerms = (favorites: boolean) => { setTermsOrigin(tab === 'learn' ? 'learn' : 'home'); setTermsFav(favorites); setTab('terms'); };

  const doSync = () => {
    if (syncing) return;
    setSyncing(true);
    void initContent(() => setContentVersion((v) => v + 1)).finally(() => setSyncing(false));
    void initLaunchAccess();
  };

  if (!ready) return <View style={s.soon}><ActivityIndicator color={c.accent} /></View>;
  const showModal = modal !== null;
  // As in Crane's home, the photograph extends behind the status bar. Other
  // screens retain their safe area so headings and close buttons stay reachable.
  const edgeToEdgeHome = tab === 'home' && !showModal;
  const topPad = edgeToEdgeHome ? 0 : insets.top;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }} onTouchStart={noteFeedbackInteraction}>
      <View style={[s.appCol, { width: Math.min(width, 440) }]}>
        <View style={{ flex: 1, paddingTop: topPad, backgroundColor: modal === 'atlas' && resolved === 'light' ? c.panel : c.bg }}>
          {showModal ? (
            <>
              {modal === 'bookmarks' && <BookmarksScreen chapters={practiceChapters} pro={pro} onPaywall={() => setModal('paywall')} onClose={() => setModal(null)} onBump={bump} />}
              {modal === 'news' && <NoticeScreen notices={notices} onClose={() => setModal(null)} onPractice={() => { setModal(null); goTab('practice'); }} />}
              {modal === 'atlas' && <ExtinguisherAtlasScreen pro={pro} onClose={() => setModal(null)} onPaywall={() => setModal('paywall')} />}
              {modal === 'relation' && <RelationMapScreen onClose={() => setModal(null)} pro={pro} onPaywall={() => { setModal('paywall'); }} chapters={chapters}
                renderLesson={(target, onBack, onNav) => <LessonReader backLabel="相関図に戻る" chapters={chapters} chapterNo={target.chapterNo} lessonKey={target.lessonKey}
                  onBack={onBack} onNav={onNav} pro={pro} onPaywall={() => setModal('paywall')} />} />}
              {modal === 'examdate' && <ExamDateScreen onClose={() => setModal(null)} onSaved={bump} />}
              {modal === 'guide' && <ExamGuideScreen onClose={() => setModal(null)} />}
              {modal === 'paywall' && <PaywallScreen onClose={() => setModal(null)} onBump={bump} />}
            </>
          ) : (
            <>
              {tab === 'home' && <HomeScreen resume={latestStudy(practiceChapters, pro)} onResume={d => {
                goTab(d.kind === 'exam' ? 'mock' : 'practice'); setResumeKey(d.key);
              }} onGo={goTab} onModal={setModal} onTerms={goTerms} ver={dataVersion} notices={notices} practiceChapters={practiceChapters} />}
              {tab === 'learn' && (openChapter
                ? (lessonKey === null
                    ? <LessonListScreen chapter={openChapter} chapters={chapters} onOpenLesson={setLessonKey} onBack={() => setOpenNo(null)} onNavChapter={(no) => { setOpenNo(no); setLessonKey(null); }} pro={pro} onPaywall={() => setModal('paywall')} />
                    : <LessonReader chapters={chapters} chapterNo={openChapter.no} lessonKey={lessonKey} onBack={() => setLessonKey(null)} onNav={(no, key) => { setOpenNo(no); setLessonKey(key); }} pro={pro} onPaywall={() => setModal('paywall')} />)
                : <LearnScreen onTerms={() => goTerms(false)} onAtlas={() => setModal('atlas')} onRelation={() => setModal('relation')} chapters={chapters} onOpen={(x) => { setOpenNo(x.no); setLessonKey(null); }} />)}
              {tab === 'mock' && <MockScoreScreen resumeKey={resumeKey} onBump={bump} pro={pro} onPaywall={() => setModal('paywall')} />}
              {tab === 'set' && <SettingsScreen onModal={setModal} onSync={doSync} syncing={syncing} pro={pro} />}
            </>
          )}
          {tab === 'practice' && <View style={{ flex: 1, display: showModal ? 'none' : 'flex' }}>
            <PracticeScreen resumeKey={resumeKey} chapters={practiceChapters} pro={pro} onPaywall={() => setModal('paywall')} onBump={bump} />
          </View>}
          {tab === 'terms' && <View style={{ flex: 1, display: showModal ? 'none' : 'flex' }}>
            <GlossaryScreen onClose={() => goTab(termsOrigin)} onBump={bump} ver={contentVersion} favInit={termsFav} pro={pro} onPaywall={() => setModal('paywall')} chapters={chapters}
                renderLesson={(target, onBack, onNav) => <LessonReader backLabel="用語に戻る" chapters={chapters} chapterNo={target.chapterNo} lessonKey={target.lessonKey}
                  onBack={onBack} onNav={onNav} pro={pro} onPaywall={() => setModal('paywall')} />} />
          </View>}
        </View>
        {!showModal ? <TabBar tab={tab === 'terms' ? termsOrigin : tab} onTab={goTab} insetBottom={insets.bottom} /> : null}
      </View>
      {!edgeToEdgeHome && <StatusBar style={resolved === 'dark' ? 'light' : 'dark'} />}
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <Main />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
