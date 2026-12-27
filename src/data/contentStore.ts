// コンテンツの「差し替え表」。OTAで落としたデータ(override)を優先し、無ければ同梱(BUNDLED)を返す。
// キーは manifest と同じ相対パス（例 content/index.json / content/chapters/ch1.json）。
// これで「直した章はOTA版・直していない章は同梱版」をファイル単位で切り替えられる。
import { BUNDLED } from './bundled.generated';

let overrides: Record<string, unknown> = {};

/** 起動時に、端末キャッシュから読んだ差し替え分をまとめてセットする。 */
export function setOverrides(files: Record<string, unknown> | null | undefined): void {
  overrides = files ?? {};
}

/** 年月別の旧問題は同梱せず、取得済みの回だけを一覧に載せる。 */
export function downloadedPapers() {
  return Object.keys(overrides).filter(key => /^content\/questions\/\d{4}(0[1-9]|1[0-2])\.json$/.test(key));
}

/** キーでコンテンツを引く。override（OTA）優先 → BUNDLED（同梱）→ null。 */
export function getContent<T = unknown>(key: string): T | null {
  if (Object.prototype.hasOwnProperty.call(overrides, key)) return overrides[key] as T;
  if (Object.prototype.hasOwnProperty.call(BUNDLED, key)) return BUNDLED[key] as T;
  return null;
}

// ---- 図(figures)：OTAで落とした画像の asset名→ローカルURI の対応表 ----
// 教材図と鑑別写真の更新はこの表を使う。鑑別では未取得時に同梱画像を使える。
let figures: Record<string, string> = {};

/** 起動時に、端末キャッシュから読んだ図(asset名→ファイルURI)をセットする。 */
export function setFigures(map: Record<string, string> | null | undefined): void {
  figures = map ?? {};
}

/** 図マーカー [[fig:asset]] の asset から表示用URIを引く。未DLなら null。 */
export function getFigureUri(asset: string): string | null {
  return Object.prototype.hasOwnProperty.call(figures, asset) ? figures[asset] : null;
}
