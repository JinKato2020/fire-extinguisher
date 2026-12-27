// コンテンツOTA本体：棚(Cloudflare R2)から「変わったファイルだけ」落として端末キャッシュへ保存する。
// 読込は起動時に loadCache() でキャッシュを読み、その後 syncContent() が裏で最新を取り込む。
// 取り込みで更新があれば initContent の onApplied が同じ起動中に画面へ反映する（＝2回起動は不要）。
// 教材・過去問のデータと図を同じR2の配信台帳で更新する。
//
// SDK54 は expo-file-system/legacy を使う（新APIは default import が無反応になる罠があるため）。
import * as FileSystem from 'expo-file-system/legacy';
import bundledManifest from '../../content/_manifest.json';
import { BUNDLED } from './bundled.generated';

// 配信元＝共通ドメイン＋アプリIDのパス区切り（量産方針）。CAEと同じバケットに fire6/ prefix で相乗り。
const APP_ID = 'fire6';
const BASE = `https://content.safa-lang.com/${APP_ID}/`;

/** Load a published JPEG on demand before an offline copy is available. */
export function publishedFigureUrl(asset: string, extension: 'jpg' | 'png' = 'jpg'): string {
  return BASE + `figures/${encodeURIComponent(asset)}.${extension}`;
}

// 保存先は documentDirectory(恒久領域)。cacheDirectory はOSが空き容量不足で勝手に削除するため使わない。
const DIR = FileSystem.documentDirectory + `${APP_ID}-content/`;
const SHA_PATH = DIR + '_shas.json';
const BUNDLE_TAG_PATH = DIR + '_bundle.tag';

// OTA対象＝テキスト(content/*.json)＋図(figures/*.jpg|png)。
const isOtaTarget = (key: string): boolean => key.startsWith('content/') || key.startsWith('figures/');

/** 図キー figures/ch1_f01.jpg → asset名 ch1_f01（拡張子・ディレクトリを除く）。 */
function figureAsset(key: string): string {
  const base = key.split('/').pop() || key;
  return base.replace(/\.(jpg|jpeg|png)$/i, '');
}

const enc = (key: string): string => encodeURIComponent(key); // キー→安全なローカル名
// Keep the last complete revision until its replacement is ready.
const isPaper = (key: string) => key.startsWith('content/questions/');
const isPaperData = (key: string) => isPaper(key) || key === 'content/quizzes.json';
const isVersioned = (key: string) => key.startsWith('figures/') || isPaperData(key);
const isBundled = (key: string) => Object.prototype.hasOwnProperty.call(BUNDLED, key);
const isRemotePaper = (key: string) => isPaper(key) && !isBundled(key);

function validPaperData(key: string, data: unknown): boolean {
  const rows = isPaper(key) ? data : (data as { sets?: unknown })?.sets;
  if (!Array.isArray(rows) || !rows.length || new Set(rows.map(row => row?.id)).size !== rows.length) return false;
  const dated = /^content\/questions\/(\d{4}(?:0[1-9]|1[0-2]))\.json$/.exec(key);
  return rows.every(row => {
    if (typeof row?.id !== 'string' || !row.id) return false;
    if (!isPaper(key)) return typeof row.title === 'string' && typeof row.file === 'string' && Number.isInteger(row.count);
    if (dated) {
      if (!row.id.startsWith('past-' + dated[1] + '-') || !row.source?.trim?.() ||
          !/^[1-6]$/.test(row.chapter) || typeof row.stem !== 'string') return false;
      if (row.practical) {
        if (typeof row.practical.stem !== 'string' || !Array.isArray(row.practical.parts) ||
            !row.practical.parts.every((p: any) => p?.id && p.prompt && p.answers?.length && p.explain)) return false;
      } else if (!row.explain?.trim?.() || !Array.isArray(row.choices) || row.choices.length !== 4 ||
                 !row.choices.every((choice: unknown) => typeof choice === 'string' && choice.trim())) return false;
    }
    if (row.practical) return Array.isArray(row.practical.parts) && row.practical.parts.length > 0;
    return typeof row.stem === 'string' && Array.isArray(row.choices) && Number.isInteger(row.answer) &&
      row.answer >= 0 && row.answer < row.choices.length;
  });
}

