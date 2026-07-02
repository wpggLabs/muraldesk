import { useEffect, useState } from 'react'
import { useToast } from '../common/ToastProvider'

// A pinned real folder (Electron-only feature; see the hide-in-place notes
// in electron/main.cjs). The card is a live pointer: the folder never moves
// from its original path — muraldesk only hides its desktop icon while the
// card exists. Double-click (or the Open button) opens the folder in the OS
// file manager; Eject un-hides it and removes the card via the same
// onRemove path the mini-toolbar ✕ uses (App un-hides on ANY removal, so
// the two affordances are equivalent — Eject just makes the semantics
// discoverable).
//
// States:
//   loading  → brief; folderInfo round-trip in flight
//   ok       → icon + name + path, Open/Eject affordances on hover
//   missing  → folder no longer exists at the recorded path (moved/deleted
//              outside muraldesk); card shows a clear broken state and
//              Eject still works (removes the card + clears the manifest
//              entry — main treats un-hiding a missing path as success).
export default function FolderCard({ item, hovered, onRemove }) {
  const { toast, confirm } = useToast()
  const bridge = typeof window !== 'undefined' ? window.muraldesk : undefined

  const [info, setInfo] = useState(null)

  // Refresh folder metadata on mount and whenever the window regains
  // focus — the folder can be renamed/deleted in Explorer at any time,
  // and refocus is the natural moment the user returns from doing that.
  useEffect(() => {
    if (!bridge?.folderInfo || !item.path) return undefined
    let cancelled = false
    const refresh = () => {
      bridge
        .folderInfo(item.path)
        .then((res) => {
          if (!cancelled) setInfo(res)
        })
        .catch(() => {})
    }
    refresh()
    window.addEventListener('focus', refresh)
    return () => {
      cancelled = true
      window.removeEventListener('focus', refresh)
    }
  }, [bridge, item.path])

  const missing = info ? !info.exists || !info.isDirectory : false
  const name = item.label || (info && info.name) || 'Folder'

  async function handleOpen() {
    if (!bridge?.folderOpen) return
    const res = await bridge.folderOpen(item.path)
    if (!res?.ok) {
      toast(
        res?.reason === 'missing'
          ? `"${name}" no longer exists at its original location.`
          : `Could not open "${name}".`,
        { variant: 'error' },
      )
      // Re-check so the card flips to its missing state immediately.
      bridge
        .folderInfo?.(item.path)
        .then(setInfo)
        .catch(() => {})
    }
  }

  async function handleEject() {
    const ok = await confirm(
      missing
        ? `Remove the card for "${name}"? (The folder itself is already gone from its original location.)`
        : `Eject "${name}"? The folder reappears on your desktop at its original location.`,
      { title: 'Eject folder', confirmLabel: 'Eject' },
    )
    if (!ok) return
    // App's removal path un-hides folder items before removing the card,
    // so a single onRemove is the complete eject.
    onRemove && onRemove(item.id)
  }

  return (
    <div
      onDoubleClick={handleOpen}
      title={missing ? `${item.path} (missing)` : item.path}
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        padding: 12,
        background: 'var(--surface)',
        userSelect: 'none',
      }}
    >
      {/* OS folder icon when available; glyph fallback otherwise. */}
      {info?.icon ? (
        <img
          src={info.icon}
          alt=""
          draggable={false}
          style={{
            width: 44,
            height: 44,
            objectFit: 'contain',
            filter: missing ? 'grayscale(1) opacity(0.5)' : 'none',
          }}
        />
      ) : (
        <span aria-hidden style={{ fontSize: 38, lineHeight: 1, opacity: missing ? 0.4 : 1 }}>
          📁
        </span>
      )}

      <div
        style={{
          maxWidth: '100%',
          textAlign: 'center',
          fontSize: 12.5,
          fontWeight: 600,
          color: missing ? 'var(--text-dim)' : 'var(--text)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {name}
      </div>

      {missing && (
        <div
          style={{
            fontSize: 10.5,
            color: 'var(--danger)',
            background: 'var(--danger-soft)',
            borderRadius: 'var(--radius-pill)',
            padding: '2px 8px',
          }}
        >
          Folder missing
        </div>
      )}

      {/* Hover affordances. .no-drag so clicks never start a card drag. */}
      <div
        className="no-drag"
        style={{
          display: 'flex',
          gap: 6,
          opacity: hovered ? 1 : 0,
          pointerEvents: hovered ? 'auto' : 'none',
          transition: 'opacity var(--t-fast) var(--ease-out)',
        }}
      >
        {!missing && (
          <ActionBtn onClick={handleOpen} title="Open in file manager (double-click)">
            Open
          </ActionBtn>
        )}
        <ActionBtn
          onClick={handleEject}
          title="Un-hide the folder on your desktop and remove this card"
        >
          Eject
        </ActionBtn>
      </div>
    </div>
  )
}

function ActionBtn({ children, onClick, title }) {
  const [hov, setHov] = useState(false)
  return (
    <button
      type="button"
      className="no-drag"
      title={title}
      onClick={(e) => {
        e.stopPropagation()
        onClick && onClick()
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        background: hov ? 'var(--btn-hover-strong)' : 'var(--btn-idle)',
        color: hov ? 'var(--text)' : 'var(--text-muted)',
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-pill)',
        padding: '3px 10px',
        fontSize: 11,
        fontWeight: 500,
        cursor: 'pointer',
        transition: 'background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out)',
      }}
    >
      {children}
    </button>
  )
}
