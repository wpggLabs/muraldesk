# muraldesk — Distribution Inventory & Submission Kit

Single reference for confirmed distribution channels, eligibility decisions,
reusable submission copy, and the **90-day organic distribution baseline**
(December 28, 2026 → March 31, 2027).

**Canonical package source:**
[GitHub Releases](https://github.com/wpggLabs/muraldesk/releases/latest) ·
**Live web/PWA demo:** https://wpgglabs.github.io/muraldesk/ ·
**Project status:** `PUBLIC, ACTIVE, MAINTENANCE-ONLY` (`v1.2.3`).

---

## Distribution inventory

Last verified: **2026-12-28 (UTC)**.

| Platform                       | Listing / Target URL                                                         | Version                                                | Status                                                                                                                                       | Update Method                                                         | Maintenance Burden               | Metrics (verified)                                                       |
| ------------------------------ | ---------------------------------------------------------------------------- | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------- | ------------------------------------------------------------------------ |
| **GitHub Releases**            | https://github.com/wpggLabs/muraldesk/releases/latest                        | `v1.2.3` (`10` assets)                                 | **Verified Current**                                                                                                                         | Automated tag matrix (`release.yml`)                                  | Low                              | `3` installer downloads + `11` updater/zip/blockmap requests on `v1.2.3` |
| **GitHub Pages (Web/PWA)**     | https://wpgglabs.github.io/muraldesk/                                        | `main` (`muraldesk-shell-v5`)                          | **Verified Current**                                                                                                                         | Automated push deploy (`pages.yml`)                                   | Low                              | Not exposed                                                              |
| **Updater Feeds**              | `.../releases/download/v1.2.3/latest{,-mac,-linux}.yml`                      | `1.2.3`                                                | **Verified Current** _(feed published; installed upgrade unverified)_                                                                        | `electron-updater` (Win & Linux AppImage)                             | Low                              | `latest.yml`: `4`, `latest-linux.yml`: `4`, `latest-mac.yml`: `2`        |
| **Microsoft Store**            | https://apps.microsoft.com/detail/9p55wq7mgcw6                               | `v1.2.3.0` submitted (`v1.2.2.0` live until certified) | **In Certification** _(Submission 2 `1152921505702859493`, submitted `2026-12-28 UTC`; local `.appx` retained until certified)_              | Manual Partner Center upload (`windowsStore` disables auto-update)    | Low–Medium                       | `0` reviews; download count private                                      |
| **WinGet (`msstore`)**         | `winget install 9P55WQ7MGCW6`                                                | Mirrors Store (`v1.2.2.0` until certified)             | **Pending Store Certification** _(auto-updates with Store)_                                                                                  | Automatic once Store certifies `v1.2.3`                               | None                             | Not exposed                                                              |
| **itch.io**                    | https://wpgglabs.itch.io/muraldesk                                           | `v1.2.3` (external GitHub Releases link)               | **Verified Current** _(updated `2026-12-28 UTC`; `0.1.0` binary & `Vastago`/`Favicon` copy removed; `$0` min / `$2` suggested, `Published`)_ | External canonical link (`releases/latest`) — zero per-release upload | Very low                         | `35` views · `4` downloads (historical `0.1.0`) · `0` followers          |
| **Replit 10 Yr Buildathon**    | https://buildathons.replit.app/projects/c2af176d-ff7b-474a-9af5-09cb5e048d99 | Event archive (`May 3, 2026`; links to GitHub)         | **Verified Current** _(archival link-only)_                                                                                                  | None (no hosted binary)                                               | None                             | Not exposed                                                              |
| **WinGet (community)**         | `microsoft/winget-pkgs` (`wpggLabs.muraldesk`)                               | Local draft retained only (`release/winget-draft/`)    | **Deferred indefinitely** _(retaining `msstore` `9P55WQ7MGCW6` route)_                                                                       | —                                                                     | —                                | N/A                                                                      |
| **AlternativeTo**              | https://alternativeto.net/                                                   | —                                                      | **Deferred indefinitely** _(no login/account)_                                                                                               | —                                                                     | —                                | N/A                                                                      |
| **Product Hunt**               | https://www.producthunt.com/                                                 | —                                                      | **Deferred indefinitely** _(no login/account)_                                                                                               | —                                                                     | —                                | N/A                                                                      |
| **Softpedia**                  | https://win.softpedia.com/contact_submit.shtml                               | —                                                      | **Deferred indefinitely** _(Cloudflare bot check blocked automation)_                                                                        | —                                                                     | —                                | N/A                                                                      |
| **Homebrew (`homebrew-cask`)** | —                                                                            | —                                                      | **Deferred indefinitely / Policy-blocked** — unsigned/unnotarized casks disabled Sept 1, 2026                                                | —                                                                     | Blocked (`$99/yr` Apple signing) | N/A                                                                      |
| **Scoop (`Extras`)**           | —                                                                            | —                                                      | **Deferred indefinitely** — notability/star threshold (`0` stars)                                                                            | —                                                                     | —                                | N/A                                                                      |
| **MajorGeeks**                 | —                                                                            | —                                                      | **Deferred indefinitely** — no public form; ~95% rejection rate                                                                              | —                                                                     | —                                | N/A                                                                      |
| **Chocolatey Community**       | —                                                                            | —                                                      | **Deferred indefinitely** — `.nupkg` + PowerShell moderation upkeep                                                                          | —                                                                     | —                                | N/A                                                                      |
| **Flathub / Snapcraft / AUR**  | —                                                                            | —                                                      | **Deferred indefinitely** — Linux runtime unverified; extra manifest/sandbox maintenance                                                     | —                                                                     | —                                | N/A                                                                      |
| **SourceForge / Uptodown**     | —                                                                            | —                                                      | **Deferred indefinitely** — redundant binary mirroring away from GitHub Releases                                                             | —                                                                     | —                                | N/A                                                                      |

_(An unrelated Android app for mural painters uses the name "MuralDesk" on Google Play and is excluded. Historical GitHub releases `v1.0.0`–`v1.2.2` and draft `v0.1.0-buildathon` still retain removed commercial font binaries and are preserved unchanged.)_

---

## 90-day organic distribution baseline (Dec 28, 2026 → Mar 31, 2027)

Measured **2026-12-28 (UTC)** via GitHub Releases API (no telemetry added).
Installer downloads and updater metadata requests are tracked **separately** so
auto-update polling never inflates acquisition counts.

| Release                     | Published (UTC)             |                               Installer downloads |                                        Updater metadata / blockmap / zip-feed requests | Notes                    |
| --------------------------- | --------------------------- | ------------------------------------------------: | -------------------------------------------------------------------------------------: | ------------------------ |
| `v1.2.3`                    | `2026-12-28`                | `3` (`exe`: 1, `AppImage`: 1, `deb`: 1, `dmg`: 0) | `11` (`latest.yml`: 4, `latest-linux.yml`: 4, `latest-mac.yml`: 2, `.exe.blockmap`: 1) | Current baseline (day 0) |
| `v1.0.0`–`v1.2.2`           | `2026-07-01` – `2026-07-10` |                        `42` (`v1.2.2` `.exe`: 19) |                                                       `50` (`v1.2.2` `latest.yml`: 22) | Pre-baseline historical  |
| `v0.1.0-buildathon` (draft) | `2026-05-03`                |                 `4` (`MuralDesk-Setup-0.1.0.exe`) |                                                                                    `0` | Unpublished draft        |

**Repository baseline:** `0` stars · `0` forks · `0` Store reviews.
Re-measure on **March 31, 2027** (same API split; no new tooling).

---

## Reusable submission kit (`v1.2.3`)

- **Name:** `muraldesk` (by `wpggLabs`)
- **Tagline (≤60 chars):** `Private, local-first visual mural overlay for your desktop` (`58` chars)
- **Short description:**
  > A free, open-source, local-first visual desktop workspace. Pin images, videos, notes, smart embeds, and real folders onto a transparent overlay with click-through empty space — or run it offline as a PWA. No account, no cloud, no telemetry.
- **Detailed description:**
  > muraldesk is a quiet desktop mural layer that floats over your real workspace. Drop images, looping videos, editable notes, links/smart embeds (YouTube, Vimeo, SoundCloud, Spotify, CodePen), and pinned project folders onto a single wall. Cards stay interactive (drag, resize, lock, opacity, focus mode, snap grid, tidy shelf-pack, undo/redo) while empty regions click straight through to the apps underneath.
  >
  > Local-first by design: layout is stored in `localStorage` and uploaded media in IndexedDB, with one-click portable `.muraldesk.json` backups and automatic link sanitization (`http(s)` only; local monogram link badges instead of external favicon APIs). Uses the native system UI font stack with zero external font CDNs.
  >
  > **Privacy note:** muraldesk itself collects zero telemetry and requires no account. Remote image/video URLs or smart embeds you explicitly add load directly from those third-party providers.
- **Supported platforms & requirements:**
  - **Windows:** Windows 10/11 (`x64`) — NSIS installer (`.exe`) or Microsoft Store MSIX (`.appx`, Windows 10 `14316.0+`).
  - **macOS:** macOS 13 (Ventura) or newer (`universal` Intel + Apple Silicon `.dmg`). _CI-packaged; OS runtime not yet verified._
  - **Linux:** 64-bit (`x86_64`) `.AppImage` (needs FUSE on some distros) or `.deb`. _CI-packaged; OS runtime not yet verified._
  - **Web / PWA:** Any modern browser (offline app shell via service worker).
- **Unsigned installer warning (required for GitHub/itch.io/WinGet/directories):**
  > Direct downloads are unsigned (no paid code-signing certificate). Windows may show SmartScreen (**More info → Run anyway**), and macOS may show Gatekeeper (right-click → **Open**). Windows and Linux AppImage auto-updates verify HTTPS + SHA-512 checksums from GitHub Releases but do not provide cryptographic publisher authentication. Microsoft Store packages are re-signed by Microsoft at ingestion.
- **License / Privacy / Links:**
  - License: MIT — https://github.com/wpggLabs/muraldesk/blob/main/LICENSE
  - Privacy: https://github.com/wpggLabs/muraldesk/blob/main/PRIVACY.md
  - Website / Web app: https://wpgglabs.github.io/muraldesk/
  - Downloads: https://github.com/wpggLabs/muraldesk/releases/latest
  - Source / Support: https://github.com/wpggLabs/muraldesk
  - Microsoft Store: https://apps.microsoft.com/detail/9p55wq7mgcw6
- **Existing visual assets:**
  - Icon: `build/icon.png` (`512×512`) · `public/icon.svg`
  - Store tiles/branding: `build/store/logo-1080.png` (`1080×1080`), `boxart-2160.png` (`2160×2160`), `poster-1440x2160.png` (`1440×2160`), `muraldesk_6QnbwsqP4e.png` (`4098×2160`), `screenshot-1.png` (`3840×1879`)
  - Web/hero screenshots: `docs/assets/muraldesk-hero.png` (`2560×1282`), `docs/assets/muraldesk-web-dark.png` (`1024×640`), `docs/assets/muraldesk-web-light.png` (`1024×640`)
- **`v1.2.3` release notes (concise):**
  - Removed commercial font binaries; switched to the native system UI font stack.
  - Upgraded Electron `43` → `45.8.2` (requires macOS 13+ on Mac) and standardized on Node.js `24` LTS.
  - Hardened Electron CSP/IPC/sandbox, link validation, and Windows NSIS UTF-16LE hidden-folder restoration on uninstall.
  - Replaced external favicon requests with local monogram link cards.
  - Moved toasts to bottom-center, added open card spawn placement, and added non-destructive responsive viewport clamping.
