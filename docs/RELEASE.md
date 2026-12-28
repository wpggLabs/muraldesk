# muraldesk — Release Guide

How to run, build, and ship muraldesk. Intended for contributors and for anyone packaging a release.

For published channels, reusable submission copy, and the 90-day organic
distribution baseline, see [`DISTRIBUTION.md`](DISTRIBUTION.md).

---

## Prerequisites

- **Node.js 24 LTS** (pinned in `.nvmrc` and `engines.node: ">=24"`).
- **npm** (ships with Node).
- A real desktop OS (Windows, macOS, or Linux) for **Electron** development. The web/PWA build runs anywhere.

---

## Run the web version

```bash
npm install
npm run dev:web
```

- Vite serves the renderer at `http://localhost:5000`.
- Hot-reload works.
- Use this for quick iteration on UI / hooks.

---

## Web demo (GitHub Pages)

The web/PWA build is published to GitHub Pages so anyone can try muraldesk in
the browser before installing: **https://wpgglabs.github.io/muraldesk/**

- **Automatic:** the `Deploy web demo to GitHub Pages` workflow
  (`.github/workflows/pages.yml`) rebuilds and redeploys on every push to `main`.
  Nothing to run by hand.
- **Sub-path base:** because a project page is served from `/muraldesk/`, the
  Pages build sets `PAGES_BASE=/muraldesk/` so Vite emits an absolute base. The
  service worker (`public/sw.js`) and manifest derive their paths from that base,
  so they work at both a domain root and the project sub-path. Every other build
  (Electron, local web) keeps the relative `./` base — don't hardcode `/muraldesk/`
  anywhere outside the Pages workflow.
- **Recovery after visibility changes:** if the repository is ever switched from
  public to private on a free GitHub plan, GitHub disables the Pages site
  configuration (`GET /repos/<owner>/<repo>/pages` returns 404). Returning the
  repository to public does **not** automatically re-enable Pages — re-select
  **GitHub Actions** under **Settings → Pages → Source**, then re-run
  `Deploy web demo to GitHub Pages` (`workflow_dispatch`).
- **Known CI annotation:** `actions/upload-pages-artifact@v3` currently pulls
  in `actions/upload-artifact@v4`, which targets Node 20 and runs on Node 24
  with a deprecation annotation. Revisit when upstream ships a Node 24 release.
- **Scope:** the demo is the full board experience minus the Electron-only
  overlay / tray / Desktop Mode (those are gated on `isElectron`). Boards live in
  the visitor's own browser storage.

---

## Run the desktop version

```bash
npm install
npm run dev:desktop
```

- Spins up a dedicated Vite instance on `http://localhost:5173` and launches Electron pointed at it.
- Renderer hot-reloads. Main-process changes (`electron/main.cjs`, `electron/preload.cjs`) need a manual restart.
- Use this for testing the transparent overlay, click-through, Desktop Mode, tray, and IPC.

---

## Build the desktop app

```bash
npm run build:desktop         # builds for the current OS
```

`electron-builder` only targets the OS it runs on, so each platform is built on
its own machine (the release workflow does this via a windows/macOS/Linux
matrix). Explicit per-platform scripts:

| OS      | Command               | Output in `release/`                                                |
| ------- | --------------------- | ------------------------------------------------------------------- |
| Windows | `build:desktop:win`   | `muraldesk-Setup-<version>.exe` · `.blockmap` · `latest.yml`        |
| macOS   | `build:desktop:mac`   | `muraldesk-<version>-universal.dmg` · `.zip` · `latest-mac.yml`     |
| Linux   | `build:desktop:linux` | `muraldesk-<version>-x86_64.AppImage` · `.deb` · `latest-linux.yml` |

The `.blockmap` + `latest*.yml` files are the electron-updater feed and **must**
be uploaded to the release for auto-update to resolve (the workflow does this).

For a folder build with no installer (faster smoke test):

```bash
npm run build:desktop:dir
```

