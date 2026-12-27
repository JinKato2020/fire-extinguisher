// 問題データのアクセサ。同梱(BUNDLED)＋OTA override から、問題セットと問題本体を引く。
// 問題本体は content/questions/<file>、目次は content/quizzes.json。すべてR2 OTAで差し替え可能。
import { downloadedPapers, getContent } from './contentStore';

export type PracticalPart = {
  id: string;
  prompt: string;
  kind: 'text' | 'symbol';
  answers: string[];
  options?: { symbol: string; text: string }[];
  explain: string;
  category?: 'name' | 'calculation' | 'reason' | 'selection';
  rubric?: { criteria: { label: string; patterns: string[] }[]; contradictions: string[] };
};
export type Practical = { stem: string; image: string; imageAsset?: string; imageCrop?: { x: number; y: number; width: number; height: number; sourceWidth: number; sourceHeight: number }; caption: string; parts: PracticalPart[] };

export type Question = {
  id: string;
  chapter: string;
  topic?: string;
  type: 'choice';
  stem: string;
  choices: string[];
  answer: number;        // 正解の選択肢index(0始まり)
  explain?: string;      // 正答の理由
  whyWrong?: string[];   // 各選択肢が誤りの理由(任意)
  figure?: string | null;
  source?: string;
  reviewed?: string;
  practical?: Practical;
};

export type QuizSet = {
  id: string;
  publishedYM?: number;
  practiceOnly?: boolean; // 既刊回を追加するときは true。公表年月にかかわらず練習問題に表示。
  chapter: string;
  title: string;
  file: string;          // content/questions/<x>.json
  count: number;
};

type QuizzesFile = { sets: QuizSet[] };

/** 旧版の第5〜12回はすでに章別練習へ移動済み。 */
export function getQuizSets(): QuizSet[] {
  const q = getContent<QuizzesFile>('content/quizzes.json');
  const sets = (Array.isArray(q?.sets) ? q.sets : []).filter(s => !/^mock(?:[5-9]|1[0-2])$/.test(s.id))
    .map(set => {
      // 旧版の目次が端末に残っている場合も同じ回名を表示する。
      const round = set.id.match(/^mock([1-4])$/)?.[1];
      return round ? { ...set, title: `模試問題 第${round}回` } : set;
    });
  for (const file of downloadedPapers()) {
    const ym = file.slice(-11, -5);
    const id = 'past-' + ym;
    if (sets.some(item => item.file === file || item.id === id)) continue;
    const questions = getQuestions(file);
    if (!questions.length) continue;
    sets.push({ id, file, chapter: '過', practiceOnly: true, publishedYM: Number(ym),
      title: ym.slice(0, 4) + '年' + Number(ym.slice(4)) + '月公表分', count: questions.length });
  }
  return sets;
}

/** 公表年月がない自作問題は従来の掲載順。表示順と無料対象の回は独立させる。 */
export function getPaperGroups() {
  const ordered = getQuizSets().sort((a, b) => (b.publishedYM ?? 0) - (a.publishedYM ?? 0));
  const recent = ordered.filter(set => !set.practiceOnly).slice(0, 4);
  const earlier = ordered.filter(set => !recent.includes(set));
  return { recent, earlier };
}

/** 公表年月が確認できる回だけ年別にまとめる。自作問題に年度は付けない。 */
export function archiveYears(sets: QuizSet[]) {
  const groups = new Map<string, QuizSet[]>();
  for (const set of sets) {
    const ym = String(set.publishedYM ?? '');
    const label = /^\d{4}(0[1-9]|1[0-2])$/.test(ym) ? ym.slice(0, 4) + '年' : '練習問題';
    const group = groups.get(label) ?? [];
    group.push(set);
    groups.set(label, group);
  }
  return groups;
}

/** 1セット分の問題配列を引く（file はセットの file キー）。 */
export function getQuestions(file: string): Question[] {
  const arr = getContent<Question[]>(file);
  return Array.isArray(arr) ? arr : [];
}

/** 全問題をまとめて引く（弱点復習などで使う）。 */
export function getAllQuestions(): Question[] {
  const out: Question[] = [];
  for (const s of getQuizSets()) out.push(...getQuestions(s.file));
  return out;
}
