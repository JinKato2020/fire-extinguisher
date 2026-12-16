# 消防設備士6類 学習アプリ (fire6-exam-app)

CAE・JLPTと同じ方式（**Expo(React Native/TypeScript)** を **GitHub Actions 上で `expo prebuild`→`xcodebuild`→TestFlight(altool)** でビルド）の iOSアプリ。参考デザイン「ミッドナイトキャンパス」に沿ったホーム画面を実装。

- バンドルID（iOS）: `com.safa.FE`
- GitHub リポジトリ: `JinKato2020/fire-extinguisher`
- まずは **iOS先行**（Androidは将来、CAEの `build-android` ジョブを移植して追加）

## 画面構成（現状）
- **ホーム**: ヒーロー写真＋学習進捗ドーナツ(38%)・解いた問題(240)・正答率(78%)＋「学習を始める」＋2×2メニュー。※数値は仮データ。
- **下タブ**: ホーム / 学習 / 模試 / 成績 / 設定（タップで切替）。
- **学習タブ**: 教材6章の一覧。第3章「機械に関する基礎的知識」は解説テキストを同梱済み（タップで読める）。他章は「準備中」。
- 模試 / 成績 / 設定 は骨組み（プレースホルダー）。

## ローカル開発
```bash
npm install
npx expo start        # Expo Go もしくは開発ビルドで確認
npm run tsc           # 型チェック
```

## ビルド（TestFlight 提出）
CAEと同じく、ローカルの起動スクリプトから GitHub Actions を叩く。
```powershell
pwsh tools/build_fire6.ps1            # iOSビルド → TestFlight 提出
pwsh tools/build_fire6.ps1 -NoSubmit  # ビルドのみ
pwsh tools/build_fire6.ps1 -ForceIos  # 1日上限ガードを無視
```
- 変更を `main` にPushして起動する。GitHub Actionsがビルド前に `app.json` のパッチ版を1つ上げ、版上げのコミットを `main` にPushする。
- ビルド番号は版上げ後のコミット数に999を加えた値。アプリのバージョンとビルド番号は実行ページの概要で確認できる。
- **1日ビルド上限ガード**（Apple error 90382対策）を CI に実装済み（既定: 1日5回で提出ブロック）。

## 「鍵（署名）」について — CAE/JLPTと同じものを使う
iOSの署名は EAS managed ではなく、**証明書／プロファイルを GitHub Secrets に base64 で入れ、CIで組み立てる**方式。

| Secret 名 | 中身 | 新アプリでの扱い |
|---|---|---|
| `IOS_DIST_CERT_BASE64` | Apple Distribution 証明書(.p12)のbase64 | **CAE/JLPTと同じ値を再登録**（アカウント共通） |
| `IOS_DIST_CERT_PASSWORD` | 上記.p12のパスワード | 同上 |
| `IOS_TEAM_ID` | Apple Team ID（7PM6FU3AB5） | 同上 |
| `APP_STORE_CONNECT_KEY_ID` | ASC APIキーID | 同上 |
| `APP_STORE_CONNECT_ISSUER_ID` | ASC Issuer ID | 同上 |
| `APP_STORE_CONNECT_API_KEY_BASE64` | ASC APIキー(.p8)のbase64 | 同上 |
| `IOS_PROVISIONING_PROFILE_FIRE6_BASE64` | **com.safa.FE 専用**のプロビジョニングプロファイル | **新規発行が必要**（唯一の新規） |

> つまり「鍵（証明書・ASC APIキー）」はそのまま流用でき、**新バンドルID用のプロファイル1枚だけ新規**。

## あなた（本人）がやる作業
不可逆・アカウント権限が要るため、以下はご自身で。
1. **App Store Connect**: `com.safa.FE` で App を新規作成 → 同バンドルIDの**プロビジョニングプロファイルを新規発行** → base64化して Secret `IOS_PROVISIONING_PROFILE_FIRE6_BASE64` に登録。
2. **GitHub**: `JinKato2020/fire-extinguisher` の main へこのアプリを push。
3. **Secrets登録**: 上表のうち証明書3種＋ASC APIキー3種は CAE/JLPT と同じ値を再登録。プロファイルのみ新規。
4. 以上が済んだら `pwsh tools/build_fire6.ps1` で TestFlight まで出せる。

## コンテンツ配信（R2 / OTA）— CAEと同じ方式
教材（`content/*.json`）は**アプリ同梱**しつつ、**Cloudflare R2 経由で審査なし・ビルドなしに差し替え**できる。CAE/JLPTと同じ量産方式で、1つのR2バケットに **`fire6/` プレフィックスで相乗り**する。

- アプリ側 BASE: `https://content.safa-lang.com/fire6/`（CAEと同じドメイン＝同じバケット）
- 仕組み: `tools/content_manifest.py` が全ファイルの sha256 台帳 `content/_manifest.json` を作る → 端末は起動時に配信側 manifest と手持ち sha を比べ、**変わった章だけDL**（`src/data/contentOta.ts`）。同梱baseline（`src/data/bundled.generated.ts`）があるのでオフラインでも読める。

