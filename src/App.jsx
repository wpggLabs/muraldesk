import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useBoard } from './hooks/useBoard'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import { useBoardView } from './hooks/useBoardView'
import { useDesktopMode } from './hooks/useDesktopMode'
import { useElectronClickThrough } from './hooks/useElectronClickThrough'
import { useSnap } from './hooks/useSnap'
import { useTheme } from './hooks/useTheme'
import { useBoardIO } from './hooks/useBoardIO'
import { buildSampleItems } from './lib/sampleBoard'
import { defaultLinkSize } from './lib/linkType'
import BoardItem from './components/board/BoardItem'
import Toolbar from './components/chrome/Toolbar'
import EmptyState from './components/chrome/EmptyState'
import ShortcutsModal from './components/chrome/ShortcutsModal'
import ErrorBoundary from './components/common/ErrorBoundary'
import { useToast } from './components/common/ToastProvider'

export default function App() {
  const {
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
    dismissStorageError,
    undo,
    redo,
    canUndo,
    canRedo,
  } = useBoard()

  // In-app notifications + confirmations (themed, non-blocking) in place
  // of native alert()/confirm().
  const { toast, confirm } = useToast()

  const [selectedId, setSelectedId] = useState(null)

  // Imperative ref into Toolbar so the keyboard shortcuts
  // (Ctrl+Shift+I / V / L) can open the file pickers and link dialog
  // without lifting the Toolbar's internal refs and dialog state out
  // of that component. Toolbar exposes this surface via
  // useImperativeHandle.
  const toolbarRef = useRef(null)
  const boardLayerRef = useRef(null)

  // Toolbar visibility override driven by Ctrl+Shift+T (Electron only).
  //   null   → auto (existing reveal-zone / hover / dialog logic)
  //   'show' → pinned visible
  //   'hide' → pinned hidden
  // Cycles null → 'show' → 'hide' → null. Lives in App rather than
  // Toolbar so the cycle is observable from the keydown handler and
  // so the override survives Toolbar re-mounts.
  const [manualToolbarOverride, setManualToolbarOverride] = useState(null)

  // Keyboard-shortcuts help modal. Opens via the `?` key (Shift+/ on
  // most layouts) and via the toolbar's ⌨ Shortcuts pill. Esc closes
  // (the modal owns its own capture-phase Esc handler so App's global
  // Esc — deselect / exit Desktop Mode — does not also fire while
  // the modal is open).
  const [shortcutsOpen, setShortcutsOpen] = useState(false)

  // Single-card Focus mode. Double-clicking a card sets this to its id;
  // BoardItem then renders a centered, enlarged overlay copy of the
  // card's content. ALL of this is transient React state — we never
  // mutate `item.x / y / width / height` and never write to localStorage,
  // so refreshing the page after focusing always restores the original
  // size and position. Esc and clicking the backdrop both clear it.
  const [focusedItemId, setFocusedItemId] = useState(null)
  // Auto-clear focus if the focused item is removed from the board
  // (e.g. via the delete key or the trash icon). Without this the
  // overlay would render against a stale id and just disappear at
  // next render — clearing eagerly keeps state honest.
  useEffect(() => {
    if (focusedItemId && !items.some((it) => it.id === focusedItemId)) {
      setFocusedItemId(null)
    }
  }, [focusedItemId, items])

  // Desktop Canvas Mode + unified fullscreen control. On web this hook
  // wraps the document Fullscreen API; in Electron it talks to the main
  // process via the preload bridge so the OS-level window goes fullscreen
  // and the toolbar can auto-hide for a desktop-mural feel.
  const {
    isElectron,
    isFullscreen,
    toggleFullscreen,
    desktopMode,
    setDesktopMode,
    toggleDesktopMode,
    displayMode,
    toggleDisplayMode,
  } = useDesktopMode()

  // Snap-to-grid preference (off by default, persisted in its own
  // localStorage key — does NOT touch the board layout key owned by
  // useBoard). When on, BoardItem applies react-rnd's native dragGrid
  // and resizeGrid props, and renders subtle alignment guide lines
  // while a card is being dragged or resized.
  const { snap, toggleSnap, gridSize: snapGrid } = useSnap()

  // Board-level view preferences (board opacity + focus mode), persisted
  // in their own `muraldesk-view` localStorage key. Independent of
  // useBoard / useSnap / IndexedDB. boardOpacity is a runtime visual
  // multiplier — per-item `item.opacity` values stay untouched so a
  // refresh / export / import round-trips identical item shapes.
  const { boardOpacity, focusMode, cycleBoardOpacity, toggleFocusMode } = useBoardView()

  // Theme + accent. Owns its own `muraldesk-theme` localStorage key
  // (independent of board / snap / view / IDB) and applies data-theme
  // + data-accent on <html> synchronously before paint. Default is
  // dark / purple so first paint matches the pre-theming look exactly.
  // In Electron the existing data-electron rule keeps the root
  // transparent regardless of theme, so neither light nor dark mode
  // ever bleeds a full background into the transparent overlay.
  const {
    mode: themeMode,
    accent: themeAccent,
    cycleMode: cycleThemeMode,
    cycleAccent: cycleThemeAccent,
  } = useTheme()

  // Mark <html data-electron="true"> so src/index.css can paint the
  // root transparent in the Electron build. The web/PWA build never
  // sets this attribute and keeps its themed canvas background.
  //
  // useLayoutEffect (synchronous, before paint) — NOT useEffect — so
  // this attribute is set on the same pre-paint pass as useTheme's
  // data-theme / data-accent. Otherwise, an Electron cold-start with
  // a saved 'light' theme would briefly paint a white body background
  // (var(--bg) for light) before the post-paint useEffect could apply
  // the !important transparent rule, producing a one-frame white flash
  // over the user's desktop. Both layout effects flush in the same
  // commit before browser paint, so the order between them is
  // irrelevant — the transparent !important rule always wins from the
  // first paint forward.
  useLayoutEffect(() => {
    if (!isElectron) return
    document.documentElement.setAttribute('data-electron', 'true')
    return () => document.documentElement.removeAttribute('data-electron')
  }, [isElectron])

  // Click-through for transparent areas (Electron only). When the
  // cursor is over the toolbar, a pinned item, or a dialog, muraldesk
  // captures clicks; everywhere else clicks pass through to the
  // user's desktop. No-op on the web build.
  useElectronClickThrough(isElectron)

  // Track which items are currently hovered. Used in Electron mode so
  // the floating toolbar can reveal itself whenever the user is
  // pointing at any pinned item (per the transparent-overlay spec).
  const [hoveredIds, setHoveredIds] = useState(() => new Set())
  const handleItemHoverChange = useCallback((id, isHovered) => {
    setHoveredIds((prev) => {
      const next = new Set(prev)
      if (isHovered) next.add(id)
      else next.delete(id)
      return next
    })
  }, [])
  // Prune ids that no longer exist (e.g. an item was removed while
  // hovered, so its mouseleave never fired). Otherwise the toolbar
  // could stay revealed forever.
  useEffect(() => {
    setHoveredIds((prev) => {
      if (prev.size === 0) return prev
      const valid = new Set(items.map((it) => it.id))
      let changed = false
      const next = new Set()
      for (const id of prev) {
        if (valid.has(id)) next.add(id)
        else changed = true
      }
      return changed ? next : prev
    })
  }, [items])
  const anyItemHovered = hoveredIds.size > 0

  // Frameless-window controls (Electron only). On the web these are
  // unused; the bridge is undefined.
  const handleMinimize = useCallback(() => {
    window.muraldesk?.minimizeWindow?.()
  }, [])
  const handleClose = useCallback(() => {
    window.muraldesk?.closeWindow?.()
  }, [])

  // Mirror of `items` for synchronous reads inside stable callbacks
  // (removal/eject/clear need item lookups without taking `items` as a
  // dependency, which would recreate the callbacks on every edit and
  // defeat BoardItem's memo).
  const itemsRef = useRef(items)
  useEffect(() => {
    itemsRef.current = items
  }, [items])

  // Un-hide the real folder behind a folder card (Electron only; no-op on
  // web / non-folder items). Called on EVERY code path that discards a
  // folder card — delete, eject, clear, import-replace — so a hidden
  // folder can never be orphaned without a card pointing at it. Fire-and-
  // forget: main treats unmanaged/missing paths as success, and the tray's
  // "Restore hidden folders" remains the catch-all.
  const unhideFolderItem = useCallback((it) => {
    // Only folders we actually hid (item.hidden !== false) need un-hiding.
    // Pointer-mode folder cards (pinned with "hide" unchecked) never
    // touched the filesystem, so there's nothing to undo.
    if (it?.type === 'folder' && it.hidden !== false && typeof it.path === 'string') {
      window.muraldesk?.folderUnhide?.(it.path)?.catch?.(() => {})
    }
  }, [])

  // Stable per-item callbacks. BoardItem is memoized, so every prop we
  // pass it must be referentially stable across unrelated re-renders —
  // inline closures in the items.map() would defeat the memo and put us
  // back to "every card re-renders when one moves".
  //
  // Removing a folder card doubles as Eject (see unhideFolderItem above),
  // so the mini-toolbar ✕, the Delete key, and FolderCard's Eject button
  // all restore the folder's desktop icon.
  const handleRemoveItem = useCallback(
    (id) => {
      unhideFolderItem(itemsRef.current.find((i) => i.id === id))
      removeItem(id)
      setSelectedId((prev) => (prev === id ? null : prev))
    },
    [removeItem, unhideFolderItem],
  )
  const handleRequestFocus = useCallback((id) => setFocusedItemId(id), [])
  const handleExitFocus = useCallback(() => setFocusedItemId(null), [])

  // Clear must un-hide every pinned folder before wiping the board —
  // otherwise "Clear" would leave folders invisible with no card left to
  // eject them.
  const handleClearBoard = useCallback(() => {
    for (const it of itemsRef.current) unhideFolderItem(it)
    clearBoard()
    setSelectedId(null)
  }, [clearBoard, unhideFolderItem])

  // Same invariant for import-replace: the incoming layout discards the
  // current cards, so their folders must resurface first. (Imported
  // folder cards are pointers only — import NEVER hides anything; hiding
  // requires an explicit drop/pick gesture.)
  const handleBeforeReplace = useCallback(() => {
    for (const it of itemsRef.current) unhideFolderItem(it)
  }, [unhideFolderItem])

  // Pick a spawn position for new items. In Desktop Canvas Mode the
  // BrowserWindow covers the full display, so the default jitter
  // position (80 + random*200, top-left of the viewport) lands cards
  // way off in a corner and can clip behind the taskbar / dock. We
  // center on the viewport instead, with a small random jitter so
  // consecutive adds don't perfectly overlap. Outside Desktop Mode
  // we return an empty object so useBoard's existing top-left jitter
  // is preserved (it's appropriate for the small normal window).
  const spawnPosFor = useCallback(
    (width, height, opts = {}) => {
      // `opts.center: true` forces center placement even outside Desktop
      // Mode — used by the Ctrl+Shift+N "Add note near center" shortcut
      // so a keyboard-spawned note lands predictably regardless of
      // whether the user is in normal-window mode or Desktop Canvas Mode.
      const wantCenter = desktopMode || !!opts.center
      if (!wantCenter) return {}
      if (typeof window === 'undefined') return {}
      const cx = (window.innerWidth - width) / 2
      const cy = (window.innerHeight - height) / 2
      const jx = (Math.random() - 0.5) * 80
      const jy = (Math.random() - 0.5) * 60
      // Clamp so even with jitter we never spawn at a negative coord
      // (which would put the card's drag handle off-screen).
      return {
        x: Math.max(20, Math.round(cx + jx)),
        y: Math.max(20, Math.round(cy + jy)),
      }
    },
    [desktopMode],
  )

  const handleAddImage = useCallback(
    (file) => {
      const w = 300
      const h = 220
      addMediaItem('image', file, { width: w, height: h, ...spawnPosFor(w, h) })
    },
    [addMediaItem, spawnPosFor],
  )

  const handleAddVideo = useCallback(
    (file) => {
      const w = 360
      const h = 240
      addMediaItem('video', file, {
        width: w,
        height: h,
        loop: true,
        muted: true,
        ...spawnPosFor(w, h),
      })
    },
    [addMediaItem, spawnPosFor],
  )

  const handleAddNote = useCallback(() => {
    const w = 220
    const h = 180
    // No `color` field → NoteCard falls back to var(--note-bg-default)
    // so freshly-added notes follow the active theme. Existing notes
    // keep whatever color was previously persisted.
    addItem('note', {
      text: '',
      width: w,
      height: h,
      ...spawnPosFor(w, h),
    })
  }, [addItem, spawnPosFor])

  // Variant of handleAddNote used by the Ctrl+Shift+N keyboard shortcut.
  // Always centers via `{ center: true }`, even outside Desktop Mode,
  // so a keyboard-spawned note lands in a predictable place no matter
  // what mode the user is in. The toolbar's "+ Note" button keeps
  // using the mode-aware handleAddNote so the existing UX is unchanged.
  const handleAddNoteCentered = useCallback(() => {
    const w = 220
    const h = 180
    // See handleAddNote — same theme-aware default note color.
    addItem('note', {
      text: '',
      width: w,
      height: h,
      ...spawnPosFor(w, h, { center: true }),
    })
  }, [addItem, spawnPosFor])

  const handleAddLink = useCallback(
    (url, title, description) => {
      // Pick a default size that fits the link's preview kind: 16:9-ish for
      // YouTube / direct video, taller for images, compact for plain web.
      const { width, height } = defaultLinkSize(url)
      addItem('link', { url, title, description, width, height, ...spawnPosFor(width, height) })
    },
    [addItem, spawnPosFor],
  )

  // Pin a real folder as a card (Electron only). The folder never moves —
  // muraldesk hides its desktop icon (OS hidden attribute, reversible,
  // recorded in a manifest that the uninstaller also restores) and the
  // card becomes the folder's home on the mural. Every pin requires an
  // explicit user gesture (drop or picker) plus a confirm; imports can
  // never trigger a hide.
  const pinFolder = useCallback(
    async (folderPath, pos) => {
      const bridge = window.muraldesk
      if (!bridge?.folderHide) return
      const info = await bridge.folderInfo(folderPath)
      if (!info?.exists || !info.isDirectory) {
        toast('That is not a folder that muraldesk can pin.', { variant: 'error' })
        return
      }
      const isWin = bridge.platform === 'win32'
      const normKey = isWin ? folderPath.toLowerCase() : folderPath
      if (
        itemsRef.current.some(
          (i) =>
            i.type === 'folder' &&
            typeof i.path === 'string' &&
            (isWin ? i.path.toLowerCase() : i.path) === normKey,
        )
      ) {
        toast(`"${info.name}" is already pinned.`, { variant: 'warn' })
        return
      }
      // The checkbox lets the user optionally hide the desktop icon too.
      // Default is OFF: hiding the icon can make a first-time user think
      // the folder was lost, so opt-in only. Un-hiding later is instant
      // regardless of folder size (a single attribute flip, contents
      // untouched).
      const ans = await confirm(
        `Pin "${info.name}" to muraldesk?\n\nThe folder never moves — it stays exactly where it is. Optionally hide its desktop icon too; ejecting the card (or uninstalling muraldesk) brings it right back, instantly.`,
        {
          title: 'Pin folder',
          confirmLabel: 'Pin folder',
          checkbox: { label: 'Also hide its desktop icon while pinned', default: false },
        },
      )
      if (!ans.confirmed) return
      const wantHide = ans.checked

      let hidden = false
      if (wantHide) {
        const res = await bridge.folderHide(folderPath)
        if (res?.ok) {
          hidden = true
        } else if (res?.reason === 'protected') {
          toast(
            "That folder can't be hidden — it's a system location (Desktop, user profile, drive root, …). Pin it without hiding, or choose a different folder.",
            { variant: 'error' },
          )
          return
        } else {
          // Unsupported platform / attribute failure: still useful as a
          // plain shortcut card, just without the icon-hiding.
          toast('Could not hide the folder icon — pinned as a visible shortcut instead.', {
            variant: 'warn',
          })
        }
      }

      const w = 180
      const h = 150
      addItem('folder', {
        path: folderPath,
        label: info.name,
        // Records whether WE hid it, so eject/clear/import only un-hide
        // folders that were actually hidden.
        hidden,
        width: w,
        height: h,
        ...(pos && Number.isFinite(pos.x)
          ? { x: Math.max(20, Math.round(pos.x)), y: Math.max(20, Math.round(pos.y)) }
          : spawnPosFor(w, h, { center: true })),
      })
      toast(
        hidden
          ? `"${info.name}" pinned — its desktop icon is hidden until you eject it.`
          : `"${info.name}" pinned (its desktop icon stays visible).`,
        { variant: 'success' },
      )
    },
    [addItem, spawnPosFor, toast, confirm],
  )

  // Toolbar "Folder" pill → native directory picker → same pin flow as
  // drag-and-drop. The picker is also the reliable path while the window
  // is a click-through overlay.
  const handleAddFolder = useCallback(async () => {
    const p = await window.muraldesk?.folderPick?.()
    if (p) await pinFolder(p)
  }, [pinFolder])

  // Drag-and-drop from the OS file manager:
  //   - Electron: folders pin as folder cards; image/video files become media cards.
  //   - Web/PWA:  image/video files become media cards (matching EmptyState copy).
  //
  // Click-through wrinkle (Electron): an OS (OLE) drop never reaches a window
  // that is ignoring mouse events, so on dragenter we force click-through OFF
  // for the duration of the drag and show a drop overlay.
  const [dropActive, setDropActive] = useState(false)
  useEffect(() => {
    const bridge = isElectron ? window.muraldesk : null
    let depth = 0
    const DRAG_TOKEN = 'drag-drop'
    const setForce = (active) => {
      if (!isElectron) return
      window.dispatchEvent(
        new CustomEvent('muraldesk:force-interactive', { detail: { active, token: DRAG_TOKEN } }),
      )
    }
    const hasFiles = (e) =>
      !!e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')
    const onDragEnter = (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      depth += 1
      setDropActive(true)
      setForce(true)
    }
    const onDragOver = (e) => {
      if (hasFiles(e)) e.preventDefault()
    }
    const endDrag = () => {
      depth = 0
      setDropActive(false)
      setForce(false)
    }
    const onDragLeave = (e) => {
      if (!hasFiles(e)) return
      depth = Math.max(0, depth - 1)
      if (depth === 0) endDrag()
    }
    const onDrop = async (e) => {
      if (!hasFiles(e)) return
      e.preventDefault()
      setDropActive(false)
      depth = 0
      const files = Array.from(e.dataTransfer.files)
      // Capture drop coords now — `e` is reused/nulled after the handler
      // returns, and the loop below awaits confirm dialogs.
      const dropX = e.clientX
      const dropY = e.clientY
      try {
        // Stagger multiple drops so cards don't stack perfectly.
        let offset = 0
        for (const file of files) {
          const p = bridge?.getPathForFile?.(file)
          const pos = {
            x: Math.max(16, Math.min(window.innerWidth - 160, dropX + offset)),
            y: Math.max(72, Math.min(window.innerHeight - 120, dropY + offset)),
          }
          const info = p ? await bridge.folderInfo(p) : null
          if (info?.isDirectory) {
            // Sequential awaits so each folder's confirm dialog opens after
            // the previous one settles (the confirm provider is single-dialog).
            await pinFolder(p, pos)
          } else if (file.type && file.type.startsWith('image/')) {
            addMediaItem('image', file, { width: 300, height: 220, ...pos })
          } else if (file.type && file.type.startsWith('video/')) {
            addMediaItem('video', file, {
              width: 360,
              height: 240,
              loop: true,
              muted: true,
              ...pos,
            })
          } else {
            toast(
              isElectron
                ? `"${file.name}" skipped — drop folders, images, or videos.`
                : `"${file.name}" skipped — drop images or videos.`,
              { variant: 'warn' },
            )
          }
          offset += 28
        }
      } finally {
        setForce(false)
      }
    }
    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('drop', onDrop)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('drop', onDrop)
      setForce(false)
    }
  }, [isElectron, pinFolder, addMediaItem, toast])

  // Tidy: shelf-pack every item left-to-right, top-to-bottom into the
  // visible viewport area, preserving each item's width/height. Only
  // x/y are updated, via the same `updateItem` API the drag/resize
  // handlers already use — so the change persists through the normal
  // useBoard → localStorage path with zero new storage code. Items are
  // tidied in their current array order (which already reflects the
  // user's add / duplicate ordering); we don't re-sort by size, color,
  // or kind so the result feels predictable.
  //
  // Layout area: x ∈ [PAD_X, vw - PAD_X], y ∈ [TOP_Y, vh - PAD_Y].
  // TOP_Y = 130 reserves the top-center toolbar pill on web; in
  // Electron transparent overlay the toolbar sits in the same band so
  // the same reservation works there. Spacing between cards is GAP px
  // on both axes. If a single item is wider than the available width
  // (e.g. user resized a card to fill a huge monitor and then shrank
  // their window), we still place it on its own row at x = PAD_X — we
  // never silently shrink anyone's card.
  //
  // Confirmation gate: > 10 items prompts before applying. Tidy is a
  // single undo step (see updateItems) so it's reversible as well.
  const handleTidy = useCallback(async () => {
    if (!items.length) return
    if (items.length > 10) {
      const ok = await confirm(
        `Tidy will rearrange ${items.length} items into a clean grid. Continue?`,
        { title: 'Tidy board', confirmLabel: 'Tidy' },
      )
      if (!ok) return
    }
    const PAD_X = 24
    const TOP_Y = 130
    const GAP = 24
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280
    const maxRight = Math.max(PAD_X + 200, vw - PAD_X)
    let cursorX = PAD_X
    let cursorY = TOP_Y
    let rowHeight = 0
    // Collect all position changes, then apply them as ONE batch so the
    // whole Tidy is a single undo step (and a single re-render pass).
    const moves = []
    for (const it of items) {
      const w = it.width || 200
      const h = it.height || 140
      // Wrap to a new shelf if this item won't fit the remainder of
      // the current row (and we've already placed at least one item
      // on this row — otherwise an oversize item just lives alone).
      if (cursorX !== PAD_X && cursorX + w > maxRight) {
        cursorX = PAD_X
        cursorY += rowHeight + GAP
        rowHeight = 0
      }
      const nx = Math.round(cursorX)
      const ny = Math.round(cursorY)
      // Skip items already in place — avoids redundant work on an
      // already-tidy board.
      if (nx !== it.x || ny !== it.y) {
        moves.push({ id: it.id, changes: { x: nx, y: ny } })
      }
      cursorX += w + GAP
      if (h > rowHeight) rowHeight = h
    }
    updateItems(moves)
  }, [items, updateItems, confirm])

  const handleSampleBoard = useCallback(() => {
    // Always use the minimal sample (one image, one link, one small
    // sticky note centered on the current viewport). The previous
    // "rich" 3×3 grid included two onboarding-style note panels
    // (Welcome / Local-first) that felt like tutorial overlays
    // disguised as user content — wrong tone for a visual mural,
    // and the grid also overflowed below 1280×720 viewports. The
    // minimal layout reads as real mural content on every build
    // (Electron Desktop Mode, normal-window Electron, web/PWA).
    addItems(buildSampleItems({ minimal: true }))
  }, [addItems])

  // Export / backup / import flows (layout JSON, portable .muraldesk.json
  // backup, auto-detecting import) — see src/hooks/useBoardIO.js.
  const handleClearSelection = useCallback(() => setSelectedId(null), [])
  const { handleExport, handleExportBackup, handleImport } = useBoardIO({
    items,
    exportLayout,
    importLayout,
    toast,
    confirm,
    onAfterImport: handleClearSelection,
    onBeforeReplace: handleBeforeReplace,
  })

  // Global keyboard shortcuts (chords, undo/redo, arrow-key nudge, Esc,
  // Delete, `?`). See src/hooks/useKeyboardShortcuts.js for the full map.
  // Delete goes through handleRemoveItem so removing a folder card via
  // the keyboard also un-hides the real folder.
  useKeyboardShortcuts({
    items,
    selectedId,
    setSelectedId,
    removeItem: handleRemoveItem,
    updateItem,
    undo,
    redo,
    isElectron,
    toggleFullscreen,
    desktopMode,
    setDesktopMode,
    toggleDesktopMode,
    focusedItemId,
    setFocusedItemId,
    setManualToolbarOverride,
    onAddNoteCentered: handleAddNoteCentered,
    toolbarRef,
    setShortcutsOpen,
  })

  // Click on empty canvas deselects.
  const handleOpenShortcuts = useCallback(() => setShortcutsOpen(true), [])
  function handleCanvasMouseDown(e) {
    if (e.target === e.currentTarget || e.target === boardLayerRef.current) setSelectedId(null)
  }

  // In Electron transparent-overlay mode we paint NOTHING on the canvas
  // background — no bg color, no ambient gradients, no grid, no empty-
  // state hero. Only pinned items and the floating toolbar are visible
  // on top of the user's desktop. The web/PWA build keeps the themed
  // canvas with its subtle grid and first-run workspace hint.
  return (
    <div
      onMouseDown={handleCanvasMouseDown}
      style={{
        width: '100vw',
        height: '100vh',
        position: 'relative',
        overflow: 'hidden',
        background: isElectron ? 'transparent' : 'var(--bg)',
      }}
    >
      {!isElectron && (
        <>
          {/* Soft ambient glow + grid (purely decorative, never intercepts pointer) */}
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `
                radial-gradient(circle at 20% 30%, var(--canvas-glow-1) 0%, transparent 60%),
                radial-gradient(circle at 80% 70%, var(--canvas-glow-2) 0%, transparent 60%)
              `,
              pointerEvents: 'none',
            }}
          />
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              backgroundImage: `
                linear-gradient(var(--canvas-grid) 1px, transparent 1px),
                linear-gradient(90deg, var(--canvas-grid) 1px, transparent 1px)
              `,
              backgroundSize: '40px 40px',
              pointerEvents: 'none',
            }}
          />
        </>
      )}

      {items.length === 0 && !isElectron && (
        <EmptyState onSampleBoard={handleSampleBoard} onAddNote={handleAddNote} />
      )}

      {/*
        Dedicated stacking context (zIndex: 1, isolation: isolate) guarantees
        cards can never paint above the toolbar (9999), Focus overlay (9990,
        portaled to document.body), dialogs (99999), or toasts (100001).
        react-rnd's bounds="parent" still spans the full viewport.
      */}
      <div
        ref={boardLayerRef}
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 1,
          isolation: 'isolate',
          pointerEvents: 'none',
        }}
      >
        {items.map((item) => (
          // Per-item boundary: a single malformed card (bad imported data,
          // a broken embed) fails silently (fallback={null}) instead of
          // crashing the whole board. We log which item id died for
          // local debugging.
          <ErrorBoundary
            key={item.id}
            fallback={null}
            onError={(err) => console.error(`[muraldesk] Item ${item.id} failed to render:`, err)}
          >
            <BoardItem
              item={item}
              selected={selectedId === item.id}
              onUpdate={updateItem}
              onRemove={handleRemoveItem}
              onFocus={bringToFront}
              onSelect={setSelectedId}
              onDuplicate={duplicateItem}
              onHoverChange={handleItemHoverChange}
              snap={snap}
              snapGrid={snapGrid}
              boardOpacity={boardOpacity}
              focused={focusedItemId === item.id}
              // BoardItem itself skips Focus mode for notes (both on
              // double-click and in the overlay), so the same stable
              // callback is safe to pass for every item type.
              onRequestFocus={handleRequestFocus}
              onExitFocus={handleExitFocus}
              isElectron={isElectron}
            />
          </ErrorBoundary>
        ))}
      </div>

      <Toolbar
        ref={toolbarRef}
        onAddImage={handleAddImage}
        onAddVideo={handleAddVideo}
        onAddNote={handleAddNote}
        onAddLink={handleAddLink}
        onAddFolder={handleAddFolder}
        onClear={handleClearBoard}
        onSampleBoard={handleSampleBoard}
        onTidy={handleTidy}
        onUndo={undo}
        onRedo={redo}
        canUndo={canUndo}
        canRedo={canRedo}
        onExport={handleExport}
        onExportBackup={handleExportBackup}
        onImport={handleImport}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        isElectron={isElectron}
        desktopMode={desktopMode}
        onToggleDesktopMode={toggleDesktopMode}
        displayMode={displayMode}
        onToggleDisplayMode={toggleDisplayMode}
        hasItems={items.length > 0}
        anyItemHovered={anyItemHovered}
        snap={snap}
        onToggleSnap={toggleSnap}
        boardOpacity={boardOpacity}
        onCycleBoardOpacity={cycleBoardOpacity}
        focusMode={focusMode}
        onToggleFocusMode={toggleFocusMode}
        themeMode={themeMode}
        themeAccent={themeAccent}
        onCycleThemeMode={cycleThemeMode}
        onCycleThemeAccent={cycleThemeAccent}
        onMinimizeWindow={handleMinimize}
        onCloseWindow={handleClose}
        manualOverride={manualToolbarOverride}
        onOpenShortcuts={handleOpenShortcuts}
      />

      {/* Drop overlay — visible while an Explorer drag is over the window.
          Purely visual (pointerEvents none): the drop itself is handled by
          the window-level listeners, and click-through was already forced
          off on dragenter so the OLE drop reaches us anywhere. */}
      {dropActive && (
        <div
          aria-hidden
          style={{
            position: 'fixed',
            inset: 10,
            zIndex: 99998,
            pointerEvents: 'none',
            border: '2px dashed var(--accent)',
            borderRadius: 'var(--radius-lg)',
            background: 'rgba(var(--accent-rgb), 0.06)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            animation: 'muraldesk-overlay-in var(--t-fast) var(--ease-out)',
          }}
        >
          <div
            style={{
              padding: '10px 18px',
              borderRadius: 'var(--radius-pill)',
              background: 'var(--surface-glass-strong)',
              border: '1px solid var(--accent)',
              color: 'var(--text)',
              fontSize: 13.5,
              fontWeight: 600,
              boxShadow: 'var(--shadow)',
            }}
          >
            Drop to pin — {isElectron ? 'folders hide from the desktop, ' : ''}images &amp; videos
            become cards
          </div>
        </div>
      )}

      <ShortcutsModal
        open={shortcutsOpen}
        onClose={() => setShortcutsOpen(false)}
        isElectron={isElectron}
      />

      {/* Persistence warning. Shown when a board write failed — most
          importantly on localStorage quota exhaustion, where edits stop
          being saved silently. Non-blocking, dismissible, and rendered
          above everything so the user notices before losing work. */}
      {storageError && (
        <div
          role="alert"
          style={{
            position: 'fixed',
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100000,
            maxWidth: 'min(560px, calc(100vw - 32px))',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 12,
            padding: '12px 14px',
            borderRadius: 'var(--radius)',
            background: 'var(--surface-glass-strong)',
            border: '1px solid var(--danger)',
            boxShadow: 'var(--shadow)',
            backdropFilter: 'blur(12px)',
            color: 'var(--text)',
            fontSize: 13,
            lineHeight: 1.4,
          }}
        >
          <span aria-hidden style={{ fontSize: 16 }}>
            ⚠️
          </span>
          <span style={{ flex: 1 }}>
            {storageError === 'quota'
              ? 'Local storage is full — new changes aren’t being saved. Export a backup, then use Clear to free space.'
              : 'Couldn’t save your board to local storage. Recent changes may not persist across a refresh.'}
          </span>
          <button
            onClick={dismissStorageError}
            aria-label="Dismiss warning"
            style={{
              background: 'transparent',
              color: 'var(--text-muted)',
              fontSize: 16,
              lineHeight: 1,
              padding: 2,
            }}
          >
            ×
          </button>
        </div>
      )}
    </div>
  )
}
