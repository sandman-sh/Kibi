const test = require('node:test')
const assert = require('node:assert/strict')
const { command } = require('../src/commands.mjs')
const { detect, outline, voiceActivity } = require('../src/companion.mjs')
const { destination } = require('../desktop.cjs')
const { recognition } = require('../languages.cjs')
test('voice and message languages switch independently', () => {
  assert.deepEqual(recognition('auto'), { mode: 'codemix', language_code: 'unknown' })
  for (const [line, lang] of [
    ['Can you help?', 'en'],
    ['what is the main point?', 'en'],
    ['kaise ho', 'hinglish'],
    ['आज कैसे हो', 'hi'],
    ['मुझे coding सिखाओ', 'hinglish'],
    ['தமிழ்', 'ta'],
    ['ગુજરાતી', 'gu'],
    ['yeh topic samjha do', 'hinglish'],
  ])
    assert.equal(detect(line), lang, line)
  assert.equal(detect('नमस्ते', 'mr'), 'mr')
})
test('end a voice turn only after speech and a pause', () => {
  const check = voiceActivity()
  assert.equal(check(0, 4000), false)
  for (const now of [4100, 4200, 4300]) assert.equal(check(0.1, now), false)
  assert.equal(check(0, 5000), false)
  assert.equal(check(0, 5700), true)
})
test('pet requests resolve without following quoted commands', () => {
  for (const [s, kind, value] of [
    ['Kibi, open calculator.', 'open', 'calculator'],
    ['chrome kholo', 'open', 'chrome'],
    ['notepad open karo', 'open', 'notepad'],
    ['YouTube par physics search karo', 'youtube', 'physics'],
    ['add task: test', 'task', 'test'],
    ['take a note: Test!', 'note', 'Test!'],
    ['make notes on optics', 'generate', 'optics'],
    ['biology ke notes banao', 'generate', 'biology'],
    ['make a mind map of optics', 'map', 'optics'],
    ['optics ka mind map banao', 'map', 'optics'],
    ['note karo milk', 'note', 'milk'],
    ['start a 15 minute timer', 'timer', '15'],
    ['New tab', 'key', 'ctrl+t'],
    ['किबी, note करो कल exam है।', 'note', 'कल exam है।'],
    ['Google पर water cycle search करो।', 'search', 'water cycle'],
    ['YouTube पर विज्ञान search करो', 'youtube', 'विज्ञान'],
    ['Google pe optics search karo', 'search', 'optics'],
    ['search karo physics', 'search', 'physics'],
    ['एक नया पेज पर click करो', 'assist', 'एक नया पेज पर click करो'],
    ['Click on the search bar', 'assist', 'Click on the search bar'],
    ['Chrome खोलो', 'open', 'Chrome'],
    ['नया tab खोलो', 'key', 'ctrl+t'],
    ['type this Hello', 'type', 'Hello'],
    ['add branch: Gravity', 'branch', 'Gravity'],
    ['find optics in my notes', 'findNote', 'optics'],
    ['open youtube and search for maths', 'youtube', 'maths'],
    ['open notebook', 'page', 'notebook'],
    ['read aloud: Hello', 'speak', 'Hello'],
    ['नोट लिखो पानी', 'note', 'पानी'],
  ]) {
    assert.deepEqual(command(s), { kind, value }, s)
  }
  for (const s of [
    'how to open chrome',
    'Explain “open gmail”',
    'hello there',
    'my notes are missing',
  ])
    assert.equal(command(s), null)
})
test('only validated web destinations, app names and encoded searches', () => {
  assert.equal(destination('open', 'example.com').url, 'https://example.com/')
  assert.match(destination('open', 'calculator').exe, /calc\.exe$/i)
  assert.equal(destination('search', 'a & b').url, 'https://www.google.com/search?q=a%20%26%20b')
  for (const s of [
    'file:///tmp/data',
    'javascript:alert(1)',
    'http://example.com',
    'https://test.com@bad.com',
    'C:\\test.exe',
    'https://a.com\nfoo',
    '../foo',
    'shell:AppsFolder',
  ])
    assert.throws(() => destination('open', s))
})
test('map indentation is bounded, preserving nested and adjacent topics', () => {
  const tree = outline('Sun\n  Heat\n  Light\nWater')
  assert.equal(tree.length, 2)
  assert.equal(tree[0].children[1].label, 'Light')
  assert.equal(outline('A\n'.repeat(300)).length, 120)
})
