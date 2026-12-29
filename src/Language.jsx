import React from 'react'
import '@fontsource/noto-sans-meetei-mayek/400.css'
import '@fontsource/noto-sans-ol-chiki/400.css'
import '@fontsource/noto-naskh-arabic/400.css'
import './language.css'

const samples = {
  en: 'Hi, I’m Kibi. How’s your day going?',
  hi: 'नमस्ते, मैं किबी हूँ। बताओ, आज तुम्हारा दिन कैसा रहा?',
  hinglish: 'Hey, main Kibi hoon. Batao, aaj ka din kaisa tha?',
  bn: 'হ্যালো, আমি কিবি। আজ তোমার দিন কেমন গেল?',
  gu: 'નમસ્તે, હું કિબી છું. આજે તમારો દિવસ કેવો રહ્યો?',
  kn: 'ನಮಸ್ಕಾರ, ನಾನು ಕಿಬಿ. ಇಂದು ನಿಮ್ಮ ದಿನ ಹೇಗಿತ್ತು?',
  ml: 'നമസ്കാരം, ഞാൻ കിബിയാണ്. ഇന്ന് നിങ്ങളുടെ ദിവസം എങ്ങനെയുണ്ടായിരുന്നു?',
  mr: 'नमस्कार, मी किबी आहे. आज तुझा दिवस कसा गेला?',
  od: 'ନମସ୍କାର, ମୁଁ କିବି। ଆଜି ତୁମ ଦିନ କେମିତି କଟିଲା?',
  pa: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ, ਮੈਂ ਕਿਬੀ ਹਾਂ। ਅੱਜ ਤੁਹਾਡਾ ਦਿਨ ਕਿਵੇਂ ਰਿਹਾ?',
  ta: 'வணக்கம், நான் கிபி. இன்று உங்கள் நாள் எப்படி இருந்தது?',
  te: 'నమస్కారం, నేను కిబిని. ఈ రోజు మీకు ఎలా గడిచింది?',
}
export function previewVoice(prefs, speak) {
  const language = samples[prefs.language] ? prefs.language : prefs.fallback === 'hi' ? 'hi' : 'en'
  return speak(samples[language], false, language)
}
const languageNames = { hi: 'हिन्दी', hinglish: 'Hinglish', en: 'English' }
export const hasVoice = (config, language) =>
  language === 'auto' ||
  language === 'hinglish' ||
  (config.speechLanguages || ['en']).includes(language)
export const speechReady = (config, prefs) =>
  config.sarvam
    ? hasVoice(config, prefs.language) || ['en', 'hi'].includes(prefs.fallback)
    : ['auto', 'en'].includes(prefs.language)
export function Language({
  config,
  prefs,
  change,
  compact = false,
  quick = false,
  disabled = false,
}) {
  const label = quick ? 'Quick reply language' : 'Reply language'
  return (
    <select
      className="languageChoice"
      title={label}
      aria-label={label}
      disabled={disabled}
      value={prefs.language}
      onChange={(e) => change({ language: e.target.value })}
    >
      <option value="auto">{compact ? 'Auto' : 'Auto · Match my message'}</option>
      {Object.entries(config.languages || {}).map(([code, name]) => {
        const native = config.nativeNames?.[code]
        return (
          <option key={code} value={code}>
            {compact ? name : name + (native && native !== name ? ' · ' + native : '')}
          </option>
        )
      })}
    </select>
  )
}
export function LanguageNote({ config, prefs }) {
  const name = config.languages?.[prefs.language] || languageNames[prefs.language]
  const translation = ['en', 'hi'].includes(prefs.fallback)
    ? config.languages?.[prefs.fallback]
    : ''
  return (
    <small className="languageNote">
      {!config.sarvam
        ? 'Connect Sarvam for dictation and Indian voices. Windows speech is available in English.'
        : prefs.language === 'auto'
          ? 'Matches each message. Speak in Hindi, English or a mix. Use Alt+Space to talk and hear a reply.'
          : prefs.language === 'hinglish'
            ? 'Type or dictate in Roman Hinglish. Hindi pronunciation is prepared separately for read-aloud.'
            : hasVoice(config, prefs.language)
              ? name + ' is available for chat, dictation and read-aloud.'
              : name +
                ' supports chat and dictation. ' +
                (translation
                  ? 'Speech is translated into ' + translation + '.'
                  : 'Native speech is unavailable. Choose a spoken translation to listen.')}
    </small>
  )
}
export function Fallback({ prefs, change }) {
  return (
    <select
      aria-label="Spoken translation"
      value={prefs.fallback || 'off'}
      onChange={(e) => change({ fallback: e.target.value })}
    >
      <option value="off">Text only</option>
      <option value="hi">Speak in Hindi</option>
      <option value="en">Speak in English</option>
    </select>
  )
}
export function intro(language, name, index) {
  if (language === 'hi')
    return ['नमस्ते, मैं ' + name + ' हूँ!', 'बताओ, आज क्या चल रहा है?', 'मुझसे कुछ भी पूछो…']
  if (language === 'hinglish')
    return ['Hey, main ' + name + ' hoon!', 'Batao, aaj kya chal raha hai?', 'Kuch bhi poochho…']
  return [
    'Hey, I’m ' + name + '!',
    [
      'What’s on your mind today?',
      'What shall we tackle together?',
      'Let’s take it one step at a time.',
    ][index],
    'Message ' + name + '…',
  ]
}
