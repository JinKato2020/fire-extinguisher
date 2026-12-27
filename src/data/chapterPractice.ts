import AsyncStorage from '@react-native-async-storage/async-storage';
import { getContent } from './contentStore';
import { localDay } from './studyActivity';
import { getRec } from './history';
import type { Practical, Question } from './questions';

export type DrillQuestion = { id: string; formerMockIds?: string[]; stem: string; choices?: string[]; answer?: number; whyWrong?: string[]; explain?: string; practical?: Practical; figure?: { asset: string; caption: string; alt?: string } };
export type DrillSection = { id: string; number: number; title: string; questions: DrillQuestion[]; retiredQuestions?: (DrillQuestion & { formerNumber: number; formerExam?: number })[] };
type IndexEntry = { id: string; number: number; title: string; file: string };
export type DrillChapter = IndexEntry & { sections: DrillSection[] };
export type Notice = { id: string; date: string; title: string; body: string; destination?: 'practice'; minQuestions?: number };
type Attempt = { correct: boolean; date: string };
type Tally = { answered: number; correct: number };
type Progress = { answers: Record<string, Attempt[]>; totals: Record<string, Tally>; read: string[] };
const key = 'fire6:chapter-practice:v1';
let state: Progress = { answers: {}, totals: {}, read: [] };
let loaded: Promise<void> | undefined;
let queue: Promise<void> = Promise.resolve();
const listeners = new Set<() => void>();
const notify = () => listeners.forEach(fn => fn());
export const progress = () => state;
export function subscribeProgress(fn: () => void) { listeners.add(fn); return () => { listeners.delete(fn); }; }

export function loadProgress() {
  return loaded ??= (async () => {
    const raw = await AsyncStorage.getItem(key);
    if (raw) {
      let data: Partial<Progress> = {};
      try { data = JSON.parse(raw) ?? {}; } catch { /* Recover from a partial local record. */ }
      const answers: Progress['answers'] = {};
      for (const [id, records] of Object.entries(data.answers ?? {})) {
        if (Array.isArray(records)) answers[id] = records.filter(a => typeof a?.correct === 'boolean' && /^\d{4}-\d{2}-\d{2}$/.test(a.date))
          .slice(0, 2).map(({correct,date}) => ({correct,date}));
      }
      const totals: Progress['totals'] = {};
      for (const [id, records] of Object.entries(answers)) {
        const old = data.totals?.[id];
        totals[id] = old && Number.isSafeInteger(old.answered) && old.answered >= records.length &&
          Number.isSafeInteger(old.correct) && old.correct >= 0 && old.correct <= old.answered
          ? old : { answered: records.length, correct: records.filter(a => a.correct).length };
      }
      state = { answers, totals, read: Array.isArray(data.read) ? data.read.filter(id => typeof id === 'string') : [] };
    }
    notify();
  })().catch(error => { loaded = undefined; throw error; });
}
function persist(change: (previous: Progress) => Progress): Promise<void> {
  const task = queue.then(async () => {
    await loadProgress();
    const next = change(state);
    if (next === state) return;
    await AsyncStorage.setItem(key, JSON.stringify(next));
    state = next;
    notify();
  });
  queue = task.catch(() => {});
  return task;
}
export function recordAnswer(id: string, correct: boolean) {
  const entry = { correct, date: localDay() };
  return persist(s => {
    const prior = s.totals[id] ?? { answered: 0, correct: 0 };
    return { ...s,
      answers: { ...s.answers, [id]: [entry, ...(s.answers[id] ?? []).slice(0, 1)] },
      totals: { ...s.totals, [id]: { answered: prior.answered + 1, correct: prior.correct + Number(correct) } },
    };
  });
}
export function markNoticeRead(id: string) {
  return persist(s => s.read.includes(id) ? s : { ...s, read: [...s.read, id] });
}
export function getPracticeChapters(): DrillChapter[] {
  const index = getContent<{schema: number; chapters: IndexEntry[]}>('content/practice/index.json');
  if (index?.schema !== 1 || !Array.isArray(index.chapters)) return [];
  // 第5〜8回の本文は従来のOTAファイルから読み、末尾に追加して既存の問題番号を保つ。
  const sections = getContent<Record<string, string[]>>('content/practice/mock-sections.json');
  const transferred = new Map<string, Question>();
  for (let n = 5; n <= 8; n++) {
    const rows = getContent<Question[]>('content/questions/mock' + n + '.json');
    if (Array.isArray(rows)) for (const q of rows) transferred.set(q.id, q);
  }
  return index.chapters.flatMap(entry => {
    const file = getContent<{schema: number; sections: DrillSection[]}>(entry.file);
    if (file?.schema !== 1 || !Array.isArray(file.sections)) return [];
    return [{ ...entry, sections: file.sections.filter(s => Array.isArray(s.questions)).map(section => {
      const ids = sections?.[section.id];
      if (!Array.isArray(ids)) return section;
      const questions = [...section.questions];
      for (const id of ids) {
        const q = transferred.get(id);
        if (!q || q.chapter !== String(entry.number)) continue;
        transferred.delete(id);
        // 鑑別は旧クライアント用の代替四択を使用しない。旧履歴は同じIDで参照する。
        const prior = { id, formerMockIds: [id] };
        questions.push(q.practical
          ? { ...prior, stem: q.practical.stem, practical: q.practical }
          : { ...prior, stem: q.stem, choices: q.choices, answer: q.answer, explain: q.explain, whyWrong: q.whyWrong });
      }
      return { ...section, questions };
    }) }];
  });
}
export function getNotices(chapters: DrillChapter[]): Notice[] {
  const total = chapters.reduce((sum,ch) => sum + ch.sections.reduce((n,s) => n + s.questions.length, 0), 0);
  const file = getContent<{schema: number; items: Notice[]}>('content/announcements.json');
  if (file?.schema !== 1 || !Array.isArray(file.items)) return [];
  return file.items.filter(n => n.id && n.title && n.body && /^\d{4}-\d{2}-\d{2}$/.test(n.date) && total >= (n.minQuestions ?? 0)).sort((a,b) => b.date.localeCompare(a.date));
}
/** The mock history retains only its most recent result per original question. */
export function recentAnswers(q: DrillQuestion, answers: Progress['answers']): Attempt[] {
  const own = answers[q.id] ?? [];
  if (!q.formerMockIds?.length) return own;
  const legacy = q.formerMockIds.flatMap(id => {
    const r = getRec(id);
    if (!r?.seen || r.lastPoints?.pendingPoints) return [];
    const at = Date.parse(r.lastAt);
    return Number.isFinite(at) ? [{ at, correct: r.lastCorrect, date: localDay(at) }] : [];
  }).sort((a, b) => b.at - a.at);
  // Practice records have day precision. On the same day prefer the new chapter attempt.
  return [...own, ...legacy.map(({correct, date}) => ({correct, date}))]
    .sort((a,b) => b.date.localeCompare(a.date)).slice(0, 2);
}
export function counts(items: DrillQuestion[], answers: Progress['answers']) {
  let correct = 0, wrong = 0;
  for (const q of items) {
    const last = recentAnswers(q, answers)[0];
    if (last) { if (last.correct) correct++; else wrong++; }
  }
  return { correct, wrong, pending: items.length - correct - wrong };
}
