// Minimal empty-state workspace intro. Lives only on the web/PWA build
// (App.jsx doesn't render it in Electron transparent-overlay mode).
// Keeps the instant canvas experience intact while clearly stating
// positioning, browser vs desktop capabilities, and links to download/docs.
export default function EmptyState({ onSampleBoard, onAddNote }) {
  return (
    <main
      aria-label="Welcome to muraldesk"
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '84px 24px 32px',
        // The whole hint is non-interactive by default; interactive rows
        // re-enable pointer events so clicks on empty space still deselect.
        pointerEvents: 'none',
        userSelect: 'none',
        animation: 'muraldesk-fade-in 420ms var(--ease-out) both',
      }}
    >
      <div
        aria-hidden
        style={{
          width: 56,
          height: 56,
          borderRadius: 15,
          background:
            'linear-gradient(135deg, rgba(var(--accent-rgb), 0.2), rgba(var(--accent-rgb), 0.06))',
          border: '1px solid var(--border-strong)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 18,
          boxShadow: 'var(--shadow-sm)',
        }}
      >
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
          <rect x="3" y="4" width="13" height="10" rx="2.5" fill="rgba(var(--accent-rgb), 0.85)" />
          <rect
            x="14"
            y="10"
            width="11"
            height="14"
            rx="2.5"
            fill="var(--surface)"
            stroke="var(--accent)"
            strokeWidth="1.6"
          />
          <rect x="4" y="16" width="8" height="8" rx="2" fill="var(--success)" fillOpacity="0.85" />
        </svg>
      </div>

      <h1
        style={{
          color: 'var(--text)',
          fontSize: 'clamp(19px, 3vw, 24px)',
          fontWeight: 600,
          letterSpacing: -0.3,
          marginBottom: 8,
          textAlign: 'center',
          maxWidth: 460,
          lineHeight: 1.25,
        }}
      >
        A private, local-first visual workspace for your desktop.
      </h1>
      <p
        style={{
          color: 'var(--text-muted)',
          fontSize: 13.5,
          lineHeight: 1.55,
          textAlign: 'center',
          maxWidth: 440,
          marginBottom: 22,
        }}
      >
        Drop images, videos, links, or notes onto your canvas. Everything stays in this device’s
        local storage — no account, no cloud, no telemetry.
      </p>

      <div
        style={{
          display: 'flex',
          gap: 10,
          flexWrap: 'wrap',
          justifyContent: 'center',
          pointerEvents: 'auto',
          marginBottom: 20,
        }}
      >
        <button
          type="button"
          onClick={onSampleBoard}
          style={primaryBtn}
          onMouseEnter={(e) => (e.currentTarget.style.background = 'var(--accent-hover)')}
          onMouseLeave={(e) => (e.currentTarget.style.background = 'var(--accent)')}
        >
          Try a sample board
        </button>
        <button
          type="button"
          onClick={onAddNote}
          style={secondaryBtn}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = 'var(--surface2)'
            e.currentTarget.style.borderColor = 'var(--border-strong)'
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = 'transparent'
            e.currentTarget.style.borderColor = 'var(--border-strong)'
          }}
        >
          Add a note
        </button>
      </div>

      <p
        style={{
          color: 'var(--text-muted)',
          fontSize: 12,
          textAlign: 'center',
          maxWidth: 460,
          lineHeight: 1.5,
          marginBottom: 14,
        }}
      >
        Browser demo runs locally in this browser. The desktop app adds a transparent click-through
        overlay, system tray, Desktop Mode, and folder cards.
      </p>

      <nav
        aria-label="muraldesk resources"
        style={{
          display: 'flex',
          gap: 14,
          flexWrap: 'wrap',
          justifyContent: 'center',
          alignItems: 'center',
          pointerEvents: 'auto',
          fontSize: 12.5,
        }}
      >
        <a
          href="https://github.com/wpggLabs/muraldesk/releases/latest"
          target="_blank"
          rel="noopener noreferrer"
          style={linkStyle}
        >
          Download desktop app
        </a>
        <span aria-hidden style={{ color: 'var(--border-strong)' }}>
          |
        </span>
        <a
          href="https://github.com/wpggLabs/muraldesk#readme"
          target="_blank"
          rel="noopener noreferrer"
          style={linkStyle}
        >
          Documentation
        </a>
        <span aria-hidden style={{ color: 'var(--border-strong)' }}>
          |
        </span>
        <a
          href="https://github.com/wpggLabs/muraldesk"
          target="_blank"
          rel="noopener noreferrer"
          style={linkStyle}
        >
          GitHub
        </a>
      </nav>

      <div
        style={{
          marginTop: 22,
          color: 'var(--text-muted)',
          fontSize: 11.5,
          letterSpacing: 0.15,
          textAlign: 'center',
          lineHeight: 1.8,
        }}
      >
        <Kbd>?</Kbd> shortcuts &nbsp;·&nbsp; Drop images or videos anywhere
      </div>
    </main>
  )
}

function Kbd({ children }) {
  return (
    <span
      style={{
        display: 'inline-block',
        padding: '1px 6px',
        margin: '0 2px',
        border: '1px solid var(--border-strong)',
        borderRadius: 4,
        background: 'var(--btn-idle)',
        color: 'var(--text)',
        fontSize: 10.5,
        fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
      }}
    >
      {children}
    </span>
  )
}

const primaryBtn = {
  background: 'var(--accent)',
  color: '#fff',
  border: 'none',
  borderRadius: 8,
  padding: '9px 18px',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  letterSpacing: 0.1,
  boxShadow: '0 4px 14px rgba(var(--accent-rgb), 0.32), inset 0 1px 0 rgba(255,255,255,0.12)',
  transition: 'background var(--t-fast) var(--ease-out)',
}

const secondaryBtn = {
  background: 'transparent',
  color: 'var(--text)',
  border: '1px solid var(--border-strong)',
  borderRadius: 8,
  padding: '9px 18px',
  fontSize: 13,
  fontWeight: 500,
  cursor: 'pointer',
  letterSpacing: 0.1,
  transition:
    'background var(--t-fast) var(--ease-out), border-color var(--t-fast) var(--ease-out)',
}

const linkStyle = {
  color: 'var(--accent)',
  textDecoration: 'none',
  fontWeight: 500,
}
