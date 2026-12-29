const fs = require('node:fs')
const path = require('node:path')
const { spawn } = require('node:child_process')
const programs = {
  notepad: 'notepad.exe',
  calculator: 'calc.exe',
  calc: 'calc.exe',
  paint: 'mspaint.exe',
  explorer: 'explorer.exe',
  'file explorer': 'explorer.exe',
}
const sites = {
  google: 'www.google.com',
  browser: 'www.google.com',
  youtube: 'www.youtube.com',
  wikipedia: 'www.wikipedia.org',
  gmail: 'mail.google.com',
  github: 'github.com',
}
const aliases = {
  chrome: 'google chrome',
  edge: 'microsoft edge',
  code: 'visual studio code',
  'vs code': 'visual studio code',
  क्रोम: 'google chrome',
  'गूगल क्रोम': 'google chrome',
  'माइक्रोसॉफ्ट एज': 'microsoft edge',
  पेंट: 'paint',
  'फ़ाइल एक्सप्लोरर': 'file explorer',
  'फाइल एक्सप्लोरर': 'file explorer',
  ब्राउज़र: 'browser',
  नोटपैड: 'notepad',
  कैलकुलेटर: 'calculator',
  यूट्यूब: 'youtube',
  गूगल: 'google',
}
function installed(name) {
  if (!name || /[\\/:\x00-\x1f]/.test(name)) return
  const visit = (dir, depth) => {
    if (depth > 5) return
    let entries
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const file = path.join(dir, entry.name)
      if (entry.isFile() && entry.name.toLowerCase() === name + '.lnk') return file
      if (entry.isDirectory() && !entry.isSymbolicLink()) {
        const found = visit(file, depth + 1)
        if (found) return found
      }
    }
  }
  for (const base of [process.env.ProgramData, process.env.APPDATA]) {
    if (!base) continue
    const app = visit(path.join(base, 'Microsoft', 'Windows', 'Start Menu', 'Programs'), 0)
    if (app) return app
  }
}
function destination(kind, value) {
  if (
    typeof value !== 'string' ||
    !value.trim() ||
    value.length > 500 ||
    /[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(value)
  )
    throw Error('Give a short app name, website or search term.')
  if (kind === 'search' || kind === 'youtube')
    return {
      url:
        (kind === 'youtube'
          ? 'https://www.youtube.com/results?search_query='
          : 'https://www.google.com/search?q=') + encodeURIComponent(value),
    }
  if (kind !== 'open') throw Error('Unknown destination.')
  let name = value.toLowerCase().trim()
  if (Object.hasOwn(aliases, name)) name = aliases[name]
  if (Object.hasOwn(programs, name)) {
    const exe = programs[name]
    const system = path.join(process.env.SystemRoot, exe === 'explorer.exe' ? '' : 'System32', exe)
    if (fs.existsSync(system)) return { exe: system }
    if (process.env.LOCALAPPDATA) {
      const alias = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WindowsApps', exe)
      // Windows app execution aliases are reparse points. Node's stat can report them missing.
      try {
        if (fs.readdirSync(path.dirname(alias)).includes(exe)) return { shortcut: alias }
      } catch {
        // Fall back to the Start menu if the app alias directory is absent.
      }
    }
  }
  if (Object.hasOwn(sites, name)) return { url: 'https://' + sites[name] + '/' }
  if (/^(?:https:\/\/)?(?:[a-z0-9-]+\.)+[a-z]{2,}(?:[/?#][^\s\\]*)?$/i.test(value)) {
    const url = new URL(/^https:/i.test(value) ? value : 'https://' + value)
    return { url: url.href }
  }
  const shortcut = installed(name)
  if (shortcut) return { shortcut }
  throw Error('Use an exact Windows Start menu app name or an HTTPS website.')
}
async function launch(target, shell) {
  if (target.url) return shell.openExternal(target.url)
  if (target.shortcut) {
    const error = await shell.openPath(target.shortcut)
    if (error) throw Error(error)
    return
  }
  await new Promise((resolve, reject) => {
    const child = spawn(target.exe, [], { stdio: 'ignore', detached: true })
    child.once('error', reject)
    child.once('spawn', () => {
      child.unref()
      resolve()
    })
  })
}
module.exports = { destination, launch }
