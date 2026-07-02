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
