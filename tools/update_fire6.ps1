# 既存の画面更新コマンドも、教材と同じ本番R2ワークフローを起動する。
param([string]$Message)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path -Parent $PSScriptRoot)
$workflowArgs = @('workflow', 'run', 'deploy-content-fire6.yml', '--ref', 'main', '-f', 'include_screen=true')
if ($Message) { $workflowArgs += @('-f', "release_note=$Message") }
& gh @workflowArgs
if ($LASTEXITCODE -ne 0) { throw 'R2配信を起動できませんでした。' }
Write-Host 'main の教材・iOS画面のR2配信を起動しました。'
