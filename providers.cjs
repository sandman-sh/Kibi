const fs = require('node:fs')
const path = require('node:path')
const dotenv = require('dotenv')
const testing = process.argv.includes('--verify-kibi') && process.versions.electron
const envFile = testing
  ? path.join(fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'kibi-config-')), '.env')
  : path.join(__dirname, '.env')
const defaults = testing ? {} : process.env

function normalizeBase(input) {
  const raw = String(input || '').trim()
  if (!raw || /[\s"'\\?#]/.test(raw))
    throw Error('Enter the API base URL without query parameters or fragments.')
  let url
  try {
    url = new URL(raw)
  } catch {
    throw Error('Enter a full API base URL, including https://.')
  }
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
  if (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))
    throw Error('Use HTTPS for remote providers. HTTP is allowed for localhost.')
  if (url.username || url.password) throw Error('Enter credentials in the API key field only.')
  return url.href.replace(/\/+$/, '').replace(/\/chat\/completions$/i, '')
}
function settings(file = envFile, env = defaults) {
  let local = {}
  try {
    local = dotenv.parse(fs.readFileSync(file))
  } catch (e) {
    if (e.code !== 'ENOENT') throw e
  }
  const get = (k) => (local[k] ?? env[k] ?? '').trim()
  const provider = (get('LLM_PROVIDER') || 'meta').toLowerCase()
  return {
    provider,
    meta: (local.META_API_KEY || env.META_API_KEY || env.MODEL_API_KEY || '').trim(),
    sarvam: (local.SARVAM_API_KEY || env.SARVAM_API_KEY || '').trim(),
    model: get('META_MODEL') || 'muse-spark-1.3',
    base: get('LLM_BASE_URL'),
    customModel: get('LLM_MODEL'),
    customKey: get('LLM_API_KEY'),
  }
}
function route(s) {
  if (s.provider === 'meta') {
    if (!s.meta) throw Error('Add your Meta API key or choose another provider in Settings.')
    return { name: 'Meta AI', id: 'meta', base: 'https://api.meta.ai/v1', key: s.meta, model: s.model }
  }
  if (s.provider !== 'custom') throw Error('Choose Meta AI or Custom in Settings.')
  const base = normalizeBase(s.base)
  if (!s.customModel) throw Error('Enter your provider’s model ID.')
  return { name: new URL(base).host, id: base, base, key: s.customKey, model: s.customModel }
}
function publicConfig(s) {
  let connection
  try {
    connection = route(s)
  } catch {}
  let base = ''
  try {
    base = normalizeBase(s.base)
  } catch {}
  return {
    provider: s.provider,
    meta: !!s.meta,
    sarvam: !!s.sarvam,
    model: s.model,
    base,
    customKey: !!s.customKey,
    customModel: s.customModel,
    ready: !!connection,
    label: connection?.name || (s.provider === 'meta' ? 'Meta AI' : 'Custom AI'),
    providerId: connection?.id || (s.provider === 'meta' ? 'meta' : 'unconfigured'),
  }
}
function updated(current, change) {
  const provider = change.provider ?? current.provider
  if (!['meta', 'custom'].includes(provider)) throw Error('Select a supported provider.')
  const next = { ...current, provider }
  for (const k of ['sarvam', provider === 'custom' ? 'customKey' : 'meta']) {
    const value = change[k]?.trim()
    if (!value) continue
    if (!/^[\x21-\x7e]{1,2048}$/.test(value) || /["'\\]/.test(value))
      throw Error('Use a single-line API key.')
    next[k] = value
  }
  if (provider === 'custom') {
    next.base = normalizeBase(change.base ?? current.base)
    next.customModel = (change.customModel ?? current.customModel).trim()
    if (!next.customModel || /[\x00-\x1f"'\\]/.test(next.customModel))
      throw Error('Enter a single-line model ID.')
    let previous = ''
    try {
      previous = normalizeBase(current.base)
    } catch {}
    if (next.base !== previous && !change.customKey?.trim()) next.customKey = ''
    if (change.clearKey) next.customKey = ''
  }
  return next
}
function save(change, file = envFile, env = defaults) {
  const next = updated(settings(file, env), change)
  let body = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : ''
  const entries = { LLM_PROVIDER: next.provider }
  if (change.sarvam?.trim()) entries.SARVAM_API_KEY = next.sarvam
  if (next.provider === 'meta' && change.meta?.trim()) entries.META_API_KEY = next.meta
  if (next.provider === 'custom') {
    entries.LLM_BASE_URL = next.base
    entries.LLM_MODEL = next.customModel
    entries.LLM_API_KEY = next.customKey
  }
  for (const [name, value] of Object.entries(entries)) {
    const re = new RegExp('^[ \\t]*(?:export[ \\t]+)?' + name + '[ \\t]*=.*$', 'gm')
    const line = name + '="' + value + '"'
    body = re.test(body) ? body.replace(re, () => line) : body.trimEnd() + '\n' + line + '\n'
  }
  fs.writeFileSync(file, body, { mode: 0o600 })
}
module.exports = { envFile, normalizeBase, settings, route, publicConfig, updated, save }
