// Rasterize scripts/hero.html → docs/assets/muraldesk-hero.png using the
// already-installed Electron (no new dependencies). Renders at 2× device
// scale for a crisp retina banner, then writes the PNG.
//
//   npx electron scripts/render-hero.cjs
const { app, BrowserWindow } = require('electron')
const path = require('node:path')
const fs = require('node:fs')

const WIDTH = 1280
const HEIGHT = 640
const SCALE = 2 // 2× so the 820px-wide README banner stays crisp on retina
const OUT = path.join(__dirname, '..', 'docs', 'assets', 'muraldesk-hero.png')

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: WIDTH * SCALE,
    height: HEIGHT * SCALE,
    show: false,
    useContentSize: true,
  })
  // Window is 2× the CSS layout; zooming the content 2× makes the
  // 1280×640 layout fill the 2560×1280 window exactly — a full-frame,
  // 2× capture with no cropping.
  win.webContents.setZoomFactor(SCALE)
  win.setContentSize(WIDTH * SCALE, HEIGHT * SCALE)

  await win.loadFile(path.join(__dirname, 'hero.html'))
  // Give the local @font-face files a beat to load before capture.
  await new Promise((r) => setTimeout(r, 900))

  const image = await win.webContents.capturePage()
  fs.mkdirSync(path.dirname(OUT), { recursive: true })
  fs.writeFileSync(OUT, image.toPNG())
  const { width, height } = image.getSize()
  console.log(`hero written: ${OUT} (${width}x${height})`)
  app.quit()
})
