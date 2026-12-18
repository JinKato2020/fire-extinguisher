# 消防6類のiOSビルドを起動する。版上げとビルド番号の確定はGitHub Actionsで行う。
#
# 使い方:
#   pwsh tools/build_fire6.ps1                 # iOSビルド → TestFlight 提出
#   pwsh tools/build_fire6.ps1 -NoSubmit       # ビルドのみ(提出しない)
#   pwsh tools/build_fire6.ps1 -ForceIos       # 1日上限ガードを無視して提出
#   pwsh tools/build_fire6.ps1 -Runner macos-26-intel  # Intelでビルド
param(
  [switch]$NoSubmit,
  [switch]$ForceIos,
  [ValidateSet('macos-26', 'macos-26-intel')]
  [string]$Runner = 'macos-26'
)
$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
Set-Location $repo

git fetch origin main --quiet
if ($LASTEXITCODE -ne 0) { throw 'GitHubのmainを取得できませんでした。' }

# Actionsの版上げでローカルが後れていても、Push済みのmainから起動できる。
git merge-base --is-ancestor HEAD origin/main
if ($LASTEXITCODE -ne 0) {
  throw 'ローカルのコミットがGitHubのmainに含まれていません。対象の変更をmainへPushしてください。'
}

# GitHubの実行名には、mainの次の版上げコミットで付く予定の番号を表示する。
# 実際の番号はキュー通過後にActionsが採番し、実行の概要に掲載する。
$appConfig = git show origin/main:app.json
if ($LASTEXITCODE -ne 0) { throw 'GitHubのapp.jsonを取得できませんでした。' }
$currentVersion = ($appConfig | Out-String | ConvertFrom-Json).expo.version
if ($currentVersion -notmatch '^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$') {
  throw 'app.jsonのexpo.versionはX.Y.Z形式で指定してください。'
}
$nextPatch = [System.Numerics.BigInteger]::Parse($Matches[3]) + 1
$nextVersion = "$($Matches[1]).$($Matches[2]).$nextPatch"
$commitCount = git rev-list --count origin/main
if ($LASTEXITCODE -ne 0) { throw 'GitHubのコミット数を取得できませんでした。' }
$nextBuild = 1000 + [long]$commitCount

$submit = if ($NoSubmit) { 'false' } else { 'true' }
$ghArgs = @(
  'workflow', 'run', 'build-fire6.yml', '--ref', 'main',
  '-f', "app_version=$nextVersion",
  '-f', "build_number=$nextBuild",
  '-f', "submit=$submit",
  '-f', "runner=$Runner"
)
if ($ForceIos) { $ghArgs += @('-f', 'force_ios=true') }

& gh @ghArgs
if ($LASTEXITCODE -ne 0) { throw 'iOSビルドを起動できませんでした。' }
Write-Host 'iOSビルドを起動しました。確定したバージョンとビルド番号は実行ページの概要に表示されます。'
