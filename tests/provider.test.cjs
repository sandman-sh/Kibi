const { test } = require('node:test')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const http = require('node:http')
const { settings, normalizeBase, updated, save, publicConfig, route } = require('../providers.cjs')
const { complete } = require('../services.cjs')
test('Meta remains the default and incompatible endpoints are rejected', () => {
  const initial = settings('missing.env', { META_API_KEY: 'test-meta' })
  assert.equal(route(initial).id, 'meta')
  assert.equal(normalizeBase('https://example.org/v1/chat/completions/'), 'https://example.org/v1')
  assert.equal(normalizeBase('http://localhost:1234/v1/'), 'http://localhost:1234/v1')
  for (const base of [
    '',
    'file:///data',
    'http://outside.test/v1',
    'https://user:key@example.org',
    'https://example.org/?key=x',
    'localhost',
  ]) {
    assert.throws(() => normalizeBase(base))
  }
  assert.throws(() => route({ ...initial, provider: 'typo' }))
  assert.throws(() =>
    updated(initial, { provider: 'custom', base: 'https://example.org', customModel: 'a\nb' }),
  )
})
test('saves keep unrelated settings and do not carry keys between endpoints', (t) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kibi-provider-'))
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }))
  const file = path.join(dir, '.env')
  fs.writeFileSync(file, 'KEEP=1\nMETA_API_KEY=meta-original\nSARVAM_API_KEY=speech-original\n')
  const write = (v) => save(v, file, {})
  const read = () => settings(file, {})
  write({
    provider: 'custom',
    base: 'https://example.org/v1',
    customModel: 'org/small',
    customKey: 'private-value',
  })
  assert.equal(route(read()).key, 'private-value')
  assert.ok(!JSON.stringify(publicConfig(read())).includes('private-value'))
  write({ provider: 'meta' })
  assert.equal(route(read()).key, 'meta-original')
  write({ provider: 'custom' })
  assert.equal(route(read()).key, 'private-value')
  write({ base: 'http://localhost:9000/v1', customModel: 'local' })
  assert.equal(route(read()).key, '')
  assert.equal(read().sarvam, 'speech-original')
  assert.ok(fs.readFileSync(file, 'utf8').includes('KEEP=1'))
})
test('Chat Completions sends only the selected credentials, handles content arrays and rejects redirects', async (t) => {
  const received = []
  const server = http.createServer(async (req, res) => {
    let body = ''
    for await (const chunk of req) body += chunk
    received.push([req.url, req.headers.authorization, JSON.parse(body)])
    if (req.url.startsWith('/redirect')) res.writeHead(307, { Location: '/unexpected' }).end()
    else res.end(JSON.stringify({ choices: [{ message: { content: [{ type: 'text', text: 'OK' }] } }] }))
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  const cfg = {
    provider: 'custom',
    base: base + '/v1',
    customModel: 'unit-model',
    customKey: '',
    meta: 'not-for-custom',
  }
  const messages = [{ role: 'user', content: 'test' }]
  assert.equal(await complete(route(cfg), messages), 'OK')
  assert.deepEqual(received[0], ['/v1/chat/completions', undefined, { model: 'unit-model', messages }])
  await complete(route({ ...cfg, customKey: 'separate' }), messages)
  assert.equal(received[1][1], 'Bearer separate')
  await assert.rejects(complete(route({ ...cfg, base: base + '/redirect' }), messages))
  assert.equal(received.length, 3)
})
