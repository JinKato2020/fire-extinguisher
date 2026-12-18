// コンテンツOTA本体：棚(Cloudflare R2)から「変わったファイルだけ」落として端末キャッシュへ保存する。
// 読込は起動時に loadCache() でキャッシュを読み、その後 syncContent() が裏で最新を取り込む。
// 取り込みで更新があれば initContent の onApplied が同じ起動中に画面へ反映する（＝2回起動は不要）。
// 教材・模試のデータと図を同じR2の配信台帳で更新する。
//
// SDK54 は expo-file-system/legacy を使う（新APIは default import が無反応になる罠があるため）。
import * as FileSystem from 'expo-file-system/legacy';
import bundledManifest from '../../content/_manifest.json';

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
// A changed image needs a new file URI even when React Native has already decoded the old one.
function figureFile(key: string, sha: string): string {
  return 'r2-' + sha + '-' + encodeURIComponent(key.slice('figures/'.length)).replace(/%/g, '~');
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
  for (const k of Object.keys(bundled)) if (!k.startsWith('figures/')) base[k] = bundled[k].sha256;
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
    if (storedTag === bundleTag()) {
      for (const key of Object.keys(shas)) {
        if (!key.startsWith('content/')) continue;
        const name = enc(key);
        if (!names.has(name)) continue;
        const text = await FileSystem.readAsStringAsync(DIR + name).catch(() => '');
        if (!text) continue;
        try { out.content[key] = JSON.parse(text); } catch { /* 壊れは飛ばす */ }
      }
    }
    for (const [key, sha] of Object.entries(shas)) {
      if (!key.startsWith('figures/')) continue;
      const version = figureFile(key, sha);
      const name = names.has(version) ? version : enc(key);
      if (names.has(name)) out.figures[figureAsset(key)] = DIR + name;
    }
    return out;
  } catch { return empty; }
}

/** 裏で最新を取り込む：棚のmanifestと差分を取り、変わったファイルだけDLしてキャッシュ保存。 */
let syncing: Promise<{ updated: number }> | undefined;
export function syncContent(): Promise<{ updated: number }> {
  return syncing ??= downloadUpdates().finally(() => { syncing = undefined; });
}

async function downloadUpdates(): Promise<{ updated: number }> {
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
      Object.fromEntries(Object.entries(storedShas).filter(([key]) => key.startsWith('figures/')));
    const names = new Set(await FileSystem.readDirectoryAsync(DIR));
    const keepFigures = new Set<string>();
    let removed = 0;
    for (const [key, sha] of Object.entries(cachedShas)) {
      if (!key.startsWith('figures/')) continue;
      const name = figureFile(key, sha);
      if (!remote.files[key]) {
        delete cachedShas[key];
        removed++;
      } else if (!names.has(name) && !names.has(enc(key))) {
        delete cachedShas[key];
      } else {
        keepFigures.add(name);
        if (names.has(name) && names.has(enc(key))) {
          await FileSystem.deleteAsync(DIR + enc(key), { idempotent: true }).catch(() => {});
        }
      }
    }
    // Remove older revisions on the next sync, when the last accepted version is already visible.
    for (const name of names) {
      if (/^r2-[a-f0-9]{64}-/.test(name) && !keepFigures.has(name)) {
        await FileSystem.deleteAsync(DIR + name, { idempotent: true }).catch(() => {});
      }
    }
    const have = effectiveShas(cachedShas);
    const need = diffKeys(remote, have);
    let updated = 0;
    const CONCURRENCY = 6;
    for (let i = 0; i < need.length; i += CONCURRENCY) {
      const batch = need.slice(i, i + CONCURRENCY);
      const oks = await Promise.all(batch.map(async (key) => {
        const { sha256, size } = remote.files[key];
        const isFigure = key.startsWith('figures/');
        const local = DIR + (isFigure ? figureFile(key, sha256) : enc(key));
        // 実ファイルも、中身が変わると値が変わる指紋(sha)を ?v= に付けて古いキャッシュを避ける。
        const url = BASE + key + '?v=' + remote.files[key].sha256;
        const res = await FileSystem.downloadAsync(url, local).catch(() => null);
        if (!res || res.status !== 200) return null;
        if (isFigure && size !== undefined) {
          const info = await FileSystem.getInfoAsync(local).catch(() => null);
          if (!info?.exists || info.size !== size) return null;
        }
        return key;
      }));
      for (const key of oks) {
        if (key) { cachedShas[key] = remote.files[key].sha256; updated++; }
      }
    }
    await FileSystem.writeAsStringAsync(SHA_PATH, JSON.stringify(cachedShas)).catch(() => {});
    await FileSystem.writeAsStringAsync(BUNDLE_TAG_PATH, bundleTag()).catch(() => {});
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
