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

app.commandLine.appendSwitch('force-device-scale-factor', String(SCALE))

app.whenReady().then(async () => {
  const win = new BrowserWindow({
    width: WIDTH,
    height: HEIGHT,
    show: false,
    useContentSize: true,
    backgroundColor: '#08080b',
  })
  win.setContentSize(WIDTH, HEIGHT)

  await win.loadFile(path.join(__dirname, 'hero.html'))
  await new Promise((r) => setTimeout(r, 600))

  const image = await win.webContents.capturePage()
  fs.mkdirSync(path.dirname(OUT), { recursive: true })
  fs.writeFileSync(OUT, image.toPNG())
  const { width, height } = image.getSize()
  console.log(`hero written: ${OUT} (${width}x${height})`)
  app.quit()
})