### Signing / notarization (not configured)

All targets ship **unsigned**: Windows → SmartScreen, macOS → Gatekeeper
(right-click → Open), Linux AppImage → no prompt. macOS **auto-update requires
signing**, so unsigned macOS users update by downloading the new `.dmg`. Windows
and Linux (AppImage) auto-update downloads over HTTPS from GitHub Releases, but
**does not provide cryptographic publisher authentication** while unsigned.

---

## Test the installer

1. Copy `release/muraldesk-Setup-<version>.exe` to a clean Windows machine (or a fresh user profile).
2. Double-click to install. Accept SmartScreen (see below).
3. Launch from the Start menu — confirm the branded icon shows up.
4. Smoke-test the regression checklist: Sample → Tidy → drag → smart embed → Desktop Mode → click-through → Backup → relaunch.
5. Uninstall via _Settings → Apps_ and confirm the uninstaller cleans up cleanly.

---

## SmartScreen warning

The installer is **unsigned**. First-time users will see:

> **Windows protected your PC**
> Microsoft Defender SmartScreen prevented an unrecognized app from starting.

To proceed, the user clicks **More info → Run anyway**.

This is expected for unsigned binaries. To remove the warning, muraldesk would need an EV code-signing certificate (paid). That's currently out of scope.

Document this clearly in any release notes — users should know what to expect.

---

## Microsoft Store (MSIX/APPX)

muraldesk can be distributed through the Microsoft Store as an MSIX/APPX
package. This is independent of the GitHub `.exe` release flow — the Store
build is produced on demand and never runs from CI.

### One-time setup (Partner Center)

1. Register a Windows developer account at
   <https://partner.microsoft.com/dashboard> (one-time fee).
2. Reserve the app name, then open **Product identity** and copy the three
   values: **Package/Identity/Name**, **Publisher** (`CN=…` GUID form), and
   **Publisher display name**.
3. Fill them into `build.appx` in `package.json`:
   - `identityName` ← Package/Identity/Name (e.g. `12345wpggLabs.muraldesk`)
   - `publisher` ← Publisher (`CN=…`)
   - `publisherDisplayName` ← Publisher display name

   > The placeholders (`muraldesk` / `CN=wpggLabs`) only work for local
   > self-signed sideload testing. The Store rejects a package whose identity
   > does not match Partner Center exactly.

### Build

Requires the **Windows 10/11 SDK** (electron-builder invokes its
`makeappx.exe`).

Store tile assets are **not** generated at build time. electron-builder reads
them from `build/appx/`, and silently substitutes its own `SampleAppx.*.png`
placeholder for any tile missing from that directory — which is how 1.2.0
shipped a default image and was rejected under Store policy 10.1.1.11. The
tiles are committed, so a normal build just works; regenerate them whenever
`build/icon.png` changes:

```sh
npm run assets:appx           # build/icon.png → build/appx/*.png
npm run build:desktop:store   # → release/muraldesk-<version>-x64.appx
```

After building, confirm the package carries real artwork rather than the
placeholder — unzip the `.appx` and check `assets/` contains all seven tiles.

Upload the `.appx` **unsigned** — Microsoft re-signs it at ingestion, so no
code-signing certificate is needed (unlike the `.exe`, which hits SmartScreen).

### Submit

Partner Center → your app → **Packages** (upload the `.appx`) → complete the
Store listing, screenshots, age rating, and **privacy policy URL** (required;
use the hosted [`PRIVACY.md`](../PRIVACY.md) link) → **Submit for
certification**.

### Notes

- **Auto-update is disabled in Store builds.** `checkForUpdates()` early-returns
  when `process.windowsStore === true` (see `electron/main.cjs`); the Store
  handles updates itself.
- **Sandbox behavior.** MSIX runs in an AppContainer. Because muraldesk is an
  always-on-top / behind-windows overlay, install and smoke-test the `.appx`
  locally to confirm window layering still works before investing in the
  listing.

---

