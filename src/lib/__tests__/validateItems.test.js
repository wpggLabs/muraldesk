import { describe, it, expect } from 'vitest'
import {
  normalizeItem,
  normalizeItems,
  normalizeZIndices,
  findOpenSpawnPosition,
} from '../validateItems'

describe('normalizeItem', () => {
  it('accepts folder items and preserves their path + hidden flag', () => {
    const n = normalizeItem({
      id: 'f1',
      type: 'folder',
      path: 'C:\\Users\\me\\Desktop\\project',
      label: 'project',
      hidden: false,
      x: 10,
      y: 10,
      width: 180,
      height: 150,
    })
    expect(n).not.toBeNull()
    expect(n.type).toBe('folder')
    expect(n.path).toBe('C:\\Users\\me\\Desktop\\project')
    // The pointer-mode marker must survive normalization so an imported
    // folder card is never mistakenly treated as hidden.
    expect(n.hidden).toBe(false)
  })

  it('drops items with no id or unknown type', () => {
    expect(normalizeItem(null)).toBeNull()
    expect(normalizeItem({ type: 'note' })).toBeNull() // no id
    expect(normalizeItem({ id: 'a', type: 'gremlin' })).toBeNull()
    expect(normalizeItem({ id: '', type: 'note' })).toBeNull()
  })

  it('falls back to defaults for non-finite geometry (NaN / Infinity / undefined)', () => {
    const n = normalizeItem({
      id: 'a',
      type: 'note',
      x: NaN,
      y: Infinity,
      width: 'x',
      height: undefined,
    })
    expect(n.x).toBe(40) // NaN → default x
    expect(Number.isFinite(n.y)).toBe(true) // Infinity → clamped to MAX_COORD
    expect(n.width).toBe(280) // 'x' → NaN → default width
    expect(n.height).toBe(200) // undefined → default height
  })

  it('treats a finite-but-tiny value as a clamp, not a fallback', () => {
    // Number(null) === 0, which is finite and below MIN_SIZE, so it
    // clamps up to the minimum rather than using the default.
    const n = normalizeItem({ id: 'a', type: 'note', height: null })
    expect(n.height).toBe(40)
  })

  it('clamps absurd sizes into range', () => {
    const n = normalizeItem({ id: 'a', type: 'image', width: 1e9, height: 1, x: 5e6, y: -5e6 })
    expect(n.width).toBeLessThanOrEqual(10000)
    expect(n.height).toBeGreaterThanOrEqual(40)
    expect(n.x).toBeLessThanOrEqual(20000)
    expect(n.y).toBeGreaterThanOrEqual(-20000)
  })

  it('preserves valid items and extra fields', () => {
    const n = normalizeItem({
      id: 'a',
      type: 'link',
      x: 10,
      y: 20,
      width: 300,
      height: 200,
      url: 'https://x.com',
    })
    expect(n).toMatchObject({
      id: 'a',
      type: 'link',
      x: 10,
      y: 20,
      width: 300,
      height: 200,
      url: 'https://x.com',
    })
  })
})

describe('normalizeItems', () => {
  it('returns [] for non-arrays', () => {
    expect(normalizeItems(null)).toEqual([])
    expect(normalizeItems({})).toEqual([])
  })

  it('filters out unsalvageable entries', () => {
    const out = normalizeItems([
      { id: 'a', type: 'note', x: 1, y: 1, width: 100, height: 100 },
      { id: 'b', type: 'bogus' },
      null,
      { type: 'note' },
    ])
    expect(out).toHaveLength(1)
    expect(out[0].id).toBe('a')
  })
})

describe('normalizeZIndices', () => {
  it('compacts legacy Date.now() timestamps into sequential 1..N while preserving order', () => {
    const out = normalizeZIndices([
      { id: 'mid', zIndex: 1798377000200 },
      { id: 'back', zIndex: 1798377000100 },
      { id: 'front', zIndex: 1798377000300 },
    ])
    expect(out.find((i) => i.id === 'back').zIndex).toBe(1)
    expect(out.find((i) => i.id === 'mid').zIndex).toBe(2)
    expect(out.find((i) => i.id === 'front').zIndex).toBe(3)
  })

  it('handles ties and non-finite zIndex values safely', () => {
    const out = normalizeZIndices([
      { id: 'a', zIndex: NaN },
      { id: 'b', zIndex: 5 },
      { id: 'c', zIndex: 5 },
    ])
    expect(out.map((i) => i.zIndex).every((z) => Number.isFinite(z) && z >= 1 && z <= 3)).toBe(true)
    expect(out.find((i) => i.id === 'a').zIndex).toBe(1)
    expect(out.find((i) => i.id === 'b').zIndex).toBe(2)
    expect(out.find((i) => i.id === 'c').zIndex).toBe(3)
  })

  it('returns [] for empty or non-array inputs', () => {
    expect(normalizeZIndices([])).toEqual([])
    expect(normalizeZIndices(null)).toEqual([])
  })
})

describe('findOpenSpawnPosition', () => {
  it('picks preferred spot when unoccupied', () => {
    const pos = findOpenSpawnPosition([], 220, 180, 1280, 800, { x: 40, y: 108 })
    expect(pos).toEqual({ x: 40, y: 108 })
  })

  it('avoids overlapping existing cards when preferred spot is occupied', () => {
    const existing = [{ x: 40, y: 108, width: 220, height: 180 }]
    const pos = findOpenSpawnPosition(existing, 220, 180, 1280, 800, { x: 40, y: 108 })
    const overlaps = !(
      pos.x + 220 <= existing[0].x ||
      existing[0].x + existing[0].width <= pos.x ||
      pos.y + 180 <= existing[0].y ||
      existing[0].y + existing[0].height <= pos.y
    )
    expect(overlaps).toBe(false)
    expect(pos.x).toBeGreaterThanOrEqual(24)
    expect(pos.y).toBeGreaterThanOrEqual(104)
  })

  it('clamps inside narrow mobile viewport', () => {
    const pos = findOpenSpawnPosition([], 320, 180, 375, 812, { x: 900, y: 600 })
    expect(pos.x).toBeGreaterThanOrEqual(24)
    expect(pos.x + 320).toBeLessThanOrEqual(375 - 24)
  })

  it('avoids colliding with clamped display bounds of off-screen desktop cards', () => {
    // Saved at x=1000 on desktop, rendered clamped at x=127 on a 375px viewport.
    const existing = [{ x: 1000, y: 108, width: 240, height: 180 }]
    const pos = findOpenSpawnPosition(existing, 220, 180, 375, 812, { x: 40, y: 108 })
    expect(pos.y).toBeGreaterThanOrEqual(108 + 180)
  })
})
