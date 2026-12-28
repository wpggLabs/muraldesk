# Changelog

All notable changes to muraldesk are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.2.3] — 2026-12-27 (published 2026-12-28 UTC)

### Licensing

- Removed commercial Vástago Grotesk font binaries (`public/fonts/vastago-grotesk-*.otf`)
  from the current tree, production builds, and hero banner; switched to the
  native system UI font stack with zero bundled font binaries and zero external
  font CDN requests. _(Historical releases v1.0.0–v1.2.2 and earlier commits
  still contain the old files; history was preserved intentionally.)_

### Changed

- Upgraded **Electron** `43.1.0` → `45.8.2` (Chromium 156, Node 24; raises
  minimum macOS version to macOS 13 Ventura and stays 64-bit only).
- Standardized **Node.js 24 LTS** in `.nvmrc`, `package.json` (`engines.node: ">=24"`),
  CI, and docs.
- Moved toast notifications and storage-error banners to bottom-center so they
  never obstruct top toolbar controls.
- Added deterministic non-overlapping spawn placement (`findOpenSpawnPosition`)
  for newly added cards.
- Added non-destructive responsive viewport clamping in `BoardItem` so cards
  remain reachable on narrow screens without overwriting saved desktop
  coordinates.
- Updated empty-state positioning, links (Download, Docs, GitHub), browser vs.
  desktop capability copy, `index.html` Open Graph/Twitter metadata,
  `manifest.webmanifest` `id`, web drag-and-drop for images/videos,
  light-theme canvas grid tokens, `prefers-reduced-motion` support, and
  accessible button/swatch labels.
- Updated `README.md`, `PRIVACY.md`, `SECURITY.md`, `docs/PRODUCT.md`,
  `docs/RELEASE.md`, and `docs/ROADMAP.md` to reflect maintenance-only status,
  third-party embed network activity, and unsigned auto-update limits.

### Security

- Patched dependencies within existing major lines (no `--force` downgrades):
  `electron` `43.1.0` → `45.8.2`, `electron-updater` `6.8.9` → `6.8.12`,
  `vite` `8.1.4` → `8.4.6`, `vitest` `4.1.10` → `4.1.12`,
  `concurrently` `9.2.3` → `9.2.5`, plus transitive fixes via `npm audit fix`
  (`js-yaml` `4.3.3`, `axios`, `cross-spawn`, `shell-quote`, etc.).
- Cleared all critical advisories and all production high advisories
  (`npm audit --omit=dev`: `0` high/critical; `2` upstream-pinned moderate
  `semver` advisories inside `electron-updater`).
- Bound `vite.config.js` dev server to `127.0.0.1` and removed
  `allowedHosts: true`.
- Hardened `electron/main.cjs`: blocked `<webview>` attachment, denied
  sensitive OS permissions by default (camera, mic, geolocation, USB/HID, etc.),
  added a scoped Content-Security-Policy for packaged `file://` builds, guarded
  `loadWindowState()` against tiny/invalid dimensions, and resolved
  symlinks/junctions via `fs.realpathSync` in `isProtectedDirectory()`.
- Added `sandbox` and `referrerPolicy="strict-origin-when-cross-origin"` to
  `YouTubeEmbed` in `LinkCard.jsx` (matching `IframeEmbed`).
- Extended `sanitizeLinks()` in `useBoardIO.js` to trim link URLs and strip
  unsafe `src` schemes on imported image/video items (preserving `data:image/`).

### Privacy

- Removed unsolicited `google.com/s2/favicons` requests from web link cards;
  replaced with a local monogram badge so browsing/pinning never leaks domains
  to third parties.

### Fixed

- **Critical uninstall safety bug (`build/installer.nsh`):** replaced
  `FileRead` with `FileReadUTF16LE` and added UTF-16LE BOM skipping and flag
  prefix guards so Windows uninstall reliably restores hidden folders
  (including non-ASCII names and spaces) before removing the manifest.
