# Runs a node script with GEMINI_API_KEY loaded from web/.env.local (never printed).
#   powershell -File scripts/with-key.ps1 scripts/voiceover.mjs
param([Parameter(Mandatory = $true)][string]$Script)
$ProgressPreference = 'SilentlyContinue'
$line = Select-String -Path "$PSScriptRoot\..\..\web\.env.local" -Pattern '^GEMINI_API_KEY=(.*)$'
$env:GEMINI_API_KEY = $line.Matches[0].Groups[1].Value.Trim('"')
node $Script
exit $LASTEXITCODE
