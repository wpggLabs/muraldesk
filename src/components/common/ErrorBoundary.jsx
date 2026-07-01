import { Component } from 'react'

// Generic error boundary. React has no hook equivalent, so this stays a
// class component. Two usage modes:
//
//   1. Root boundary (main.jsx) — omit `fallback`. A render crash shows
//      a themed recovery panel with a Reload button instead of a blank
//      white screen over the user's desktop (especially important in the
//      Electron transparent overlay, where a white flash is jarring).
//
//   2. Per-item boundary (App wraps each BoardItem) — pass `fallback={null}`
//      so ONE malformed card (a bad imported item, a broken embed) fails
//      silently and is simply not drawn, rather than taking the whole
//      board down with it. `onError` lets the parent log which item died.
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    // Local-only logging (no telemetry). Helps diagnose from the devtools
    // console or an attached terminal without phoning home.
    console.error('[muraldesk] Render error caught by boundary:', error, info)
    this.props.onError?.(error, info)
  }

  handleReset = () => {
    this.setState({ error: null })
  }

  render() {
    if (!this.state.error) return this.props.children

    // Per-item boundaries pass an explicit fallback (usually null) so a
    // single bad card degrades to nothing instead of crashing the board.
    if (this.props.fallback !== undefined) return this.props.fallback

    // Root fallback: a self-contained recovery panel. Inline styles only
    // so it renders even if the stylesheet itself is implicated.
    return (
      <div
        role="alert"
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 16,
          padding: 24,
          textAlign: 'center',
          background: 'var(--surface, #14141a)',
          color: 'var(--text, #f0f0f5)',
          fontFamily: 'system-ui, sans-serif',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 600 }}>Something went wrong.</div>
        <div style={{ maxWidth: 420, color: 'var(--text-muted, #8a8a9a)', fontSize: 14 }}>
          muraldesk hit an unexpected error. Your saved board is still on disk —
          reloading usually recovers it.
        </div>
        <button
          onClick={() => window.location.reload()}
          style={{
            padding: '10px 18px',
            borderRadius: 10,
            background: 'var(--accent, #7c6cff)',
            color: '#fff',
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          Reload muraldesk
        </button>
      </div>
    )
  }
}
