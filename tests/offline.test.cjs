const { test } = require('node:test')
const assert = require('node:assert/strict')
const { action, keys, decode, languages } = require('../services.cjs')

test('desktop assist admits only one supported operation', () => {
  for (const value of [
    { kind: 'shell' },
    { kind: 'key', key: 'win+r' },
    null,
    [],
    { kind: 'key', key: 'alt+f4' },
  ])
    assert.throws(() => action(value))
  assert.deepEqual(action({ kind: 'click', x: 0, y: 1000, next: { kind: 'key', key: 'enter' } }), {
    kind: 'click',
    x: 0,
    y: 1000,
  })
  for (const key of keys) assert.deepEqual(action({ kind: 'key', key }), { kind: 'key', key })
})
test('screen points and scrolls are bounded', () => {
  const start = { x: 999, y: 10 }
  const drag = { kind: 'drag', ...start, end: { x: 0, y: 999 } }
  assert.deepEqual(action(drag), drag)
  for (const x of [-1, 1001, 0.5, NaN, '100', null])
    assert.throws(() => action({ ...drag, end: { x, y: 400 } }))
  for (const amount of [11, -11, 0, '3', 2.5])
    assert.throws(() => action({ kind: 'scroll', ...start, amount }))
})
test('typing keeps Unicode literal and never adds Enter', () => {
  const a = { kind: 'type', text: 'हैलो 🎉 മലയാളം' }
  assert.deepEqual(action(a), a)
  for (const text of ['', ' ', 'hello\n', 'x\r', 'one\ttwo', 'x'.repeat(1001)])
    assert.throws(() => action({ ...a, text }))
  assert.equal(Object.keys(languages).length, 24)
})
test('JSON can be fenced, invalid output is rejected', () => {
  assert.deepEqual(decode('~~~json\n{"why":"a","action":null}\n~~~'), { why: 'a', action: null })
  assert.throws(() => decode('no answer'))
  assert.throws(() => decode('{"kind":"move"}{"kind":"click"}'))
})
