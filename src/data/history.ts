// 学習履歴・自信度を端末ローカル(AsyncStorage)に保存する。サーバもAIも不要。
// 問題ごとに「出題回数・正解回数・直近の正誤・直近で自信なし・最終日時」を記録し、
// 弱点復習（誤答／自信なし／未出題）の抽出に使う。
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ExamAttempt } from './examAttempt';
import type { Points } from './practical';

const KEY = 'fire6:history:v1';

export type Rec = {
  seen: number;          // 出題回数
  correct: number;       // 正解回数
  lastCorrect: boolean;  // 直近が正解だったか
  lastLowConf: boolean;  // 直近で「自信なし」だったか
  lastAt: string;        // 最終回答日時(ISO)
  pendingAttempts?: number;
  lastSubmission?: string;
  lastAnswered?: boolean;
  lastChoice?: number;
  pastMistake?: boolean;
  pastBlank?: boolean;
  lastPoints?: Points; // 鑑別の要点別部分点・評価区分（練習用）
};

type HistoryMap = Record<string, Rec>;

let cache: HistoryMap = {};
let loaded = false;

/** 起動時に一度だけ呼ぶ。保存済み履歴をメモリに読み込む。 */
export async function loadHistory(): Promise<void> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    cache = raw ? (JSON.parse(raw) as HistoryMap) : {};
  } catch {
    cache = {};
  }
  loaded = true;
}

let writes = Promise.resolve();
function writeHistory(change: () => HistoryMap | undefined): Promise<boolean> {
  const task = writes.then(async () => {
    const next = change();
    if (!next) return false;
    await AsyncStorage.setItem(KEY, JSON.stringify(next));
    cache = next;
    return true;
  });
  writes = task.then(() => {}, () => {});
  return task;
}

function nextRecord(qid: string, correct: boolean, lowConf: boolean, points?: Points): Rec {
  const prev = getRec(qid);
  return {
    seen: (prev?.seen ?? 0) + 1,
    pendingAttempts: (prev?.pendingAttempts ?? 0) + Number(!!points?.pendingPoints),
    correct: (prev?.correct ?? 0) + Number(correct),
    lastCorrect: correct, lastLowConf: lowConf, lastAt: new Date().toISOString(),
    pastMistake: prev?.pastMistake || (prev?.lastAnswered === true && !prev.lastCorrect && !prev.lastPoints?.pendingPoints),
    pastBlank: prev?.pastBlank || prev?.lastAnswered === false,
    lastAnswered: true,
    lastPoints: points,
  };
}

export async function recordAnswer(qid: string, correct: boolean, lowConf: boolean, points?: Points): Promise<void> {
  await writeHistory(() => ({ ...cache, [qid]: nextRecord(qid, correct, lowConf, points) }));
}

/** A single storage write commits the whole paper. Retrying a submitted draft is idempotent. */
export function recordExam(attempt: ExamAttempt) {
  const points = attempt.finish();
  const submission = String(attempt.startedAt) + ':' + attempt.questions[0].id;
  return writeHistory(() => {
    if (attempt.questions.every(q => getRec(q.id)?.lastSubmission === submission)) return;
    const next = { ...cache };
    for (const q of attempt.questions) {
      const p = points[q.id];
      const answer = attempt.answers[q.id];
      next[q.id] = {
        ...nextRecord(q.id, p.earned === p.total, !!answer?.flagged, p),
        lastAnswered: attempt.answered(q.id), lastChoice: answer?.choice, lastSubmission: submission,
      };
    }
    return next;
  });
}

/** Adjust the latest attempt in place. A second review must not count as a new attempt. */
export async function updateReviewedPoints(qid: string, previous: Points, next: Points): Promise<boolean> {
  return writeHistory(() => {
    const rec = getRec(qid);
    if (!rec || rec.lastPoints !== previous) return;
    const correct = next.earned === next.total;
    return { ...cache, [qid]: {
      ...rec, lastPoints: next, lastCorrect: correct,
      pendingAttempts: Math.max(0, (rec.pendingAttempts ?? 0) + Number(!!next.pendingPoints) - Number(!!previous.pendingPoints)),
      correct: rec.correct + Number(correct) - Number(rec.lastCorrect),
    } };
  });
}

export function getRec(qid: string): Rec | undefined {
  const rec = cache[qid];
  // Older clients can download the compatible choice fallback before their JS updates.
  // Those answers do not contain subquestion points and cannot grade the new format.
  if (/-practical-v\d+$/.test(qid) && !rec?.lastPoints) return undefined;
  if (/-practical-v3$/.test(qid) && rec?.lastPoints?.evaluationVersion !== 3) return undefined;
  if (/-practical-v2$/.test(qid) && (rec?.lastPoints?.evaluationVersion ?? 0) < 2) return undefined;
  return rec;
}

/** 弱点か？ = 一度でも解いて、直近が誤答 または 自信なし。 */
export function isWeak(qid: string): boolean {
  const r = getRec(qid);
  if (!r || r.seen === 0) return false;
  return (!r.lastPoints?.pendingPoints && !r.lastCorrect) || r.lastLowConf;
}

/** 与えられた問題IDのうち、弱点（誤答/自信なし）と未出題を返す。 */
export function selectReview(qids: string[]): { weak: string[]; unseen: string[] } {
  const weak: string[] = [];
  const unseen: string[] = [];
  for (const id of qids) {
    const r = getRec(id);
    if (!r || r.seen === 0) unseen.push(id);
    else if (isWeak(id)) weak.push(id);
  }
  return { weak, unseen };
}

/** 全体の学習状況（ホーム等の表示用）。 */
export function overallStats(): { answered: number; correct: number; accuracy: number } {
  const recs = Object.keys(cache).map(getRec).filter((r): r is Rec => !!r);
  const answered = recs.reduce((a, r) => a + r.seen, 0);
  const correct = recs.reduce((a, r) => a + r.correct, 0);
  const graded = answered - recs.reduce((sum, r) => sum + (r.pendingAttempts ?? 0), 0);
  const accuracy = graded > 0 ? Math.round((correct / graded) * 100) : 0;
  return { answered, correct, accuracy };
}

export function isLoaded(): boolean { return loaded; }