- **Critical stacking-order bug:** replaced `Date.now()` CSS `zIndex` values
  (clamped to `2,147,483,647` above all modals/toolbar) with sequential integer
  z-indices (`1..N`), compacted legacy timestamps on load/import, isolated the
  card layer at `zIndex: 1` (`pointer-events: none` wrapper, `auto` on cards),
  and portaled `FocusOverlay` to `document.body`.
- Normalized corrupted `localStorage` payloads via `normalizeItems()` and
  `normalizeZIndices()` on startup, and switched `importLayout()` orphan cleanup
  to read `itemsRef.current`.
- Fixed `Add a link` dialog ignoring `Escape` and missing dialog ARIA roles.
- Fixed tablet (`768px`) toolbar wrapping (`width: max-content`) and mobile
  (`375px`) oval stacking (`compact` single-row layout, rounded-rectangle `More`
  popover, no dangling dividers).
- Fixed sample board overlap and mobile right-edge clipping in
  `sampleBoard.js`; respected `item.fit` in remote image/video link cards.
- Fixed Node 26 `localStorage` shadowing in Vitest jsdom specs via
  `vitest.setup.js`.
- Fixed `pinFolder` duplicate check on case-sensitive platforms.
- Bumped `public/sw.js` cache to `muraldesk-shell-v5` to purge older caches.

## [1.2.2]

### Fixed

- Windows Store packages now ship muraldesk's own tile icons. The `appx` build
  had no `build/appx/` asset directory, so electron-builder silently substituted
  its bundled `SampleAppx.*.png` placeholders for every tile — which Microsoft
  flagged under Store policy 10.1.1.11 ("tile icons include a default image").

### Added

- `npm run assets:appx` regenerates the Store tile assets from `build/icon.png`.
  The package now also declares large (310x310) and small (71x71) tiles plus a
  splash screen, which the previous build omitted entirely.

## [1.2.1]

### Security

- Upgraded Electron 31 → 43, clearing all published Electron advisories
  (use-after-free fixes, ASAR integrity bypass, IPC hardening).
- Upgraded electron-builder 25 → 26 and refreshed transitive dependencies
  (`tar`, `node-gyp`, `js-yaml`) — `npm audit` is now clean at all severities.
- The web dev server (`npm run dev` / `dev:web`) now binds to `127.0.0.1`
  instead of `0.0.0.0`, so it is no longer reachable from the local network.

### Changed

- Build toolchain upgraded: Vite 5 → 8, Vitest 2 → 4, @vitejs/plugin-react 4 → 6.
- Minimum Node.js is now 20.19 (22 recommended); CI runs on Node 22.

## [1.2.0]

### Added

- **macOS and Linux desktop builds.** Every release now ships a Windows installer
  (`.exe`), macOS disk images (`.dmg` for Intel and Apple Silicon, plus `.zip`),
  and Linux packages (`.AppImage` and `.deb`) — built by a per-OS release matrix.
- Auto-update on Linux (AppImage) alongside Windows; macOS gets update feeds too
  (installing them needs code signing, which is not yet in place).

### Platform notes

- Folder-icon hiding uses the OS hidden attribute — Windows (`attrib`) and macOS
  (`chflags`). On Linux (no such attribute) a pinned folder becomes a visible
  pointer card; the folder is never moved on any platform.
- The uninstall-time restore of hidden folders is Windows-only (NSIS hook); on
  macOS/Linux use the tray's _Restore hidden folders_ before removing the app.

## [1.1.1]

### Fixed

- **Duplicate app instances.** Added a single-instance lock — launching muraldesk
  while it's already running (including hidden in the tray) now surfaces the
  existing window instead of starting another process.
- **Pin-folder dialog was unclickable** in the transparent overlay; the confirm
  dialog now stays interactive (it was click-through, so its buttons were dead).
- **Slower cold start** — the update check is deferred until after the window is
  interactive, so the app opens promptly.
- **App identity** — pinned `executableName` and set the Windows AppUserModelID so
  the taskbar/notifications read consistently as “muraldesk”. (If you installed the
  original **MuralDesk** build, uninstall it once and reinstall — the name change
  had left a stale second install.)

