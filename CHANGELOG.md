# Changelog

All notable changes to MuralDesk are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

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
