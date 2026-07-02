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
  // `item.hidden === false` = pinned as a pointer (desktop icon left
  // visible); anything else means we hid it and eject restores the icon.
  const wasHidden = item.hidden !== false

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
    const message = missing
      ? `Remove the card for "${name}"? (The folder itself is already gone from its original location.)`
      : wasHidden
        ? `Eject "${name}"? Its desktop icon reappears at the original location — instantly, no matter how large the folder is.`
        : `Remove the card for "${name}"? The folder stays exactly where it is (its desktop icon was never hidden).`
    const ok = await confirm(message, {
      title: wasHidden && !missing ? 'Eject folder' : 'Remove card',
      confirmLabel: wasHidden && !missing ? 'Eject' : 'Remove',
    })
    if (!ok) return
    // App's removal path un-hides folder items that were hidden before
    // removing the card, so a single onRemove is the complete eject.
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
      {/* A clean, brand-consistent folder glyph — a real folder shape
          rather than the OS's generic "storage" icon. Dims when the
          folder is missing. */}
      <FolderGlyph missing={missing} />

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
          title={
            wasHidden
              ? 'Un-hide the folder on your desktop and remove this card'
              : 'Remove this card (the folder stays where it is)'
          }
        >
          {wasHidden && !missing ? 'Eject' : 'Remove'}
        </ActionBtn>
      </div>
    </div>
  )
}

// Classic folder shape in the app's accent color — reads unmistakably
// as "a folder" (unlike the OS generic file-type icon, which can look
// like a drive/storage tile). Two-tone: a darker back tab + a lighter
// front flap, both driven by the live --accent token so it follows the
// user's chosen accent. Greyed + dimmed when the folder is missing.
function FolderGlyph({ missing }) {
  const back = missing ? 'var(--text-dim)' : 'rgb(var(--accent-rgb))'
  const front = missing ? 'var(--text-muted)' : 'var(--accent-hover)'
  return (
    <svg
      width="52"
      height="52"
      viewBox="0 0 48 48"
      fill="none"
      aria-hidden="true"
      style={{ opacity: missing ? 0.6 : 1, flexShrink: 0 }}
    >
      {/* Back panel + tab */}
      <path
        d="M5 13a3 3 0 0 1 3-3h9.2a3 3 0 0 1 2.1.9l2.4 2.4a3 3 0 0 0 2.1.9H40a3 3 0 0 1 3 3v18a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V13z"
        fill={back}
      />
      {/* Front flap, slightly offset for depth */}
      <path
        d="M5 20.5a3 3 0 0 1 3-3h32a3 3 0 0 1 3 3V36a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3V20.5z"
        fill={front}
      />
    </svg>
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
