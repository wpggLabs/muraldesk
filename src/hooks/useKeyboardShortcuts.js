import { useEffect } from 'react'

// Global keyboard shortcuts for the board. Extracted from App.jsx so the
// root component stays a thin composition layer; all behavior is identical
// to the original inline effect, plus arrow-key nudging.
//
//   Always-on (work even while typing in a note):
//     - Ctrl/Cmd + Shift + F → toggle fullscreen (Electron Desktop Mode
//                              overlay, or web Fullscreen API)
//   Electron-only always-on (the same chords clash with browser shortcuts
//   on web — Ctrl+Shift+T = Reopen closed tab, +N = New incognito,
//   +I = DevTools, +D = Bookmark all tabs, etc — so we gate them to the
//   Electron build to avoid advertising broken behavior in a browser tab):
//     - Ctrl/Cmd + Shift + D → toggle Desktop Mode
//     - Ctrl/Cmd + Shift + T → cycle toolbar override (auto → show → hide)
//     - Ctrl/Cmd + Shift + N → add a note near the center of the viewport
//     - Ctrl/Cmd + Shift + I → open the image file picker
//     - Ctrl/Cmd + Shift + V → open the video file picker
//     - Ctrl/Cmd + Shift + L → open the Add-Link dialog
//   Editable-gated (skip while typing in an input / textarea so note
//   editing keeps working):
//     - Ctrl/Cmd + Z / Shift+Z / Y → undo / redo board property edits
//     - Arrow keys → nudge the selected card 1 px (Shift = 16 px);
//                    locked cards don't move. Rapid nudges coalesce
//                    into a single undo step (useBoard's window).
//     - ? → toggle the shortcuts help modal
//     - Escape → close Focus mode, else exit Desktop Mode, then deselect
//     - Delete / Backspace → remove the selected card
export function useKeyboardShortcuts({
  items,
  selectedId,
  setSelectedId,
  removeItem,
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
  onAddNoteCentered,
  toolbarRef,
  setShortcutsOpen,
}) {
  useEffect(() => {
    function isEditableTarget(t) {
      if (!t) return false
      const tag = (t.tagName || '').toLowerCase()
      return tag === 'input' || tag === 'textarea' || t.isContentEditable
    }
    function onKey(e) {
      // Ctrl/Cmd + Shift + <letter> chord block. preventDefault is called
      // per-handler so the OS / browser shortcut never also fires (e.g.
      // Ctrl+Shift+I would otherwise open Electron's DevTools in dev).
      if (e.shiftKey && (e.ctrlKey || e.metaKey)) {
        const k = (e.key || '').toLowerCase()
        if (k === 'f') {
          e.preventDefault()
          toggleFullscreen()
          return
        }
        if (isElectron) {
          if (k === 'd') {
            e.preventDefault()
            toggleDesktopMode()
            return
          }
          if (k === 't') {
            e.preventDefault()
            // Tri-state cycle: null → 'show' → 'hide' → null.
            setManualToolbarOverride((prev) =>
              prev === null ? 'show' : prev === 'show' ? 'hide' : null,
            )
            return
          }
          if (k === 'n') {
            e.preventDefault()
            onAddNoteCentered()
            return
          }
          if (k === 'i') {
            e.preventDefault()
            toolbarRef.current?.openImagePicker?.()
            return
          }
          if (k === 'v') {
            e.preventDefault()
            toolbarRef.current?.openVideoPicker?.()
            return
          }
          if (k === 'l') {
            e.preventDefault()
            toolbarRef.current?.openLinkDialog?.()
            return
          }
        }
      }
      if (isEditableTarget(e.target)) return
      // Undo / redo for board property edits (move, resize, style, note,
      // Tidy). Gated behind the isEditableTarget check above so that
      // Ctrl/Cmd+Z inside a note still performs native text undo.
      if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault()
        if (e.shiftKey) redo()
        else undo()
        return
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault()
        redo()
        return
      }
      // Arrow-key nudge for the selected card. Clamped to the same
      // viewport bounds react-rnd enforces for drags (bounds="parent"),
      // so a nudge can never push a card somewhere a drag couldn't.
      // Editable-gated (above), so arrows inside a note still move the
      // text caret. Uses the same updateItem path as drag-stop, so
      // nudges persist and coalesce into one undo step.
      if (selectedId && e.key.startsWith('Arrow') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const it = items.find((i) => i.id === selectedId)
        if (!it || it.locked) return
        e.preventDefault()
        const step = e.shiftKey ? 16 : 1
        const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
        const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
        if (!dx && !dy) return
        const vw = window.innerWidth
        const vh = window.innerHeight
        // Functional update: the math runs against the LATEST item state
        // inside the reducer, so rapid nudges (key auto-repeat, several
        // events in one React batch) compose instead of last-write-wins
        // from a stale closure.
        updateItem(it.id, (cur) => ({
          x: Math.min(Math.max(0, cur.x + dx), Math.max(0, vw - (cur.width || 60))),
          y: Math.min(Math.max(0, cur.y + dy), Math.max(0, vh - (cur.height || 40))),
        }))
        return
      }
      // `?` opens the shortcuts modal. The character `?` is what the
      // browser reports for Shift+/ on US/most layouts, and for the
      // dedicated `?` key on layouts that have one — so this works
      // universally without special-casing Shift+Slash.
      if (e.key === '?') {
        e.preventDefault()
        setShortcutsOpen((v) => !v)
        return
      }
      if (e.key === 'Escape') {
        // Esc priority order: close Focus mode first (most-recent
        // transient mode wins), then exit Desktop Mode, then deselect.
        // Each step returns so a single Esc only collapses one layer.
        if (focusedItemId) {
          setFocusedItemId(null)
          return
        }
        if (desktopMode) setDesktopMode(false)
        setSelectedId(null)
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault()
        removeItem(selectedId)
        setSelectedId(null)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [
    items,
    selectedId,
    setSelectedId,
    removeItem,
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
    onAddNoteCentered,
    toolbarRef,
    setShortcutsOpen,
  ])
}
