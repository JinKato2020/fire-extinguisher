export type Lesson = { key: string; label: string; body: string };
export type LessonTarget = { chapterNo: string; lessonKey: string };

/** Keep each lesson's key when its position changes; review stays a separate entry. */
export function parseLessons(body: string): Lesson[] {
  if (!body) return [];
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  const starts: number[] = [];
  lines.forEach((line, i) => { if (/^##\s+(?:Lesson\s|復習(?:\s|$))/i.test(line.trim())) starts.push(i); });
  if (!starts.length) return [{ key: 'all', label: '本文', body }];
  const out: Lesson[] = [];
  const intro = lines.slice(0, starts[0]).join('\n').trim();
  if (intro) out.push({ key: 'intro', label: 'はじめに・準備', body: intro });
  let lesson = 0;
  starts.forEach((start, i) => {
    const label = lines[start].trim().replace(/^##\s+/, '');
    const review = /^復習(?:\s|$)/.test(label);
    const number = Number(label.match(/^Lesson\s+(\d+)\s/i)?.[1]);
    const key = review ? 'review' : 'l' + (number >= 1 ? number - 1 : lesson);
    if (!review) lesson++;
    out.push({ key, label, body: lines.slice(start, starts[i + 1] ?? lines.length).join('\n') });
  });
  return out;
}
