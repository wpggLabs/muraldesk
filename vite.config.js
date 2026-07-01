import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// `base: './'` makes Vite emit relative asset paths in the built
// index.html. That matters for the Electron desktop target, which loads
// the production build via `file://` — absolute paths like `/assets/...`
// would resolve to `file:///assets/...` and 404. Relative paths also work
// fine for the web/PWA build served from a domain root, so it's the default.
//
// For the GitHub Pages *project* site the app is served from a sub-path
// (e.g. `/MuralDesk/`), which needs an absolute base so the service worker
// and manifest resolve correctly. The Pages deploy workflow sets
// `PAGES_BASE=/MuralDesk/` for that build only; every other build (Electron,
// local web) keeps the relative default.
export default defineConfig({
  base: process.env.PAGES_BASE || './',
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5000,
    allowedHosts: true,
  },
})
