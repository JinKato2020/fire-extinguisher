import type { Question } from './questions';
import type { ExamDraft } from './quizDrafts';
import { gradePractical, type Points } from './practical';

export type ExamAnswer = { choice?: number; text?: Record<string, string>; flagged?: boolean };
export class ExamAttempt {
  answers: Record<string, ExamAnswer> = {};
  confirmed: Record<string, Points> = {};
  result: Record<string, Points> | null = null;
  constructor(readonly questions: Question[], readonly deadline: number | null, readonly startedAt = Date.now()) {}
  static resume(questions: Question[], draft: ExamDraft) {
    const attempt = new ExamAttempt(questions, draft.deadline, draft.startedAt);
    attempt.answers = { ...draft.answers };
    for (const [id, parts] of Object.entries(draft.confirmed)) {
      if (!attempt.confirm(id)) continue;
      for (const [part, score] of Object.entries(parts)) attempt.reviewPart(id, part, score);
    }
    return attempt;
  }
  expired(now: number) { return this.deadline !== null && now >= this.deadline; }
  update(id: string, patch: Partial<ExamAnswer>, now: number): boolean {
    if (this.result || this.expired(now) || !this.questions.some(q => q.id === id)) return false;
    if (this.confirmed[id] && ('choice' in patch || 'text' in patch)) return false;
    this.answers[id] = { ...this.answers[id], ...patch };
    return true;
  }
  answered(id: string): boolean {
    const a = this.answers[id];
    return a?.choice !== undefined || Object.values(a?.text ?? {}).some(v => v.trim().length > 0);
  }
  private grade(q: Question): Points {
    const answer = this.answers[q.id];
    return q.practical ? gradePractical(q, answer?.text ?? {}) : { earned: answer?.choice === q.answer ? 1 : 0, total: 1 };
  }
  confirm(id: string): boolean {
    if (this.deadline !== null || this.result || this.confirmed[id] || !this.answered(id)) return false;
    const q = this.questions.find(item => item.id === id);
    if (!q) return false;
    this.confirmed[id] = this.grade(q);
    return true;
  }
  reviewPart(id: string, part: string, score: number): void {
    const previous = this.confirmed[id];
    const q = this.questions.find(item => item.id === id);
    if (!q?.practical || !previous || this.result) return;
    this.confirmed[id] = gradePractical(q, previous.answers ?? {}, { ...previous.selfReviewed, [part]: score });
  }
  finish(): Record<string, Points> {
    if (this.result) return this.result;
    this.result = Object.fromEntries(this.questions.map(q => [q.id, this.confirmed[q.id] ?? this.grade(q)]));
    return this.result;
  }
}