## Folder cards (hide-in-place)

The desktop app can pin real folders to the mural by hiding their desktop
icons (OS hidden attribute — folders never move). Operational notes:

- Every hidden folder is recorded in `%APPDATA%\muraldesk\hidden-folders.txt`
  (UTF-16LE with BOM, one absolute path per line).
- The NSIS uninstaller (`build/installer.nsh`, `customUnInstall`) skips any
  leading BOM and reads entries with `FileReadUTF16LE` (never `FileRead`,
  which truncates UTF-16LE at `0x00` bytes), so uninstalling restores both
  ASCII and non-ASCII folder names reliably.
- In-app recovery: tray → _Restore N hidden folders_. No-app recovery:
  Explorer → View → Hidden items → un-hide manually.
- **Pin without hiding:** the Pin dialog's "Hide its desktop icon" checkbox is
  optional. Unchecked → the folder card carries `hidden: false` and eject/clear/
  import never touch the filesystem. Only un-hide items where `hidden !== false`.
- Smoke test before a release: pin a folder (icon disappears), relaunch (card
  persists, folder stays hidden), eject (icon returns — instant), pin again and
  uninstall (icon returns via the uninstaller); also pin one with hiding
  unchecked and confirm the desktop icon stays and eject leaves it untouched.

---

## Single instance & app identity

- `requestSingleInstanceLock` + `second-instance` means a second launch surfaces
  the existing window (un-hiding from tray) instead of starting a duplicate
  process. Smoke test: close to tray, then relaunch the shortcut — the same
  window returns; no second entry in Task Manager.
- `executableName`, `productName`, and `appId` are **stable and must not change** —
  the one past rename (MuralDesk → muraldesk) fragmented installs, so users who
  had the original build must uninstall it once and reinstall.

---

## Auto-update

Installed desktop builds keep themselves up to date via `electron-updater`
against the GitHub Releases feed (`build.publish` in `package.json`):

- On launch, the app checks `latest.yml` (Windows) or `latest-linux.yml`
  (Linux AppImage) on the newest GitHub Release, downloads a newer installer in
  the background, and installs it on quit. (`latest-mac.yml` and `.zip.blockmap`
  are also uploaded so macOS auto-update is ready if code signing is added.)
- While installers are unsigned, updates rely on HTTPS transport and SHA-512
  integrity from GitHub Releases and **do not provide cryptographic publisher
  authentication**.
- This is the **only** network request muraldesk initiates on its own. Users
  can turn it off from the tray: _Startup → Check for updates_ (persisted in
  `startup-settings.json`).
- Dev builds never check (no packaged feed); failures of any kind are logged
  and ignored — the app never blocks on the updater.
- For updates to resolve, every release **must** include the installer,
  matching `.blockmap` (where applicable), and `latest*.yml`. The release
  workflow uploads all ten assets automatically.

---

## Release checklist

Before publishing a release:

- [ ] `npm run build:web` passes with no errors and no new warnings.
- [ ] `npm run build:desktop` completes cleanly on Windows.
- [ ] Smoke-test on a clean Windows install (or a fresh user profile).
- [ ] Regression checklist passes:
  - [ ] Cold load → empty state shows.
  - [ ] **✨ Sample** → mural appears.
  - [ ] **▦ Tidy** → cards shelf-pack.
  - [ ] Drag, resize, opacity, lock, duplicate, delete all work.
  - [ ] Smart embed paste → correct card type per provider.
  - [ ] Unsafe URL (`javascript:alert(1)`) → silently rejected.
  - [ ] Backup → Clear → Import → board restored bit-identical.
  - [ ] Close window → hides to tray. Tray _Show_ → window returns.
  - [ ] `Ctrl/Cmd + Shift + D` → Desktop Mode covers current display; toolbar tucks to top reveal-zone; toggle off restores prior bounds.
  - [ ] Display toggle **All** → overlay spans every monitor.
