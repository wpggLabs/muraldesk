# muraldesk — Roadmap

muraldesk is currently in **maintenance-only mode**: priority goes to security
patches, runtime currency (Electron & Node LTS), data safety, and critical bug
fixes. New feature work is paused unless clear user demand warrants it.

Items below are grouped by historical intent, not active sprint commitments.
Anything not listed here is explicitly out of scope.

---

## Completed in `v1.2.3`

- Drag-and-drop image/video ingestion on web and desktop.
- Removed commercial Vástago Grotesk font binaries and switched to the native system UI font stack (historical releases `v1.0.0`–`v1.2.2` preserved).
- Upgraded Electron `43` → `45.8.2` and standardized CI/development on Node `24` LTS.
- Hardened Electron CSP/IPC/sandbox, NSIS UTF-16LE folder restore, local monogram link cards, bottom-center toasts, open card spawn placement, and non-destructive responsive clamping.

---

## Near-term (paused — maintenance-only)

- **Per-monitor overlay windows / independent boards per monitor.**
  Today: one muraldesk window. Drag it to a monitor and it covers that monitor; the **All** display mode spans every monitor as one big canvas.
  Goal: run a _separate_ muraldesk board on each monitor (e.g. references on monitor 1, todo on monitor 2) with independent state and persistence per display.

- **Snap guides + richer layout tools.**
  Smart alignment guides while dragging (already partial), distribute / equalize spacing, group selection.

- **Startup options + tray polish.**
  Launch-on-startup with explicit _start in tray_ and _start in Desktop Mode_ flags; richer tray menu (recent boards, quick toggles).

---

## Mid-term (logical extensions)

- **Board organization.** Groups, tags, search, multiple named boards within one app instance.

- **More embed providers.** Whatever passes the safety contract (strict host allow-list + ID/slug regex). Candidates: Bandcamp, Twitch clips, Loom, Figma, Miro embeds.

- **Template boards.** A small library of starting points (mood board, sprint wall, watch-later, research scratchpad).

- **Packaging polish.** Windows (NSIS), macOS (universal DMG/zip), and Linux (AppImage/deb) builds ship via the release matrix; Flatpak / Homebrew / Winget manifests and code signing remain future options.

- **Runtime lifecycle maintenance.** Next planned checkpoint: upgrade off Electron `45` before its tentative EOL (**April 27, 2027**, `electronjs.org`); Node `24` LTS reaches EOL **April 30, 2028** (`nodejs.org`).

---

## Exploratory (research, not commitments)

- **Wallpaper-layer experiments — Windows-first.**
  Investigate drawing the mural _under_ desktop icons rather than as a transparent overlay on top, à la Wallpaper Engine. This is a real OS-shell-integration project, not a small change. Listed as exploratory, not promised.

- **Stylus / pen-friendly note input** for tablet PCs.

---

## Way out (only if the right reason appears)

- **Optional sync / sharing.**
  Strictly opt-in; the app stays local-first by default. Likely shape: encrypted blob to a user-supplied storage backend (S3-compatible, WebDAV, etc.), not a muraldesk-hosted cloud. No accounts.

- **Mobile companion** for capture-and-add (drop a photo from your phone onto the desktop board). Only if there's a clean way to do it without a backend.

---

## Explicitly **not** on the roadmap

These are intentional non-goals — saying no preserves the product:

- ❌ User accounts / login.
- ❌ muraldesk-hosted cloud storage.
- ❌ Telemetry, analytics, or any phone-home behavior.
- ❌ A backend service the desktop client depends on.
- ❌ Social features (likes, follows, public boards).
- ❌ A plugin marketplace.
- ❌ Generative AI inside the app.
- ❌ Becoming a generic notes app, browser bookmark manager, or screenshot tool.

---

## How to suggest something

Open an issue with the use case first, the proposed change second. The bar is high: does it make muraldesk _more_ of a quiet local-first mural layer, or does it pull it toward being a generic productivity app? The former gets considered; the latter doesn't.
