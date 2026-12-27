import { describe, it, expect, afterEach } from 'vitest'
import { buildSampleItems } from '../sampleBoard'

const origWindow = globalThis.window

afterEach(() => {
  if (origWindow === undefined) {
    delete globalThis.window
  } else {
    globalThis.window = origWindow
  }
})

function overlaps(a, b) {
  return !(
    a.x + a.width <= b.x ||
    b.x + b.width <= a.x ||
    a.y + a.height <= b.y ||
    b.y + b.height <= a.y
  )
}

describe('buildSampleItems — responsive non-overlapping layout', () => {
  it('fits within a 375x812 mobile viewport with no overlaps and small zIndex', () => {
    globalThis.window = { innerWidth: 375, innerHeight: 812 }
    const items = buildSampleItems({ minimal: true })
    expect(items).toHaveLength(3)
    for (const it of items) {
      expect(it.x).toBeGreaterThanOrEqual(0)
      expect(it.x + it.width).toBeLessThanOrEqual(375)
      expect(it.zIndex).toBeGreaterThanOrEqual(1)
      expect(it.zIndex).toBeLessThan(100)
    }
    expect(overlaps(items[0], items[1])).toBe(false)
    expect(overlaps(items[1], items[2])).toBe(false)
    expect(overlaps(items[0], items[2])).toBe(false)
  })

  it('centers cleanly inside a 1280x800 desktop viewport with no overlaps', () => {
    globalThis.window = { innerWidth: 1280, innerHeight: 800 }
    const items = buildSampleItems({ minimal: true })
    expect(items).toHaveLength(3)
    for (const it of items) {
      expect(it.x).toBeGreaterThanOrEqual(16)
      expect(it.x + it.width).toBeLessThanOrEqual(1280 - 16)
      expect(it.y).toBeGreaterThanOrEqual(100)
      expect(it.zIndex).toBeGreaterThanOrEqual(1)
      expect(it.zIndex).toBeLessThan(100)
    }
    expect(overlaps(items[0], items[1])).toBe(false)
    expect(overlaps(items[1], items[2])).toBe(false)
    expect(overlaps(items[0], items[2])).toBe(false)
  })

  it('uses small sequential zIndex values for the rich 3x3 board too', () => {
    const items = buildSampleItems({ minimal: false })
    expect(items.every((it) => it.zIndex >= 1 && it.zIndex < 100)).toBe(true)
  })
})
