import React, { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import Markdown from 'react-markdown'
import '@fontsource-variable/dm-sans/index.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import {
  AudioLines,
  ArrowUp,
  ArrowUpRight,
  Brain,
  BriefcaseBusiness,
  Check,
  Copy,
  Download,
  FileText,
  GraduationCap,
  Heart,
  KeyRound,
  ListChecks,
  MessageCircle,
  Mic,
  Minus,
  Monitor,
  MonitorUp,
  MoonStar,
  NotebookPen,
  Paperclip,
  PawPrint,
  Plus,
  Power,
  RefreshCw,
  ScanEye,
  Settings2,
  ShieldCheck,
  Sparkles,
  Square,
  Sun,
  Timer,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { Pet, pets, Floating } from './Pet'
import { Control } from './Control'
import { Study, Work, useLocal, useTimer } from './tools'
import './styles.css'
import { ProviderForm } from './ProviderForm'
import {
  Language,
  LanguageNote,
  Fallback,
  hasVoice,
  speechReady,
  intro,
  previewVoice,
} from './Language'
import { Quick, PetControls, playCue } from './Quick'
import './quick.css'
import { detect, voiceActivity } from './companion.mjs'
import { command, localReply, examples } from './commands.mjs'
import { ChatBar, ChatList, ClearPrompt } from './ChatList'
import { Maps } from './Notebook'
const api = window.kibi
const sections = {
  chat: ['Companion', MessageCircle],
  tutor: ['Study room', GraduationCap],
  work: ['Workspace', BriefcaseBusiness],
  screen: ['Desktop assist', Monitor],
  journal: ['Notebook', NotebookPen],
  settings: ['Settings', Settings2],
}
const modes = { chat: 'Companion', tutor: 'Tutor', work: 'Professional' }
function Toggle({ on, label, change }) {
  return (
    <button
      role="switch"
      aria-checked={on}
      aria-label={label}
      onClick={() => change(!on)}
      className={'toggle ' + (on ? 'enabled' : '')}
    >
      <i />
    </button>
  )
}
function icon(C, label, fn, props = {}) {
  return (
    <button className="icon" onClick={fn} title={label} aria-label={label} {...props}>
      <C />
    </button>
  )
}
function Dialog({ title, children, close }) {
  const d = useRef()
  useEffect(() => {
    d.current.showModal()
  }, [])
  return (
    <dialog
      ref={d}
      onCancel={close}
      onClick={(e) => {
        if (e.target === d.current) close()
      }}
    >
      <div className="dialogBody stack">
        <div className="row">
          <h2>{title}</h2>
          <div className="push" />
          {icon(X, 'Close', close)}
        </div>
        {children}
      </div>
    </dialog>
  )
}
function Settings({
  visible,
  config,
  refresh,
  run,
  notify,
  preferences,
  change,
  clear,
  musicState,
  busy,
  speak,
  speaking,
}) {
  const [confirm, setConfirm] = useState(false)
  return (
    <div className="page stack">
      <div className="blockTitle">
        <h2>Settings</h2>
        <p>Choose how your companion listens, responds and remembers.</p>
      </div>
      <div className="box stack">
        <h3>
          <KeyRound /> API connections
          <div className="push" />
          <button className="link" onClick={refresh}>
            <RefreshCw />
            Refresh
          </button>
        </h3>
        <ProviderForm
          key={JSON.stringify([config.provider, config.base, config.customModel])}
          config={config}
          busy={busy}
          save={(change) =>
            run('Saving settings', async () => {
              await api.invoke('setKeys', change)
              await refresh()
              notify('AI settings saved.')
              return true
            })
          }
        />
        <div className="row">
          <button className="link" onClick={() => run('Opening .env', () => api.invoke('env'))}>
            Open .env <ArrowUpRight />
          </button>
        </div>
      </div>
      <div className="box stack">
        <h3>
          <AudioLines />
          Voice & interaction
        </h3>
        <div className="two">
          <label>
            Reply language
            <Language config={config} prefs={preferences} change={change} disabled={!!busy} />
          </label>
          <label>
            Conversation style
            <select
              value={preferences.style || 'friend'}
              onChange={(e) => change({ style: e.target.value })}
            >
              <option value="friend">Warm · Feminine</option>
              <option value="neutral">Neutral · Direct</option>
            </select>
          </label>
          <label>
            Bulbul voice
            <select
              value={preferences.voice}
              onChange={(e) => change({ voice: e.target.value, voiceSelected: true })}
            >
              {config.voices?.map((v) => (
                <option key={v} value={v}>
                  {v[0].toUpperCase() + v.slice(1)}
                </option>
              ))}
            </select>
          </label>
          <label>
            When a native voice is unavailable
            <Fallback prefs={preferences} change={change} />
          </label>
        </div>
        <p>
          Talk to Kibi · {config.voiceShortcut || 'Use Talk in quick chat'} starts a voice turn.
          Pause or press again to send and hear the reply. F8 cancels.
        </p>
        <div className="voiceInfo">
          <LanguageNote config={config} prefs={preferences} />
          {config.sarvam && (
            <button
              className="link"
              disabled={!!busy}
              onClick={() => previewVoice(preferences, speak)}
            >
              <Volume2 />
              {speaking ? 'Stop' : 'Preview voice'}
            </button>
          )}
        </div>
        <div className="setting">
          <div>
            Read replies aloud
            <p>
              {config.sarvam
                ? 'Sends reply text to Sarvam Bulbul.'
                : 'Windows speech works in English. Connect Sarvam for supported Indian voices.'}
            </p>
          </div>
          <Toggle
            label="Read replies aloud"
            on={!!preferences.auto && speechReady(config, preferences)}
            change={(auto) => change({ auto })}
          />
        </div>
        <div className="setting">
          <div>
            Use saved memories<p>Include your pinned preferences when asking {config.label}.</p>
          </div>
          <Toggle
            label="Use saved memories"
            on={preferences.remember}
            change={(remember) => change({ remember })}
          />
        </div>
        <div className="setting">
          <div>
            Desktop pet<p>Keep the pet visible while you work in other apps.</p>
          </div>
          <Toggle on={visible} label="Desktop pet" change={(v) => api.ui('pet', v)} />
        </div>
        <PetControls
          prefs={preferences}
          size={config.petScale}
          musicState={musicState}
          change={change}
        />
        <div className="setting">
          <div>
            Reduce movement<p>Disable idle animations for a quieter desktop.</p>
          </div>
          <Toggle
            label="Reduce movement"
            on={preferences.quiet}
            change={(quiet) => change({ quiet })}
          />
        </div>
        <div className="row wrap">
          <button className="outline" onClick={() => api.ui('resetPet')}>
            Reset pet position
          </button>
          <button className="outline" onClick={() => api.ui('quit')}>
            <Power />
            Quit Kibi
          </button>
        </div>
      </div>
      <div className="box stack">
        <h3>
          <ShieldCheck />
          Privacy & shortcuts
        </h3>
        <p>
          Conversations, notes, tasks and cards are stored in this Windows profile. Sending a chat
          shares the current message, up to ten recent turns, enabled memories and any attached
          material with
          {config.label}. Screenshots are only sent when explicitly attached or used for a
          suggestion. Voice input goes to Sarvam. Temporary images are kept in memory.
        </p>
        <p>
          Ctrl + Shift + Space opens desktop assist. F8 interrupts input or voice. Click the pet or
          press Ctrl + Alt + K for quick chat. Right-click the pet or use the tray icon for
          controls. Closing the main window keeps Kibi in the tray.
        </p>
        <button className="outline" onClick={() => setConfirm(true)}>
          <Trash2 />
          Clear local data
        </button>
        {confirm && (
          <Dialog title="Clear local data?" close={() => setConfirm(false)}>
            <p>
              Deletes all chat history, memories, cards, notes, tasks and settings in Kibi. API keys
              in .env are kept.
            </p>
            <button className="solid" onClick={clear}>
              Clear and restart
            </button>
          </Dialog>
        )}
      </div>
    </div>
  )
}
function Journal({ memory, setMemory, ...tools }) {
  const { notes, setNotes, chat, run, notify, speak } = tools
  const [mapsOpen, setMapsOpen] = useState(!!tools.selected)
  useEffect(() => setMapsOpen(!!tools.selected), [tools.selected])
  return (
    <div className="page stack">
      <div className="blockTitle">
        <h2>Notebook</h2>
        <div className="row wrap">
          <button className={mapsOpen ? 'outline' : 'solid'} onClick={() => setMapsOpen(false)}>
            Working notes
          </button>
          <button className={mapsOpen ? 'solid' : 'outline'} onClick={() => setMapsOpen(true)}>
            Mind maps
          </button>
        </div>
      </div>
      {mapsOpen ? (
        <Maps {...tools} />
      ) : (
        <>
          <div className="box stack">
            <h3>
              <NotebookPen />
              Working notes <small>Shared with Workspace</small>
            </h3>
            <textarea
              placeholder="Capture an idea, save a reply or jot down what you learned…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows="9"
            />
            <div className="row wrap">
              <button
                className="solid"
                disabled={!notes.trim()}
                onClick={() => chat('Help me make sense of these notes.', 'chat', notes)}
              >
                <MessageCircle />
                Ask about notes
              </button>
              <button className="outline" disabled={!notes.trim()} onClick={() => speak(notes)}>
                <Volume2 />
                Read aloud
              </button>
              <button
                className="outline"
                disabled={!notes.trim()}
                onClick={() =>
                  run('Saving', async () => {
                    if (await api.invoke('save', { text: notes })) notify('Notes exported.')
                  })
                }
              >
                <Download />
                Export
              </button>
            </div>
          </div>
          <div className="box stack">
            <h3>
              <Brain />
              Pinned memories
            </h3>
            <p>
              Write preferences such as your name, learning goals or preferred writing style. Only
              these notes are carried into new chats when memory is enabled.
            </p>
            <textarea
              rows={4}
              placeholder="I prefer examples in Python…"
              maxLength={2000}
              value={memory}
              onChange={(e) => setMemory(e.target.value)}
            />
            <small>Saved locally · {memory.length} / 2000</small>
          </div>
        </>
      )}
    </div>
  )
}
const emptyChat = []
function App() {
  const [page, goPage] = useState('chat'),
    [modal, modalSet] = useState('')
  const [config, configure] = useState({ languages: { en: 'English' } })
  const [index, select] = useLocal('pet', 0)
  const [prefs, setPrefs] = useLocal('preferences', {
    language: 'auto',
    voice: pets[index].voice,
    style: 'friend',
    fallback: 'off',
    auto: false,
    quiet: false,
    remember: true,
  })
  const [memory, setMemory] = useLocal('memory', ''),
    [notes, setNotes] = useLocal('notes', '')
  const [desktopGoal, setDesktopGoal] = useState('')
  const previousNote = useRef(null)
  const [maps, setMaps] = useLocal('mindMaps', [])
  const [selected, choose] = useState('')
  const [talking, setTalking] = useState(false)
  const [tasks, setTasks] = useLocal('tasks', [])
  const [musicState, setMusic] = useState('off')
  const [quickOpen, setQuickOpen] = useState(false)
  const lastPreview = useRef(null)
  const [archives, setArchives] = useLocal('chatArchive', {})
  const [metaHistory, setMetaHistory] = useLocal('history', [])
  const [providerChats, setProviderChats] = useLocal('providerChats', {})
  const conversation = config.providerId || 'meta'
  const history = conversation === 'meta' ? metaHistory : providerChats[conversation] || emptyChat
  const savedChats = archives[conversation] || emptyChat
  const threads = savedChats.map(({ id, title, saved, messages }) => ({
    id,
    title,
    saved,
    count: messages.length,
  }))
  function setHistory(next) {
    if (conversation === 'meta') return setMetaHistory(next)
    setProviderChats((old) => ({
      ...old,
      [conversation]: typeof next === 'function' ? next(old[conversation] || []) : next,
    }))
  }
  const [mode, setMode] = useState('chat'),
    [input, write] = useState(''),
    [attachment, attach] = useState(null)
  const [shot, setShot] = useState(null),
    [shared, setShared] = useState(false)
  const [busy, working] = useState(''),
    [error, fail] = useState(''),
    [notice, tell] = useState('')
  const [recording, record] = useState(false),
    [speaking, say] = useState(false),
    [level, volume] = useState(0)
  const [reaction, react] = useState(''),
    [sleep, rest] = useState(false)
  const [visible, setVisible] = useState(true)
  const active = pets[index]
  const [greeting, opening, placeholder] = intro(prefs.language, active.name, index)
  const canSpeak = speechReady(config, prefs)
  useEffect(() => {
    if (!prefs.autoLanguageAdded)
      setPrefs((old) => ({
        ...old,
        autoLanguageAdded: true,
        language: old.language === 'en' ? 'auto' : old.language,
      }))
    if (!prefs.style)
      setPrefs((old) => ({
        ...old,
        style: 'friend',
        fallback: 'off',
        voice: old.voice === 'shubh' && index === 1 ? 'simran' : old.voice,
      }))
  }, [])
  const transient = useRef(),
    noticeTimer = useRef(),
    audio = useRef(),
    generation = useRef(0),
    rec = useRef(),
    openingMic = useRef(false),
    recStop = useRef(),
    inputRef = useRef(),
    log = useRef()
  const timer = useTimer(cheer)
  const mood = recording
    ? 'listen'
    : speaking
      ? 'talk'
      : busy
        ? 'think'
        : reaction || (sleep ? 'sleep' : timer.running || page === 'tutor' ? 'study' : 'idle')
  function change(patch) {
    if (patch.auto === true && !speechReady(config, { ...prefs, ...patch })) {
      fail(
        !config.sarvam
          ? 'Add a Sarvam key for this language.'
          : 'Choose a spoken translation in Pet controls or Settings first.',
      )
      return
    }
    if (patch.language || patch.fallback || patch.voice || patch.auto === false) stopPlayback()
    if (patch.voice) patch = { ...patch, voiceSelected: true }
    setPrefs((old) => ({ ...old, ...patch }))
  }
  function cheer(name) {
    clearTimeout(transient.current)
    rest(false)
    react(name)
    if (!recording && !speaking)
      playCue(prefs, ['happy', 'dance', 'treat'].includes(name) ? 'chime' : 'pop')
    transient.current = setTimeout(() => react(''), 2000)
  }
  function notify(text) {
    clearTimeout(noticeTimer.current)
    tell(text)
    noticeTimer.current = setTimeout(() => tell(''), 3200)
  }
  function go(name) {
    fail('')
    goPage(name)
    modalSet('')
  }
  async function refresh() {
    const data = await api.invoke('status')
    configure(data)
    setVisible(data.petVisible)
  }
  function stopPlayback() {
    generation.current++
    audio.current?.close().catch(() => {})
    audio.current = null
    volume(0)
    say(false)
  }
  function interrupt() {
    openingMic.current = false
    setTalking(false)
    if (rec.current) {
      rec.current.cancelled = true
      if (rec.current.state === 'recording') rec.current.stop()
    }
    stopPlayback()
    working('')
    record(false)
  }
  function stop() {
    interrupt()
    api.ui('stop')
  }
  useEffect(() => {
    refresh().catch((e) => fail(e.message))
    const f = () => refresh().catch(() => {})
    window.addEventListener('focus', f)
    const off = [
      api.on('interrupt', interrupt),
      api.on('open', go),
      api.on('visible', setVisible),
      api.on('pick', pick),
    ]
    const full = () => fail('Local storage full. Export notes and clear old chats.')
    window.addEventListener('storage-full', full)
    return () => {
      off.forEach((fn) => fn())
      window.removeEventListener('focus', f)
      window.removeEventListener('storage-full', full)
    }
  }, [])
  useEffect(() => {
    api.ui('avatar', { index, mood, level, quiet: prefs.quiet })
    document.body.classList.toggle('quiet', prefs.quiet)
  }, [index, mood, level, prefs.quiet])
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight
  }, [history, page, busy])
  async function run(label, job) {
    if (busy) return
    fail('')
    working(label)
    rest(false)
    try {
      return await job()
    } catch (e) {
      if (e.message !== 'Stopped.') fail(e.message || 'An error occurred.')
    } finally {
      working('')
    }
  }
  function ask(data) {
    return api.invoke('ask', {
      providerId: conversation,
      pet: active.name + '. ' + active.tone,
      language: prefs.language === 'auto' ? detect(data.text || '') : prefs.language,
      match: prefs.language === 'auto',
      style: prefs.style || 'friend',
      memory: prefs.remember ? memory : '',
      ...data,
    })
  }
  async function speak(text, automatic = false, language = prefs.language) {
    if (language === 'auto') language = detect(text)
    if (speaking && !automatic) {
      stopPlayback()
      return
    }
    if (!text.trim()) return
    const gen = ++generation.current
    const line = text.replace(/[*#_\x60]/g, '').slice(0, 2400)
    if (!config.sarvam && language !== 'en') {
      fail('Connect Sarvam in Settings to speak this language.')
      return
    }
    if (!automatic && busy) return
    const translating = config.sarvam && !hasVoice(config, language)
    if (translating && !['hi', 'en'].includes(prefs.fallback)) {
      fail(
        'No native voice for ' +
          config.languages[language] +
          '. Choose a spoken translation in Settings.',
      )
      return
    }
    working(translating ? 'Translating for speech' : 'Preparing voice')
    fail('')
    try {
      const encoded = await api.invoke(
        config.sarvam ? 'voice' : 'localVoice',
        config.sarvam
          ? { text: line, language, voice: prefs.voice, fallback: prefs.fallback }
          : line,
      )
      if (gen !== generation.current) return
      const ctx = new AudioContext()
      audio.current = ctx
      const wav = await ctx.decodeAudioData(
        Uint8Array.from(atob(encoded), (v) => v.charCodeAt(0)).buffer,
      )
      if (gen !== generation.current) return
      const source = ctx.createBufferSource(),
        analyser = ctx.createAnalyser()
      source.buffer = wav
      analyser.fftSize = 512
      source.connect(analyser)
      analyser.connect(ctx.destination)
      source.onended = () => {
        if (gen === generation.current) stopPlayback()
      }
      await ctx.resume()
      source.start()
      say(true)
      const samples = new Uint8Array(512)
      const pump = () => {
        if (gen !== generation.current) return
        analyser.getByteTimeDomainData(samples)
        volume(Math.min(1, Math.max(...samples.map((n) => Math.abs(n - 128))) / 65))
        setTimeout(pump, 70)
      }
      pump()
      if (text.length > 2400) notify('Reading the first 2,400 characters.')
    } catch (e) {
      stopPlayback()
      fail(e.message)
    } finally {
      working('')
    }
  }
  async function mic(compact = false, talk = false) {
    if (rec.current) {
      if (rec.current.state === 'recording') rec.current.stop()
      return
    }
    if (busy || openingMic.current) return
    if (!config.sarvam) {
      if (compact !== true) go('settings')
      fail('Add a Sarvam key to transcribe microphone audio.')
      return
    }
    if (talk && (shared || attachment)) {
      fail('Send or remove the attachment first. Voice turns only send your speech.')
      return
    }
    stopPlayback()
    fail('')
    const token = generation.current
    openingMic.current = true
    let stream, monitor, silence
    const release = () => {
      clearInterval(silence)
      monitor?.close().catch(() => {})
      stream?.getTracks().forEach((t) => t.stop())
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      })
      if (token !== generation.current) return release()
      const recorder = new MediaRecorder(stream, { mimeType: 'audio/webm;codecs=opus' })
      const parts = []
      recorder.ondataavailable = (e) => parts.push(e.data)
      recorder.onstop = async () => {
        clearTimeout(recStop.current)
        release()
        record(false)
        setTalking(false)
        rec.current = null
        if (recorder.cancelled || token !== generation.current) return
        const transcript = await run('Transcribing', async () =>
          api.invoke('transcribe', {
            audio: await new Blob(parts).arrayBuffer(),
            language: prefs.language,
          }),
        )
        if (!transcript || token !== generation.current) return
        const text = transcript.text || transcript
        if (talk) {
          await send(text, true, transcript.hint)
        } else {
          write((prev) => (prev + ' ' + text).trim())
          inputRef.current?.focus()
        }
      }
      recorder.start()
      rec.current = recorder
      record(true)
      setTalking(talk)
      recStop.current = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop()
      }, 28000)
      if (talk) {
        monitor = new AudioContext()
        const meter = monitor.createAnalyser()
        monitor.createMediaStreamSource(stream).connect(meter)
        const buffer = new Float32Array(meter.fftSize)
        const finished = voiceActivity()
        silence = setInterval(() => {
          meter.getFloatTimeDomainData(buffer)
          const rms = Math.sqrt(buffer.reduce((sum, v) => sum + v * v, 0) / buffer.length)
          if (finished(rms, performance.now()) && recorder.state === 'recording') recorder.stop()
        }, 80)
      }
    } catch {
      release()
      rec.current = null
      record(false)
      setTalking(false)
      fail('Microphone unavailable. Check Windows microphone permissions.')
    } finally {
      openingMic.current = false
    }
  }
  function discard() {
    if (shot) api.invoke('discard', shot.id)
    setShot(null)
    setShared(false)
  }
  async function capture(ms = 0, compact = false) {
    stopPlayback()
    await run('Capturing screen', async () => {
      const result = await api.invoke('capture', ms)
      setShot(result)
      setShared(compact || page === 'chat')
    })
  }
  function chat(text, style = 'chat', source = '') {
    go('chat')
    setMode(style)
    write(text)
    setShared(false)
    attach(source ? { text: source, name: 'Source notes' } : null)
    setTimeout(() => inputRef.current?.focus(), 50)
  }
  function createMap(data) {
    const id = crypto.randomUUID()
    setMaps((old) => [{ ...data, id }, ...old])
    choose(id)
    return id
  }
  async function generateMap(text, document = '') {
    if (!config.ready)
      throw Error('Connect an AI provider to generate a map, or use Blank map in Notebook.')
    const map = await ask({ mode: 'map', text, document })
    return { ...map, id: createMap(map) }
  }
  async function useTool({ kind, value }, text, language) {
    const reply = (name) => ({ text: localReply(name, language) })
    if (kind === 'assist') {
      discard()
      setDesktopGoal(value)
      api.ui('open', 'screen')
      return reply('assist')
    }
    if (kind === 'page') {
      const pages = {
        notebook: 'journal',
        'mind map': 'journal',
        'desktop assist': 'screen',
        workspace: 'work',
        'study room': 'tutor',
      }
      if (value === 'mind map') choose(maps[0]?.id || 'new')
      if (value === 'notebook') choose('')
      api.ui('open', pages[value])
      return reply('sent')
    }
    if (kind === 'branch' || kind === 'renameMap') {
      const current = maps.find((m) => m.id === selected) || maps[0]
      if (!current) throw Error('Create a mind map first.')
      const update =
        kind === 'branch'
          ? { body: [current.body, value].filter(Boolean).join('\n') }
          : { title: value }
      setMaps((old) => old.map((m) => (m.id === current.id ? { ...m, ...update } : m)))
      return { ...reply('map'), map: current.id }
    }
    if (kind === 'findNote') {
      const matches = notes
        .split('\n')
        .filter((line) => line.toLowerCase().includes(value.toLowerCase()))
      return matches.length ? { text: matches.join('\n\n') } : reply('empty')
    }
    if (kind === 'editNote') {
      const [from, to] = value
      if (notes.split(from).length !== 2)
        throw Error('Choose an exact phrase that appears once in your notes.')
      const next = notes.replace(from, () => to)
      previousNote.current = { notes, next }
      setNotes(next)
      return reply('note')
    }
    if (kind === 'undoNote') {
      if (previousNote.current?.next !== notes) throw Error('No unchanged pet edit to undo.')
      setNotes(previousNote.current.notes)
      previousNote.current = null
      return reply('restored')
    }
    if (kind === 'map' || kind === 'mapNotes') {
      if (kind === 'mapNotes' && !notes.trim()) return reply('empty')
      const map = await generateMap(text, kind === 'mapNotes' ? notes : '')
      return { text: localReply('map', language) + ' **' + map.title + '**', map: map.id }
    }
    if (kind === 'maps')
      return maps.length
        ? { text: maps.map((m) => '- ' + m.title).join('\n'), map: maps[0].id }
        : reply('empty')
    if (kind === 'notes')
      return notes.trim()
        ? { text: notes, read: /^(read|.*sunao|.*padho|.*पढ़ो|.*सुनाओ)/i.test(text) }
        : reply('empty')
    if (['note', 'append', 'last', 'generate'].includes(kind)) {
      if (kind === 'last') value = history.findLast((m) => m.role === 'assistant')?.text
      if (kind === 'generate') {
        if (!config.ready)
          throw Error('Connect AI to generate notes, or use “Note: your text” to save directly.')
        value = (await ask({ mode: 'note', text, language })).text
      }
      if (!value) return reply('empty')
      previousNote.current = { notes, next: [notes, value].filter(Boolean).join('\n\n') }
      setNotes((old) => [old, value].filter(Boolean).join('\n\n'))
      return { text: localReply('note', language) + (kind === 'generate' ? '\n\n' + value : '') }
    }
    if (kind === 'task') {
      setTasks((old) => [{ id: crypto.randomUUID(), text: value, done: false }, ...old])
      return reply('task')
    }
    if (kind === 'tasks')
      return tasks.length
        ? { text: tasks.map((t, i) => i + 1 + '. ' + (t.done ? '✓ ' : '') + t.text).join('\n') }
        : reply('empty')
    if (kind === 'done') {
      const item = tasks[Number(value) - 1]
      if (!item) throw Error('Say “show tasks” to check the task number.')
      setTasks((old) => old.map((t) => (t.id === item.id ? { ...t, done: true } : t)))
      return reply('done')
    }
    if (kind === 'timer') {
      if (+value < 1 || +value > 180) throw Error('Choose 1 to 180 minutes.')
      timer.start(+value)
      return { text: localReply('timer', language) + ' ' + value + ' min' }
    }
    if (kind === 'pause') {
      if (value === 'stop') timer.reset()
      else if (timer.running !== (value === 'resume')) timer.toggle()
      return reply('timer')
    }
    if (kind === 'speak') return { text: value, read: true }
    const result = await api.invoke('desktop', { kind, value })
    return reply(result.cancelled ? 'cancel' : 'sent')
  }
  async function send(override, voiceTurn = false, hint) {
    const text = (typeof override === 'string' ? override : input).trim()
    if (busy || recording || !text) return
    const local = !shared && !attachment && command(text)
    if (!local && !config.ready) {
      if (voiceTurn) write((old) => [old, text].filter(Boolean).join(' '))
      fail('Choose an AI provider in Settings. Your draft will stay here.')
      return
    }
    stopPlayback()
    const token = generation.current
    const language =
      prefs.language === 'auto'
        ? detect(text, config.languages?.[hint] ? hint : '')
        : prefs.language
    const next = {
      role: 'user',
      text,
      local: !!local,
      source: [shared && shot ? 'Screen' : null, attachment?.name].filter(Boolean).join(' · '),
    }
    const response = await run(local ? 'Using tools' : 'Thinking', async () =>
      local
        ? useTool(local, text, language)
        : ask({
            mode,
            text,
            language,
            id: shared ? shot?.id : undefined,
            document: attachment?.text,
            history: history.filter((m) => !m.local),
          }),
    )
    if (!response || token !== generation.current) {
      if (voiceTurn && token === generation.current)
        write((old) => [old, text].filter(Boolean).join(' '))
      return
    }
    const spoken =
      response.read ||
      (prefs.language === 'auto' &&
        (!local || ['notes', 'findNote', 'generate'].includes(local.kind)))
        ? detect(response.text)
        : language
    setHistory((h) =>
      [
        ...h,
        next,
        {
          role: 'assistant',
          text: response.text,
          pet: index,
          language: spoken,
          local: !!local,
          map: response.map,
        },
      ].slice(-80),
    )
    if (shared) discard()
    attach(null)
    if (!voiceTurn) write('')
    cheer('happy')
    if (voiceTurn || response.read || (prefs.auto && canSpeak))
      await speak(response.text, true, spoken)
  }
  const common = {
    maps,
    setMaps,
    selected,
    choose,
    createMap,
    generateMap,
    ask,
    notify,
    config,
    run,
    busy,
    cheer,
    speak,
    speaking,
    chat,
    timer,
    notes,
    setNotes,
    tasks,
    setTasks,
    musicState,
  }
  const pick = (index) => {
    select(index)
    setPrefs((old) => (old.voiceSelected ? old : { ...old, voice: pets[index].voice }))
    modalSet('')
    cheer('wave')
  }
  const handler = useRef()
  handler.current = ({ kind, value }) => {
    if (kind === 'size') configure((old) => ({ ...old, petScale: value }))
    if (kind === 'pick' && pets[value]) pick(value)
    if (kind === 'tap' && !recording && !speaking) playCue(prefs, 'pop')
    if (kind === 'saveAnswer') {
      setNotes((old) => [old, value].filter(Boolean).join('\n\n'))
      notify('Saved in Notebook')
    }
    if (kind === 'mode' && Object.hasOwn(modes, value)) setMode(value)
    if (kind === 'prefs') {
      change(value)
      if (value.auto === false && speaking) stopPlayback()
    }
    if (kind === 'cheer') cheer(value)
    if (kind === 'nap') {
      rest(!sleep)
      react('')
    }
    if (kind === 'draft') write(value)
    if (kind === 'send') send(value)
    if (kind === 'timer') timer.toggle()
    if (kind === 'reset') timer.reset(value)
    if (kind === 'capture') capture(0, true)
    if (kind === 'discard') discard()
    if (kind === 'remove') attach(null)
    if (kind === 'voice') mic(true)
    if (kind === 'talk') mic(true, true)
    if (kind === 'switchChat') switchChat(value)
    if (kind === 'clearChat') clearChat()
    if (kind === 'map') {
      if (!maps.some((m) => m.id === value)) return fail('This map was deleted.')
      choose(value)
      api.ui('open', 'journal')
    }
    if (kind === 'read') speak(value.text, false, value.language || prefs.language)
    if (kind === 'error') fail('')
    if (kind === 'keys')
      run('Saving keys', async () => {
        await api.invoke('setKeys', value)
        await refresh()
        notify('AI settings saved.')
        api.ui('keysSaved')
      })
    if (kind === 'note' || kind === 'task') {
      const text = value.trim()
      if (!text) return
      if (kind === 'note') setNotes((old) => [old, text].filter(Boolean).join('\n\n'))
      else setTasks((old) => [{ id: crypto.randomUUID(), text, done: false }, ...old])
      write('')
      fail('')
      notify(kind === 'note' ? 'Saved in Notebook' : 'Added to Workspace')
      cheer('happy')
    }
  }
  useEffect(() => {
    const off = [
      api.on('command', (v) => handler.current(v)),
      api.on('quickVisibility', (open) => {
        setQuickOpen(open)
        if (open) refresh().catch(() => {})
        else if (openingMic.current) interrupt()
        else if (rec.current?.state === 'recording') {
          rec.current.cancelled = true
          rec.current.stop()
        }
      }),
      api.on('rhythm', (v) => setMusic(v.state)),
    ]
    return () => off.forEach((fn) => fn())
  }, [])
  useEffect(() => {
    api.ui('music', prefs.music !== false && !prefs.quiet && visible)
  }, [prefs.music, prefs.quiet, visible])
  useEffect(() => {
    if (!quickOpen) {
      lastPreview.current = null
      return
    }
    const currentShot = shared && shot ? shot : null
    if (currentShot !== lastPreview.current) {
      api.ui('preview', currentShot?.image || null)
      lastPreview.current = currentShot
    }
    api.ui('sync', {
      index,
      prefs,
      mode,
      history: history.slice(-12),
      threads,
      busy,
      error,
      notice,
      recording,
      talking,
      voiceShortcut: config.voiceShortcut,
      speaking,
      sleep,
      input,
      languages: config.languages,
      nativeNames: config.nativeNames,
      speechLanguages: config.speechLanguages,
      file: attachment?.name,
      provider: config.provider,
      label: config.label,
      model: config.model,
      ready: config.ready,
      base: config.base,
      customModel: config.customModel,
      customKey: config.customKey,
      meta: config.meta,
      sarvam: config.sarvam,
      size: config.petScale,
      musicState,
      timer: { label: timer.label, running: timer.running, minutes: timer.minutes },
    })
  }, [
    quickOpen,
    index,
    prefs,
    mode,
    history,
    archives,
    busy,
    error,
    notice,
    recording,
    talking,
    speaking,
    sleep,
    input,
    shared,
    shot,
    attachment,
    config,
    musicState,
    timer.label,
    timer.running,
    timer.minutes,
  ])
  const clean = () => {
    stop()
    discard()
    localStorage.clear()
    window.location.reload()
  }
  function switchChat(id) {
    if (busy || recording) return
    const target = id ? savedChats.find((c) => c.id === id) : null
    if (id && !target) return
    const remaining = savedChats.filter((c) => c.id !== id)
    if (history.length || input.trim()) {
      remaining.unshift({
        id: crypto.randomUUID(),
        saved: Date.now(),
        draft: input,
        messages: history,
        title: (history.find((m) => m.role === 'user')?.text || input || 'Saved chat')
          .trim()
          .slice(0, 80),
      })
    }
    const updated = { ...archives, [conversation]: remaining }
    try {
      localStorage.setItem('chatArchive', JSON.stringify(updated))
    } catch {
      fail('Storage is full. Clear an old conversation first.')
      return
    }
    setArchives(updated)
    stopPlayback()
    setHistory(target?.messages || [])
    write(target?.draft || '')
    attach(null)
    discard()
    go('chat')
    notify(target ? 'Chat reopened' : 'New chat')
  }
  function clearChat() {
    if (busy || recording) return
    stopPlayback()
    setHistory([])
    write('')
    attach(null)
    discard()
    fail('')
    modalSet('')
    notify('Chat cleared')
  }
  const actions = [
    [
      'Explain my screen',
      ScanEye,
      () => {
        write('Explain what is on my screen and suggest the next step.')
        capture()
      },
    ],
    ['Study with me', GraduationCap, () => go('tutor')],
    ['Plan my day', ListChecks, () => go('work')],
  ]
  return (
    <div className="shell">
      <aside>
        <div className="brand drag">
          <img src="./mark.svg" />
          Kibi
        </div>
        <ChatBar
          disabled={!!busy || recording || !config.providerId}
          hasContent={!!(history.length || input || attachment || shared)}
          onAction={(action) => (action === 'new' ? switchChat() : modalSet(action))}
        />
        <nav>
          {Object.entries(sections)
            .slice(0, -1)
            .map(([k, [name, Icon]]) => (
              <button key={k} className={page === k ? 'active' : ''} onClick={() => go(k)}>
                <Icon />
                {name}
              </button>
            ))}
        </nav>
        <div className="push" />
        <div className="petPicker">
          <div className="row">
            <small>My pets</small>
            <div className="push" />
            {icon(RefreshCw, 'Switch pet', () => pick((index + 1) % pets.length))}
          </div>
          <div className="petChoices">
            {pets.map((p, i) => (
              <button
                key={p.name}
                aria-pressed={i === index}
                title={p.species}
                onClick={() => pick(i)}
              >
                <span style={{ background: p.color }}>
                  <Pet index={i} mini />
                </span>
                {p.name}
              </button>
            ))}
          </div>
        </div>
        <button
          className={'settingsLink ' + (page === 'settings' ? 'active' : '')}
          onClick={() => go('settings')}
        >
          <Settings2 /> Settings
          <div className="push" />
          {(!config.ready || !config.sarvam) && <i />}
        </button>
      </aside>
      <main>
        <header className="row drag">
          <h3>{sections[page][0]}</h3>
          <div className="push" />
          <button
            className="timerLink"
            title="Quick chat · Ctrl + Alt + K"
            onClick={() => api.ui('quick')}
          >
            <MessageCircle />
            Quick chat
          </button>
          <button className="timerLink" onClick={() => go('work')}>
            <Timer />
            {timer.running ? timer.label : 'Focus'}
          </button>
          <span className="divider" />
          <button
            className="solid petOnlyButton"
            title="Hide Kibi’s windows and show the pet at the bottom right"
            onClick={() => api.ui('petOnly')}
          >
            <PawPrint aria-hidden="true" />
            Show pet only
          </button>
          <div className="frameBtns">
            {icon(Minus, 'Minimize and show pet', () => api.ui('min'))}
            {icon(Square, 'Maximize or restore', () => api.ui('max'))}
            {icon(X, 'Close to tray', () => api.ui('close'))}
          </div>
        </header>
        {page === 'chat' && (
          <div className={'chatPage ' + (history.length ? 'withLog' : '')}>
            <section className="meadow">
              <div className="petCaption">
                <h1>{active.name}</h1>
                <span>
                  <i />
                  {{
                    listen: 'Listening',
                    think: 'Thinking',
                    sleep: 'Napping',
                    talk: 'Speaking',
                    study: 'Focusing',
                    idle: 'Here with you',
                  }[mood] || 'Happy'}
                </span>
              </div>
              <button
                className="heroPet"
                onClick={() =>
                  cheer(['wave', 'dance', 'happy', 'jump'][Math.floor(Math.random() * 4)])
                }
                title={'Pet ' + active.name}
              >
                <Pet
                  index={index}
                  mood={
                    musicState === 'playing' && mood === 'idle' && !prefs.quiet ? 'groove' : mood
                  }
                  level={level}
                />
              </button>
              <div className="reactions">
                {icon(Heart, 'Give affection', () => cheer('happy'))}
                {icon(Sparkles, 'Dance', () => cheer('dance'))}
                {icon(sleep ? Sun : MoonStar, sleep ? 'Wake up' : 'Take a nap', () => rest(!sleep))}
              </div>
            </section>
            <div className="convo" ref={log}>
              {!history.length ? (
                <div
                  className="intro"
                  lang={prefs.language === 'hinglish' ? 'hi-Latn' : prefs.language}
                >
                  <h2>{greeting}</h2>
                  <p>{opening}</p>
                  <div className="row quick">
                    {actions.map(([name, Icon, fn]) => (
                      <button key={name} onClick={fn} disabled={!!busy}>
                        <Icon />
                        {name}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                history.map((m, k) => (
                  <div key={k} className={'message ' + m.role}>
                    {m.role === 'assistant' && (
                      <span className="avatar" style={{ background: pets[m.pet ?? 0].color }}>
                        <Pet index={m.pet ?? 0} mini />
                      </span>
                    )}
                    <div className="answer" dir="auto">
                      {m.source && <small>{m.source}</small>}
                      <Markdown
                        components={{
                          img: () => null,
                          a: ({ children }) => <span>{children}</span>,
                        }}
                      >
                        {m.text}
                      </Markdown>
                      {m.role === 'assistant' && (
                        <div className="row replyTools">
                          {m.map && maps.some((map) => map.id === m.map) && (
                            <button
                              className="link"
                              onClick={() => {
                                choose(m.map)
                                go('journal')
                              }}
                            >
                              Open mind map
                            </button>
                          )}
                          {icon(Copy, 'Copy reply', async () => {
                            await navigator.clipboard.writeText(m.text)
                            notify('Copied reply')
                          })}
                          {icon(NotebookPen, 'Save to notebook', () => {
                            setNotes((notes) => [notes, m.text].filter(Boolean).join('\n\n'))
                            notify('Added to notebook')
                          })}
                          {icon(speaking ? VolumeX : Volume2, 'Read reply aloud', () =>
                            speak(m.text, false, m.language || prefs.language),
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
            <div className="composer">
              {shared && shot && (
                <div className="attachment">
                  <button onClick={() => modalSet('preview')}>
                    <img src={shot.image} />
                    Screen · review before sending
                  </button>
                  {icon(X, 'Discard capture', discard)}
                </div>
              )}
              {attachment && (
                <div className="attachment">
                  <FileText />
                  {attachment.name}
                  {attachment.shortened ? ' · first 30,000 characters' : ''}
                  {icon(X, 'Remove file', () => attach(null))}
                </div>
              )}
              <textarea
                ref={inputRef}
                value={input}
                maxLength={12000}
                disabled={!!busy || recording}
                aria-label="Message"
                dir="auto"
                rows="2"
                placeholder={
                  recording
                    ? 'Listening… press the mic to transcribe.'
                    : busy
                      ? busy + '…'
                      : placeholder
                }
                onChange={(e) => write(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault()
                    send()
                  }
                }}
              />
              <div className="row composeTools">
                {icon(
                  Paperclip,
                  'Attach PDF or text',
                  () =>
                    run('Reading document', async () => {
                      const v = await api.invoke('document')
                      if (v) attach(v)
                    }),
                  { disabled: !!busy },
                )}
                {icon(MonitorUp, 'Capture screen locally', () => capture(), { disabled: !!busy })}
                <span className="divider" />
                <select
                  aria-label="Chat style"
                  value={mode}
                  onChange={(e) => setMode(e.target.value)}
                >
                  {Object.entries(modes).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                <Language
                  config={config}
                  prefs={prefs}
                  change={change}
                  compact
                  disabled={!!busy || recording}
                />
                <div className="push" />
                {icon(Brain, 'Pet tools', () => modalSet('tools'))}
                {input.trim() &&
                  icon(Volume2, 'Read draft aloud', () => speak(input), {
                    disabled: !!busy || recording,
                  })}
                {icon(
                  AudioLines,
                  'Talk to Kibi' + (config.voiceShortcut ? ' · ' + config.voiceShortcut : ''),
                  () => api.ui('talk'),
                  { disabled: !!busy },
                )}
                {icon(prefs.auto && canSpeak ? Volume2 : VolumeX, 'Toggle spoken replies', () => {
                  change({ auto: !(prefs.auto && canSpeak) })
                  if (canSpeak) notify(prefs.auto ? 'Spoken replies off' : 'Spoken replies on')
                })}
                {icon(
                  recording ? Square : Mic,
                  recording ? 'Transcribe recording' : 'Voice input',
                  mic,
                  { className: 'icon ' + (recording ? 'recording' : '') },
                )}
                {busy || speaking
                  ? icon(Square, 'Stop', stop, { className: 'send icon' })
                  : icon(ArrowUp, 'Send to ' + config.label, send, {
                      className: 'send icon',
                      disabled: !input.trim() || recording,
                    })}
              </div>
            </div>
            <div className="below">
              {config.ready ? (
                <>
                  <ShieldCheck />{' '}
                  {shared || attachment
                    ? 'Send shares attached content with ' + config.label + '.'
                    : config.label +
                      ' · ' +
                      (config.provider === 'custom' ? config.customModel : config.model)}
                </>
              ) : (
                <button onClick={() => go('settings')}>
                  <KeyRound />
                  Connect an AI provider in Settings <ArrowUpRight />
                </button>
              )}
            </div>
          </div>
        )}
        {page === 'screen' && (
          <Control
            {...common}
            goal={desktopGoal}
            setGoal={setDesktopGoal}
            shot={shot}
            capture={capture}
            discard={discard}
            attach={() => setShared(true)}
            go={go}
          />
        )}
        {page === 'work' && <Work {...common} />}
        {page === 'tutor' && <Study {...common} />}
        {page === 'journal' && <Journal {...common} memory={memory} setMemory={setMemory} />}
        {page === 'settings' && (
          <Settings
            {...common}
            visible={visible}
            refresh={refresh}
            preferences={prefs}
            change={change}
            clear={clean}
          />
        )}
        {(busy || speaking || recording) && page !== 'chat' && (
          <div className="toast">
            <AudioLines />
            {busy || (recording ? 'Listening' : 'Speaking')}
            <button onClick={stop}>Stop</button>
          </div>
        )}
        {error && (
          <div className="toast error" role="alert">
            {error}
            {icon(X, 'Dismiss', () => fail(''))}
          </div>
        )}
        {notice && !error && <div className="toast">{notice}</div>}
      </main>
      {modal === 'tools' && (
        <Dialog title="Pet tools" close={() => modalSet('')}>
          <p>
            Pick a command, edit the message and press Send. Or speak with{' '}
            {config.voiceShortcut || 'Talk'}.
          </p>
          <div className="two">
            {examples.map(([label, value]) => (
              <button
                key={label}
                className="outline"
                onClick={() => {
                  modalSet('')
                  write(value)
                  inputRef.current?.focus()
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </Dialog>
      )}
      {modal === 'preview' && shot && (
        <Dialog title="Screen preview" close={() => modalSet('')}>
          <img className="preview" src={shot.image} />
          <p>Only press Send if this picture is safe to share with {config.label}.</p>
        </Dialog>
      )}
      {modal === 'history' && (
        <Dialog title="Chat history" close={() => modalSet('')}>
          <ChatList threads={threads} open={switchChat} />
        </Dialog>
      )}
      {modal === 'clear' && (
        <Dialog title="Clear this chat?" close={() => modalSet('')}>
          <ClearPrompt cancel={() => modalSet('')} confirm={clearChat} />
        </Dialog>
      )}
    </div>
  )
}
const compact = location.hash === '#quick'
const floating = location.hash === '#pet'
document.body.classList.toggle('quickBody', compact)
document.body.classList.toggle('overlay', floating)
createRoot(document.getElementById('root')).render(
  compact ? <Quick /> : floating ? <Floating /> : <App />,
)
