import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'

// In-app notification + confirmation system, replacing the native
// alert() / confirm() dialogs (which ignore the theme, block the main
// thread, and aren't styleable). Provides:
//
//   toast(message, { variant, duration })  → non-blocking notification
//   confirm(message, { title, confirmLabel, danger })  → Promise<boolean>
//
// Both are exposed through useToast(). The provider renders a top-center
// toast stack and a single modal-confirm dialog on top of everything.

const ToastContext = createContext(null)

let nextId = 0

const VARIANT_BORDER = {
  info: 'var(--border-strong)',
  success: 'var(--success)',
  warn: 'var(--accent)',
  error: 'var(--danger)',
}

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)
  // Holds the resolve() of the pending confirm() promise so the modal
  // buttons can settle it.
  const resolverRef = useRef(null)

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const toast = useCallback(
    (message, opts = {}) => {
      const id = ++nextId
      const variant = opts.variant || 'info'
      const duration = opts.duration ?? 5000
      setToasts((prev) => [...prev, { id, message, variant }])
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration)
      }
      return id
    },
    [dismiss],
  )

  // Tracks whether the current dialog carries a checkbox and its live
  // checked value, so settle() can shape the resolved value without
  // depending on render state.
  const hasCheckboxRef = useRef(false)
  const checkedRef = useRef(false)

  // Promise-based confirm. Without a checkbox it resolves a boolean
  // (true = confirmed). With `opts.checkbox = { label, default }` it
  // resolves `{ confirmed, checked }` so a single dialog can capture a
  // yes/no plus one option (e.g. "Pin folder" + "hide its desktop icon").
  // Only one dialog shows at a time; a second call while one is open
  // resolves negatively right away to avoid stacking.
  const confirm = useCallback((message, opts = {}) => {
    const cb = opts.checkbox
    if (resolverRef.current) {
      return Promise.resolve(cb ? { confirmed: false, checked: !!cb.default } : false)
    }
    hasCheckboxRef.current = !!cb
    checkedRef.current = cb ? !!cb.default : false
    return new Promise((resolve) => {
      resolverRef.current = resolve
      setDialog({
        message,
        title: opts.title || 'Confirm',
        confirmLabel: opts.confirmLabel || 'Confirm',
        cancelLabel: opts.cancelLabel || 'Cancel',
        danger: !!opts.danger,
        checkboxLabel: cb ? cb.label : null,
        checked: cb ? !!cb.default : false,
      })
    })
  }, [])

  const settle = useCallback((confirmed) => {
    const resolve = resolverRef.current
    resolverRef.current = null
    const hasCb = hasCheckboxRef.current
    const checked = checkedRef.current
    hasCheckboxRef.current = false
    setDialog(null)
    if (resolve) resolve(hasCb ? { confirmed, checked } : confirmed)
  }, [])

  // While the confirm dialog is open: Esc cancels, and Tab is trapped
  // inside the dialog's buttons so keyboard focus can't wander into the
  // board underneath. Capture phase + stopPropagation so the app's
  // global Esc handler (deselect / exit Desktop Mode) never also fires
  // from the same keypress.
  const dialogRef = useRef(null)
  useEffect(() => {
    if (!dialog) return undefined
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        e.stopPropagation()
        settle(false)
        return
      }
      if (e.key === 'Tab') {
        const root = dialogRef.current
        if (!root) return
        const focusables = root.querySelectorAll('button')
        if (!focusables.length) return
        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        if (!root.contains(document.activeElement)) {
          e.preventDefault()
          first.focus()
        } else if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => document.removeEventListener('keydown', onKey, true)
  }, [dialog, settle])

  // In the Electron transparent overlay the window is click-through over
  // empty areas. A confirm dialog rendered over empty canvas would be
  // dead to the mouse (its buttons unclickable) unless we tell the
  // click-through hook to keep the window interactive while it's open.
  // We fire the same `muraldesk:force-interactive` event NoteCard uses —
  // this flips click-through OFF immediately, without waiting for a
  // mousemove (critical after a drag-drop, where the cursor is often
  // stationary over the freshly-opened dialog). The interactive markers
  // on the dialog DOM below are the belt to this suspenders.
  useEffect(() => {
    if (!dialog) return undefined
    if (typeof window === 'undefined') return undefined
    const token = 'confirm-dialog'
    window.dispatchEvent(
      new CustomEvent('muraldesk:force-interactive', { detail: { active: true, token } }),
    )
    try {
      window.muraldesk?.setIgnoreMouseEvents?.(false)
    } catch {
      /* ignore bridge failures */
    }
    return () => {
      window.dispatchEvent(
        new CustomEvent('muraldesk:force-interactive', { detail: { active: false, token } }),
      )
    }
  }, [dialog])

  const api = useMemo(() => ({ toast, confirm }), [toast, confirm])

  return (
    <ToastContext.Provider value={api}>
      {children}

      {/* Toast stack — anchored at bottom-center so it never obscures the top toolbar. */}
      <div
        aria-live="polite"
        style={{
          position: 'fixed',
          bottom: 18,
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 100000,
          display: 'flex',
          flexDirection: 'column-reverse',
          gap: 8,
          maxWidth: 'min(560px, calc(100vw - 32px))',
          width: 'max-content',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role={t.variant === 'error' ? 'alert' : 'status'}
            // Marked interactive so the dismiss × is clickable in the
            // Electron click-through overlay when the cursor is over it.
            data-muraldesk-interactive="true"
            style={{
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'flex-start',
              gap: 10,
              padding: '10px 12px',
              borderRadius: 'var(--radius)',
              background: 'var(--surface-glass-strong)',
              border: `1px solid ${VARIANT_BORDER[t.variant] || 'var(--border-strong)'}`,
              boxShadow: 'var(--shadow)',
              backdropFilter: 'blur(12px)',
              color: 'var(--text)',
              fontSize: 13,
              lineHeight: 1.4,
              animation: 'muraldesk-fade-in var(--t-med) var(--ease-out)',
            }}
          >
            <span style={{ flex: 1, whiteSpace: 'pre-wrap' }}>{t.message}</span>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss"
              style={{
                background: 'transparent',
                color: 'var(--text-muted)',
                fontSize: 15,
                lineHeight: 1,
                padding: 2,
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>

      {/* Confirm modal */}
      {dialog && (
        <div
          role="presentation"
          // Interactive marker so the click-through hit-test keeps the
          // whole modal (backdrop + dialog) clickable in the Electron
          // overlay — clicking the backdrop cancels, clicking the dialog
          // uses its buttons.
          data-muraldesk-interactive="true"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) settle(false)
          }}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 100001,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 24,
            background: 'rgba(0,0,0,0.45)',
            backdropFilter: 'blur(2px)',
            animation: 'muraldesk-overlay-in var(--t-med) var(--ease-out)',
          }}
        >
          <div
            ref={dialogRef}
            role="alertdialog"
            aria-modal="true"
            aria-label={dialog.title}
            style={{
              width: 'min(440px, 100%)',
              padding: 20,
              borderRadius: 'var(--radius-lg)',
              background: 'var(--surface)',
              border: '1px solid var(--border-strong)',
              boxShadow: 'var(--shadow-lg)',
              animation: 'muraldesk-dialog-in var(--t-med) var(--ease-out)',
            }}
          >
            <div style={{ fontSize: 15, fontWeight: 600, marginBottom: 8 }}>{dialog.title}</div>
            <div
              style={{
                fontSize: 13,
                lineHeight: 1.5,
                color: 'var(--text-muted)',
                whiteSpace: 'pre-wrap',
                marginBottom: dialog.checkboxLabel ? 12 : 18,
              }}
            >
              {dialog.message}
            </div>
            {dialog.checkboxLabel && (
              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  marginBottom: 18,
                  fontSize: 13,
                  color: 'var(--text)',
                  cursor: 'pointer',
                  userSelect: 'none',
                }}
              >
                <input
                  type="checkbox"
                  defaultChecked={dialog.checked}
                  onChange={(e) => {
                    checkedRef.current = e.target.checked
                  }}
                  style={{ width: 15, height: 15, accentColor: 'var(--accent)', cursor: 'pointer' }}
                />
                {dialog.checkboxLabel}
              </label>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button
                onClick={() => settle(false)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 'var(--radius)',
                  background: 'var(--btn-idle)',
                  color: 'var(--text)',
                  fontSize: 13,
                }}
              >
                {dialog.cancelLabel}
              </button>
              <button
                autoFocus
                onClick={() => settle(true)}
                style={{
                  padding: '8px 14px',
                  borderRadius: 'var(--radius)',
                  background: dialog.danger ? 'var(--danger)' : 'var(--accent)',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                {dialog.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}
    </ToastContext.Provider>
  )
}

// Always returns a usable API. If the provider is somehow absent (e.g. a
// unit test rendering a component in isolation), fall back to the native
// dialogs so calls still work rather than throwing.
export function useToast() {
  const ctx = useContext(ToastContext)
  if (ctx) return ctx
  return {
    toast: (msg) => {
      if (typeof window !== 'undefined') window.alert(msg)
    },
    confirm: (msg) => Promise.resolve(typeof window !== 'undefined' ? window.confirm(msg) : false),
  }
}
