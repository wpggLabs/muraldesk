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
- **Link safety.** Only `http(s)` URLs are accepted. Embeds are matched against
  per-provider host allow-lists with strict ID/slug validation, and iframe `src`
  values are rebuilt from validated pieces — never string-concatenated from raw input.
  Unsafe protocols (`javascript:`, `data:`, `file:`, …) are stripped on paste and on import.
- **Data locality.** All data stays on the device (`localStorage` + IndexedDB).
  Portable backups are explicit, user-initiated files and re-sanitize link URLs on restore.
- **Update check.** The desktop app's only self-initiated network request is an
  `electron-updater` check against this repository's GitHub Releases feed (to
  download new versions). It carries no user data, and it can be disabled from
  the tray (_Startup → Check for updates_), making the app fully network-silent.
- **Folder cards.** The desktop app's only filesystem mutation is flipping the
  OS _hidden_ attribute on folders the user explicitly pins (drag-drop or
  picker, always behind a confirm) — pure metadata; contents, paths, and
  timestamps are never touched, and there is no copy/move/rename/delete code
  path. Hides are recorded in a manifest; unhide only ever operates on
  manifest entries; directories only (opening a path refuses non-directories,
  since `shell.openPath` on a file would execute it); system locations are
  refused; and the uninstaller restores everything from the manifest.

## Supported versions

The latest released version receives security updates.
