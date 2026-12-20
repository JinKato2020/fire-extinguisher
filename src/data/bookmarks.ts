// ブックマーク(問題)と、用語のお気に入りを端末ローカル(AsyncStorage)に保存する。
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DrillChapter } from './chapterPractice';

const QKEY = 'fire6:bookmarks:v1';   // 問題ID配列
const TKEY = 'fire6:favterms:v1';    // お気に入り用語(見出し語)配列

let qset = new Set<string>();
let tset = new Set<string>();
let loaded = false;
let loading: Promise<void> | undefined;
let writes = Promise.resolve();

export function loadBookmarks(): Promise<void> {
  return loading ??= readBookmarks();
}
async function readBookmarks(): Promise<void> {
  try {
    const [q, t] = await Promise.all([AsyncStorage.getItem(QKEY), AsyncStorage.getItem(TKEY)]);
    qset = new Set(q ? (JSON.parse(q) as string[]) : []);
    tset = new Set(t ? (JSON.parse(t) as string[]) : []);
  } catch {
    qset = new Set(); tset = new Set();
  }
  loaded = true;
}

async function persistT(): Promise<void> {
  try { await AsyncStorage.setItem(TKEY, JSON.stringify([...tset])); } catch { /* 無視 */ }
}

// ---- 問題ブックマーク ----
export function isBookmarked(qid: string, formerIds: string[] = []): boolean {
  return qset.has(qid) || formerIds.some(id => qset.has(id));
}
export function toggleBookmark(qid: string, formerIds: string[] = []): Promise<boolean> {
  const change = writes.then(async () => {
    await loadBookmarks();
    const add = !isBookmarked(qid, formerIds);
    const next = new Set(qset);
    for (const id of formerIds) next.delete(id);
    if (add) next.add(qid); else next.delete(qid);
    await AsyncStorage.setItem(QKEY, JSON.stringify([...next]));
    qset = next;
    return add;
  });
  writes = change.then(() => {}, () => {});
  return change;
}
export function bookmarkedIds(chapters: DrillChapter[]): Set<string> {
  const result = new Set(qset);
  if (!qset.size) return result;
  for (const ch of chapters) for (const section of ch.sections) for (const q of [...section.questions, ...(section.retiredQuestions ?? [])]) {
    for (const oldId of q.formerMockIds ?? []) {
      if (result.delete(oldId)) result.add(q.id);
    }
  }
  return result;
}

// ---- 用語お気に入り ----
export function isFavTerm(term: string): boolean { return tset.has(term); }
export async function toggleFavTerm(term: string): Promise<boolean> {
  if (tset.has(term)) tset.delete(term); else tset.add(term);
  await persistT();
  return tset.has(term);
}
export function favTermList(): string[] { return [...tset]; }

export function isBookmarksLoaded(): boolean { return loaded; }
