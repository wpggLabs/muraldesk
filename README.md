<div align="center">

<img src="public/icon.svg" alt="muraldesk" width="120" height="120" />

# muraldesk

#### A local-first visual mural layer for your desktop.

[![Electron 31](https://img.shields.io/badge/Electron-31-2B2E3A?logo=electron&logoColor=9FEAF9&style=flat-square)](https://www.electronjs.org/)
[![React 18](https://img.shields.io/badge/React-18-20232A?logo=react&logoColor=61DAFB&style=flat-square)](https://react.dev/)
[![Vite 5](https://img.shields.io/badge/Vite-5-1B1B20?logo=vite&logoColor=FFD028&style=flat-square)](https://vitejs.dev/)
[![Local-first](https://img.shields.io/badge/Local--first-✓-22A06B?style=flat-square)](#local-first-storage)
[![CI](https://github.com/wpggLabs/muraldesk/actions/workflows/ci.yml/badge.svg)](https://github.com/wpggLabs/muraldesk/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-22A06B?style=flat-square)](LICENSE)

[![Try in browser](https://img.shields.io/badge/▶_Try_in_browser-live_demo-3ecf8e?style=flat-square)](https://wpgglabs.github.io/muraldesk/)
[![Download for Windows](https://img.shields.io/badge/Download-Windows_installer-6c63ff?style=flat-square&logo=windows&logoColor=white)](https://github.com/wpggLabs/muraldesk/releases/latest)

<br />

<img src="docs/assets/muraldesk-hero.png" alt="muraldesk — local-first visual mural layer for your desktop" width="820" />

<br /><br />

<sub>
  <a href="#core-features">Features</a> ·
  <a href="#folder-cards-desktop">Folder Cards</a> ·
  <a href="#desktop-mode">Desktop Mode</a> ·
  <a href="#smart-link-behavior">Smart Embeds</a> ·
  <a href="#try-it--download">Try / Download</a> ·
  <a href="#run-locally">Build</a> ·
  <a href="#demo-flow">Demo</a> ·
  <a href="#roadmap">Roadmap</a>
</sub>

</div>

---

## What is muraldesk?

muraldesk is a desktop **mural layer**. You drop images, videos, smart embeds, links, and notes onto a transparent overlay that floats over your real workspace. Cards stay fully interactive — drag, resize, hover controls — while empty space clicks through to whatever's underneath.

It also runs as a clean **Progressive Web App** in any modern browser. Same board, same shortcuts, same files.

## Why it exists

Visual references end up scattered across browser tabs, screenshot folders, second monitors parked on Pinterest, and Slack DMs to yourself.

muraldesk gives them one quiet wall — pinned _next to_ the work, not on top of it. No account, no cloud, no analytics.

---

## Try it / Download

**▶ Try it in your browser — no install:** **[wpgglabs.github.io/muraldesk](https://wpgglabs.github.io/muraldesk/)**

The hosted web app is the full board experience (images, videos, notes, links, smart embeds, backup/export, theming, undo/redo) — everything except the desktop-only transparent overlay, tray, and Desktop Mode. Your board lives in that browser's local storage. It's also an installable PWA.

**Desktop app (Windows):** prebuilt installers are on the [**Releases**](https://github.com/wpggLabs/muraldesk/releases/latest) page.

1. Download `muraldesk-Setup-<version>.exe` from the latest release.
2. Run it. The installer is **unsigned**, so Windows SmartScreen may warn on first launch — click **More info → Run anyway**.
3. Launch muraldesk from the Start menu.

The desktop app **keeps itself up to date**: it checks GitHub Releases on launch, downloads new versions in the background, and installs on quit. This is the only network request muraldesk makes on its own — turn it off any time via the tray's _Startup → Check for updates_ toggle.

Each release is built automatically from a version tag (see [Releasing](#releasing)). On macOS / Linux? Build it yourself with [`npm run build:desktop`](#run-locally).

---

## Core features

### Desktop overlay

- Transparent, frameless Electron window — only the cards are drawn.
- Empty regions click through to the apps underneath.
- System tray with Show / Toggle Desktop Mode / Quit.
- Toolbar is **always compact in Electron** (single clean row at any width — Image · Video · Note · Link · Sample · More · Desktop · Min · Close), with a **More** menu holding every advanced action. The web/PWA build keeps the full inline pill row above 1500 px and collapses to the same compact layout below it.

### Mural objects

- **Images** — local files or direct URLs.
- **Videos** — local files or direct URLs, silent looping by default with hover controls.
- **Notes** — editable text cards with a small color palette.
- **Links** — see Smart link behavior below.
- **Folders** (desktop app) — pin real project folders to the mural; see [Folder cards](#folder-cards-desktop) below.
- Per-card **hover-only** controls: opacity · fit (cover / contain) · lock · duplicate · delete.
- **Tidy** shelf-packs every card into a clean grid inside the viewport.
- **Undo / redo** (`Ctrl/Cmd + Z` · `Ctrl/Cmd + Shift + Z`) for moves, resizes, styling, note edits, and Tidy.
- **Arrow-key nudge** moves the selected card 1 px (Shift = 16 px) for precise placement.
- **Focus mode** centers and enlarges a card with a dimmed backdrop. `Esc` to exit.
- Snap guides while dragging, with a soft 24 px grid.
- Board opacity, theme, and accent controls in the toolbar.

### Smart embeds

A single Add-Link input becomes the right card based on the URL — no source picker, no manual toggles. Embeds support an **Interact** toggle so playable cards (YouTube, Spotify, CodePen, etc.) can be left ambient or activated on demand.

### Local-first storage

- **No account. No backend. No cloud.**
- Layout in `localStorage`, media blobs in IndexedDB.
- Per-origin, per-profile — your board never leaves the device unless you export it.

### Backup & export

- One-click **Backup** writes a single portable `.muraldesk.json` file (layout + base64-inlined media).
- **Layout-only Export** for quick sharing without media.
- **Import** auto-detects which of the two formats it's reading and re-sanitizes link URLs on the way in.

---

## Folder cards (desktop)

Windows scrambles desktop icons whenever monitors change — muraldesk doesn't. Pin your real project folders to the mural and they stay exactly where you put them, forever.

- **Drag a folder from Explorer onto muraldesk** (or use the **📂 Folder** pill) → its desktop icon disappears and a folder card appears on the mural.
- **The folder never moves.** muraldesk only sets the OS _hidden_ attribute — the folder stays at its exact original path, fully usable from Explorer, your editor, git, and terminals. No copy, no move, no rename, ever.
- **Or pin without hiding.** Uncheck _"Hide its desktop icon"_ in the Pin dialog to keep the folder visible on the desktop too — the card is then a pure pointer, and removing it leaves the folder completely untouched.
- **Double-click the card** to open the folder in Explorer. **Eject** (or delete the card) and the desktop icon comes right back — **instantly, regardless of folder size** (it's a single attribute flip; contents are never touched).
- **Positions survive everything** — refresh, reboot, monitor connects/disconnects, resolution changes — because muraldesk owns its own layout. Move the muraldesk window to another screen and the folders travel with it.
- **Uninstall-safe by design:** every hidden folder is recorded in a manifest, the uninstaller un-hides them all automatically, the tray has a one-click _Restore hidden folders_, and even in the worst case the folders are just standard hidden folders anyone can un-hide from Explorer — no muraldesk required.
- **Guard rails:** directories only (never files), system locations (Desktop itself, user profile, drive roots) are refused, and clearing or replacing the board always un-hides the affected folders first.

---

## Desktop Mode

The Electron build is where muraldesk earns its name.

- The window itself is transparent — your wallpaper and other apps show through unchanged.
- A renderer-side hit-test flips click-through on the fly: cards stay clickable, empty regions don't capture mouse events.
- `Ctrl/Cmd + Shift + D` (or the toolbar **Desktop** pill) expands the overlay to cover the **current display** using window bounds — not OS-level fullscreen — so cards can move freely across the whole screen.
- The toolbar tucks into a thin reveal-zone at the top — bring the cursor up to show it again.

### Multi-monitor support

| Capability                                                 | Status                                         |
| ---------------------------------------------------------- | ---------------------------------------------- |
| Move muraldesk to any monitor (drag the window)            | ✅ Available                                   |
| Cover the **current** monitor as a transparent mural layer | ✅ Available                                   |
| Span **all displays** as one big mural canvas              | ✅ Available (Display toggle in Desktop Mode)  |
| Separate **independent boards per monitor**                | ⏳ Not available yet — see [Roadmap](#roadmap) |

Drag the window to whichever monitor you want, then press `Ctrl/Cmd + Shift + D` to make it cover that screen. The **Display** toggle in the toolbar switches between _current display_ and _all displays_ and is remembered between launches.

---

## Smart link behavior

| Pasted URL                                             | Becomes                       |
| ------------------------------------------------------ | ----------------------------- |
| YouTube video                                          | Embedded player               |
| Vimeo video                                            | Embedded player               |
| SoundCloud track                                       | Embedded widget               |
| Spotify track / album / playlist                       | Embedded widget               |
| CodePen pen                                            | Embedded pen                  |
| Direct image URL (`.png` `.jpg` `.gif` `.webp` `.svg`) | Image card                    |
| Direct video URL (`.mp4` `.webm` `.mov` `.ogg`)        | Looping video card            |
| Any other normal `http(s)` website                     | Favicon + title web link card |
| `javascript:` / `data:` / `file:` / other unsafe URL   | Blocked — no card created     |

Anything that isn't `http:` or `https:` is stripped before a card is ever created — both on paste and on backup import.

---

## Local-first storage

- No account, no backend, no cloud sync.
- **Layout / metadata** lives in `localStorage` under `muraldesk-board`.
- **Uploaded media blobs** live in IndexedDB (`muraldesk` / `media`, keyed by UUID).
- Cross-machine portability is handled by the explicit one-click `.muraldesk.json` backup.
- The brand wordmark uses **Vastago**, loaded locally from `public/fonts/` — no third-party font CDN.

---

## Tech stack

| Layer         | Choice                                              |
| ------------- | --------------------------------------------------- |
| Renderer      | React 18 · Vite 5                                   |
| Drag / resize | `react-rnd`                                         |
| Desktop shell | Electron 31                                         |
| Packaging     | electron-builder 25 (NSIS Windows installer)        |
| Persistence   | `localStorage` (layout) · IndexedDB (media blobs)   |
| PWA           | Hand-rolled `manifest.webmanifest` + service worker |

No backend. No auth. No analytics. No telemetry.

---

## Run locally

> The Electron desktop build needs a real desktop OS (Windows, macOS, or Linux). The web/PWA build runs in any modern browser.

### Web

```bash
npm install
npm run dev:web
```

Vite serves the renderer at `http://localhost:5000`.

### Desktop

```bash
npm install
npm run dev:desktop
```

Spins up a dedicated Vite instance on `http://localhost:5173` and launches Electron pointed at it. Hot-reload works for renderer code; main-process changes need a manual restart.

### Build the Windows app

```bash
npm run build:desktop
```

Expected output:

```
release/muraldesk-Setup-<version>.exe   ← NSIS installer (+ .blockmap and latest.yml for auto-update)
release/win-unpacked/muraldesk.exe      ← unpacked binary
```

For a folder build with no installer (quick smoke test):

```bash
npm run build:desktop:dir
```

The installer is unsigned by default — see [Current limitations](#current-limitations).

### Develop

```bash
npm run lint     # ESLint (React + hooks)
npm test         # Vitest unit tests
npm run build    # production web build
```

CI runs lint, tests, and the web build on every push and pull request.

---

## Releasing

Releases are cut from version tags. Bump the version, tag, and push:

```bash
npm version patch          # or minor / major — updates package.json and tags
git push --follow-tags
```

Pushing a `v*.*.*` tag triggers the **Release** workflow, which builds the
Windows installer and uploads `muraldesk-Setup-<version>.exe` to the matching
[GitHub Release](https://github.com/wpggLabs/muraldesk/releases) automatically.

---

## Demo flow

1. Open muraldesk.
2. Click **✨ Sample** in the toolbar.
3. Click **▦ Tidy** to shelf-pack everything into a clean grid.
4. Drag and resize a few cards. Hover one and drop its opacity to ~40%. Press `Ctrl/Cmd + Z` to undo.
5. Add a smart embed — paste a YouTube, Vimeo, SoundCloud, Spotify, or CodePen URL. Toggle **Interact** to play.
6. Press `Ctrl/Cmd + Shift + D` to enter **Desktop Mode**.
7. Click empty space to confirm it passes through to whatever's behind.
8. Click **📦 Backup** to export a portable `.muraldesk.json` file.

---

## Current limitations

- **Not a full wallpaper engine.** The overlay is a transparent window drawn _on top of_ the desktop, not a true OS wallpaper layer drawn _under_ desktop icons.
- **Multi-monitor is single-window.** Current-display and all-display overlays work today; **separate independent boards per monitor are not available yet**.
- **Unsigned Windows installer.** First-time launchers see a SmartScreen warning and have to click _More info → Run anyway_. Code signing requires a paid certificate.
- **Desktop builds need a real desktop OS.** Use Windows, macOS, or Linux for `dev:desktop` and `build:desktop`.
- **No cloud sync, by design.** Backup is a manual, explicit step.
- **Web-version media is per-browser-profile.** IndexedDB is per-origin / per-profile. Use Backup to move between browsers.
- **Some link previews depend on the target site.** Sites that block embedding via `X-Frame-Options` or `Content-Security-Policy` fall back to a favicon + title card.

---

## Roadmap

- Per-monitor overlay windows / **independent boards per monitor**
- Snap guides and richer layout tools
- More board organization (groups, tags, search)
- Startup options and tray polish
- More embed providers
- Template boards
- Wallpaper-layer experiments (Windows-first, exploratory)
- Optional sync / sharing — _later, and strictly opt-in_; the app stays local-first by default

See [`docs/ROADMAP.md`](docs/ROADMAP.md) for detail.

---

## License

Released under the **MIT License** — see [LICENSE](LICENSE).
