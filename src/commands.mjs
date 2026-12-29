const keys = {
  'new tab': 'ctrl+t',
  'next tab': 'ctrl+tab',
  'previous tab': 'ctrl+shift+tab',
  'close tab': 'ctrl+w',
  'reopen tab': 'ctrl+shift+t',
  'restore tab': 'ctrl+shift+t',
  'go back': 'alt+left',
  'go forward': 'alt+right',
  'refresh page': 'f5',
  reload: 'f5',
  'scroll down': 'pagedown',
  'scroll up': 'pageup',
  'zoom in': 'ctrl+=',
  'zoom out': 'ctrl+-',
  'reset zoom': 'ctrl+0',
  'find on page': 'ctrl+f',
  'address bar': 'ctrl+l',
  'naya tab kholo': 'ctrl+t',
  'tab band karo': 'ctrl+w',
  'agla tab': 'ctrl+tab',
  'pichla tab': 'ctrl+shift+tab',
  'नया टैब खोलो': 'ctrl+t',
  'अगला टैब': 'ctrl+tab',
  'नया tab खोलो': 'ctrl+t',
  'नया tab खोल दो': 'ctrl+t',
  'नया टैब खोल दो': 'ctrl+t',
  'अगला tab': 'ctrl+tab',
  'पिछला tab': 'ctrl+shift+tab',
  'पिछला टैब': 'ctrl+shift+tab',
  'tab बंद करो': 'ctrl+w',
  'टैब बंद करो': 'ctrl+w',
  'नीचे scroll करो': 'pagedown',
  'नीचे स्क्रॉल करो': 'pagedown',
  'ऊपर scroll करो': 'pageup',
  'ऊपर स्क्रॉल करो': 'pageup',
  'पीछे जाओ': 'alt+left',
  'आगे जाओ': 'alt+right',
}
export const examples = [
  ['Take a note', 'Note: '],
  ['Write study notes', 'Make notes on '],
  ['Create mind map', 'Make a mind map of '],
  ['Map working notes', 'Map my notes'],
  ['Add a task', 'Add task: '],
  ['Focus timer', 'Start a 25 minute timer'],
  ['Open an app', 'Open Notepad'],
  ['Web search', 'Search for '],
  ['Search YouTube', 'Search YouTube for '],
  ['New browser tab', 'New tab'],
  ['Next tab', 'Next tab'],
  ['Type in app', 'Type: '],
  ['Find a control', 'Click on '],
  ['Show tasks', 'Show my tasks'],
]
export function command(input) {
  const raw = input
    .trim()
    .replace(/^(?:hey\s+)?(?:kibi|miso|pip|bun|किबी|कीबी|मिसो)[ ,]+/i, '')
    .replace(/^(?:(?:can|could|would) you |please |pls |zara |ज़रा |जरा |प्लीज |कृपया ){1,3}/i, '')
  const text = raw.replace(/[.?!।]+$/u, '').trim()
  const lower = text.toLowerCase()
  if (
    /^(?:click(?: on)?|double click|right click|move (?:the )?(?:mouse|cursor) to|point (?:at|to)) .+|^.+ (?:पर|pe|par) (?:click|क्लिक) (?:करो|karo)$/iu.test(
      text,
    )
  )
    return { kind: 'assist', value: text }
  if (
    /^(?:मेरे |mere )?(?:notes|नोट्स) (?:का|se|ka|से) (?:mind ?map|माइंड मैप) (?:बनाओ|बना दो|banao|bana do)$/iu.test(
      text,
    )
  )
    return { kind: 'mapNotes' }
  if (/^(?:मेरे )?(?:notes|नोट्स) (?:दिखाओ|पढ़ो|सुनाओ)$/iu.test(text)) return { kind: 'notes' }
  if (/^(?:मेरे )?(?:tasks?|टास्क) (?:दिखाओ|पढ़ो|सुनाओ)$/iu.test(text)) return { kind: 'tasks' }
  if (/^(?:मेरे )?(?:mind ?maps?|माइंड मैप) दिखाओ$/iu.test(text)) return { kind: 'maps' }
  const key = lower.replace(/^browser /, '').replace(/^open (?:a )?new tab$/, 'new tab')
  if (Object.hasOwn(keys, key)) return { kind: 'key', value: keys[key] }
  if (/^(?:press|hit) [a-z0-9+ =-]+$/i.test(text))
    return { kind: 'key', value: lower.split(' ').slice(1).join('').replace('control', 'ctrl') }
  if (
    /^(?:map my notes|(?:make|create)(?: a)? mind ?map (?:of|from) (?:my )?(?:working )?notes)$/i.test(
      text,
    )
  )
    return { kind: 'mapNotes' }
  if (
    /^(?:list|show|read)(?: me)? (?:my )?(?:working )?notes$|^(?:mere )?notes (?:dikhao|padho|sunao)$|^नोट्स दिखाओ$/i.test(
      text,
    )
  )
    return { kind: 'notes' }
  if (/^(?:list|show)(?: me)? (?:my )?(?:mind ?maps|maps)$/i.test(text)) return { kind: 'maps' }
  if (/^(?:list|show|read)(?: me)? (?:my )?tasks$|^tasks dikhao$/i.test(text))
    return { kind: 'tasks' }
  if (
    /^(?:save|note) (?:this|that|(?:your |the )?last (?:reply|answer))(?: (?:to|in) (?:my )?notes)?$/i.test(
      text,
    )
  )
    return { kind: 'last' }
  if (/^(?:pause|stop|resume) (?:the )?(?:focus )?timer$/i.test(text))
    return { kind: 'pause', value: lower.split(' ')[0] }
  if (/^(?:undo (?:last )?note (?:change|edit)|undo note)$/i.test(text)) return { kind: 'undoNote' }
  if (
    /^(?:open|show) (?:my |the )?(?:notebook|workspace|desktop assist|study room|mind map)$/i.test(
      text,
    )
  )
    return { kind: 'page', value: lower.replace(/^(?:open|show) (?:my |the )?/, '') }
  const replace = /^replace (.+?) with (.+?) in (?:my )?notes$/i.exec(text)
  if (replace) return { kind: 'editNote', value: replace.slice(1) }
  const patterns = [
    ['note', /^(?:note|नोट) (?:करो|कर लो|लिखो|बनाओ|बना दो|कर दो|कर लेना)[ :,-]+(.+)$/iu],
    ['task', /^(?:task|टास्क) (?:जोड़ो|बनाओ|add करो|ऐड करो|बना दो)[ :,-]+(.+)$/iu],
    ['type', /^(?:type|टाइप) (?:करो|कर दो|karo)[ :,-]+(.+)$/iu],
    ['findNote', /^find (.+?) in (?:my )?notes[.?!]?$/i],
    ['branch', /^(?:add (?:a )?branch(?: to (?:my )?mind ?map)?[ :,-]+)(.+)$/i],
    ['renameMap', /^rename (?:my )?mind ?map to (.+)$/i],
    [
      'note',
      /^(?:note:|note down |(?:add|take|make|save|write|create|jot down|record) (?:a |this |new )?note(?: that)?[ :,-]+|note (?:karo|kar lo|likho|banao)[ :,-]+|नोट (?:करो|लिखो|बनाओ)[ :,-]+)\s*(.+)$/iu,
    ],
    [
      'task',
      /^(?:(?:add|create|save|make) (?:a |new )?)?(?:task|todo|to-do|टास्क)(?: banao| add karo| बनाओ)?[ :,-]+(.+)$/iu,
    ],
    ['speak', /^(?:read aloud|say aloud|speak|read this|sunao|पढ़ो)[ :,-]+(.+)$/iu],
    ['type', /^(?:type this|type|टाइप करो)[ :,-]+(.+)$/iu],
    ['append', /^append to (?:my )?notes[ :,-]+(.+)$/i],
  ]
  for (const [kind, re] of patterns) {
    const match = re.exec(raw)
    if (match?.[1]?.trim()) return { kind, value: match[1].trim() }
  }
  for (const [kind, re] of [
    ['map', /^(.+?) (?:ka |ki |par |का |पर )?(?:mind ?map|माइंड मैप) (?:बना दो|बनाना)$/iu],
    [
      'map',
      /^(?:(?:make|create|generate|draw|build|give me) (?:a |an |me a )?)?mind ?map(?: (?:for|on|of|about|banao))?[ :,-]+(.+)$/i,
    ],
    ['map', /^(.+?) (?:ka |ki |par |का |पर )?(?:mind ?map|माइंड मैप) (?:bana do|banao|bnao|बनाओ)$/iu],
    [
      'generate',
      /^(?:make|write|create|generate|prepare|give me) (?:some |study |short |detailed )?notes (?:on|for|about) (.+)$/i,
    ],
    [
      'generate',
      /^(.+?) (?:ke |par |pe |के |पर )?(?:notes|नोट्स) (?:banao|bana do|bnao|बनाओ|बना दो)$/iu,
    ],
    [
      'timer',
      /^(?:(?:set|start)(?: a)? )?(\d{1,3})[ -]?(?:min(?:ute)?s?|मिनट)(?: ka| का)? (?:focus(?: timer)?|timer|टाइमर)(?: lagao| लगाओ)?$/iu,
    ],
    ['done', /^(?:complete task|finish task|mark task) #?(\d+)(?: done)?$/i],
    [
      'youtube',
      /^(?:youtube|यूट्यूब) (?:पर|पे|pe|par) (.+?) (?:search करो|सर्च करो|खोजो|search karo)$/iu,
    ],
    [
      'search',
      /^(?:(?:google|गूगल) (?:पर|पे|pe|par) )?(.+?) (?:search करो|सर्च करो|खोजो|search karo|dhundo)$/iu,
    ],
    ['search', /^(?:search करो|search karo|सर्च करो|खोजो) (.+)$/iu],
    ['youtube', /^(?:open )?youtube (?:and )?search (?:for )?(.+)$/i],
    ['youtube', /^search(?: for)? (.+) on youtube$/i],
    ['search', /^open (?:google|browser|chrome) and search(?: for)? (.+)$/i],
    ['youtube', /^(?:search youtube(?: for)?|youtube (?:par|pe) search karo|यूट्यूब पर खोजो) (.+)$/iu],
    ['youtube', /^(?:youtube (?:par|pe)|यूट्यूब पर) (.+?) (?:search karo|खोजो)$/iu],
    ['search', /^(?:google|search(?: (?:the web|google))?(?: for)?|search karo|खोजो)[ :]+(.+)$/iu],
    ['open', /^(.+?) (?:open करो|ओपन करो|खोल दीजिए|kholna)$/iu],
    ['open', /^(?:open|launch|start app|kholo|खोलो) (.+)$/iu],
    ['open', /^(.+?) (?:kholo|open karo|khol do|खोलो|खोल दो)$/iu],
  ]) {
    const m = re.exec(text)
    if (m?.[1]?.trim()) return { kind, value: m[1].trim() }
  }
  return null
}
export function localReply(kind, language) {
  const lines = {
    assist: [
      'I opened Desktop assist. Capture your screen, check the preview and choose Suggest.',
      'Desktop assist khol diya. Capture karo, preview dekho aur Suggest chuno.',
      'डेस्कटॉप असिस्ट खोल दिया। स्क्रीन कैप्चर करके जाँचें और सुझाव चुनें।',
    ],
    note: ['Saved in Notebook.', 'Notebook mein save kar diya.', 'नोटबुक में लिख लिया।'],
    task: ['Added to Workspace.', 'Task add kar diya.', 'काम जोड़ दिया।'],
    done: ['Task completed.', 'Task complete ho gaya.', 'काम पूरा हो गया।'],
    timer: ['Timer updated.', 'Timer set kar diya.', 'टाइमर सेट कर दिया।'],
    map: [
      'Mind map saved in Notebook.',
      'Mind map Notebook mein save kar diya.',
      'माइंड मैप नोटबुक में सहेज लिया।',
    ],
    sent: ['Sent the command.', 'Command bhej di.', 'कमांड भेज दी।'],
    restored: ['Previous notes restored.', 'Purane notes wapas aa gaye.', 'पिछले नोट्स वापस आ गए।'],
    cancel: ['Cancelled.', 'Cancel kar diya.', 'रद्द कर दिया।'],
    empty: ['Nothing saved yet.', 'Abhi kuch save nahi hai.', 'अभी कुछ नहीं है।'],
  }
  return lines[kind][language === 'hinglish' ? 1 : language === 'hi' ? 2 : 0]
}
