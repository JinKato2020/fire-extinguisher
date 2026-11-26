import type { Question, PracticalPart } from './questions';

export function normalizeShortAnswer(value: string): string {
  return value.normalize('NFKC').toLowerCase().replace(/[\s、。・]/g, '');
}
function canonicalNumber(value: string): string {
  const [integer, fraction = ''] = value.split('.');
  return integer.replace(/^0+(?=\d)/, '') + '.' + fraction.replace(/0+$/, '');
}
export function partCorrect(part: PracticalPart, value: string): boolean {
  if (part.rubric) {
    const result = assessPart(part, value);
    return result.earned === result.total;
  }
  const normalized = normalizeShortAnswer(value);
  if (!normalized) return false;
  const accepted = part.answers.map(normalizeShortAnswer);
  if (accepted.includes(normalized)) return true;
  if (part.category !== 'calculation') return false;
  const numeric = /^(\d+(?:\.\d+)?)([^\d.]*)$/u;
  const input = normalized.match(numeric);
  return !!input && accepted.some(answer => {
    const key = answer.match(numeric);
    return !!key && key[2] === input[2] && canonicalNumber(key[1]) === canonicalNumber(input[1]);
  });
}
export type Category = 'name' | 'calculation' | 'reason' | 'selection';
export type Points = { earned: number; total: number; evaluationVersion?: number;
  answers?: Record<string, string>;
  selfReviewed?: Record<string, number>; pendingPoints?: number; reviewCount?: number; categories?: Partial<Record<Category, { earned: number; total: number }>> };
export const categoryLabels: Record<Category, string> = { name: '名称の記述', calculation: '計算の記述', reason: '理由・働きの説明', selection: '記号選択' };
export function categoryOf(part: PracticalPart): Category {
  return part.category ?? (part.rubric ? 'reason' : part.kind === 'symbol' ? 'selection' : 'name');
}
export function partTotal(part: PracticalPart): number { return part.rubric?.criteria.length ?? 1; }
export function practicalTotal(q: Question): number { return q.practical?.parts.reduce((n, p) => n + partTotal(p), 0) ?? 0; }

