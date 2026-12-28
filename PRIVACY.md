# muraldesk — Privacy Policy

_Last updated: 27 December 2026_

muraldesk is a local-first desktop application. It does not collect,
transmit, sell, or share any personal data.

## What we store

- All content you create (images, videos, links, notes, board layout, and
  settings) is stored only on your own device, in your local browser storage
  (`localStorage` + IndexedDB) or desktop user application-data folder. It
  never leaves your computer unless you export a backup.

## Network activity

### Local application behavior

- muraldesk itself makes no network requests as part of normal use. Web link
  cards render a local monogram badge instead of querying external favicon
  services, and the UI uses the native system font stack (no font CDN).
- The only optional self-initiated network request in the desktop app is an
  automatic update check against GitHub Releases (when enabled in the tray).
  In Microsoft Store builds, updates are handled by the Microsoft Store itself.
  No personal data is sent during update checks.

### Third-party requests initiated by user content

- When you add a remote image URL, remote video URL, or smart embed
  (YouTube, Vimeo, SoundCloud, Spotify, or CodePen), your browser or Electron
  window contacts that third-party host directly to load the media or player,
  subject to that provider's privacy policy and cookies/storage rules. Embeds
  use `referrerPolicy="strict-origin-when-cross-origin"` and `sandbox`.
- On the web demo (`https://wpgglabs.github.io/muraldesk/`), the static app
  bundle itself is served by GitHub Pages. No analytics, tracking, or account
  data is collected by muraldesk.

## Analytics and tracking

- muraldesk contains no telemetry, analytics, advertising, or tracking of any
  kind.

## Third parties

- We do not use third-party data processors. Any external content you choose
  to embed or load (e.g. a YouTube, Vimeo, SoundCloud, Spotify, CodePen link,
  or remote media URL you add yourself) is loaded directly from the source you
  specify, under that source's own policy.

## Children

- muraldesk does not knowingly collect data from anyone, including children.

## Contact

- For privacy questions: wpgglabs@gmail.com
