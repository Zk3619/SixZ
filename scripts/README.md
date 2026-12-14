# Build and release SixM on Windows

Run these PowerShell scripts from any directory; paths are resolved from the checkout.

```powershell
.\scripts\build.ps1
.\scripts\package.ps1 -Version 0.4.0
.\scripts\publish.ps1 -Version 0.4.0         # Upload as a draft
.\scripts\publish.ps1 -Version 0.4.0 -Publish # Upload, then publish
```

The build compiles the server, headless client, master list, embeddable C library and Tauri launcher. The Windows archive contains all four executables, server configuration and resources, plus `embed/` with `sixm.dll`, its import library, and `sixm.h`. Package creation requires a completed build and writes `dist/sixm-VERSION-windows-x64.zip` with `SHA256SUMS.txt`.

The publisher requires GitHub CLI (`gh`) authenticated for `CodingRule/SixM`. Push the matching `vVERSION` tag before publishing. It creates a draft when no release exists and uploads the package/checksum; `-Publish` publishes it, marking hyphenated versions as prereleases. Review the draft on GitHub before using `-Publish`.

`scripts/build.ps1 -SkipLauncher` builds only the workspace binaries. This is useful for server/client development; `scripts/package.ps1` intentionally requires the launcher too.
