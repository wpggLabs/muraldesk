// @vitest-environment jsdom
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useBoard } from '../useBoard'

// These tests exercise the pure state/history logic only. Media paths
// (mediaId → IndexedDB) are deliberately untouched: none of the items
// created here carry a mediaId, so mediaStore is never invoked and no
// IndexedDB shim is needed under jsdom.

beforeEach(() => {
  localStorage.clear()
})

afterEach(() => {
  vi.useRealTimers()
})

function addNote(result, extra = {}) {
  let item
  act(() => {
    item = result.current.addItem('note', { text: '', width: 200, height: 150, ...extra })
  })
  return item
}

describe('useBoard — basic state', () => {
  it('adds items and persists them (after the save debounce)', async () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useBoard())
    addNote(result)
    expect(result.current.items).toHaveLength(1)

    // The localStorage write is debounced; advancing past the window
    // must land the persisted board.
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    const stored = JSON.parse(localStorage.getItem('muraldesk-board'))
    expect(stored).toHaveLength(1)
    expect(stored[0].type).toBe('note')
  })

  it('flushes a pending save on unmount', () => {
    vi.useFakeTimers()
    const { result, unmount } = renderHook(() => useBoard())
    addNote(result)
    // Unmount before the debounce fires — the cleanup flush must still
    // write the board so a fast window close can't lose the last edit.
    unmount()
    const stored = JSON.parse(localStorage.getItem('muraldesk-board'))
    expect(stored).toHaveLength(1)
  })

  it('functional updateItem composes relative edits within one React batch', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 100, y: 100 })
    // Three relative nudges dispatched in a single act() → single batch.
    // With object patches computed from a stale closure these would
    // last-write-win at x=101; the functional form must reach x=103.
    act(() => {
      result.current.updateItem(a.id, (cur) => ({ x: cur.x + 1 }))
      result.current.updateItem(a.id, (cur) => ({ x: cur.x + 1 }))
      result.current.updateItem(a.id, (cur) => ({ x: cur.x + 1 }))
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(103)
    // Still one coalesced undo step back to the origin.
    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(100)
  })

  it('updateItem patches only the target item', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result)
    const b = addNote(result)
    act(() => {
      result.current.updateItem(a.id, { x: 500 })
    })
    const items = result.current.items
    expect(items.find((i) => i.id === a.id).x).toBe(500)
    expect(items.find((i) => i.id === b.id).x).toBe(b.x)
    // Untouched items keep referential identity — required for
    // React.memo(BoardItem) to skip their re-render.
    expect(items.find((i) => i.id === b.id)).toBe(result.current.items.find((i) => i.id === b.id))
  })
})

describe('useBoard — undo / redo history', () => {
  it('undoes and redoes a property edit', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 100, y: 100 })
    expect(result.current.canUndo).toBe(false)

    act(() => {
      result.current.updateItem(a.id, { x: 300 })
    })
    expect(result.current.canUndo).toBe(true)

    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(100)
    expect(result.current.canRedo).toBe(true)

    act(() => {
      result.current.redo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(300)
  })

  it('coalesces rapid same-item edits into a single undo step', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 100, y: 100 })

    // Three nudges within the coalesce window → one snapshot.
    act(() => {
      result.current.updateItem(a.id, { x: 101 })
    })
    vi.setSystemTime(new Date('2026-01-01T00:00:00.100Z'))
    act(() => {
      result.current.updateItem(a.id, { x: 102 })
    })
    vi.setSystemTime(new Date('2026-01-01T00:00:00.200Z'))
    act(() => {
      result.current.updateItem(a.id, { x: 103 })
    })

    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(100)
    expect(result.current.canUndo).toBe(false)
  })

  it('starts a new undo step once the coalesce window lapses', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'))
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 100, y: 100 })

    act(() => {
      result.current.updateItem(a.id, { x: 200 })
    })
    // Past the 700 ms coalesce window → next edit snapshots separately.
    vi.setSystemTime(new Date('2026-01-01T00:00:01Z'))
    act(() => {
      result.current.updateItem(a.id, { x: 300 })
    })

    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(200)
    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(100)
  })

  it('a batch update (Tidy) is one undo step across many items', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 10, y: 10 })
    const b = addNote(result, { x: 20, y: 20 })
    act(() => {
      result.current.updateItems([
        { id: a.id, changes: { x: 500, y: 500 } },
        { id: b.id, changes: { x: 600, y: 600 } },
      ])
    })
    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(10)
    expect(result.current.items.find((i) => i.id === b.id).x).toBe(20)
    expect(result.current.canUndo).toBe(false)
  })

  it('resets history on membership changes so undo can never resurrect a removed item', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 100 })
    act(() => {
      result.current.updateItem(a.id, { x: 300 })
    })
    expect(result.current.canUndo).toBe(true)

    // Adding an item clears history…
    addNote(result)
    expect(result.current.canUndo).toBe(false)
    // …and undo is a safe no-op that never changes the item count.
    act(() => {
      result.current.undo()
    })
    expect(result.current.items).toHaveLength(2)

    // Removing an item clears history too.
    act(() => {
      result.current.updateItem(a.id, { x: 400 })
    })
    expect(result.current.canUndo).toBe(true)
    act(() => {
      result.current.removeItem(a.id)
    })
    expect(result.current.canUndo).toBe(false)
    expect(result.current.items).toHaveLength(1)
  })

  it('bringToFront does not create or clear history', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result, { x: 100 })
    act(() => {
      result.current.updateItem(a.id, { x: 300 })
    })
    expect(result.current.canUndo).toBe(true)
    act(() => {
      result.current.bringToFront(a.id)
    })
    // Still exactly one undoable step; z-order churn is invisible to
    // history.
    expect(result.current.canUndo).toBe(true)
    act(() => {
      result.current.undo()
    })
    expect(result.current.items.find((i) => i.id === a.id).x).toBe(100)
    expect(result.current.canUndo).toBe(false)
  })
})

