import { useState } from 'react'

// Shared toolbar building blocks — extracted from Toolbar.jsx so the main
// component file stays focused on layout/behavior rather than button
// styling. Used by the pill row, the More popover, and the link dialog.

export function Divider() {
  return (
    <div
      aria-hidden
      style={{
        width: 1,
        height: 18,
        background: 'var(--border)',
        margin: '0 5px',
      }}
    />
  )
}

export function PillBtn({
  icon,
  iconColor,
  label,
  onClick,
  danger,
  active,
  compact,
  title,
  disabled,
  ariaExpanded,
  ariaControls,
}) {
  const [hov, setHov] = useState(false)
  const bg = active
    ? 'var(--accent-soft)'
    : hov && !disabled
      ? danger
        ? 'var(--danger-soft)'
        : 'var(--btn-hover)'
      : 'transparent'
  const color = danger
    ? hov
      ? 'var(--danger)'
      : 'var(--text-muted)'
    : active
      ? 'var(--accent)'
      : hov && !disabled
        ? 'var(--text)'
        : 'var(--text-muted)'
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      title={title || label}
      aria-label={label}
      aria-pressed={active ? 'true' : undefined}
      aria-expanded={ariaExpanded}
      aria-controls={ariaControls}
      style={{
        background: bg,
        color,
        border: 'none',
        borderRadius: 'var(--radius-pill)',
        padding: compact ? '6px 10px' : '5px 11px',
        minHeight: 30,
        fontSize: 12.5,
        fontWeight: 500,
        letterSpacing: 0.05,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: compact ? 0 : 6,
        transition: 'background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out)',
        whiteSpace: 'nowrap',
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'default' : 'pointer',
        // Opt this clickable button OUT of the toolbar's window-drag
        // region. Without this, in the Electron frameless build the
        // OS would consume the click as a window-drag and the button
        // would never fire. No-op on the web build.
        WebkitAppRegion: 'no-drag',
      }}
    >
      <span style={{ fontSize: 13, lineHeight: 1, color: iconColor || undefined }}>{icon}</span>
      {!compact && <span>{label}</span>}
    </button>
  )
}

export const inputStyle = {
  background: 'var(--surface2)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)',
  padding: '9px 11px',
  color: 'var(--text)',
  fontSize: 13,
  width: '100%',
  transition:
    'border-color var(--t-fast) var(--ease-out), background var(--t-fast) var(--ease-out)',
}

export const cancelBtnStyle = {
  background: 'transparent',
  color: 'var(--text-muted)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-sm)',
  padding: '7px 16px',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  transition: 'background var(--t-fast) var(--ease-out), color var(--t-fast) var(--ease-out)',
}

export const submitBtnStyle = {
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
  borderRadius: 'var(--radius-sm)',
  padding: '7px 16px',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  // Glow follows the active accent via the rgb-triplet token.
  boxShadow: '0 4px 14px rgba(var(--accent-rgb), 0.32), inset 0 1px 0 rgba(255,255,255,0.12)',
  transition: 'background var(--t-fast) var(--ease-out)',
}
