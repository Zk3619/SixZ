[CmdletBinding()]
param([switch]$SkipLauncher)
$ErrorActionPreference = 'Stop'
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
Push-Location $root
try {
    $metadata = (& cargo metadata --no-deps --format-version 1 --offline | ConvertFrom-Json)
    if ($LASTEXITCODE -ne 0) { throw 'cargo metadata failed.' }
    Write-Host "Workspace target: $($metadata.target_directory)"
    & cargo build --release --locked -p sixm-server -p sixm-client -p sixm-client-ffi -p sixm-master
    if ($LASTEXITCODE -ne 0) { throw 'Building SixM server/client/master/FFI failed.' }
    if (-not $SkipLauncher) {
        & cargo build --release --locked --manifest-path launcher/src-tauri/Cargo.toml
        if ($LASTEXITCODE -ne 0) { throw 'Building the SixM launcher failed.' }
    }
    Write-Host 'Release binaries are ready in target/release and launcher/src-tauri/target/release.'
} finally { Pop-Location }
