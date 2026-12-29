const {
  app,
  BrowserWindow,
  screen,
  ipcMain,
  globalShortcut,
  dialog,
  shell,
  session,
  Notification,
  Menu,
  Tray,
  nativeImage,
} = require('electron')
const path = require('node:path'),
  fs = require('node:fs'),
  crypto = require('node:crypto')
const { spawn } = require('node:child_process')
const model = require('./services.cjs')
const desktop = require('./desktop.cjs')
let voiceShortcut = ''
const providers = require('./providers.cjs')
const root = __dirname,
  file = path.join(root, 'dist', 'index.html')
const verify = process.argv.includes('--verify-kibi')
const petOnly = process.argv.includes('--pet-only')
// Keep transparent overlays on the Windows software compositor.
if (process.platform === 'win32') app.disableHardwareAcceleration()
let avatar,
  quick,
  quickState,
  petScale = 1,
  quickHeight = 295,
  meterProcess,
  musicState = 'off'
const scales = [
  ['Tiny', 0.75],
  ['Compact', 1],
  ['Regular', 1.25],
  ['Large', 1.5],
]
function placeQuick() {
  if (!quick || quick.isDestroyed()) return
  const rect = pet.getBounds(),
    a = screen.getDisplayMatching(rect).workArea
  const width = Math.min(372, a.width),
    height = Math.min(quickHeight, a.height)
  const roomAbove = rect.y - a.y + 12,
    roomBelow = a.y + a.height - rect.y - rect.height
  const top = roomAbove >= height || roomAbove > roomBelow
  let y = top ? rect.y - height + 13 : rect.y + rect.height - 7
  let x = rect.x + rect.width - width + 12
  if (Math.max(roomAbove, roomBelow) < height) {
    x = rect.x - a.x > width ? rect.x - width + 6 : rect.x + rect.width - 6
  }
  x = Math.round(Math.min(a.x + a.width - width, Math.max(a.x, x)))
  y = Math.round(Math.min(a.y + a.height - height, Math.max(a.y, y)))
  quick.setBounds({ x, y, width, height })
  quick.webContents.send('bounds', {
    top,
    tip: Math.max(38, Math.min(width - 38, rect.x + rect.width / 2 - x)),
  })
}
function openQuick() {
  if (busy || !quick) return
  if (!petVisible) togglePet(true)
  placeQuick()
  if (quickState) quick.webContents.send('sync', quickState)
  quick.show()
  quick.focus()
  quick.webContents.send('quickFocus')
  main.webContents.send('quickVisibility', true)
}
function talk() {
  if (busy || !main || !quick) return
  if (!quick.isVisible()) openQuick()
  else quick.webContents.send('quickFocus', 'chat')
  main.webContents.send('command', { kind: 'talk' })
}
function rhythm(data) {
  if (data.state !== 'beat') {
    musicState = data.state
    main.webContents.send('rhythm', data)
  }
  pet.webContents.send('rhythm', data)
}
function monitor(enabled) {
  if (!enabled) {
    const child = meterProcess
    meterProcess = null
    child?.kill()
    if (!quitting && musicState !== 'off') rhythm({ state: 'off' })
    return
  }
  if (meterProcess || quitting) return
  const py = path.join(root, '.venv', 'Scripts', 'python.exe')
  const child = spawn(
    fs.existsSync(py) ? py : 'python',
    ['-u', path.join(root, 'native', 'rhythm.py')],
    {
      windowsHide: true,
      env: {
        ...process.env,
        LLM_API_KEY: '',
        META_API_KEY: '',
        MODEL_API_KEY: '',
        SARVAM_API_KEY: '',
      },
    },
  )
  meterProcess = child
  const lines = require('node:readline').createInterface({ input: child.stdout })
  lines.on('line', (line) => {
    if (child !== meterProcess || quitting) return
    try {
      rhythm(JSON.parse(line))
    } catch {}
  })
  child.stderr.resume()
  const ended = () => {
    if (child === meterProcess && !quitting) rhythm({ state: 'unavailable' })
  }
  child.on('error', ended)
  child.on('close', ended)
}
if (verify)
  app.setPath('userData', path.join(app.getPath('temp'), 'kibi-test-' + crypto.randomUUID()))
const delay = (ms) => new Promise((r) => setTimeout(r, ms))
app.setName('Kibi')
app.setAppUserModelId('Kibi.Companion')
let main,
  pet,
  tray,
  quitting = false,
  controller,
  shot,
  busy = false,
  emergency = false,
  petVisible = true,
  stopFile
