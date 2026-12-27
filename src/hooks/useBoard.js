import { useState, useEffect, useCallback, useRef } from 'react'
import { saveBlob, getBlob, deleteBlob, clearAllBlobs } from '../lib/mediaStore'
import { normalizeItems, normalizeZIndices } from '../lib/validateItems'

const createId = () =>
  globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2)}`

const STORAGE_KEY = 'muraldesk-board'
const MAX_CARD_Z_BEFORE_COMPACT = 8000

function nextZIndex(items) {
  let max = 0
  for (const it of items) {
    if (Number.isFinite(it?.zIndex) && it.zIndex > max) max = it.zIndex
  }
  return max + 1
}

function loadBoard() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return normalizeZIndices(normalizeItems(parsed))
  } catch {
    return []
  }
}

// Returns { ok } or { ok: false, reason }. Persistence is best-effort,
// but we distinguish a quota-exceeded failure so the UI can warn the
// user their work has stopped saving (the in-memory board still works;
// a refresh would lose everything written after the quota was hit).
function saveBoard(items) {
  let persisted
  try {
    persisted = items.map((item) => {
      if (item.mediaId) {
        const { src, ...rest } = item
        return rest
      }
      return item
    })
    localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted))
    return { ok: true }
  } catch (err) {
    // QuotaExceededError name/code varies across browsers; check both.
    const quota =
      err &&
      (err.name === 'QuotaExceededError' ||
        err.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        err.code === 22 ||
        err.code === 1014)
    return { ok: false, reason: quota ? 'quota' : 'unknown' }
  }
}

function revokeIfBlob(url) {
  if (url && typeof url === 'string' && url.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(url)
    } catch {}
  }
}

async function hydrateMediaSrcs(itemList) {
  const updates = {}
  for (const item of itemList) {
    if (item.mediaId && !item.src) {
      try {
        const blob = await getBlob(item.mediaId)
        if (blob) updates[item.id] = URL.createObjectURL(blob)
      } catch {}
    }
  }
  return updates
}

export function useBoard() {
  const [items, setItems] = useState(loadBoard)
  // Non-null when the last persist attempt failed. 'quota' means storage
  // is full (user should export + clear); 'unknown' is any other write
  // failure. App surfaces this as a dismissible banner.
  const [storageError, setStorageError] = useState(null)
  // Token bumped on every importLayout so a slow hydrate from an older import
  // can't patch stale src into newer state.
  const importTokenRef = useRef(0)

  // ── Undo / redo history ───────────────────────────────────────────
  //
  // History covers PROPERTY edits only — move, resize, opacity, fit,
  // lock, note text/color, and Tidy. It is deliberately reset whenever
  // the item SET changes (add / remove / duplicate / clear / import).
  //
  // Why reset on membership change: a snapshot is a plain items array.
  // If we kept snapshots across a delete, an undo could resurrect a
  // removed item whose media blob / object URL had already been cleaned
  // up — a broken card and a media-lifecycle hazard. Because history
  // only ever spans a window where the item set is constant, every
  // snapshot is guaranteed consistent with current membership and undo
  // touches nothing in IndexedDB. Add/remove/clear have their own
  // confirmations instead.
  const historyRef = useRef({ past: [], future: [] })
  // Mirror of `items` for synchronous reads (snapshotting without
  // threading `prev` through every setState updater).
  const itemsRef = useRef(items)
  // Coalescing: consecutive property edits to the same item within this
  // window collapse into a single undo step (so dragging or typing a
  // note is one undo, not dozens).
  const coalesceRef = useRef({ id: null, ts: 0 })
  const HISTORY_CAP = 100
  const COALESCE_MS = 700
  // Bumped whenever history changes so canUndo / canRedo re-render.
  const [historyVersion, setHistoryVersion] = useState(0)

  useEffect(() => {
    itemsRef.current = items
  }, [items])

  const clearHistory = useCallback(() => {
    historyRef.current = { past: [], future: [] }
    coalesceRef.current = { id: null, ts: 0 }
    setHistoryVersion((v) => v + 1)
  }, [])

  const pushSnapshot = useCallback((snapshot) => {
    const h = historyRef.current
    h.past.push(snapshot)
    if (h.past.length > HISTORY_CAP) h.past.shift()
    h.future = []
    setHistoryVersion((v) => v + 1)
  }, [])

  // Hydrate media srcs from IndexedDB on mount. Cancellable so React 18
  // StrictMode's double-mount in dev doesn't leak object URLs.
  useEffect(() => {
    let cancelled = false
    const created = []
    ;(async () => {
      const updates = await hydrateMediaSrcs(items)
      if (cancelled) {
        Object.values(updates).forEach(revokeIfBlob)
        return
      }
      Object.values(updates).forEach((u) => created.push(u))
      if (Object.keys(updates).length) {
        setItems((prev) => prev.map((it) => (updates[it.id] ? { ...it, src: updates[it.id] } : it)))
      }
    })()
    return () => {
      cancelled = true
      created.forEach(revokeIfBlob)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist to localStorage on a short trailing debounce. A drag emits
  // one update per drop (not per frame), but nudges / rapid note typing
  // can produce bursts — the debounce batches them into one JSON
  // stringify + write. The flush effect below guarantees the last
  // pending write lands before the page unloads or the hook unmounts.
  const saveTimerRef = useRef(null)
  useEffect(() => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(() => {
      saveTimerRef.current = null
      const result = saveBoard(itemsRef.current)
      // Only touch state when the status actually changes, so a persistent
      // quota failure doesn't re-render on every board edit.
      setStorageError((prev) => {
        const next = result.ok ? null : result.reason
        return prev === next ? prev : next
      })
    }, 200)
  }, [items])

  useEffect(() => {
    const flush = () => {
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current)
        saveTimerRef.current = null
        saveBoard(itemsRef.current)
      }
    }
    // pagehide covers tab close / navigation on modern browsers (and is
    // more reliable than unload on mobile); beforeunload covers the
    // Electron window-close path.
    window.addEventListener('pagehide', flush)
    window.addEventListener('beforeunload', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      window.removeEventListener('beforeunload', flush)
      flush()
    }
  }, [])

  const addItem = useCallback(
    (type, data = {}) => {
      const zIndex = nextZIndex(itemsRef.current)
      const item = {
        id: createId(),
        type,
        x: 80 + Math.random() * 200,
        y: 80 + Math.random() * 200,
        width: data.width || 280,
        height: data.height || 200,
        zIndex,
        ...data,
      }
      clearHistory() // membership change — see history note above
      setItems((prev) => {
        const next = [...prev, { ...item, zIndex: nextZIndex(prev) }]
        return nextZIndex(prev) >= MAX_CARD_Z_BEFORE_COMPACT ? normalizeZIndices(next) : next
      })
      return item
    },
    [clearHistory],
  )

  const addItems = useCallback(
    (newItems) => {
      clearHistory()
      setItems((prev) => {
        let base = nextZIndex(prev) - 1
        const stamped = newItems.map((it) => {
          base += 1
          return { ...it, zIndex: base }
        })
        const next = [...prev, ...stamped]
        return base >= MAX_CARD_Z_BEFORE_COMPACT ? normalizeZIndices(next) : next
      })
    },
    [clearHistory],
  )

  const addMediaItem = useCallback(
    async (type, file, extra = {}) => {
      const id = createId()
      let persisted = false
      try {
        await saveBlob(id, file)
        persisted = true
      } catch (err) {
        console.error('Could not save media to IndexedDB; item will be session-only.', err)
      }
      const src = URL.createObjectURL(file)
      const item = {
        id,
        type,
        src,
        label: file.name,
        x: 80 + Math.random() * 200,
        y: 80 + Math.random() * 200,
        width: extra.width || 280,
        height: extra.height || 200,
        zIndex: nextZIndex(itemsRef.current),
        ...extra,
        ...(persisted ? { mediaId: id } : {}),
      }
      clearHistory()
      setItems((prev) => {
        const next = [...prev, { ...item, zIndex: nextZIndex(prev) }]
        return nextZIndex(prev) >= MAX_CARD_Z_BEFORE_COMPACT ? normalizeZIndices(next) : next
      })
      return item
    },
    [clearHistory],
  )

  // Property update with coalesced undo history. The first edit of a
  // given item (or after the coalesce window lapses) snapshots the
  // pre-edit board; rapid follow-up edits to the same item fold into
  // that one undo step.
  //
  // `changes` can be an object patch OR a function of the CURRENT item
  // returning the patch. The functional form is required for relative
  // edits (e.g. arrow-key nudges): several nudges can land in one React
  // batch, where a caller-side `item.x + 1` computed from a stale render
  // would make the last write win instead of composing. Computing inside
  // the updater always sees the latest state, so nudges accumulate
  // correctly regardless of event batching.
  const updateItem = useCallback(
    (id, changes) => {
      const now = Date.now()
      const c = coalesceRef.current
      const sameEdit = c.id === id && now - c.ts < COALESCE_MS
      if (!sameEdit) pushSnapshot(itemsRef.current)
      coalesceRef.current = { id, ts: now }
      setItems((prev) =>
        prev.map((item) =>
          item.id === id
            ? { ...item, ...(typeof changes === 'function' ? changes(item) : changes) }
            : item,
        ),
      )
    },
    [pushSnapshot],
  )

  // Batch property update (used by Tidy) — one snapshot, one undo step,
  // regardless of how many items move.
  const updateItems = useCallback(
    (entries) => {
      if (!Array.isArray(entries) || entries.length === 0) return
      pushSnapshot(itemsRef.current)
      coalesceRef.current = { id: null, ts: 0 }
      const patch = new Map(entries.map((e) => [e.id, e.changes]))
      setItems((prev) =>
        prev.map((item) => (patch.has(item.id) ? { ...item, ...patch.get(item.id) } : item)),
      )
    },
    [pushSnapshot],
  )

  const undo = useCallback(() => {
    const h = historyRef.current
    if (h.past.length === 0) return
    const snapshot = h.past.pop()
    h.future.push(itemsRef.current)
    coalesceRef.current = { id: null, ts: 0 }
    setItems(snapshot)
    setHistoryVersion((v) => v + 1)
  }, [])

  const redo = useCallback(() => {
    const h = historyRef.current
    if (h.future.length === 0) return
    const snapshot = h.future.pop()
    h.past.push(itemsRef.current)
    coalesceRef.current = { id: null, ts: 0 }
    setItems(snapshot)
    setHistoryVersion((v) => v + 1)
  }, [])

  const removeItem = useCallback(
    (id) => {
      clearHistory() // membership change
      setItems((prev) => {
        const target = prev.find((x) => x.id === id)
        if (target) {
          revokeIfBlob(target.src)
          if (target.mediaId) deleteBlob(target.mediaId).catch(() => {})
        }
        return prev.filter((item) => item.id !== id)
      })
    },
    [clearHistory],
  )

  // bringToFront intentionally does NOT touch history: it fires on every
  // card click/focus, so snapshotting would flood the stack and clearing
  // would wipe undo on every click. It only bumps zIndex and never
  // changes membership, so leaving history alone keeps snapshots valid.
  const bringToFront = useCallback((id) => {
    setItems((prev) => {
      const nextZ = nextZIndex(prev)
      const current = prev.find((it) => it.id === id)
      if (!current) return prev
      if (
        current.zIndex === nextZ - 1 &&
        prev.every((it) => it.id === id || it.zIndex < current.zIndex)
      ) {
        return prev
      }
      const updated = prev.map((item) => (item.id === id ? { ...item, zIndex: nextZ } : item))
      return nextZ >= MAX_CARD_Z_BEFORE_COMPACT ? normalizeZIndices(updated) : updated
    })
  }, [])

  const clearBoard = useCallback(() => {
    clearHistory() // membership change
    setItems((prev) => {
      prev.forEach((it) => revokeIfBlob(it.src))
      return []
    })
    clearAllBlobs().catch(() => {})
  }, [clearHistory])

  // Duplicate any item. For media-backed items we copy the blob in IDB to a
  // fresh id so the duplicate is independent of the original. Reads via
  // itemsRef (not `items`) so this callback stays referentially stable
  // across board edits — required for React.memo on BoardItem to hold.
  const duplicateItem = useCallback(
    async (id) => {
      const original = itemsRef.current.find((x) => x.id === id)
      if (!original) return
      const newId = createId()
      let newMediaId
      let newSrc
      if (original.mediaId) {
        try {
          const blob = await getBlob(original.mediaId)
          if (blob) {
            await saveBlob(newId, blob)
            try {
              newSrc = URL.createObjectURL(blob)
              newMediaId = newId
            } catch (urlErr) {
              // Roll back IDB save so we don't leave an orphaned blob.
              await deleteBlob(newId).catch(() => {})
              throw urlErr
            }
          }
        } catch (err) {
          console.error('Could not duplicate media blob.', err)
        }
      }
      const copy = {
        ...original,
        id: newId,
        x: (original.x || 0) + 24,
        y: (original.y || 0) + 24,
        zIndex: nextZIndex(itemsRef.current),
      }
      if (newMediaId) {
        copy.mediaId = newMediaId
        copy.src = newSrc
      } else if (original.mediaId) {
        // Couldn't copy media — strip media references so we don't reference a
        // non-existent or shared blob.
        delete copy.mediaId
        delete copy.src
      }
      clearHistory() // membership change
      setItems((prev) => {
        const next = [...prev, { ...copy, zIndex: nextZIndex(prev) }]
        return nextZIndex(prev) >= MAX_CARD_Z_BEFORE_COMPACT ? normalizeZIndices(next) : next
      })
      return copy
    },
    [clearHistory],
  )

  // Layout JSON export. Strips transient blob: URLs (same shape as localStorage).
  const exportLayout = useCallback(() => {
    const persisted = items.map((item) => {
      if (item.mediaId) {
        const { src, ...rest } = item
        return rest
      }
      return item
    })
    return {
      version: 1,
      app: 'muraldesk',
      exportedAt: new Date().toISOString(),
      items: persisted,
    }
  }, [items])

  // Replace the current layout with imported items. Cleans IndexedDB blobs
  // that the new layout no longer references (mirrors removeItem semantics
  // for the items being dropped). Re-hydrates media from IDB for items the
  // new layout still references. Cancellable via importTokenRef so a slow
  // hydrate from an older import can't patch stale state.
  const importLayout = useCallback(
    async (rawItems) => {
      if (!Array.isArray(rawItems)) throw new Error('Invalid layout: items is not an array')
      // Clamp geometry + drop unknown types / id-less entries so an
      // untrusted file can never place an unrenderable or off-screen card,
      // then compact z-indices so imported legacy timestamps never cover UI.
      const newItems = normalizeZIndices(normalizeItems(rawItems))
      clearHistory() // membership change
      const token = ++importTokenRef.current

      const currentItems = itemsRef.current
      const newMediaIds = new Set(newItems.map((it) => it && it.mediaId).filter(Boolean))
      const orphanIds = currentItems
        .filter((it) => it.mediaId && !newMediaIds.has(it.mediaId))
        .map((it) => it.mediaId)

      currentItems.forEach((it) => revokeIfBlob(it.src))

      await Promise.all(orphanIds.map((id) => deleteBlob(id).catch(() => {})))

      setItems(newItems)

      const updates = await hydrateMediaSrcs(newItems)
      if (token !== importTokenRef.current) {
        Object.values(updates).forEach(revokeIfBlob)
        return
      }
      if (Object.keys(updates).length) {
        setItems((prev) => prev.map((it) => (updates[it.id] ? { ...it, src: updates[it.id] } : it)))
      }
    },
    [clearHistory],
  )

  return {
    items,
    addItem,
    addItems,
    addMediaItem,
    updateItem,
    updateItems,
    removeItem,
    bringToFront,
    clearBoard,
    duplicateItem,
    exportLayout,
    importLayout,
    storageError,
    dismissStorageError: useCallback(() => setStorageError(null), []),
    // Undo / redo (property-level; see history note above).
    undo,
    redo,
    canUndo: historyRef.current.past.length > 0,
    canRedo: historyRef.current.future.length > 0,
    // historyVersion is referenced so canUndo/canRedo recompute on change.
    historyVersion,
  }
}
