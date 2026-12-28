import { describe, it, expect, vi, beforeEach } from 'vitest'

// In-memory mock for mediaStore so backup build/restore round-trips can be
// verified deterministically under Node without an IndexedDB shim.
const blobMap = new Map()
vi.mock('../mediaStore', () => ({
  getBlob: async (id) => blobMap.get(id) ?? null,
  saveBlob: async (id, blob) => {
    blobMap.set(id, blob)
  },
}))

import { formatBytes, isBackupPayload, buildBackup, restoreBackup, BACKUP_KIND } from '../backup'

beforeEach(() => {
  blobMap.clear()
})

describe('formatBytes', () => {
  it('handles zero / invalid input', () => {
    expect(formatBytes(0)).toBe('0 B')
    expect(formatBytes(-5)).toBe('0 B')
    expect(formatBytes(NaN)).toBe('0 B')
  })

  it('formats across units', () => {
    expect(formatBytes(512)).toBe('512 B')
    expect(formatBytes(1024)).toBe('1.0 KB')
    expect(formatBytes(1024 * 1024)).toBe('1.0 MB')
    expect(formatBytes(1024 * 1024 * 1024)).toBe('1.0 GB')
  })
})

describe('isBackupPayload', () => {
  it('accepts a well-formed backup payload', () => {
    expect(isBackupPayload({ kind: BACKUP_KIND, media: {}, items: [] })).toBe(true)
  })

  it('rejects a plain layout export (no kind/media)', () => {
    expect(isBackupPayload({ items: [] })).toBe(false)
    expect(isBackupPayload({ version: 1, app: 'muraldesk', items: [] })).toBe(false)
  })

  it('rejects non-objects and wrong kinds', () => {
    expect(isBackupPayload(null)).toBe(false)
    expect(isBackupPayload('backup')).toBe(false)
    expect(isBackupPayload({ kind: 'layout', media: {} })).toBe(false)
    expect(isBackupPayload({ kind: BACKUP_KIND })).toBe(false)
  })
})

describe('buildBackup & restoreBackup round-trip', () => {
  it('round-trips notes, links, folders, and binary media blobs bit-identically', async () => {
    // Minimal FileReader polyfill for Node (buildBackup uses readAsDataURL).
    if (typeof globalThis.FileReader === 'undefined') {
      globalThis.FileReader = class {
        readAsDataURL(blob) {
          blob
            .arrayBuffer()
            .then((buf) => {
              const b64 = Buffer.from(buf).toString('base64')
              this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`
              this.onload?.()
            })
            .catch((err) => {
              this.error = err
              this.onerror?.()
            })
        }
      }
    }

    const bytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 42, 99])
    const originalBlob = new Blob([bytes], { type: 'image/png' })
    blobMap.set('m1', originalBlob)

    const items = [
      { id: 'n1', type: 'note', text: 'hello', x: 10, y: 20, width: 200, height: 150, zIndex: 1 },
      {
        id: 'i1',
        type: 'image',
        mediaId: 'm1',
        label: 'pic.png',
        x: 40,
        y: 50,
        width: 300,
        height: 220,
        zIndex: 2,
      },
      {
        id: 'i-miss',
        type: 'image',
        mediaId: 'missing-id',
        label: 'gone.png',
        x: 60,
        y: 70,
        width: 100,
        height: 100,
        zIndex: 3,
      },
      {
        id: 'f1',
        type: 'folder',
        path: 'C:\\proj',
        label: 'proj',
        hidden: false,
        x: 80,
        y: 90,
        width: 180,
        height: 150,
        zIndex: 4,
      },
    ]

    const built = await buildBackup(items)
    expect(built.blobCount).toBe(1)
    expect(built.totalBytes).toBe(bytes.length)
    expect(built.skipped).toEqual([
      { id: 'i-miss', label: 'gone.png', type: 'image', size: 0, reason: 'missing' },
    ])
    expect(built.payload.items.find((x) => x.id === 'i-miss').mediaId).toBeUndefined()

    // Simulate clean machine: wipe IDB store, then restore from JSON round-trip.
    blobMap.clear()
    const serialized = JSON.parse(JSON.stringify(built.payload))
    const restored = await restoreBackup(serialized)
    expect(restored.restored).toBe(1)
    expect(restored.mediaFailures).toBe(0)
    expect(restored.items).toHaveLength(4)
    expect(restored.items.find((x) => x.id === 'f1').hidden).toBe(false)

    const restoredBlob = blobMap.get('m1')
    expect(restoredBlob).toBeTruthy()
    expect(new Uint8Array(await restoredBlob.arrayBuffer())).toEqual(bytes)
  })

  it('rejects malformed backup payloads and reports undecodable media cleanly', async () => {
    await expect(restoreBackup(null)).rejects.toThrow()
    await expect(restoreBackup({ kind: 'nope', items: [] })).rejects.toThrow()
    await expect(restoreBackup({ kind: BACKUP_KIND, items: 'bad' })).rejects.toThrow()

    const partial = await restoreBackup({
      kind: BACKUP_KIND,
      items: [{ id: 'x', type: 'image', mediaId: 'bad1' }],
      media: { bad1: { mime: 'image/png', data: '%%%NOT_BASE64%%%' } },
    })
    expect(partial.restored).toBe(0)
    expect(partial.mediaFailures).toBe(1)
  })
})
