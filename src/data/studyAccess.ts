import type { Lesson } from '../ui/lessons';

export const FREE_MOCK_COUNT = 1;
export function canAccessPaper(id: string, pro: boolean): boolean {
  const round = id.match(/^mock([1-9]\d*)$/)?.[1];
  return pro || (!!round && Number(round) <= FREE_MOCK_COUNT);
}

export const FREE_PRACTICE_QUESTIONS_PER_SECTION = 3;

export const FREE_GLOSSARY_TERMS_PER_CHAPTER = 3;

const freeLessonsByChapter: Partial<Record<string, number>> = {
  '1': 3, '2': 2, '3': 2, '4': 2, '5': 2, '6': 1,
};

export function freeLessonLimit(chapterNo: string): number {
  return freeLessonsByChapter[chapterNo] ?? 0;
}

export function canAccessPracticeQuestion(number: number, pro: boolean): boolean {
  return pro || (Number.isInteger(number) && number >= 1 && number <= FREE_PRACTICE_QUESTIONS_PER_SECTION);
}

export function canReadLesson(lesson: Lesson, chapterNo: string, pro: boolean): boolean {
  if (pro || lesson.key === 'intro') return true;
  const number = lesson.label.match(/^Lesson\s+(\d+)(?:\s|$)/i)?.[1];
  return !!number && Number(number) >= 1 && Number(number) <= freeLessonLimit(chapterNo);
}
