param([Parameter(Mandatory)][string]$Output)
$ErrorActionPreference='Stop'
$compiler=Join-Path $env:windir 'Microsoft.NET\Framework64\v4.0.30319\csc.exe'
& $compiler /nologo /codepage:65001 /platform:x64 "/out:$Output" (Join-Path $PSScriptRoot 'Astratide.cs')
if ($LASTEXITCODE) { throw 'Build failed' }
