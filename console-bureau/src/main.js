// Yann Console — application de bureau de la console d'administration.
// La console web (React) est servie depuis l'archive de l'application par un
// protocole interne (app://yann-admin), isolée du reste du système.
const { app, BrowserWindow, Menu, protocol, net, shell, session, nativeTheme, screen } = require('electron')
const path = require('node:path')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')

const HOTE = 'yann-admin'
const RACINE = path.join(__dirname, '..', 'web')
const ETAT = () => path.join(app.getPath('userData'), 'fenetre.json')

app.setAppUserModelId('com.yann.console')
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true } },
])

if (!app.requestSingleInstanceLock()) app.quit()

let fenetre = null
const CSP = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https: wss:",
  "frame-src 'none'",
  "object-src 'none'",
  "base-uri 'self'",
].join('; ')

function lireEtat() {
  try {
    const e = JSON.parse(fs.readFileSync(ETAT(), 'utf8'))
    const visible = screen.getAllDisplays().some((d) => {
      const b = d.workArea
      return e.x < b.x + b.width && e.x + e.width > b.x && e.y < b.y + b.height && e.y + e.height > b.y
    })
    return visible ? e : { width: e.width, height: e.height, maximized: e.maximized }
  } catch {
    return { width: 1440, height: 900, maximized: false }
  }
}

function sauverEtat(w) {
  try {
    const b = w.getNormalBounds()
    fs.writeFileSync(ETAT(), JSON.stringify({ ...b, maximized: w.isMaximized() }))
  } catch { /* sans importance */ }
}

function splash() {
  const s = new BrowserWindow({
    width: 420, height: 300, frame: false, resizable: false, movable: true, show: false,
    transparent: false, backgroundColor: '#0a0a0c', skipTaskbar: true, alwaysOnTop: true,
    webPreferences: { sandbox: true, contextIsolation: true, nodeIntegration: false },
  })
  s.loadFile(path.join(__dirname, 'splash.html'))
  s.once('ready-to-show', () => s.show())
  return s
}

function creer() {
  const e = lireEtat()
  const ecran = splash()
  const w = fenetre = new BrowserWindow({
    x: e.x, y: e.y, width: e.width, height: e.height, minWidth: 1100, minHeight: 680,
    show: false,
    title: 'Yann Console',
    icon: path.join(__dirname, 'icon.png'),
    backgroundColor: '#0a0a0c',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'hidden',
    titleBarOverlay: process.platform === 'darwin' ? undefined : { color: '#0a0a0c', symbolColor: '#f2f2f2', height: 36 },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true,
      devTools: !app.isPackaged,
    },
  })
  if (e.maximized) w.maximize()
  w.loadURL(`app://${HOTE}/index.html`)
  w.once('ready-to-show', () => {
    setTimeout(() => {
      w.show()
      if (!ecran.isDestroyed()) ecran.close()
    }, 450)
  })
  if (process.env.YANN_AUTOTEST) {
    w.webContents.on('did-finish-load', () => setTimeout(async () => {
      const r = await w.webContents.executeJavaScript("({ titre: document.title, url: location.href, html: document.getElementById('root')?.innerHTML.length, texte: document.body.textContent.replace(/\s+/g,' ').slice(0, 160) })")
      console.log('AUTOTEST', JSON.stringify(r))
      app.quit()
    }, 2500))
  }
  for (const ev of ['resize', 'move', 'close']) w.on(ev, () => sauverEtat(w))
  w.on('closed', () => { fenetre = null })

  // Liens externes : navigateur par défaut ; la fenêtre ne quitte jamais l'application.
  w.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    return { action: 'deny' }
  })
  w.webContents.on('will-navigate', (ev, url) => {
    if (!url.startsWith(`app://${HOTE}/`)) {
      ev.preventDefault()
      if (/^https?:\/\//.test(url)) void shell.openExternal(url)
    }
  })
}

app.on('second-instance', () => {
  if (!fenetre) return
  if (fenetre.isMinimized()) fenetre.restore()
  fenetre.focus()
})

app.whenReady().then(() => {
  nativeTheme.themeSource = 'dark'
  Menu.setApplicationMenu(process.platform === 'darwin' ? Menu.buildFromTemplate([
    { role: 'appMenu' }, { role: 'editMenu' }, { role: 'viewMenu' }, { role: 'windowMenu' },
  ]) : null)

  protocol.handle('app', async (req) => {
    const u = new URL(req.url)
    if (u.host !== HOTE) return new Response('Introuvable', { status: 404 })
    let rel = decodeURIComponent(u.pathname).replace(/^\/+/, '') || 'index.html'
    let fichier = path.normalize(path.join(RACINE, rel))
    if (!fichier.startsWith(RACINE)) return new Response('Interdit', { status: 403 })
    if (!fs.existsSync(fichier) || fs.statSync(fichier).isDirectory()) fichier = path.join(RACINE, 'index.html')
    const rep = await net.fetch(pathToFileURL(fichier).toString())
    const entetes = new Headers(rep.headers)
    if (fichier.endsWith('.html')) entetes.set('Content-Security-Policy', CSP)
    return new Response(rep.body, { status: rep.status, headers: entetes })
  })

  // Permissions : seules les notifications et le presse-papiers sont accordés.
  session.defaultSession.setPermissionRequestHandler((_wc, perm, done) => done(['notifications', 'clipboard-sanitized-write'].includes(perm)))

  creer()
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) creer() })
})

app.on('web-contents-created', (_e, wc) => {
  wc.on('will-attach-webview', (ev) => ev.preventDefault())
})

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit() })
