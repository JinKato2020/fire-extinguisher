import AsyncStorage from '@react-native-async-storage/async-storage';
import { bodyTag } from './studyActivity';
import type { ExamAnswer, ExamAttempt } from './examAttempt';
import type { Question } from './questions';
import type { DrillQuestion } from './chapterPractice';

type Base = { key: string; title: string; index: number; savedAt: number; tag: string };
export type ExamDraft = Base & {
  kind: 'exam'; startedAt: number; deadline: number | null;
  answers: Record<string, ExamAnswer>;
  confirmed: Record<string, Record<string, number>>;
};
export type ExerciseState = {
  pick?: number; draft: Record<string, string>; self: Record<string, number>; revealed: boolean; stored: boolean;
};
export type ExerciseDraft = Base & {
  kind: 'chapter' | 'archive'; questionId: string; items: string[]; response: ExerciseState;
};
export type StudyDraft = ExamDraft | ExerciseDraft;
const storageKey = 'fire6:quiz-drafts:v1';
const drafts: Record<string, StudyDraft> = {};
let loaded: Promise<void> | undefined;
let queue = Promise.resolve();

export function loadDrafts() {
  return loaded ??= (async () => {
    const raw = await AsyncStorage.getItem(storageKey);
    if (!raw) return;
    const entries = JSON.parse(raw);
    for (const d of Object.values(entries) as StudyDraft[]) {
      if (!d || typeof d.key !== 'string' || !Number.isInteger(d.index) || d.index < 0 || !Number.isFinite(d.savedAt)) continue;
      if (d.kind === 'exam' && d.answers && d.confirmed && Number.isFinite(d.startedAt) &&
        (d.deadline === null || Number.isFinite(d.deadline))) {
        const round = /^mock([1-4])$/.exec(d.key);
        drafts[d.key] = round ? { ...d, title: '模試問題 第' + round[1] + '回' } : d;
      }
      if ((d.kind === 'chapter' || d.kind === 'archive') && d.response && Array.isArray(d.items) &&
        d.items[d.index] === d.questionId) drafts[d.key] = d;
    }
  })().catch(() => { loaded = undefined; });
}

export function savedDrafts() {
  return Object.values(drafts).sort((a, b) => b.savedAt - a.savedAt);
}

function persist() {
  const write = queue.then(() => AsyncStorage.setItem(storageKey, JSON.stringify(drafts)));
  queue = write.catch(() => {});
  return write;
}

export function discardDraft(key: string) {
  const previous = drafts[key];
  delete drafts[key];
  return persist().catch(error => {
    if (previous && !drafts[key]) drafts[key] = previous;
    throw error;
  });
}

const tags = new WeakMap<object, string>();
export function questionTag(q: Question | DrillQuestion) {
  let tag = tags.get(q);
  if (!tag) {
    tag = bodyTag(JSON.stringify([q.id, q.stem, q.choices, q.answer, q.figure, q.practical]));
    tags.set(q, tag);
  }
  return tag;
}

function examTag(questions: Question[]) {
  return questions.map(questionTag).join('.');
}

export function savedExam(key: string, questions: Question[]): ExamDraft | undefined {
  const d = drafts[key];
  if (d?.kind === 'exam' && d.index < questions.length && d.tag === examTag(questions)) return d;
}

export function saveExam(key: string, title: string, index: number, attempt: ExamAttempt) {
  const confirmed = Object.fromEntries(Object.entries(attempt.confirmed).map(([id, p]) => [id, p.selfReviewed ?? {}]));
  drafts[key] = {
    kind: 'exam', key, title, index, savedAt: Date.now(), startedAt: attempt.startedAt,
    tag: examTag(attempt.questions), deadline: attempt.deadline, answers: { ...attempt.answers }, confirmed,
  };
  return persist();
}

export function savedExercise(key: string, questions: DrillQuestion[] | Question[]) {
  const d = drafts[key];
  if (!d || d.kind === 'exam') return;
  const q = questions.find(item => item.id === d.questionId);
  if (q && d.tag === questionTag(q)) return d;
}

export function saveExercise(draft: Omit<ExerciseDraft, 'savedAt'>) {
  drafts[draft.key] = { ...draft, savedAt: Date.now() };
  return persist();
}
