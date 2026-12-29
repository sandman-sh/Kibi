const scripts = [
  [/\p{Script=Devanagari}/u, 'hi'],
  [/\p{Script=Gujarati}/u, 'gu'],
  [/\p{Script=Gurmukhi}/u, 'pa'],
  [/\p{Script=Tamil}/u, 'ta'],
  [/\p{Script=Telugu}/u, 'te'],
  [/\p{Script=Kannada}/u, 'kn'],
  [/\p{Script=Malayalam}/u, 'ml'],
  [/\p{Script=Bengali}/u, 'bn'],
  [/\p{Script=Oriya}/u, 'od'],
  [/\p{Script=Arabic}/u, 'ur'],
  [/\p{Script=Ol_Chiki}/u, 'sat'],
  [/\p{Script=Meetei_Mayek}/u, 'mni'],
]
export function detect(text, hint = '') {
  const clean = text.replace(/https?:\/\/\S+|\x60[^\x60]*\x60/g, ' ')
  if (hint && !['en', 'hi', 'unknown'].includes(hint)) return hint
  if (/(आहे|माझे|आणि|मला|मराठी|कसे)/u.test(clean)) return 'mr'
  if (/[ৰৱ]/u.test(clean)) return 'as'
  for (const [pattern, code] of scripts) {
    if (!pattern.test(clean)) continue
    if (code === 'hi' && /[a-z]{2,}/i.test(clean)) return 'hinglish'
    return code
  }
  if (
    hint === 'hi' ||
    /\b(hinglish|kya|kaise|kaisa|kaisi|hoon|hain|hai|hun|karo|kro|karde|kardo|karna|karen|chahiye|chahie|mujhe|mujko|mujhko|muje|mere|mera|meri|tum|tumhe|aap|batao|btao|batana|samjha\w*|samjh\w*|samajh\w*|yaar|bhai|thoda|abhi|kaun|kyu|kyun|kahan|kab|nahi|nhi|haan|accha|theek|thik|aaj|banao|bnao|bana|kholo|khol|likho|dikhao|padho|sunao|chalo|jaldi|namaste|kaafi|bahut|bhi|kaise|karoge|sakti|sakte|raha|rahi|padhai|badhiya|badiya|kuch|matlab|kitna|kitne|krdo|bolu|bolo|rakhna|dhundo|chalao)\b/i.test(
      clean,
    ) ||
    /\b(ka|ki|ke|se|ko|aur|mein|koi|kar|ek|par|sab|kese|kal|ho|mai)\b.*\b(ka|ki|ke|se|ko|aur|mein|koi|kar|ek|par|sab|do|de|ho|mai)\b/i.test(
      clean,
    )
  )
    return 'hinglish'
  return 'en'
}

export function voiceActivity() {
  let voiced = 0,
    last = 0
  return (rms, now) => {
    if (rms > 0.022) {
      voiced++
      last = now
    }
    return voiced >= 3 && now - last > 1300
  }
}

export function outline(body) {
  const root = { children: [] },
    stack = [root]
  for (const line of body
    .split(/\r?\n/)
    .filter((s) => s.trim())
    .slice(0, 120)) {
    const spaces = line.match(/^\s*/)[0].replace(/\t/g, '  ').length
    const depth = Math.min(5, Math.floor(spaces / 2), stack.length - 1)
    const node = { label: line.trim().replace(/^[-*•]\s+/, ''), children: [] }
    stack[depth].children.push(node)
    stack.length = depth + 1
    stack.push(node)
  }
  return root.children
}
