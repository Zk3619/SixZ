[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^v?(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z]+([.-][0-9A-Za-z]+)*)?$')][string]$Version,
    [switch]$Publish
)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$Version = 'v' + ($Version -replace '^v', '')
$zip = Join-Path $root "dist\sixm-$($Version.TrimStart('v'))-windows-x64.zip"
$sums = Join-Path $root 'dist\SHA256SUMS.txt'
foreach ($file in @($zip, $sums)) { if (-not (Test-Path -LiteralPath $file -PathType Leaf)) { throw "Missing release asset: $file. Run scripts/package.ps1 first." } }
if (-not (Get-Command gh -ErrorAction SilentlyContinue)) { throw 'GitHub CLI (gh) is required.' }
Push-Location $root
try {
    & gh release view $Version *> $null
    if ($LASTEXITCODE -ne 0) { & gh release create $Version $zip $sums --title "SixM $Version" --draft --generate-notes }
    else { & gh release upload $Version $zip $sums }
    if ($LASTEXITCODE -ne 0) { throw 'GitHub release upload failed.' }
    if ($Publish) {
        $editArgs = @('release', 'edit', $Version, '--draft=false')
        if ($Version -match '-') { $editArgs += '--prerelease' }
        & gh @editArgs
        if ($LASTEXITCODE -ne 0) { throw 'Publishing the GitHub release failed.' }
    }
} finally { Pop-Location }
