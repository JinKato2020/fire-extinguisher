import type { Lesson } from '../ui/lessons';

export const FREE_LESSON_LIMIT = 3;
export const FREE_MOCK_COUNT = 1;

export function canAccessLessonNumber(number: number, pro: boolean): boolean {
  return pro || (Number.isInteger(number) && number >= 1 && number <= FREE_LESSON_LIMIT);
}

export function canReadLesson(lesson: Lesson, pro: boolean): boolean {
  if (pro || lesson.key === 'intro') return true;
  const number = lesson.label.match(/^Lesson\s+(\d+)(?:\s|$)/i)?.[1];
  return canAccessLessonNumber(Number(number), false);
}
