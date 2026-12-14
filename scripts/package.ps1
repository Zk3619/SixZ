[CmdletBinding()]
param(
    [Parameter(Mandatory)][ValidatePattern('^v?(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)(-[0-9A-Za-z]+([.-][0-9A-Za-z]+)*)?$')][string]$Version,
    [string]$OutputDirectory
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$Version = $Version -replace '^v', ''
if (-not $OutputDirectory) { $OutputDirectory = Join-Path $root 'dist' }
$OutputDirectory = [IO.Path]::GetFullPath($OutputDirectory)
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$target = Join-Path $root 'target\release'
$launcher = Join-Path $root 'launcher\src-tauri\target\release\sixm-launcher.exe'
$files = @('sixm-server.exe','sixm-client.exe','sixm-master.exe','sixm.dll','sixm.dll.lib')
$stage = Join-Path ([IO.Path]::GetTempPath()) ('sixm-package-' + [guid]::NewGuid().ToString('N'))
$folder = "sixm-$Version-windows-x64"
try {
    $payload = Join-Path $stage $folder
    $embed = Join-Path $payload 'embed'
    New-Item -ItemType Directory -Force -Path $embed | Out-Null
    foreach ($name in $files) {
        $source = Join-Path $target $name
        if (-not (Test-Path -LiteralPath $source -PathType Leaf)) { throw "Missing build output: $source. Run scripts/build.ps1 first." }
        if ($name -in @('sixm.dll','sixm.dll.lib')) { Copy-Item -LiteralPath $source -Destination $embed }
        else { Copy-Item -LiteralPath $source -Destination $payload }
    }
    if (-not (Test-Path -LiteralPath $launcher -PathType Leaf)) { throw "Missing launcher build output: $launcher. Run scripts/build.ps1." }
    Copy-Item -LiteralPath $launcher -Destination $payload
    Copy-Item -LiteralPath (Join-Path $root 'include\sixm.h') -Destination $embed
    Copy-Item -LiteralPath (Join-Path $root 'server.cfg') -Destination $payload
    Copy-Item -LiteralPath (Join-Path $root 'LICENSE') -Destination $payload
    Copy-Item -LiteralPath (Join-Path $root 'resources') -Destination $payload -Recurse
    $zip = Join-Path $OutputDirectory "$folder.zip"
    if (Test-Path -LiteralPath $zip) { Remove-Item -LiteralPath $zip }
    [IO.Compression.ZipFile]::CreateFromDirectory($payload, $zip, [IO.Compression.CompressionLevel]::Optimal, $false)
    $hash = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
    Set-Content -LiteralPath (Join-Path $OutputDirectory 'SHA256SUMS.txt') -Encoding ascii -Value "$hash  $([IO.Path]::GetFileName($zip))"
    Write-Host "Created $zip"
} finally {
    if (Test-Path -LiteralPath $stage) { Remove-Item -LiteralPath $stage -Recurse -Force }
}
