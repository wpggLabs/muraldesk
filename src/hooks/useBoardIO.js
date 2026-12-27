import { useCallback } from 'react'
import {
  buildBackup,
  restoreBackup,
  isBackupPayload,
  formatBytes,
  MAX_BLOB_BYTES,
  WARN_TOTAL_BYTES,
  MAX_TOTAL_BYTES,
  MAX_IMPORT_FILE_BYTES,
} from '../lib/backup'

// Board import/export — extracted from App.jsx so the root component
// stays a thin composition layer. Three flows:
//
//   handleExport        → quick layout JSON (metadata only; media stays
//                         referenced by IDB id, so same-browser only)
//   handleExportBackup  → portable `.muraldesk.json` with base64 media
//   handleImport        → auto-detects which of the two it's reading,
//                         re-sanitizes link URLs, confirms before
//                         replacing a non-empty board
//
// All user feedback goes through the injected toast/confirm (themed,
// non-blocking) — never native alert()/confirm().

function timestamp() {
  return new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
}

function downloadJson(json, filename) {
  const blob = new Blob([json], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 0)
}

// Drop unsafe protocols on imported link / image / video items so a
// javascript:, data:text/html, or file: URL can never enter the board.
// Note: data:image/ is preserved for image cards (used by the sample board's
// inline SVG gradient).
function sanitizeLinks(arr) {
  return arr.map((it) => {
    if (!it || typeof it !== 'object') return it
    if (it.type === 'link' && typeof it.url === 'string') {
      const trimmed = it.url.trim()
      try {
        const proto = new URL(trimmed).protocol
        if (proto !== 'http:' && proto !== 'https:') {
          return { ...it, url: '' }
        }
        return trimmed === it.url ? it : { ...it, url: trimmed }
      } catch {
        return { ...it, url: '' }
      }
    }
    if ((it.type === 'image' || it.type === 'video') && typeof it.src === 'string') {
      const trimmed = it.src.trim()
      if (it.type === 'image' && /^data:image\//i.test(trimmed)) return it
      try {
        const proto = new URL(trimmed).protocol
        if (proto !== 'http:' && proto !== 'https:' && proto !== 'blob:') {
          return { ...it, src: '' }
        }
      } catch {
        return { ...it, src: '' }
      }
    }
    return it
  })
}

export function useBoardIO({
  items,
  exportLayout,
  importLayout,
  toast,
  confirm,
  onAfterImport,
  // Runs right before an import replaces the board — App uses it to
  // un-hide any pinned real folders whose cards are about to be
  // discarded, so no hidden folder is ever orphaned by an import.
  onBeforeReplace,
}) {
  // Quick layout export: a small JSON file with item metadata only.
  // Cross-machine portability uses handleExportBackup below.
  const handleExport = useCallback(() => {
    const data = exportLayout()
    downloadJson(JSON.stringify(data, null, 2), `muraldesk-layout-${timestamp()}.json`)
  }, [exportLayout])

  // Portable backup: same item metadata plus base64-encoded media blobs
  // from IDB. See src/lib/backup.js for size limits + skip rules.
  const handleExportBackup = useCallback(async () => {
    const layout = exportLayout()
    let result
    try {
      result = await buildBackup(layout.items)
    } catch (err) {
      console.error(err)
      toast('Could not build backup.', { variant: 'error' })
      return
    }
    const { payload, totalBytes, skipped, blobCount } = result

    // Skipped items break down into reasons we report differently:
    //   too-large   → user-actionable: "your file > 25 MB, won't fit"
    //   cap-reached → tell them we stopped at the total cap
    //   missing / unreadable → quietly note (rare; orphan / IDB error)
    const tooLarge = skipped.filter((s) => s.reason === 'too-large')
    const capHit = skipped.filter((s) => s.reason === 'cap-reached')
    const warnings = []
    if (tooLarge.length) {
      const list = tooLarge
        .slice(0, 5)
        .map((s) => `• ${s.label || `(untitled ${s.type})`} — ${formatBytes(s.size)}`)
        .join('\n')
      const more = tooLarge.length > 5 ? `\n… and ${tooLarge.length - 5} more` : ''
      warnings.push(
        `${tooLarge.length} item(s) have media larger than ${formatBytes(MAX_BLOB_BYTES)} per file and will NOT be in the backup. Their layout is preserved without media:\n${list}${more}`,
      )
    }
    if (capHit.length) {
      warnings.push(
        `Total media exceeded ${formatBytes(MAX_TOTAL_BYTES)}; ${capHit.length} item(s) past the cap kept their layout but not their media.`,
      )
    }
    if (totalBytes >= WARN_TOTAL_BYTES) {
      warnings.push(
        `Backup payload is ${formatBytes(totalBytes)} of media (~${formatBytes(Math.round(totalBytes * 1.34))} on disk).`,
      )
    }
    if (warnings.length) {
      const ok = await confirm(`${warnings.join('\n\n')}\n\nContinue with the backup?`, {
        title: 'Backup',
        confirmLabel: 'Continue',
      })
      if (!ok) return
    }

    downloadJson(JSON.stringify(payload), `muraldesk-backup-${timestamp()}.muraldesk.json`)

    // Reassuring tail message (non-blocking) so the user knows what
    // they got — count items vs. media to make the difference clear.
    toast(
      `Backup created — ${payload.items.length} item(s), ${blobCount} media blob(s)` +
        (skipped.length ? `, ${skipped.length} skipped` : ''),
      { variant: 'success' },
    )
  }, [exportLayout, confirm, toast])

  // Single Import handler that auto-detects layout-only vs. backup
  // payloads via isBackupPayload(). Backup files restore media to IDB
  // BEFORE calling importLayout, so useBoard's hydrateMediaSrcs step
  // sees the populated IDB and rebuilds `src` URLs exactly as on a
  // normal load.
  const handleImport = useCallback(
    (file) => {
      const MAX_LAYOUT_BYTES = 5 * 1024 * 1024 // 5 MB for plain layouts
      const MAX_IMPORT_ITEMS = 500
      // The backup limit is generous because base64 inflation makes the
      // on-disk file substantially larger than the raw blob bytes. We
      // don't yet know which kind of file we have, so allow up to the
      // larger of the two and decide after parsing.
      if (file.size > MAX_IMPORT_FILE_BYTES) {
        toast(
          `File is too large (${formatBytes(file.size)}). Max ${formatBytes(MAX_IMPORT_FILE_BYTES)}.`,
          { variant: 'error' },
        )
        return
      }
      const reader = new FileReader()
      reader.onload = async () => {
        let parsed
        try {
          parsed = JSON.parse(reader.result)
        } catch (err) {
          console.error(err)
          toast('Could not read that file (not valid JSON).', { variant: 'error' })
          return
        }

        // ── Backup (.muraldesk.json) path ──
        if (isBackupPayload(parsed)) {
          if (!Array.isArray(parsed.items)) {
            toast('Backup file is missing its items list.', { variant: 'error' })
            return
          }
          if (parsed.items.length > MAX_IMPORT_ITEMS) {
            toast(
              `Backup has too many items (${parsed.items.length}). Max is ${MAX_IMPORT_ITEMS}.`,
              { variant: 'error' },
            )
            return
          }
          const mediaCount = Object.keys(parsed.media || {}).length
          const ok =
            items.length === 0
              ? true
              : await confirm(
                  `Replace your current board with backup contents (${parsed.items.length} item(s) + ${mediaCount} media)?`,
                  { title: 'Import backup', confirmLabel: 'Replace', danger: true },
                )
          if (!ok) return
          let restoreResult
          try {
            restoreResult = await restoreBackup({ ...parsed, items: sanitizeLinks(parsed.items) })
          } catch (err) {
            console.error(err)
            toast(`Could not restore backup: ${err.message}`, { variant: 'error' })
            return
          }
          onBeforeReplace && onBeforeReplace()
          await importLayout(restoreResult.items)
          onAfterImport && onAfterImport()
          if (restoreResult.mediaFailures > 0) {
            toast(
              `Restored ${restoreResult.items.length} item(s). ${restoreResult.mediaFailures} media reference(s) could not be decoded; their items show without media.`,
              { variant: 'warn', duration: 8000 },
            )
          } else {
            toast(`Restored ${restoreResult.items.length} item(s).`, { variant: 'success' })
          }
          return
        }

        // ── Quick layout JSON path ──
        // Layout-only files have a stricter file-size limit since they
        // shouldn't contain blob data; reject early if the file is
        // suspiciously large for that path.
        if (file.size > MAX_LAYOUT_BYTES) {
          toast(
            `Layout file is too large (${formatBytes(file.size)}). Max ${formatBytes(MAX_LAYOUT_BYTES)} for plain layouts. (Did you mean to import a backup file?)`,
            { variant: 'error' },
          )
          return
        }
        let incoming = Array.isArray(parsed) ? parsed : parsed?.items
        if (!Array.isArray(incoming)) {
          toast('That file does not look like a muraldesk layout or backup.', { variant: 'error' })
          return
        }
        if (incoming.length > MAX_IMPORT_ITEMS) {
          toast(`Layout has too many items (${incoming.length}). Max is ${MAX_IMPORT_ITEMS}.`, {
            variant: 'error',
          })
          return
        }
        incoming = sanitizeLinks(incoming)
        const ok =
          items.length === 0
            ? true
            : await confirm(
                `Replace your current board with ${incoming.length} imported item(s)?`,
                {
                  title: 'Import layout',
                  confirmLabel: 'Replace',
                  danger: true,
                },
              )
        if (!ok) return
        try {
          onBeforeReplace && onBeforeReplace()
          await importLayout(incoming)
          onAfterImport && onAfterImport()
        } catch (err) {
          console.error(err)
          toast('Could not import that layout.', { variant: 'error' })
        }
      }
      reader.readAsText(file)
    },
    [items.length, importLayout, toast, confirm, onAfterImport, onBeforeReplace],
  )

  return { handleExport, handleExportBackup, handleImport }
}
