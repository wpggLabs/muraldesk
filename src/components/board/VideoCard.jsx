import { useRef } from 'react'

export default function VideoCard({ item, onUpdate, hovered }) {
  const videoRef = useRef(null)
  // Per-item fit mode (see BoardItem mini-toolbar). 'cover' (default
  // for legacy items missing the field) crops to fully fill the card.
  // 'contain' letterboxes; the existing `background: '#000'` on the
  // wrapper provides the letterbox color, which reads as a normal
  // video player rather than an app-style chrome.
  const fit = item.fit === 'contain' ? 'contain' : 'cover'

  return (
    <div style={{ width: '100%', height: '100%', position: 'relative', background: '#000' }}>
      <video
        ref={videoRef}
        src={item.src}
        autoPlay
        loop={item.loop !== false}
        muted={item.muted !== false}
        playsInline
        style={{
          width: '100%',
          height: '100%',
          objectFit: fit,
          display: 'block',
          pointerEvents: 'none', // let drag pass through the video
        }}
      />
      {/* Mute / loop controls — only visible on hover/select. zIndex above
          the corner resize handle (z:25) so the buttons always win clicks
          at the bottom-left. */}
      <div
        className="no-drag"
        onMouseDown={(e) => e.stopPropagation()}
        style={{
          position: 'absolute',
          bottom: 8,
          left: 8,
          display: 'flex',
          gap: 4,
          zIndex: 30,
          opacity: hovered ? 1 : 0,
          pointerEvents: hovered ? 'auto' : 'none',
          transition: 'opacity 0.15s',
        }}
      >
        <button
          type="button"
          title={item.muted !== false ? 'Unmute' : 'Mute'}
          aria-label={item.muted !== false ? 'Unmute video' : 'Mute video'}
          onClick={() => {
            const v = videoRef.current
            const next = v ? !v.muted : !(item.muted !== false)
            if (v) v.muted = next
            onUpdate(item.id, { muted: next })
          }}
          style={ctrlBtn}
        >
          {item.muted !== false ? '🔇' : '🔊'}
        </button>
        <button
          type="button"
          title={item.loop !== false ? 'Loop on' : 'Loop off'}
          aria-label={item.loop !== false ? 'Turn loop off' : 'Turn loop on'}
          onClick={() => onUpdate(item.id, { loop: !(item.loop !== false) })}
          style={{
            ...ctrlBtn,
            background: item.loop !== false ? 'rgba(var(--accent-rgb), 0.75)' : ctrlBtn.background,
          }}
        >
          ↻
        </button>
      </div>
    </div>
  )
}

const ctrlBtn = {
  background: 'rgba(0,0,0,0.65)',
  color: '#fff',
  border: '1px solid rgba(255,255,255,0.08)',
  borderRadius: 5,
  padding: '3px 7px',
  fontSize: 11,
  cursor: 'pointer',
}