/** Transparent local rules, not semantic/AI grading. Unmatched prose needs human review. */
export function assessPart(part: PracticalPart, value: string) {
  const normalized = normalizeShortAnswer(value);
  if (!part.rubric) return { earned: partCorrect(part, value) ? 1 : 0, total: 1, needsReview: false, criteria: [] as { label: string; matched: boolean }[] };
  // Negated statements can contain every expected word. Ask for self-review
  // rather than award points for the opposite explanation.
  // A preventive purpose (凍傷にならないよう) is affirmative. Retain a
  // conservative review gate for other negations, including a denied cause.
  const assertion = normalized.replace(/(?:凍傷|低温やけど)(?:に(?:は)?ならない|を?(?:しない|負わない|起こさない))(?=よう|ため)(?:ように?)?/gu, '凍傷を防ぐため')
    .replace(/(?:意図しない|意図せず)/gu, '不意の')
    .replace(/(指針|圧力値|指示値)(.{0,12}?)(?:読み取れない|判定できない)/gu, '$1$2未確認')
    .replace(/(薬剤量)(.{0,6}?)(?:わからない|分からない|判断できない|判定できない)/gu, '$1$2は別途確認が必要')
    .replace(/(?:必要量|必要な能力単位)を満たせない/gu, '必要量を下回る');
  const directModel = part.answers.some(answer => normalizeShortAnswer(answer) === normalized);
  const contradiction = !directModel && (/(ない|ません|不要|無関係|誤り|間違い|なかった|ならず|せず|なくて|なくても)/u.test(assertion)
    || part.rubric.contradictions.some(pattern => new RegExp(pattern, 'u').test(assertion)));
  const criteria = part.rubric.criteria.map(item => ({ label: item.label,
    matched: directModel || (!contradiction && item.patterns.some(pattern => new RegExp(pattern, 'u').test(assertion))) }));
  const earned = criteria.filter(item => item.matched).length;
  return { earned, total: criteria.length, needsReview: normalized.length > 0 && (contradiction || earned < criteria.length), criteria };
}
export function gradePractical(q: Question, draft: Record<string, string>, selfReviewed: Record<string, number> = {}) {
  const parts = q.practical?.parts ?? [];
  const result: Points = { earned: 0, total: 0, pendingPoints: 0, selfReviewed: {}, reviewCount: 0, evaluationVersion: 3, categories: {}, answers: { ...draft } };
  for (const part of parts) {
    const scored = assessPart(part, draft[part.id] ?? '');
    let earned = scored.earned;
    if (scored.needsReview) {
      const checked = selfReviewed[part.id];
      if (Number.isInteger(checked) && checked >= earned && checked <= scored.total) {
        earned = checked;
        result.selfReviewed![part.id] = checked;
      } else {
        result.reviewCount!++;
        result.pendingPoints! += scored.total - earned;
      }
    }
    result.earned += earned; result.total += scored.total;
    const category = categoryOf(part);
    const entry = result.categories![category] ?? { earned: 0, total: 0 };
    entry.earned += earned; entry.total += scored.total; result.categories![category] = entry;
  }
  return result;
}
export function assessmentSummary(questions: Question[], points: Record<string, Points>) {
  const categories = Object.fromEntries(Object.keys(categoryLabels).map(key => [key, { earned: 0, total: 0 }])) as Record<Category, { earned: number; total: number }>;
  let reviewCount = 0, pendingPoints = 0;
  for (const q of questions) {
    for (const part of q.practical?.parts ?? []) categories[categoryOf(part)].total += partTotal(part);
    for (const key of Object.keys(categories) as Category[]) categories[key].earned += points[q.id]?.categories?.[key]?.earned ?? 0;
    reviewCount += points[q.id]?.reviewCount ?? 0;
    pendingPoints += points[q.id]?.pendingPoints ?? 0;
  }
  return { categories, reviewCount, pendingPoints };
}
export function questionStem(q: Question): string { return q.practical?.stem ?? q.stem; }
export function sectionScores(questions: Question[], points: Record<string, Points>) {
  let writtenEarned = 0, writtenTotal = 0, practicalEarned = 0, practicalTotal = 0, practicalPending = 0;
  for (const q of questions) {
    if (q.practical) {
      const total = q.practical.parts.reduce((n, p) => n + partTotal(p), 0);
      practicalTotal += total;
      practicalPending += points[q.id]?.pendingPoints ?? 0;
      practicalEarned += Math.min(total, Math.max(0, points[q.id]?.earned ?? 0));
    } else {
      writtenTotal++;
      writtenEarned += Math.min(1, Math.max(0, points[q.id]?.earned ?? 0));
    }
  }
  return { writtenEarned, writtenTotal, practicalEarned, practicalTotal, practicalPending,
    writtenPct: writtenTotal ? Math.round(100 * writtenEarned / writtenTotal) : null,
    practicalPct: practicalTotal ? Math.round(100 * practicalEarned / practicalTotal) : null };
}

/** A practice guide only: official practical subquestion weights are not public. */
export function practicePassed(questions: Question[], points: Record<string, Points>): boolean {
  const score = sectionScores(questions, points);
  if (score.writtenTotal && score.writtenEarned / score.writtenTotal < 0.6) return false;
  if (score.practicalTotal && score.practicalEarned / score.practicalTotal < 0.6) return false;
  for (const chapters of [['1', '2'], ['3'], ['4', '5']]) {
    const subject = questions.filter(q => !q.practical && chapters.includes(q.chapter));
    if (subject.length && subject.reduce((sum, q) => sum + (points[q.id]?.earned ?? 0), 0) / subject.length < 0.4) return false;
  }
  return questions.length > 0;
}