### 教材を直したいとき（審査・ビルド不要）
```bash
# 1) ../教材解説/教材_第N章_*.md（正本）を編集する。JSON本文は直接編集しない。
python tools/gen_content_json.py    # 正本mdから全6章のJSONを再生成
python tools/gen_content_json.py --check  # changed=0 / missing=0 を確認
python tools/content_manifest.py     # 指紋台帳を再生成（CIでも自動実行される）
python tools/gen_bundled.py          # 同梱baselineを更新（次の土台ビルド用）
```
生成結果を main へ push し、GitHub Actions の **「消防6類 本番配信 (R2)」** を実行する。ユーザーの端末は起動時に差分を取得する。鑑別写真は通常表示・拡大ともにR2の更新を優先し、初回オフラインでは同梱写真を使う。

### 必要 Secrets（R2・4個）— CAEと同じ値を再登録
| Secret 名 | 中身 |
|---|---|
| `R2_ACCESS_KEY_ID` | Cloudflare R2 のアクセスキーID |
| `R2_SECRET_ACCESS_KEY` | 同シークレット |
| `R2_ENDPOINT` | R2 の S3 互換エンドポイント |
| `R2_BUCKET` | バケット名（CAEと同じバケットでよい） |

> **重要**: OTAの“仕組み”はビルドに焼き込まれるため、**この機構を入れた「土台ビルド」を1本出してから**でないとOTA配信は効かない。

## main からの本番配信

### 章別問題とお知らせを追加する

`content/practice/index.json` に章と配信ファイルを登録し、各章のJSONの `sections[].questions` に問題を追加する。表示番号は節内の順序で決まり、回答履歴は固定の問題IDに結び付く。既存問題のIDは維持し、内容を別問題に置き換えるときは新しいIDを付ける。鑑別は画像と複数小問を含む1組を1問と数える。

`content/announcements.json` の各記事には固有ID、掲載日、タイトル、本文を指定する。`destination: "practice"` は章別問題へのボタンを表示し、`minQuestions` は指定件数が端末で利用可能になった時点で記事を表示する。既読は詳細を開いた端末に保存される。

模試は第1〜8回。第9〜12回から移した問題は各章のJSONで編集する。`formerMockIds` は旧ブックマークと模試の解答履歴に結び付くため維持する。同じ設問に複数の旧IDがある場合もブックマーク一覧には1件だけ表示する。章別問題は直近2回の正誤・回答日と、レーダー集計用の累計回答数・正解数を端末に保存する。

変更後に `python tools/check_chapter_practice.py`、`python tools/gen_bundled.py`、`python tools/content_manifest.py` を実行する。対応する画面が入った端末には下表の教材用コマンドで問題とお知らせを配信できる。

| 配信する変更 | GitHub Actions を起動するコマンド |
|---|---|
| 教材・用語・模試・教材図・鑑別写真をR2へ配信 | `gh workflow run deploy-content-fire6.yml --ref main` |
| 上記と互換性のあるiOS画面・ボタン・表示ロジックをR2へ配信 | `pwsh tools/update_fire6.ps1 "変更内容"` |
| 最新画面を含むiOSアプリをビルドしてTestFlightへ提出 | `pwsh tools/build_fire6.ps1` |

画面更新を含めると、CIがiOS用のJSと画像を生成し、R2へアップロードする。全ファイルの配置後に対象ランタイムのマニフェストを切り替え、公開URLから全ファイルのハッシュを検証する。アプリは起動時に更新を取得し、取得完了後の起動で使用する。更新の受信にはアプリ内の `expo-updates` を使う。

画面更新の受付は `https://content.safa-lang.com/fire6/app-update`。専用のCloudflare WorkerがiOS・production・端末のランタイムに合うマニフェストをR2から返す。受付自体を変更するときは `npx wrangler@4.54.0 deploy --config tools/r2-screen/wrangler.toml` で反映する。

R2の画面更新はランタイム `2.0.0` の移行ビルドから有効になる。旧版を使用中の端末は新しいアプリのインストール後に切り替わる。ネイティブ依存や設定を変更して互換性が変わる場合は `app.json` の `expo.runtimeVersion` を更新してビルドする。画面更新を戻す場合は、同じランタイムで動作する修正版または以前の画面をmainから新しい更新として配信する。

## まだ入れていないもの（将来）
- Android 対応（CAEの `build-android` ジョブ移植）
- 課金（RevenueCat）／学習進捗の保存
- 問題・模試・成績画面の中身

### 教材の囲み記法

正本mdで `> [!IMPORTANT] 重要ポイント`（緑）、`> [!WARNING] 注意点`（橙）、`> [!NOTE] 補足`（アクセント色）を使います。続く `>` 行は一つの囲みにまとまります。空の引用行 `>` で囲み内に余白を入れられます。見出しは `#`〜`####`、本文の強調は `**太字**`、段落は空行で区切ります。Lessonの `## Lesson NN` はレッスン分割にも使うため維持してください。
