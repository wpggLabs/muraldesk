const createId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

const SAMPLE_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 280" preserveAspectRatio="xMidYMid slice">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#6c63ff"/>
      <stop offset="55%" stop-color="#ff6cb6"/>
      <stop offset="100%" stop-color="#3ecf8e"/>
    </linearGradient>
  </defs>
  <rect width="400" height="280" fill="url(#g)"/>
  <circle cx="100" cy="90" r="60" fill="rgba(255,255,255,0.16)"/>
  <circle cx="300" cy="200" r="90" fill="rgba(0,0,0,0.18)"/>
  <circle cx="220" cy="150" r="36" fill="rgba(255,255,255,0.22)"/>
  <circle cx="180" cy="170" r="22" fill="rgba(0,0,0,0.14)"/>
</svg>`.trim()

const SAMPLE_IMAGE_SRC = 'data:image/svg+xml;utf8,' + encodeURIComponent(SAMPLE_SVG)

// Build a starter set of pinned items.
//
// Two flavors:
//   - default ("rich"): four items including two onboarding Note
//     cards (Welcome + Tips) and an image + link card. Used by the
//     web/PWA empty-state hero and by normal-window Electron mode.
//     `offsetX` / `offsetY` shift the whole set if a caller wants to
//     spawn relative to a custom origin.
//   - minimal: three clean mural objects centered on the current
//     viewport (one image, one link, one small sticky note — no
//     instructional panels). Used in Electron Desktop Canvas Mode
//     so clicking Sample doesn't dump big onboarding cards onto
//     what is meant to feel like an ambient desktop mural layer.
//
// `minimal` is read from a single options object so callers don't
// have to thread positional args through.
export function buildSampleItems(opts = {}) {
  const { minimal = false, offsetX = 0, offsetY = 0 } = opts

  if (minimal) {
    // Center on the current viewport (which equals the display in
    // Desktop Mode) without overlapping cards or clipping off narrow
    // mobile screens. Fallback values keep this safe in SSR/tests.
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800
    const pad = 16
    const gap = 20

    if (vw < 640) {
      const cardW = Math.max(200, Math.min(320, vw - pad * 2))
      const x = Math.max(pad, Math.round((vw - cardW) / 2))
      const imgH = 168
      const linkH = 164
      const noteH = 104
      const topY = 128
      return [
        {
          id: createId(),
          type: 'image',
          src: SAMPLE_IMAGE_SRC,
          label: 'Sample image',
          x,
          y: topY,
          width: cardW,
          height: imgH,
          zIndex: 1,
        },
        {
          id: createId(),
          type: 'link',
          url: 'https://en.wikipedia.org/wiki/Mood_board',
          title: 'What is a mood board?',
          description: 'Visual collections that capture aesthetic and creative direction.',
          x,
          y: topY + imgH + gap,
          width: cardW,
          height: linkH,
          zIndex: 2,
        },
        {
          id: createId(),
          type: 'note',
          text: 'Sample note',
          x,
          y: topY + imgH + gap + linkH + gap,
          width: cardW,
          height: noteH,
          color: '#2a2a3a',
          zIndex: 3,
        },
      ]
    }

    const availW = Math.max(460, vw - pad * 2 - gap)
    const imgW = Math.min(280, Math.round(availW * 0.52))
    const linkW = Math.min(260, availW - imgW)
    const imgH = 200
    const linkH = 176
    const noteW = Math.min(220, vw - pad * 2)
    const noteH = 110
    const rowW = imgW + gap + linkW
    const totalH = imgH + gap + noteH
    const startX = Math.max(pad, Math.round((vw - rowW) / 2))
    const startY = Math.max(108, Math.round((vh - totalH) / 2))

    return [
      {
        id: createId(),
        type: 'image',
        src: SAMPLE_IMAGE_SRC,
        label: 'Sample image',
        x: startX,
        y: startY,
        width: imgW,
        height: imgH,
        zIndex: 1,
      },
      {
        id: createId(),
        type: 'link',
        url: 'https://en.wikipedia.org/wiki/Mood_board',
        title: 'What is a mood board?',
        description: 'Visual collections that capture aesthetic and creative direction.',
        x: startX + imgW + gap,
        y: startY + Math.round((imgH - linkH) / 2),
        width: linkW,
        height: linkH,
        zIndex: 2,
      },
      {
        id: createId(),
        type: 'note',
        text: 'Sample note',
        x: Math.max(pad, Math.round((vw - noteW) / 2)),
        y: startY + imgH + gap,
        width: noteW,
        height: noteH,
        color: '#2a2a3a',
        zIndex: 3,
      },
    ]
  }

  // ----- Hand-arranged 3×3 mural at 1280×720 ---------------------------
  //
  // Column x's: 30 / 440 / 850 (380-wide cards, ~30px gutters).
  // Row y's:    130 / 330 / 560 (clears the floating toolbar at the
  //             top, leaves a 10px breather at the bottom).
  //
  // The grid intentionally mixes one note + one compact embed + one
  // note across the top row so the eye lands on words first, then
  // discovers the rich media in rows 2 and 3. Spotify's compact
  // 100-px-tall track player is centered vertically in its 180-px
  // row so it doesn't look stranded.
  //
  // Every URL below is a stable, canonical public reference
  // (Wikimedia Commons sample · Google's Big Buck Bunny mirror ·
  // Vimeo's classic "The Mountain" demo · Forss "Flickermood" on
  // SoundCloud · Nirvana on Spotify · Chris Coyier on CodePen). The
  // YouTube id is hard-coded into the link URL so the same
  // classifyLink path the user would hit applies — no special-cased
  // sample data shape.
  //
  // Z-ordering: sequential integers 1..9 so cards always stay below
  // toolbar/dialog/toast layers (which start at 9000+).
  const COL = { a: 30, b: 440, c: 850 }
  const W = 380
  const ZB = 0
  const ox = offsetX
  const oy = offsetY

  return [
    // Row 1 — Welcome note (col A, h=180)
    {
      id: createId(),
      type: 'note',
      text: '👋 Welcome to muraldesk\n\nA visual desk for ambient inspiration.\nPin images, videos, links, and notes —\neverything stays on your machine.',
      x: COL.a + ox,
      y: 130 + oy,
      width: W,
      height: 180,
      color: '#2a2a3a',
      zIndex: ZB + 1,
    },
    // Row 1 — Spotify (col B, compact track player, vertically centered in the 180-row)
    {
      id: createId(),
      type: 'link',
      // Smells Like Teen Spirit — canonical, always-online demo track.
      url: 'https://open.spotify.com/track/5ghIJDpPoe3CfHMGu71E6T',
      title: 'Spotify track',
      x: COL.b + ox,
      y: 170 + oy,
      width: W,
      height: 100,
      zIndex: ZB + 2,
    },
    // Row 1 — Local-first reassurance note (col C, h=180)
    {
      id: createId(),
      type: 'note',
      text: '🔒 Local-first\n\n· No account\n· No cloud\n· No tracking\n\nYour board lives on this machine.',
      x: COL.c + ox,
      y: 130 + oy,
      width: W,
      height: 180,
      color: '#1a2a25',
      zIndex: ZB + 3,
    },

    // Row 2 — YouTube (col A, h=210)
    {
      id: createId(),
      type: 'link',
      // "Big Buck Bunny" official YouTube upload — public, always-online.
      url: 'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
      title: 'YouTube embed',
      x: COL.a + ox,
      y: 330 + oy,
      width: W,
      height: 210,
      zIndex: ZB + 4,
    },
    // Row 2 — Vimeo (col B, h=210)
    {
      id: createId(),
      type: 'link',
      // "The Mountain" by TSO Photography — Vimeo's classic public demo.
      url: 'https://vimeo.com/22439234',
      title: 'Vimeo embed',
      x: COL.b + ox,
      y: 330 + oy,
      width: W,
      height: 210,
      zIndex: ZB + 5,
    },
    // Row 2 — Direct image URL link card (col C, h=210)
    {
      id: createId(),
      type: 'link',
      // Wikimedia Commons — Hubble's "Pillars of Creation" thumbnail.
      // Direct .jpg URL → LinkCard renders inline <img>.
      url: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/68/Pillars_2014_HST_WFC3-UVIS_full-res_denoised.jpg/640px-Pillars_2014_HST_WFC3-UVIS_full-res_denoised.jpg',
      title: 'Direct image link',
      x: COL.c + ox,
      y: 330 + oy,
      width: W,
      height: 210,
      zIndex: ZB + 6,
    },

    // Row 3 — SoundCloud (col A, h=150)
    {
      id: createId(),
      type: 'link',
      // Forss — "Flickermood": canonical creative-commons SC track.
      url: 'https://soundcloud.com/forss/flickermood',
      title: 'SoundCloud embed',
      x: COL.a + ox,
      y: 560 + oy,
      width: W,
      height: 150,
      zIndex: ZB + 7,
    },
    // Row 3 — Direct video URL link card (col B, h=150)
    {
      id: createId(),
      type: 'link',
      // Google's public Big Buck Bunny mirror — stable .mp4 URL, no auth.
      url: 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4',
      title: 'Direct video link',
      x: COL.b + ox,
      y: 560 + oy,
      width: W,
      height: 150,
      zIndex: ZB + 8,
    },
    // Row 3 — CodePen (col C, h=150)
    {
      id: createId(),
      type: 'link',
      // Chris Coyier (CodePen co-founder) — small, stable demo pen.
      url: 'https://codepen.io/chriscoyier/pen/RwKwoyZ',
      title: 'CodePen embed',
      x: COL.c + ox,
      y: 560 + oy,
      width: W,
      height: 150,
      zIndex: ZB + 9,
    },
  ]
}