- [ ] README screenshot links resolve (no 404s in the rendered README on GitHub).
- [ ] Version bumped in `package.json` if this is a tagged release.
- [ ] `release/muraldesk-Setup-X.Y.Z.exe` filename matches the `package.json` version.
- [ ] If `build/icon.png` changed, `npm run assets:appx` was re-run and
      `build/appx/` committed.
- [ ] Store build only: unzip the `.appx` and confirm `assets/` holds all seven
      tiles and none is a `SampleAppx` placeholder (see
      [Microsoft Store](#microsoft-store-msixappx)).

---

## GitHub release steps (automated)

Releases are cut from version tags — the `Release` workflow
(`.github/workflows/release.yml`) does the rest:

```bash
npm version patch          # or minor / major — bumps package.json + creates the vX.Y.Z tag
git push --follow-tags     # pushes the commit and the tag
```

Pushing a `v*.*.*` tag triggers a **three-OS matrix** (windows-latest,
macos-latest, ubuntu-latest). Each runner builds its own installers and uploads
them — plus the matching update feed — to the same GitHub Release with generated
notes. Nothing is uploaded by hand. `fail-fast: false`, so one platform failing
doesn't abort the others.

After the workflow goes green, sanity-check the release page:

- [ ] Windows assets: `.exe`, `.exe.blockmap`, `latest.yml`.
- [ ] macOS assets: `universal` `.dmg`, `.zip`, `.zip.blockmap`, `latest-mac.yml`.
- [ ] Linux assets: `.AppImage`, `.deb`, `latest-linux.yml`.
- [ ] The release is published (not a draft) and the tag matches `package.json`.
- [ ] Add a note about the unsigned-app prompts (SmartScreen / Gatekeeper) and
      Electron 45's macOS 13+ floor if the generated notes don't already carry one.

## Maintenance and runtime support schedule

- **Current baseline (`v1.2.3`, published 2026-12-28 UTC):** Electron `45.8.2`
  (Chromium `156`, Node `24`) and Node.js `24` LTS.
- **Upcoming deadlines:**
  - Electron `45` tentative EOL: **April 27, 2027** (`electronjs.org`).
  - Node.js `24` LTS EOL: **April 30, 2028** (`nodejs.org`).
- **Verification scope for `v1.2.3`:** Windows local build, Electron smoke /
  preload / IPC checks, and isolated NSIS macro folder-restore were verified
  locally; clean-VM NSIS install/upgrade/downgrade, MSIX AppContainer runtime,
  live `v1.2.2 → v1.2.3` auto-update, and macOS/Linux OS runtime remain
  unverified.
- **Security maintenance procedure:** Review GitHub Dependabot alerts and
  monthly `.github/dependabot.yml` PRs, run `npm audit`, upgrade within current
  major lines where safe (never `npm audit fix --force`), verify lint/tests/
  builds and NSIS restore, and cut a patch release only for security or
  critical defect fixes.

---

## Troubleshooting

**`electron-builder` fails with a `cacache` / `tar` advisory.**
These advisories are in build-time dev dependencies and don't ship to users. They don't affect the produced installer. Don't bump electron-builder during a release — the major-version jump is breaking and will need its own validation pass.

**Electron window is opaque instead of transparent.**
Make sure no GPU compositing override is in place. On Linux, transparency requires a compositing window manager (e.g. mutter, kwin with effects on, picom for X11).

**Click-through doesn't work over a specific app.**
Some apps capture mouse events at the OS level (full-screen games, certain remote desktop clients). Click-through respects the OS — it can't override an app that's grabbing the cursor.

**Tray icon doesn't appear.**
On some Linux distros without a status-area implementation, the tray simply isn't created (we detect this and fall back to default close-quits-app behavior). On Windows, check the overflow chevron in the system tray — Windows often hides new tray icons by default.

**Sample board has missing thumbnails.**
That's a network issue (the sample uses real `http(s)` URLs). The cards still render, the embed providers handle their own thumbnails. Try again on a stable connection.