const allowed = new Set()
function send(event, data) {
  for (const w of [main, pet]) if (w && !w.isDestroyed()) w.webContents.send(event, data)
}
function show() {
  if (busy) return
  quick?.hide()
  if (main.isMinimized()) main.restore()
  main.show()
  main.focus()
}
function stop() {
  controller?.abort()
  emergency = true
  if (stopFile) fs.writeFileSync(stopFile, '')
  send('interrupt')
}
function placePet(restore = false) {
  if (restore) {
    try {
      let { x, y, scale, compact } = JSON.parse(
        fs.readFileSync(path.join(app.getPath('userData'), 'pet.json'), 'utf8'),
      )
      if (!compact) {
        x += 96
        y += 102
        scale = 1
      }
      if (scales.some(([, s]) => s === scale)) resizePet(scale)
      const [w, h] = pet.getSize()
      if (
        Number.isInteger(x) &&
        Number.isInteger(y) &&
        screen
          .getAllDisplays()
          .some(
            ({ workArea: a }) =>
              x >= a.x && y >= a.y && x + w <= a.x + a.width && y + h <= a.y + a.height,
          )
      ) {
        pet.setPosition(x, y)
        return
      }
    } catch {}
  }
  const { workArea: a } = screen.getPrimaryDisplay()
  const [w, h] = pet.getSize()
  pet.setPosition(a.x + a.width - w - 18, a.y + a.height - h - 14)
}
function resizePet(scale) {
  const { x, y, width, height } = pet.getBounds()
  const a = screen.getDisplayMatching({ x, y, width, height }).workArea
  const w = Math.round(88 * scale),
    h = Math.round(96 * scale)
  petScale = scale
  main.webContents.send('command', { kind: 'size', value: scale })
  pet.setBounds({
    x: Math.max(a.x, Math.min(a.x + a.width - w, x + width - w)),
    y: Math.max(a.y, Math.min(a.y + a.height - h, y + height - h)),
    width: w,
    height: h,
  })
}
function revealPet() {
  if (pet.isMinimized()) pet.restore()
  pet.setAlwaysOnTop(true, 'pop-up-menu')
  pet.showInactive()
  pet.moveTop()
  pet.webContents.invalidate()
}
function showPetOnly() {
  if (busy || !pet || !main) return
  main.hide()
  showDesktopPet()
}
function showDesktopPet() {
  if (busy || quitting || !pet || pet.isDestroyed()) return
  quick?.hide()
  placePet()
  togglePet(true)
  pet.webContents.send('revealPet')
}
function togglePet(value) {
  petVisible = !!value
  if (!petVisible) quick?.hide()
  if (!busy) petVisible ? revealPet() : pet.hide()
  send('visible', petVisible)
}
function makeWindow(opts, hash) {
  const w = new BrowserWindow({
    show: false,
    frame: false,
    autoHideMenuBar: true,
    backgroundColor: '#fbfaf6',
    icon: path.join(root, 'public', 'icon.png'),
    ...opts,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      preload: path.join(root, 'preload.cjs'),
      backgroundThrottling: false,
    },
  })
  const id = w.webContents.id
  allowed.add(id)
  w.on('closed', () => allowed.delete(id))
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  w.webContents.on('will-navigate', (e) => e.preventDefault())
  w.webContents.on('will-attach-webview', (e) => e.preventDefault())
  w.loadFile(file, { hash })
  return w
}
function native(req) {
  return new Promise((resolve, reject) => {
    const py = path.join(root, '.venv', 'Scripts', 'python.exe')
    const child = spawn(
      fs.existsSync(py) ? py : 'python',
      [path.join(root, 'native', 'bridge.py')],
      {
        windowsHide: true,
        env: {
          ...process.env,
          LLM_API_KEY: '',
          META_API_KEY: '',
          MODEL_API_KEY: '',
          SARVAM_API_KEY: '',
        },
      },
    )
    const chunks = []
    child.stdout.on('data', (d) => chunks.push(d))
    child.stderr.resume()
    child.stdin.on('error', () => {})
    child.on('error', () => reject(Error('Install Python for desktop tools.')))
    const timer = setTimeout(() => child.kill(), 20000)
    child.once('close', () => {
      clearTimeout(timer)
      try {
        const result = JSON.parse(Buffer.concat(chunks).toString())
        if (result.error) reject(Error(result.error))
        else resolve(result)
      } catch {
        reject(Error('Desktop helper unavailable. Install the Python dependencies.'))
      }
    })
    child.stdin.end(JSON.stringify(req))
  })
}
function requireShot(id) {
  if (!shot || shot.id !== id) throw Error('Please capture a new screen.')
  return shot
}
async function behind(job) {
  if (busy) throw Error('A screen operation is already active.')
  const returnQuick = quick?.isVisible()
  busy = true
  emergency = false
  try {
    quick?.hide()
    main.hide()
    pet.hide()
    await delay(450)
    if (emergency) throw Error('Cancelled.')
    return await job()
  } finally {
    busy = false
    if (returnQuick) openQuick()
    else show()
    if (petVisible) pet.showInactive()
  }
}
async function capture(ms) {
  return behind(async () => {
    await delay(ms === 3000 ? 3000 : 0)
    if (emergency) throw Error('Cancelled.')
    const next = await native({ op: 'capture' })
    if (emergency) throw Error('Cancelled.')
    shot = { ...next, id: crypto.randomUUID(), created: Date.now() }
    return shot
  })
}
async function perform(payload, foreground = null) {
  const { target, created } = foreground || requireShot(payload.id)
  const a = model.action(payload.action)
  if (Date.now() - created > 90000)
    throw Error('Capture is older than 90 seconds. Capture again to confirm the target.')
  if (!target.hwnd || !target.pid || target.pid === process.pid)
    throw Error('Bring another window to the front before capturing.')
  if (!globalShortcut.isRegistered('F8'))
    throw Error('The F8 stop key is unavailable. Close other shortcut tools and restart Kibi.')
  const p = ({ x, y }) =>
    '(' +
    Math.round((x * (target.width - 1)) / 1000) +
    ', ' +
    Math.round((y * (target.height - 1)) / 1000) +
    ')'
  const what =
    a.kind === 'type'
      ? 'Type exactly “' + a.text + '”'
      : a.kind === 'key'
        ? 'Press ' + a.key.toUpperCase()
        : a.kind +
          ' at ' +
          p(a) +
          (a.end ? ' to ' + p(a.end) : '') +
          (a.amount ? ' by ' + a.amount : '')
  emergency = false
  const result = await dialog.showMessageBox(quick.isVisible() ? quick : main, {
    type: 'question',
    buttons: ['Cancel', 'Allow once'],
    cancelId: 0,
    defaultId: 0,
    title: 'Confirm input',
    message: what,
    detail:
      'Window: ' +
      target.title +
      '\nOnly continue if this is your intended target. Never approve sensitive inputs. F8 stops the action.',
  })
  if (result.response !== 1 || emergency) return { cancelled: true }
  if (!foreground) requireShot(payload.id)
  if (Date.now() - created > 90000) throw Error('This capture expired. Please capture again.')
  if (!foreground) shot = null
  return behind(async () => {
    stopFile = path.join(app.getPath('temp'), 'kibi-' + crypto.randomUUID() + '.stop')
    try {
      await delay(800)
      if (emergency) throw Error('Stopped with F8.')
      return await native({ op: 'action', action: a, target, stop: stopFile })
    } finally {
      fs.rmSync(stopFile, { force: true })
      stopFile = null
    }
  })
}
const config = () => {
  return {
    ...providers.publicConfig(model.settings()),
    languages: model.languages,
    nativeNames: model.nativeNames,
    speechLanguages: model.speechLanguages,
    voices: model.voices,
    keys: model.keys,
    petVisible,
    voiceShortcut,
    petScale,
    musicState,
    stop: globalShortcut.isRegistered('F8'),
    capture: globalShortcut.isRegistered('CommandOrControl+Shift+Space'),
  }
}
async function online(fn) {
  if (controller) throw Error('Please wait for the current request or press Stop.')
  const job = new AbortController()
  controller = job
  try {
    return await fn(job.signal)
  } catch (e) {
    if (job.signal.aborted) throw Error('Stopped.')
    throw e
  } finally {
    if (controller === job) controller = null
  }
}
const methods = {
  status: config,
  async desktop({ kind, value }) {
    if (busy) throw Error('Wait for the current desktop action.')
    if (kind === 'key' || kind === 'type') {
      const action = model.action(kind === 'key' ? { kind, key: value } : { kind, text: value })
      const target = await behind(() => native({ op: 'active' }))
      return perform({ action }, { target, created: Date.now() })
    }
    const target = desktop.destination(kind, value)
    emergency = false
    const result = await dialog.showMessageBox(quick.isVisible() ? quick : main, {
      type: 'question',
      title: 'Kibi · Open on desktop',
      message: 'Open this destination?',
      detail: target.url || target.shortcut || target.exe,
      buttons: ['Cancel', 'Open once'],
      defaultId: 0,
      cancelId: 0,
    })
    if (result.response !== 1 || emergency) return { cancelled: true }
    await desktop.launch(target, shell)
    return { ok: true }
  },
  async localVoice(text) {
    if (typeof text !== 'string' || text.length > 2400) throw Error('Choose a shorter passage.')
    return online(
      (signal) =>
        new Promise((resolve, reject) => {
          const cmd =
            '$ErrorActionPreference="Stop";Add-Type -AssemblyName System.Speech;$s=New-Object System.Speech.Synthesis.SpeechSynthesizer;$w=New-Object System.IO.MemoryStream;try{$s.SetOutputToWaveStream($w);$s.Speak($env:KIBI_TEXT);$s.SetOutputToNull();[Console]::Write([Convert]::ToBase64String($w.ToArray()))}finally{$w.Dispose();$s.Dispose()}'
          const proc = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', cmd], {
            signal,
            windowsHide: true,
            env: {
              SystemRoot: process.env.SystemRoot,
              windir: process.env.windir,
              TEMP: process.env.TEMP,
              USERPROFILE: process.env.USERPROFILE,
              PATH: process.env.PATH,
              KIBI_TEXT: text,
            },
          })
          const chunks = []
          proc.stdout.on('data', (v) => chunks.push(v))
          proc.stderr.resume()
          proc.on('error', reject)
          proc.on('close', (code) =>
            code === 0
              ? resolve(Buffer.concat(chunks).toString())
              : reject(Error('Windows speech unavailable.')),
          )
        }),
    )
  },
  setKeys(change) {
    providers.save(change)
    return config()
  },
  testProvider(change) {
    return online((signal) => model.testProvider(change, signal))
  },
  async ask(x) {
    const image = x.id ? requireShot(x.id).image : ''
    return online((signal) => model.ask({ ...x, image }, signal))
  },
  async voice(x) {
    return online((signal) => model.speak(x, signal))
  },
  async transcribe(x) {
    return online((signal) => model.transcribe(x, signal))
  },
  capture,
  perform,
  discard(id) {
    if (shot?.id === id) shot = null
  },
  async document() {
    const result = await dialog.showOpenDialog(main, {
      title: 'Read document locally',
      properties: ['openFile'],
      filters: [{ name: 'Text and PDF', extensions: ['md', 'pdf', 'txt', 'csv', 'log'] }],
    })
    if (result.canceled) return
    const input = result.filePaths[0]
    if (!/\.(pdf|txt|md|log|csv)$/i.test(input)) throw Error('Unsupported document.')
    return native({ op: 'read', path: input })
  },
  async env() {
    const f = providers.envFile
    if (!fs.existsSync(f)) fs.copyFileSync(path.join(root, '.env.example'), f)
    const msg = await shell.openPath(f)
    if (msg) {
      spawn('notepad.exe', [f], { detached: true, stdio: 'ignore' }).unref()
    }
  },
  async launch(which) {
    const paths = { meta: 'https://dev.meta.ai/', sarvam: 'https://indus.sarvam.ai/key-management' }
    if (Object.hasOwn(paths, which)) await shell.openExternal(paths[which])
  },
  async save({ name, text }) {
    const result = await dialog.showSaveDialog(main, {
      defaultPath:
        name === 'cards' ? 'Kibi-cards.csv' : name === 'map' ? 'Kibi-map.md' : 'Kibi-notes.md',
      filters: [{ name: 'Text', extensions: name === 'cards' ? ['csv'] : ['md'] }],
    })
    if (!result.canceled) fs.writeFileSync(result.filePath, String(text), 'utf8')
    return !result.canceled
  },
  notify(message) {
    if (Notification.isSupported())
      new Notification({ title: 'Kibi', body: String(message).slice(0, 200), silent: true }).show()
  },
}
function register() {
  ipcMain.handle('call', async (e, name, payload) => {
    if (
      (e.sender !== main.webContents &&
        !(e.sender === quick?.webContents && name === 'testProvider')) ||
      e.senderFrame !== e.sender.mainFrame ||
      !Object.hasOwn(methods, name)
    )
      throw Error('Invalid request.')
    try {
      return { value: await methods[name](payload) }
    } catch (err) {
      return { error: err.message || 'Could not complete this operation.' }
    }
  })
  ipcMain.on('ui', (e, cmd, value) => {
    if (!allowed.has(e.sender.id)) return
    switch (cmd) {
      case 'keysSaved':
        if (e.sender === main.webContents && quick.isVisible())
          quick.webContents.send('quickFocus', 'chat')
        break
      case 'talk':
        talk()
        break
      case 'quick':
        if (quick.isVisible()) quick.hide()
        else openQuick()
        break
      case 'dismiss':
        quick.hide()
        break
      case 'quickHeight':
        if (e.sender === quick.webContents && Number.isFinite(value)) {
          quickHeight = Math.max(136, Math.min(550, Math.ceil(value)))
          if (quick.isVisible()) placeQuick()
        }
        break
      case 'preview':
        if (e.sender === main.webContents && quick.isVisible())
          quick.webContents.send('preview', value)
        break
      case 'sync':
        if (e.sender === main.webContents) {
          quickState = value
          if (quick.isVisible()) quick.webContents.send('sync', value)
        }
        break
      case 'command':
        if (e.sender === quick.webContents || e.sender === pet.webContents)
          main.webContents.send('command', value)
        break
      case 'music':
        if (e.sender === main.webContents) monitor(!!value)
        break
      case 'size':
        if (scales.some(([, s]) => s === value)) resizePet(value)
        break
      case 'min':
        main.minimize()
        break
      case 'close':
        main.hide()
        break
      case 'max':
        main.isMaximized() ? main.unmaximize() : main.maximize()
        break
      case 'quit':
        app.quit()
        break
      case 'open':
        show()
        if (value) main.webContents.send('open', value)
        break
      case 'petOnly':
        showPetOnly()
        break
      case 'pet':
        togglePet(value)
        break
      case 'resetPet':
        placePet()
        togglePet(true)
        break
      case 'stop':
        stop()
        break
      case 'avatar':
        if (e.sender === main.webContents) {
          avatar = value
          pet.webContents.send('avatar', value)
        }
        break
      case 'avatarReady':
        if (e.sender === pet.webContents) pet.webContents.send('rhythm', { state: musicState })
        if (avatar && e.sender === pet.webContents) pet.webContents.send('avatar', avatar)
        break
      case 'pass':
        if (e.sender === pet.webContents) pet.setIgnoreMouseEvents(!!value)
        break
      case 'menu':
        Menu.buildFromTemplate(menu()).popup({ window: pet })
        break
      case 'movePet': {
        if (e.sender !== pet.webContents || !value) return
        const pt = screen.getCursorScreenPoint(),
          a = screen.getDisplayNearestPoint(pt).workArea
        const [w, h] = pet.getSize()
        pet.setPosition(
          Math.round(Math.min(a.x + a.width - w, Math.max(a.x, pt.x - value.x))),
          Math.round(Math.min(a.y + a.height - h, Math.max(a.y, pt.y - value.y))),
        )
        break
      }
    }
  })
}
function menu() {
  return [
    { label: 'Open Kibi', click: show },
    { label: 'Show pet only', click: showPetOnly },
    { label: 'Quick chat', click: openQuick },
    { label: 'Talk to Kibi' + (voiceShortcut ? ' · ' + voiceShortcut : ''), click: talk },
    {
      label: 'Pet controls',
      click: () => {
        openQuick()
        quick.webContents.send('quickFocus', 'controls')
      },
    },
    {
      label: 'Ask about screen',
      click: () => {
        show()
        main.webContents.send('open', 'screen')
      },
    },
    {
      label: 'Choose pet',
      submenu: ['Miso · Cat', 'Pip · Penguin', 'Bun · Bunny'].map((label, index) => ({
        label,
        type: 'radio',
        checked: avatar?.index === index,
        click: () => {
          main.webContents.send('pick', index)
          togglePet(true)
        },
      })),
    },
    {
      label: 'Pet size',
      submenu: scales.map(([label, scale]) => ({
        label,
        type: 'radio',
        checked: petScale === scale,
        click: () => {
          resizePet(scale)
          togglePet(true)
        },
      })),
    },
    { label: petVisible ? 'Hide pet' : 'Show pet', click: () => togglePet(!petVisible) },
    { label: 'Stop · F8', click: stop },
    { type: 'separator' },
    { label: 'Quit Kibi', click: () => app.quit() },
  ]
}
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', (_event, argv) => {
    if (!main) return
    if (argv.includes('--pet-only')) showPetOnly()
    else show()
  })
  app.on('before-quit', () => {
    quitting = true
    monitor(false)
    stop()
  })
  app.on('will-quit', () => globalShortcut.unregisterAll())
  app.whenReady().then(() => {
    session.defaultSession.setPermissionRequestHandler((wc, perm, cb, info) =>
      cb(
        wc === main?.webContents &&
          (perm === 'clipboard-sanitized-write' ||
            (perm === 'media' && info.mediaTypes?.every((v) => v === 'audio'))),
      ),
    )
    session.defaultSession.setPermissionCheckHandler(
      (wc, perm) =>
        wc === main?.webContents && ['media', 'clipboard-sanitized-write'].includes(perm),
    )
    register()
    main = makeWindow({ width: 1140, height: 790, minWidth: 890, minHeight: 650 }, 'home')
    pet = makeWindow(
      {
        width: 88,
        height: 96,
        minimizable: false,
        transparent: true,
        backgroundColor: '#00000000',
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        hasShadow: false,
      },
      'pet',
    )
    quick = makeWindow(
      {
        width: 372,
        height: quickHeight,
        transparent: true,
        backgroundColor: '#00000000',
        alwaysOnTop: true,
        skipTaskbar: true,
        resizable: false,
        hasShadow: false,
      },
      'quick',
    )
    quick.on('close', (e) => {
      if (!quitting) {
        e.preventDefault()
        quick.hide()
      }
    })
    quick.on('hide', () => {
      if (!quitting) {
        quickState = null
        quick.webContents.send('preview', null)
        main.webContents.send('quickVisibility', false)
      }
    })
    quick.webContents.on('did-finish-load', () => {
      if (quickState) quick.webContents.send('sync', quickState)
    })
    pet.on('move', () => {
      if (quick.isVisible()) placeQuick()
    })
    pet.on('resize', () => {
      if (quick.isVisible()) placeQuick()
    })
    placePet(true)
    // A click-through window on Windows may not receive pointer events at all.
    // Query only the pointer position, never the screen contents.
    let nearby = false
    const hoverTimer = setInterval(() => {
      if (pet.isDestroyed() || !pet.isVisible()) return
      const rect = pet.getBounds()
      const pt = screen.getCursorScreenPoint()
      const x = pt.x - rect.x,
        y = pt.y - rect.y
      const inside = x >= 0 && y >= 0 && x < rect.width && y < rect.height
      if (inside || nearby) pet.webContents.send('hover', { clientX: x, clientY: y })
      nearby = inside
    }, 40)
    pet.on('closed', () => clearInterval(hoverTimer))
    let savePosition
    function savePet() {
      clearTimeout(savePosition)
      savePosition = setTimeout(() => {
        if (pet.isDestroyed()) return
        const [x, y] = pet.getPosition()
        fs.writeFile(
          path.join(app.getPath('userData'), 'pet.json'),
          JSON.stringify({ x, y, scale: petScale, compact: true }),
          () => {},
        )
      }, 300)
    }
    pet.on('move', savePet)
    pet.on('resize', savePet)
    screen.on('display-removed', () => placePet(true))
    // Keep the minimized window on the taskbar for one-click restore.
    main.on('minimize', showDesktopPet)
    main.on('close', (e) => {
      if (!quitting) {
        e.preventDefault()
        main.hide()
      }
    })
    pet.on('close', (e) => {
      if (!quitting) {
        e.preventDefault()
        togglePet(false)
      }
    })
    tray = new Tray(
      nativeImage
        .createFromPath(path.join(root, 'public', 'icon.png'))
        .resize({ width: 32, height: 32 }),
    )
    tray.setToolTip('Kibi · Click to open')
    tray.on('click', show)
    tray.on('right-click', () => tray.popUpContextMenu(Menu.buildFromTemplate(menu())))
    globalShortcut.register('F8', stop)
    for (const shortcut of ['Alt+Space', 'Ctrl+Alt+Space']) {
      if (globalShortcut.register(shortcut, talk)) {
        voiceShortcut = shortcut
        break
      }
    }
    globalShortcut.register('CommandOrControl+Alt+K', () =>
      quick.isVisible() ? quick.hide() : openQuick(),
    )
    globalShortcut.register('CommandOrControl+Shift+Space', () => {
      if (!busy) {
        show()
        main.webContents.send('open', 'screen')
      }
    })
    if (verify) require('./tests/windows.cjs')({ app, main, pet, quick, config, menu, petOnly })
    main.once('ready-to-show', () => {
      if (!petOnly) main.show()
    })
    pet.once('ready-to-show', () => {
      if (petVisible) revealPet()
    })
  })
}
