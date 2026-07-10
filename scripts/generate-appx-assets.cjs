// Generate the Windows Store (appx) tile assets from build/icon.png into
// build/appx/ using the already-installed Electron (no new dependencies).
//
//   npm run assets:appx
//
// electron-builder looks for a directory named `appx` inside `buildResources`
// (build/). Any of the four required tiles it does NOT find there is silently
// replaced with its bundled `SampleAppx.*.png` placeholder — which is what got
// muraldesk-1.2.0-x64.appx flagged under Microsoft Store policy 10.1.1.11
// ("tile icons include a default image"). Keeping this directory populated is
// what keeps that violation from coming back.
//
// Tiles are drawn with a transparent background so the `appx.backgroundColor`
// from package.json shows through, and the icon is inset to Microsoft's
// recommended target image size for each tile. Rendering goes through a canvas
// rather than capturePage() so output is pixel-exact and independent of the
// build machine's display scaling.
const { app, BrowserWindow, nativeImage } = require('electron')
const path = require('node:path')
const fs = require('node:fs')

const SRC = path.join(__dirname, '..', 'build', 'icon.png')
const OUT_DIR = path.join(__dirname, '..', 'build', 'appx')

// [filename, tileWidth, tileHeight, iconSize]
// Icon sizes follow Microsoft's target image sizes per tile. The 44x44 app list
// icon and the 50x50 store logo are full-bleed; icon.png already carries its
// own rounded-square padding.
const ASSETS = [
  ['Square44x44Logo.png', 44, 44, 44],
  ['StoreLogo.png', 50, 50, 50],
  ['SmallTile.png', 71, 71, 44],
  ['Square150x150Logo.png', 150, 150, 90],
  ['Wide310x150Logo.png', 310, 150, 90],
  ['LargeTile.png', 310, 310, 150],
  ['SplashScreen.png', 620, 300, 200],
]

// Draws the icon centred on an otherwise transparent tile and hands the PNG
// back as a base64 string. Runs in the renderer, where canvas lives.
const draw = (dataUrl, w, h, icon) => `
  new Promise((resolve, reject) => {
    const img = new Image()
    img.onerror = () => reject(new Error('icon failed to decode'))
    img.onload = () => {
      const c = document.createElement('canvas')
      c.width = ${w}
      c.height = ${h}
      const ctx = c.getContext('2d')
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
      ctx.drawImage(img, (${w} - ${icon}) / 2, (${h} - ${icon}) / 2, ${icon}, ${icon})
      resolve(c.toDataURL('image/png').split(',')[1])
    }
    img.src = ${JSON.stringify(dataUrl)}
  })
`

app.whenReady().then(async () => {
  const source = nativeImage.createFromPath(SRC)
  if (source.isEmpty()) throw new Error(`could not read ${SRC}`)
  const dataUrl = source.toDataURL()

  fs.mkdirSync(OUT_DIR, { recursive: true })

  const win = new BrowserWindow({ show: false })
  await win.loadURL('about:blank')

  for (const [name, w, h, icon] of ASSETS) {
    const base64 = await win.webContents.executeJavaScript(draw(dataUrl, w, h, icon))
    const png = Buffer.from(base64, 'base64')

    const { width, height } = nativeImage.createFromBuffer(png).getSize()
    if (width !== w || height !== h) {
      throw new Error(`${name}: produced ${width}x${height}, expected ${w}x${h}`)
    }

    fs.writeFileSync(path.join(OUT_DIR, name), png)
    console.log(`  ${name.padEnd(24)} ${w}x${h} (icon ${icon}px)`)
  }

  console.log(`\nWrote ${ASSETS.length} appx assets to build/appx/`)
  app.quit()
})
