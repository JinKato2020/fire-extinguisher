import type { Lesson } from '../ui/lessons';

export const FREE_MOCK_COUNT = 1;

export function freeLessonLimit(total: number): number {
  return Math.ceil(total * 3 / 10);
}

export function countNumberedLessons(lessons: Lesson[]): number {
  return lessons.filter(lesson => /^l\d+$/.test(lesson.key)).length;
}

export function canAccessLessonNumber(number: number, total: number, pro: boolean): boolean {
  return pro || (Number.isInteger(number) && number >= 1 && number <= freeLessonLimit(total));
}

export function canReadLesson(lesson: Lesson, total: number, pro: boolean): boolean {
  if (pro || lesson.key === 'intro') return true;
  const number = lesson.label.match(/^Lesson\s+(\d+)(?:\s|$)/i)?.[1];
  return canAccessLessonNumber(Number(number), total, false);
}
