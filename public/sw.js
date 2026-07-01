// MuralDesk service worker — basic app-shell cache for installability
// and offline reload. Bumps cache name on every release.
const CACHE_PREFIX = 'muraldesk-shell-'
// Bumped to v3 for deploy-path-agnostic shell paths (GitHub Pages sub-path).
// Old caches are wiped in the activate handler below.
const CACHE_NAME = `${CACHE_PREFIX}v3`

// Deploy base, derived from the service worker's own location, so the shell
// works both at a domain root ('/') and under a project sub-path
// ('/MuralDesk/') without any build-time substitution.
const BASE = new URL('./', self.location.href).pathname
const SHELL_INDEX = `${BASE}index.html`

const APP_SHELL = [
  BASE,
  SHELL_INDEX,
  `${BASE}manifest.webmanifest`,
  `${BASE}icon.svg`,
  `${BASE}icon-maskable.svg`,
  `${BASE}icon-192.png`,
  `${BASE}icon-512.png`,
  `${BASE}icon-maskable-512.png`,
  `${BASE}apple-touch-icon.png`,
  `${BASE}favicon.ico`,
]

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
      .catch(() => {})
  )
})

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME)
            .map((k) => caches.delete(k))
        )
      )
      .then(() => self.clients.claim())
  )
})

self.addEventListener('message', (event) => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting()
})

function isCacheableAsset(url) {
  const p = url.pathname
  return (
    p.endsWith('.js') ||
    p.endsWith('.mjs') ||
    p.endsWith('.css') ||
    p.endsWith('.svg') ||
    p.endsWith('.png') ||
    p.endsWith('.jpg') ||
    p.endsWith('.jpeg') ||
    p.endsWith('.webp') ||
    p.endsWith('.ico') ||
    p.endsWith('.woff') ||
    p.endsWith('.woff2') ||
    p.endsWith('.webmanifest')
  )
}

self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET') return

  let url
  try {
    url = new URL(req.url)
  } catch {
    return
  }

  // Only handle http(s) — skip blob:, data:, chrome-extension:, etc. so
  // the app's IndexedDB-backed object URLs are never touched.
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return

  // Same-origin only; cross-origin requests pass through.
  if (url.origin !== self.location.origin) return

  // Never intercept Vite dev endpoints.
  if (
    url.pathname.startsWith('/@vite') ||
    url.pathname.startsWith('/@react-refresh') ||
    url.pathname.startsWith('/@id') ||
    url.pathname.startsWith('/@fs') ||
    url.pathname.startsWith('/node_modules/') ||
    url.searchParams.has('hmr')
  ) {
    return
  }

  // Navigation requests: network-first, fall back to cached shell when offline.
  // Only cache the response as the offline shell when it is actually a
  // successful HTML document — otherwise a 404/error page from the host could
  // poison the offline fallback for every future navigation.
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const ct = res.headers.get('content-type') || ''
          if (res.ok && ct.includes('text/html')) {
            const copy = res.clone()
            caches
              .open(CACHE_NAME)
              .then((c) => c.put(SHELL_INDEX, copy))
              .catch(() => {})
          }
          return res
        })
        .catch(() => caches.match(SHELL_INDEX).then((m) => m || caches.match(BASE)))
    )
    return
  }

  // Static assets: cache-first, then revalidate in background.
  if (isCacheableAsset(url)) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const fetchPromise = fetch(req)
          .then((res) => {
            if (res && res.ok) {
              const copy = res.clone()
              caches.open(CACHE_NAME).then((c) => c.put(req, copy)).catch(() => {})
            }
            return res
          })
          .catch(() => cached)
        return cached || fetchPromise
      })
    )
  }
})
