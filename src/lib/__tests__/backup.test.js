import { describe, it, expect } from 'vitest'
import { formatBytes, isBackupPayload, BACKUP_KIND } from '../backup'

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
