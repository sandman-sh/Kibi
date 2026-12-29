const { test } = require('node:test')
const assert = require('node:assert/strict')
const {
  languages,
  nativeNames,
  speechLanguages,
  speechPlan,
  recognition,
  languagePrompt,
} = require('../languages.cjs')
const scheduled = 'as bn brx doi gu hi kn ks kok mai ml mni mr ne od pa sa sat sd ta te ur'.split(' ')
test('Saaras supports each scheduled language, English and Roman Hinglish', () => {
  assert.deepEqual(Object.keys(languages).sort(), [...scheduled, 'en', 'hinglish'].sort())
  for (const code of [...scheduled, 'en']) {
    assert.ok(nativeNames[code])
    assert.deepEqual(recognition(code), { mode: 'transcribe', language_code: code + '-IN' })
    assert.match(languagePrompt(code), new RegExp(languages[code]))
  }
  assert.deepEqual(recognition('hinglish'), { mode: 'translit', language_code: 'hi-IN' })
  assert.throws(() => recognition('unknown'))
  assert.throws(() => recognition('__proto__'))
})
test('Bulbul only receives supported language codes and translations require a choice', () => {
  assert.equal(speechLanguages.length, 11)
  for (const language of [...scheduled, 'en']) {
    if (speechLanguages.includes(language))
      assert.deepEqual(speechPlan(language, 'hi'), { target: language })
    else {
      assert.throws(() => speechPlan(language, 'off'))
      for (const target of ['en', 'hi'])
        assert.deepEqual(speechPlan(language, target), { target, translate: true })
    }
  }
  assert.deepEqual(speechPlan('hinglish'), { target: 'hi', transliterate: true })
})
test('companion style preserves JSON contracts and controls feminine grammar', () => {
  assert.match(languagePrompt('hinglish'), /Roman letters/)
  assert.match(languagePrompt('hi'), /मैं समझ गई/)
  assert.doesNotMatch(languagePrompt('en', 'neutral'), /feminine/)
  assert.match(languagePrompt('ta', 'friend', 'tasks'), /Keep JSON keys/)
})
