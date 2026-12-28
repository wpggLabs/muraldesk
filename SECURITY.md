# Security Policy

## Reporting a vulnerability

If you discover a security issue in muraldesk, please report it privately via a
[GitHub security advisory](https://github.com/wpggLabs/muraldesk/security/advisories/new)
rather than opening a public issue. You'll get an acknowledgement, and a fix or
mitigation will be prioritized before any public disclosure.

## Security model

muraldesk is local-first by design and has no backend, no account, and no telemetry.
Its main trust boundaries:

- **Electron isolation.** The renderer runs with `contextIsolation: true`,
  `sandbox: true`, `nodeIntegration: false`, and `webSecurity: true`. The preload
  bridge exposes only a small, named IPC surface; the renderer never gets Node access.
  `<webview>` attachment is blocked, sensitive device permissions (camera, mic,
  geolocation, USB/HID) are denied by default, and packaged `file://` builds apply
  a scoped Content-Security-Policy.
- **Link safety.** Only `http(s)` URLs are accepted. Embeds are matched against
  per-provider host allow-lists with strict ID/slug validation, and iframe `src`
  values are rebuilt from validated pieces — never string-concatenated from raw input.
  Every embedded provider iframe (including YouTube) uses `sandbox` and
  `referrerPolicy="strict-origin-when-cross-origin"`. Unsafe protocols (`javascript:`,
  `data:`, `file:`, …) are stripped on paste and on import (with `data:image/` allowed
  only for image items). Web link cards use a local monogram badge rather than
  querying external favicon APIs.
- **Data locality.** All data stays on the device (`localStorage` + IndexedDB).
  Portable backups are explicit, user-initiated files and re-sanitize link URLs on restore.
- **Update check.** The desktop app's only self-initiated network request is an
  `electron-updater` check against this repository's GitHub Releases feed (to
  download new versions). It carries no user data, and it can be disabled from
  the tray (_Startup → Check for updates_), making the app fully network-silent.
  Windows and Linux installers are currently unsigned (no paid code-signing
  certificate), so updates rely on HTTPS transport from GitHub Releases and
  **do not provide cryptographic publisher authentication**.
- **Folder cards.** The desktop app's only filesystem mutation is flipping the
  OS _hidden_ attribute on folders the user explicitly pins (drag-drop or
  picker, always behind a confirm) — pure metadata; contents, paths, and
  timestamps are never touched, and there is no copy/move/rename/delete code
  path. Hides are recorded in a UTF-16LE manifest; unhide only ever operates on
  manifest entries; directories only (opening a path refuses non-directories,
  since `shell.openPath` on a file would execute it); system locations (and
  symlinks/junctions resolving to them) are refused; and the Windows NSIS
  uninstaller restores everything using `FileReadUTF16LE`.

## Supported versions

The latest released version (`v1.2.3`) receives security updates.

## Remaining dependency advisories (`v1.2.3`)

- **Production (`npm audit --omit=dev`):** `0` critical, `0` high, `2` moderate
  (`semver@7.7.4` `GHSA-rfgr-cjwv-66j6`, pinned upstream by
  `electron-updater@6.8.12` as `~7.7.3`).
- **Full tree (dev dependencies included):** `0` critical, `1` high (dev-only
  `tar@7.5.24`, pinned by `app-builder-lib@26.18.1`), `8` moderate.

Do not run `npm audit fix --force` blindly; wait for upstream patch releases
within the current major lines and validate Electron packaging afterward.

## Historical font exposure

Commercial Vástago Grotesk `.otf` font files were removed from the source tree,
GitHub Pages, and `v1.2.3` release artifacts (replaced with the native system UI
font stack). Git history and prior releases (`v1.0.0`–`v1.2.2`, introduced in
commit `7d8f28721bcc58c8e6ff2e5d36aa7f43c610dcdc`) were intentionally preserved
and still contain those historical binaries.

## Maintenance and monitoring

- **Runtime deadlines:** Electron `45` (Chromium `156`, Node `24`) tentative
  EOL is **April 27, 2027** (`electronjs.org`); Node.js `24` LTS EOL is
  **April 30, 2028** (`nodejs.org`). Plan the next tested Electron upgrade
  before April 2027.
- **GitHub monitoring status:** Repository Dependabot vulnerability alerts,
  automated security fixes, and `.github/dependabot.yml` are currently **not
  enabled**. Enabling GitHub's free native Dependabot alerts (and optionally a
  low-noise monthly `npm` schedule) is recommended with no added cost or
  external tooling.
- **Platform verification note:** `v1.2.3` macOS and Linux builds are packaged
  by GitHub Actions but not runtime-verified on those operating systems; clean-VM
  Windows NSIS install/upgrade/downgrade and MSIX AppContainer runtime remain
  unverified.