### Added

- **Pin folders without hiding.** The Pin dialog now has a “Hide its desktop icon”
  checkbox (on by default). Uncheck it to pin a folder as a visible pointer card —
  ejecting then just removes the card, with nothing to un-hide.
- One-time notification the first time you close to the tray, so the app never
  feels like it vanished.

### Changed

- Folder cards now show a clean, brand-consistent **folder icon** instead of the
  generic OS “storage” icon.
- New GitHub hero image.

## [1.1.0]

### Added

- **Folder cards** (desktop app): pin real folders to the mural by dragging
  them from Explorer or via the toolbar's Folder picker. The folder's desktop
  icon is hidden (OS hidden attribute — the folder itself never moves) and the
  card becomes its stable home: positions survive refreshes, reboots, and
  display changes, and travel with the muraldesk window across screens.
  Double-click opens the folder; Eject (or deleting the card) restores the
  desktop icon.
- Safety net around folder cards: hides are recorded in a manifest, the
  Windows uninstaller un-hides everything automatically, the tray gains a
  "Restore hidden folders" action, and Clear / board-replacing imports un-hide
  affected folders first. Directories only; system locations refused.
- Dropping image/video files from Explorer onto the desktop app now adds them
  as media cards.

## [1.0.1]

### Added

- Automatic updates for the desktop app (checks GitHub Releases; downloads in
  the background and installs on quit). Toggleable from the tray's Startup
  menu — switching it off makes the app fully network-silent again.
- Arrow-key nudging for the selected card (1 px; Shift = 16 px), clamped to
  the viewport and coalesced into single undo steps.
- Esc-to-cancel and a keyboard focus trap in the confirm dialog.

### Changed

- Board cards are memoized and `localStorage` writes are debounced (with a
  guaranteed flush on window close), so large boards stay smooth while
  dragging.
- Lowercase `muraldesk` branding everywhere, including the installer name
  (`muraldesk-Setup-<version>.exe`).
- Internal restructuring: keyboard shortcuts and import/export flows moved
  into dedicated hooks; shared toolbar controls extracted.

### Tooling

- Prettier enforced repo-wide with a CI format gate.
- New Vitest suite covering undo/redo history, edit coalescing, membership
  resets, and the save-debounce flush.

## [1.0.0]

### Added

- Transparent, frameless Electron desktop overlay with per-cursor click-through.
- Desktop Mode covering the current display or spanning all connected monitors.
- Image, video, note, and link cards with drag / resize / lock / duplicate / delete.
- Smart embeds: YouTube, Vimeo, SoundCloud, Spotify, CodePen, plus direct image/video URLs.
- Local-first persistence: layout in `localStorage`, media blobs in IndexedDB.
- Portable `.muraldesk.json` backup/restore with embedded media and size limits.
- Layout-only export and auto-detecting import with link-URL re-sanitization.
- System tray with show/hide, Desktop Mode toggle, startup options, and quit.
- Snap-to-grid, Tidy (shelf-pack), Focus mode, board opacity, theming, and accents.
- Undo / redo (`Ctrl/Cmd+Z` · `Ctrl/Cmd+Shift+Z`) for moves, resizes, styling, notes, and Tidy.
- In-app toast notifications and a themed confirm dialog (replacing native `alert`/`confirm`).
- Keyboard shortcuts and an in-app shortcuts help modal.
- Installable PWA with an offline app shell and a branded icon set.
- Hosted web demo on GitHub Pages (deploy-path-agnostic service worker + manifest).

### Reliability

- Root and per-card React error boundaries so a single bad item can't blank the board.
- `localStorage` quota detection with a dismissible in-app warning.
- Defensive normalization of imported items (geometry clamped, unknown types dropped).

### Tooling

- ESLint (flat config) with React + hooks rules.
- Prettier configuration and scripts.
- Vitest unit tests for link classification, backup helpers, and item validation.
- GitHub Actions CI running lint, tests, and the web build.