function revisionFile(key: string, sha: string): string {
  const name = key.startsWith('figures/') ? key.slice('figures/'.length) : key;
  return 'r2-' + sha + '-' + encodeURIComponent(name).replace(/%/g, '~');
}
type ManifestFiles = Record<string, { sha256: string; size?: number }>;
type ManifestLike = { files: ManifestFiles };

/** 同梱manifestの識別子。ビルドで土台が変わると値が変わる＝古いキャッシュを土台に混ぜない判定に使う。 */
function bundleTag(): string {
  const files = ((bundledManifest as ManifestLike).files) ?? {};
  const s = Object.keys(files).sort().map((k) => k + ':' + files[k].sha256).join('|');
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return h.toString(16);
}

async function readJson<T>(uri: string, fallback: T): Promise<T> {
  try { return JSON.parse(await FileSystem.readAsStringAsync(uri)) as T; } catch { return fallback; }
}

async function ensureDir(): Promise<void> {
  const info = await FileSystem.getInfoAsync(DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
}

/** リモートmanifestと「今持っているsha」を比べ、変わった/新規のOTA対象キーだけ返す。 */
function diffKeys(remote: ManifestLike, have: Record<string, string>): string[] {
  return Object.keys(remote.files)
    .filter(isOtaTarget)
    .filter((k) => have[k] !== remote.files[k].sha256);
}

/** 今、端末が実際に持っているsha一覧＝同梱(土台)を土台に、タグ一致時のみキャッシュを重ねる。 */
function effectiveShas(cachedShas: Record<string, string>): Record<string, string> {
  const bundled = ((bundledManifest as ManifestLike).files) ?? {};
  const base: Record<string, string> = {};
  // 初回用の鑑別画像を含め、図はR2のコピーを実際に取得した場合のみ既取得とする。
  for (const k of Object.keys(bundled)) if (isBundled(k)) base[k] = bundled[k].sha256;
  return { ...base, ...cachedShas };
}

export type CacheLoad = {
  content: Record<string, unknown>;      // content/キー → parsed JSON
  figures: Record<string, string>;       // 図asset名 → ローカルファイルURI
};

/** 起動時：端末キャッシュ済みの差し替え分を読む（無ければ空）。ネット不要・高速。 */
export async function loadCache(): Promise<CacheLoad> {
  const empty: CacheLoad = { content: {}, figures: {} };
  try {
    const info = await FileSystem.getInfoAsync(DIR);
    if (!info.exists) return empty;
    // A new embedded text baseline supersedes old JSON overrides. Cached figures have their own revisions.
    const storedTag = await FileSystem.readAsStringAsync(BUNDLE_TAG_PATH).catch(() => '');
    const names = new Set(await FileSystem.readDirectoryAsync(DIR));
    const shas = await readJson<Record<string, string>>(SHA_PATH, {});
    const out: CacheLoad = { content: {}, figures: {} };
    const currentBundle = storedTag === bundleTag();
    for (const [key, sha] of Object.entries(shas)) {
      if (!key.startsWith('content/') || (!currentBundle && !isRemotePaper(key))) continue;
      const revision = revisionFile(key, sha);
      const name = isVersioned(key) && names.has(revision) ? revision : enc(key);
      if (!names.has(name)) continue;
      const text = await FileSystem.readAsStringAsync(DIR + name).catch(() => '');
      if (!text) continue;
      try { out.content[key] = JSON.parse(text); } catch { /* 壊れは飛ばす */ }
    }
    for (const [key, sha] of Object.entries(shas)) {
      if (!key.startsWith('figures/')) continue;
      const version = revisionFile(key, sha);
      const name = names.has(version) ? version : enc(key);
      if (names.has(name)) out.figures[figureAsset(key)] = DIR + name;
    }
    return out;
  } catch { return empty; }
}

/** 裏で最新を取り込む：棚のmanifestと差分を取り、変わったファイルだけDLしてキャッシュ保存。 */
let syncing: Promise<{ updated: number }> | undefined;
export function syncContent(onPapersReady?: () => Promise<void>): Promise<{ updated: number }> {
  return syncing ??= downloadUpdates(onPapersReady).finally(() => { syncing = undefined; });
}

async function downloadUpdates(onPapersReady?: () => Promise<void>): Promise<{ updated: number }> {
  try {
    await ensureDir();
    // 目次(_manifest.json)は毎回「今の最新」を掴む必要がある（古いCDNキャッシュを掴むと誤判定）。
    // そこで毎回ユニークなURL(?t=時刻)＋no-store で必ず最新の目次を取る。
    const remoteText = await fetchTextTimeout(BASE + `_manifest.json?t=${Date.now()}`, 8000);
    if (!remoteText) return { updated: 0 };
    const remote = JSON.parse(remoteText) as ManifestLike;
    if (!remote?.files || !Object.keys(remote.files).some(isOtaTarget) ||
        Object.values(remote.files).some(v => !/^[a-f0-9]{64}$/.test(v?.sha256))) return { updated: 0 };
    const tag = await FileSystem.readAsStringAsync(BUNDLE_TAG_PATH).catch(() => '');
    const storedShas = await readJson<Record<string, string>>(SHA_PATH, {});
    const cachedShas = tag === bundleTag() ? storedShas :
      Object.fromEntries(Object.entries(storedShas).filter(([key]) =>
        key.startsWith('figures/') || isRemotePaper(key)));
    const names = new Set(await FileSystem.readDirectoryAsync(DIR));
    const keepRevisions = new Set<string>();
    let removed = 0;
    for (const [key, sha] of Object.entries(cachedShas)) {
      if (!isVersioned(key)) continue;
      const name = revisionFile(key, sha);
      if (!remote.files[key]) {
        delete cachedShas[key];
        removed++;
      } else if (!names.has(name) && !names.has(enc(key))) {
        delete cachedShas[key];
      } else {
        keepRevisions.add(name);
        if (names.has(name) && names.has(enc(key))) {
          await FileSystem.deleteAsync(DIR + enc(key), { idempotent: true }).catch(() => {});
        }
      }
    }
    // Remove older revisions on the next sync, when the last accepted version is already visible.
    for (const name of names) {
      if (/^r2-[a-f0-9]{64}-/.test(name) && !keepRevisions.has(name)) {
        await FileSystem.deleteAsync(DIR + name, { idempotent: true }).catch(() => {});
      }
    }
    const have = effectiveShas(cachedShas);
    const need = diffKeys(remote, have).sort((a, b) => Number(isPaperData(b)) - Number(isPaperData(a)));
    async function saveIndex() {
      await FileSystem.writeAsStringAsync(SHA_PATH, JSON.stringify(cachedShas));
      await FileSystem.writeAsStringAsync(BUNDLE_TAG_PATH, bundleTag());
    }
    let updated = 0;
    const CONCURRENCY = 6;
    for (let i = 0; i < need.length; i += CONCURRENCY) {
      const batch = need.slice(i, i + CONCURRENCY);
      const oks = await Promise.all(batch.map(async (key) => {
        const { sha256, size } = remote.files[key];
        const local = DIR + (isVersioned(key) ? revisionFile(key, sha256) : enc(key));
        // 実ファイルも、中身が変わると値が変わる指紋(sha)を ?v= に付けて古いキャッシュを避ける。
        const url = BASE + key + '?v=' + remote.files[key].sha256;
        const res = await FileSystem.downloadAsync(url, local).catch(() => null);
        if (!res || res.status !== 200) return null;
        if (isVersioned(key) && size !== undefined) {
          const info = await FileSystem.getInfoAsync(local).catch(() => null);
          if (!info?.exists || info.size !== size) return null;
        }
        if (isPaperData(key) && !validPaperData(key, await readJson<unknown>(local, null))) return null;
        return key;
      }));
      for (const key of oks) {
        if (key) { cachedShas[key] = remote.files[key].sha256; updated++; }
      }
      // Make papers available before the first download of the entire figure library.
      const next = need[i + CONCURRENCY];
      if (onPapersReady && updated && batch.some(isPaperData) && next && !isPaperData(next)) {
        await saveIndex();
        await onPapersReady();
      }
    }
    await saveIndex();
    return { updated: updated + removed };
  } catch { return { updated: 0 }; }
}

async function fetchTextTimeout(url: string, ms: number): Promise<string | null> {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), ms);
    const r = await fetch(url, { signal: ctrl.signal, cache: 'no-store' });
    clearTimeout(t);
    if (!r.ok) return null;
    return await r.text();
  } catch { return null; }
}
