import { describe, it, expect } from 'vitest'
import { classifyLink, defaultLinkSize } from '../linkType'

describe('classifyLink — safety contract', () => {
  it('rejects non-string / empty input as unsafe', () => {
    expect(classifyLink('').kind).toBe('unsafe')
    expect(classifyLink(null).kind).toBe('unsafe')
    expect(classifyLink(undefined).kind).toBe('unsafe')
    expect(classifyLink(42).kind).toBe('unsafe')
  })

  it('rejects unsafe protocols', () => {
    expect(classifyLink('javascript:alert(1)').kind).toBe('unsafe')
    expect(classifyLink('data:text/html,<script>1</script>').kind).toBe('unsafe')
    expect(classifyLink('file:///etc/passwd').kind).toBe('unsafe')
    expect(classifyLink('vbscript:msgbox(1)').kind).toBe('unsafe')
    expect(classifyLink('ftp://example.com/x').kind).toBe('unsafe')
  })

  it('rejects malformed URLs', () => {
    expect(classifyLink('not a url').kind).toBe('unsafe')
    expect(classifyLink('http://').kind).toBe('unsafe')
  })

  it('treats an ordinary https site as a web card', () => {
    const c = classifyLink('https://example.com/some/page')
    expect(c.kind).toBe('web')
    expect(c.hostname).toBe('example.com')
  })
})

describe('classifyLink — YouTube', () => {
  it('parses watch?v= and builds a nocookie embed', () => {
    const c = classifyLink('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(c.kind).toBe('youtube')
    expect(c.videoId).toBe('dQw4w9WgXcQ')
    expect(c.embedSrc).toContain('youtube-nocookie.com/embed/dQw4w9WgXcQ')
  })

  it('parses youtu.be short links', () => {
    expect(classifyLink('https://youtu.be/dQw4w9WgXcQ').videoId).toBe('dQw4w9WgXcQ')
  })

  it('rejects an id of the wrong length/charset (falls back to web)', () => {
    expect(classifyLink('https://www.youtube.com/watch?v=short').kind).toBe('web')
  })
})

describe('classifyLink — Spotify', () => {
  it('accepts a valid 22-char track id', () => {
    const c = classifyLink('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT')
    expect(c.kind).toBe('spotify')
    expect(c.embedSrc).toBe('https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT')
  })

  it('strips an intl- locale prefix', () => {
    const c = classifyLink('https://open.spotify.com/intl-de/album/4cOdK2wGLETKBW3PvgPWqT')
    expect(c.kind).toBe('spotify')
    expect(c.contentType).toBe('album')
  })

  it('rejects an invalid id length (falls back to web)', () => {
    expect(classifyLink('https://open.spotify.com/track/tooshort').kind).toBe('web')
  })
})

describe('classifyLink — direct media', () => {
  it('detects image extensions', () => {
    expect(classifyLink('https://cdn.example.com/a/b.png').kind).toBe('image')
    expect(classifyLink('https://cdn.example.com/a/b.webp?v=2').kind).toBe('image')
  })

  it('detects video extensions', () => {
    expect(classifyLink('https://cdn.example.com/a/b.mp4').kind).toBe('video')
  })
})

describe('defaultLinkSize', () => {
  it('returns 16:9-ish sizes for video kinds', () => {
    const s = defaultLinkSize('https://www.youtube.com/watch?v=dQw4w9WgXcQ')
    expect(s.width).toBeGreaterThan(s.height)
  })

  it('always returns finite positive dimensions', () => {
    const s = defaultLinkSize('https://example.com')
    expect(Number.isFinite(s.width)).toBe(true)
    expect(s.width).toBeGreaterThan(0)
    expect(s.height).toBeGreaterThan(0)
  })
})
