// Defensive normalizer for board items coming from an untrusted source
// (imported layout / backup files, or a corrupted localStorage blob).
//
// The board renderer assumes every item has a known `type` and finite,
// sane geometry. A hand-edited or malicious file could carry `x: NaN`,
// `width: 1e9`, a missing id, or an unknown `type` — any of which can
// place a card permanently off-screen or throw during render. This
// module clamps every item into a safe shape and drops the ones that
// can't be salvaged, so import can never white-screen the board.

const KNOWN_TYPES = new Set(['image', 'video', 'note', 'link', 'folder'])

// Generous but finite bounds. Coordinates can be negative (multi-monitor
// virtual desktops put displays at negative origins) but not absurd.
const MIN_COORD = -20000
const MAX_COORD = 20000
const MIN_SIZE = 40
const MAX_SIZE = 10000

function clampNumber(value, fallback, min, max) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  if (n < min) return min
  if (n > max) return max
  return n
}

// Normalize a single item, or return null if it's unusable (no id, or an
// unknown type we can't render safely).
export function normalizeItem(raw) {
  if (!raw || typeof raw !== 'object') return null
  if (!raw.type || !KNOWN_TYPES.has(raw.type)) return null
  if (typeof raw.id !== 'string' || raw.id.length === 0) return null

  return {
    ...raw,
    x: clampNumber(raw.x, 40, MIN_COORD, MAX_COORD),
    y: clampNumber(raw.y, 40, MIN_COORD, MAX_COORD),
    width: clampNumber(raw.width, 280, MIN_SIZE, MAX_SIZE),
    height: clampNumber(raw.height, 200, MIN_SIZE, MAX_SIZE),
  }
}

// Normalize an array of items, dropping any that can't be salvaged.
// Always returns an array (never throws).
export function normalizeItems(items) {
  if (!Array.isArray(items)) return []
  const out = []
  for (const it of items) {
    const norm = normalizeItem(it)
    if (norm) out.push(norm)
  }
  return out
}

// Map item z-indices onto small sequential integers (1..N) while preserving
// their relative stacking order. Legacy versions persisted `Date.now()` as
// `zIndex`, which exceeds CSS's 32-bit cap (2,147,483,647) and forced every
// card to paint on top of the toolbar, dialogs, and toast notifications.
export function normalizeZIndices(items) {
  if (!Array.isArray(items) || items.length === 0) return []
  const indexed = items.map((item, idx) => ({
    idx,
    z: Number.isFinite(item?.zIndex) ? item.zIndex : idx + 1,
  }))
  indexed.sort((a, b) => (a.z !== b.z ? a.z - b.z : a.idx - b.idx))
  const rank = new Map()
  indexed.forEach((entry, order) => rank.set(entry.idx, order + 1))
  return items.map((item, idx) => {
    const nextZ = rank.get(idx)
    return item.zIndex === nextZ ? item : { ...item, zIndex: nextZ }
  })
}

// Non-destructive display geometry for a card inside the current viewport.
// Keeps persisted desktop coordinates untouched while ensuring cards remain
// reachable on narrower screens and spawn collision checks match what renders.
export function clampItemRect(item, viewportW, viewportH) {
  const rawW = Number.isFinite(item?.width) ? item.width : 200
  const rawH = Number.isFinite(item?.height) ? item.height : 140
  const rawX = Number.isFinite(item?.x) ? item.x : 0
  const rawY = Number.isFinite(item?.y) ? item.y : 0
  const width = viewportW > 0 ? Math.min(rawW, Math.max(120, viewportW - 16)) : rawW
  const height = viewportH > 0 ? Math.min(rawH, Math.max(80, viewportH - 96)) : rawH
  const x = viewportW > 0 ? Math.min(Math.max(8, rawX), Math.max(8, viewportW - width - 8)) : rawX
  const y = viewportH > 0 ? Math.min(Math.max(8, rawY), Math.max(8, viewportH - height - 8)) : rawY
  return { x, y, width, height }
}

// Compute a non-overlapping spawn position inside the viewport without
// mutating any existing card. Checks the preferred spot first, then scans
// clean grid slots below the toolbar, falling back to a small diagonal
// cascade when the board is densely packed.
export function findOpenSpawnPosition(
  existingItems,
  width,
  height,
  viewportW,
  viewportH,
  preferred = {},
) {
  const padX = 24
  const topY = 104
  const padBottom = 24
  const gap = 20
  const maxW = Math.max(200, viewportW || 1280)
  const maxH = Math.max(200, viewportH || 800)
  const w = Math.min(width || 240, maxW - padX * 2)
  const h = Math.min(height || 180, maxH - topY - padBottom)
  const maxX = Math.max(padX, Math.round(maxW - w - padX))
  const maxY = Math.max(topY, Math.round(maxH - h - padBottom))

  const clamp = (x, y) => ({
    x: Math.min(Math.max(padX, Math.round(x)), maxX),
    y: Math.min(Math.max(topY, Math.round(y)), maxY),
  })

  const items = Array.isArray(existingItems) ? existingItems : []
  const overlapsAny = (pos) =>
    items.some((it) => {
      const { x: ix, y: iy, width: iw, height: ih } = clampItemRect(it, maxW, maxH)
      return !(
        pos.x + w + gap <= ix ||
        ix + iw + gap <= pos.x ||
        pos.y + h + gap <= iy ||
        iy + ih + gap <= pos.y
      )
    })

  if (Number.isFinite(preferred.x) && Number.isFinite(preferred.y)) {
    const start = clamp(preferred.x, preferred.y)
    if (!overlapsAny(start)) return start
  }

  // Try deterministic grid slots across the visible board.
  const stepX = Math.max(48, Math.round(w + gap))
  const stepY = Math.max(48, Math.round(h + gap))
  for (let y = topY; y <= maxY; y += stepY) {
    for (let x = padX; x <= maxX; x += stepX) {
      const candidate = clamp(x, y)
      if (!overlapsAny(candidate)) return candidate
    }
  }

  // Dense board fallback: gentle diagonal cascade anchored off item count.
  const cascade = items.length % 8
  const baseX = Number.isFinite(preferred.x) ? preferred.x : padX
  const baseY = Number.isFinite(preferred.y) ? preferred.y : topY
  return clamp(baseX + cascade * 28, baseY + cascade * 28)
}