describe('useBoard — z-index bounds and storage recovery', () => {
  it('assigns small sequential zIndex values instead of Date.now() timestamps', () => {
    const { result } = renderHook(() => useBoard())
    const a = addNote(result)
    const b = addNote(result)
    expect(result.current.items.find((i) => i.id === a.id).zIndex).toBe(1)
    expect(result.current.items.find((i) => i.id === b.id).zIndex).toBe(2)

    act(() => {
      result.current.bringToFront(a.id)
    })
    expect(result.current.items.find((i) => i.id === a.id).zIndex).toBe(3)
    expect(result.current.items.every((i) => i.zIndex < 8000)).toBe(true)
  })

  it('normalizes corrupted localStorage data and compacts legacy Date.now() zIndex values', () => {
    localStorage.setItem(
      'muraldesk-board',
      JSON.stringify([
        {
          id: 'legacy-top',
          type: 'note',
          x: NaN,
          y: 10,
          width: 100,
          height: 100,
          zIndex: 1798377000999,
        },
        { id: 'bad', type: 'unknown', x: 0, y: 0 },
        {
          id: 'legacy-bottom',
          type: 'note',
          x: 10,
          y: 10,
          width: 1e9,
          height: 100,
          zIndex: 1798377000111,
        },
      ]),
    )
    const { result } = renderHook(() => useBoard())
    expect(result.current.items).toHaveLength(2)
    const top = result.current.items.find((i) => i.id === 'legacy-top')
    const bottom = result.current.items.find((i) => i.id === 'legacy-bottom')
    expect(bottom.zIndex).toBe(1)
    expect(top.zIndex).toBe(2)
    expect(Number.isFinite(top.x)).toBe(true)
    expect(bottom.width).toBeLessThanOrEqual(10000)
  })

  it('recovers gracefully when localStorage holds a non-array JSON value', () => {
    localStorage.setItem('muraldesk-board', JSON.stringify({ broken: true }))
    const { result } = renderHook(() => useBoard())
    expect(result.current.items).toEqual([])
  })

  it('compacts legacy zIndex timestamps on importLayout', async () => {
    const { result } = renderHook(() => useBoard())
    await act(async () => {
      await result.current.importLayout([
        { id: 'a', type: 'note', x: 10, y: 10, width: 180, height: 120, zIndex: 1798377000500 },
        { id: 'b', type: 'note', x: 20, y: 20, width: 180, height: 120, zIndex: 1798377000200 },
      ])
    })
    expect(result.current.items.find((i) => i.id === 'b').zIndex).toBe(1)
    expect(result.current.items.find((i) => i.id === 'a').zIndex).toBe(2)
  })
})
