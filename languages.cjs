// The reply language and the supported speech synthesis locales are different sets.
const catalog = {
  en: ['English', 'English', 'Latin'],
  hi: ['Hindi', 'हिन्दी', 'Devanagari'],
  hinglish: ['Hinglish', 'Hindi + English', 'Latin'],
  as: ['Assamese', 'অসমীয়া', 'Assamese'],
  bn: ['Bengali', 'বাংলা', 'Bengali'],
  brx: ['Bodo', 'बड़ो', 'Devanagari'],
  doi: ['Dogri', 'डोगरी', 'Devanagari'],
  gu: ['Gujarati', 'ગુજરાતી', 'Gujarati'],
  kn: ['Kannada', 'ಕನ್ನಡ', 'Kannada'],
  ks: ['Kashmiri', 'کٲشُر', 'Perso-Arabic'],
  kok: ['Konkani', 'कोंकणी', 'Devanagari'],
  mai: ['Maithili', 'मैथिली', 'Devanagari'],
  ml: ['Malayalam', 'മലയാളം', 'Malayalam'],
  mni: ['Manipuri', 'ꯃꯤꯇꯩꯂꯣꯟ', 'Meitei Mayek'],
  mr: ['Marathi', 'मराठी', 'Devanagari'],
  ne: ['Nepali', 'नेपाली', 'Devanagari'],
  od: ['Odia', 'ଓଡ଼ିଆ', 'Odia'],
  pa: ['Punjabi', 'ਪੰਜਾਬੀ', 'Gurmukhi'],
  sa: ['Sanskrit', 'संस्कृतम्', 'Devanagari'],
  sat: ['Santali', 'ᱥᱟᱱᱛᱟᱲᱤ', 'Ol Chiki'],
  sd: ['Sindhi', 'سنڌي', 'Perso-Arabic'],
  ta: ['Tamil', 'தமிழ்', 'Tamil'],
  te: ['Telugu', 'తెలుగు', 'Telugu'],
  ur: ['Urdu', 'اردو', 'Perso-Arabic'],
}
const languages = Object.fromEntries(Object.entries(catalog).map(([code, [name]]) => [code, name]))
const nativeNames = Object.fromEntries(Object.entries(catalog).map(([code, [, name]]) => [code, name]))
const speechLanguages = ['en', 'hi', 'bn', 'gu', 'kn', 'ml', 'mr', 'od', 'pa', 'ta', 'te']
const voices = ['ritu', 'priya', 'kavya', 'simran', 'shubh', 'rohan']
function validate(language) {
  if (!Object.hasOwn(catalog, language)) throw Error('Choose a supported language.')
}
function recognition(language) {
  if (language === 'auto') return { mode: 'codemix', language_code: 'unknown' }
  validate(language)
  return language === 'hinglish'
    ? { mode: 'translit', language_code: 'hi-IN' }
    : { mode: 'transcribe', language_code: language + '-IN' }
}
function speechPlan(language, fallback) {
  validate(language)
  if (language === 'hinglish') return { target: 'hi', transliterate: true }
  if (speechLanguages.includes(language)) return { target: language }
  if (['en', 'hi'].includes(fallback)) return { target: fallback, translate: true }
  throw Error(
    'Sarvam has no ' + languages[language] + ' voice. Choose a spoken translation in Settings.',
  )
}
function languagePrompt(language, style = 'friend', mode = 'chat') {
  validate(language)
  const [name, , script] = catalog[language]
  const languageRule =
    language === 'hinglish'
      ? 'Write casual Indian Hinglish in Roman letters only. Mix everyday Hindi with English naturally in the same sentence. For example, “Haan, main samajh gayi. Pehle ek chhota sa break lein?” Do not translate each phrase or use Devanagari.'
      : 'Write fluent, idiomatic ' +
        name +
        ' in ' +
        script +
        ' script. ' +
        (language === 'hi'
          ? 'Use conversational Hindi with everyday words. Avoid stiff translations.'
          : language === 'en'
            ? 'Use conversational English.'
            : 'Use the requested language even if the input or previous turns use a different language. Do not substitute Hindi or English.')
  const tone =
    style === 'neutral'
      ? 'Keep a neutral, straightforward voice.'
      : 'Speak as a warm adult female AI companion. Use feminine first-person grammar where appropriate, for example “मैं समझ गई” and “main kar sakti hoon”. Never assume the user’s gender. Avoid stereotypes or forced affection.'
  const behavior =
    mode === 'chat'
      ? 'Match the user’s energy. Listen first when they are upset. Refer to a relevant earlier detail only when it helps. Use short natural turns, gentle humor when welcome, and at most one genuine follow-up. Skip canned intros, repeated greetings and unsolicited lists. Never pretend to be human, possess feelings or have experiences outside the chat.'
      : 'Apply your speaking style only to your own commentary. Preserve the voice of authored content. For structured responses, localize human-readable values only. Keep JSON keys, action kind, keyboard codes, literals and code unchanged.'
  return [
    languageRule,
    'Follow an explicit user request for another language. Keep names, code, URLs and exact quotes intact.',
    tone,
    behavior,
  ].join(' ')
}
module.exports = {
  languages,
  nativeNames,
  speechLanguages,
  voices,
  recognition,
  speechPlan,
  languagePrompt,
}
