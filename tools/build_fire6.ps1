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

$submit = if ($NoSubmit) { 'false' } else { 'true' }
$ghArgs = @(
  'workflow', 'run', 'build-fire6.yml', '--ref', 'main',
  '-f', "submit=$submit",
  '-f', "runner=$Runner"
)
if ($ForceIos) { $ghArgs += @('-f', 'force_ios=true') }

& gh @ghArgs
if ($LASTEXITCODE -ne 0) { throw 'iOSビルドを起動できませんでした。' }
Write-Host 'iOSビルドを起動しました。確定したバージョンとビルド番号は実行ページの概要に表示されます。'
