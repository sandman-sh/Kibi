import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import { ProviderForm } from './ProviderForm'
import Markdown from 'react-markdown'
import {
  AudioLines,
  Brain,
  ArrowUp,
  ArrowLeft,
  Expand,
  X,
  Mic,
  SlidersHorizontal,
  MoonStar,
  Sun,
  Music2,
  Volume2,
  VolumeX,
  Timer,
  NotebookPen,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  KeyRound,
  Heart,
  Hand,
  Drum,
  Cookie,
  Check,
  Square,
  ScanEye,
  RefreshCw,
} from 'lucide-react'
import { Language, LanguageNote, Fallback, hasVoice, speechReady, intro } from './Language'
import { Pet, pets } from './Pet'
import { ChatBar, ChatList, ClearPrompt } from './ChatList'
import { command, examples } from './commands.mjs'
const api = window.kibi
const cmd = (kind, value) => api.ui('command', { kind, value })
const sounds = {}
export function playCue(prefs, kind) {
  const gain = (prefs.sound ?? 28) / 100
  if (!gain) return
  const a = (sounds[kind] ??= new Audio('./' + kind + '.wav'))
  a.volume = Math.min(1, Math.max(0, gain))
  a.currentTime = 0
  a.play().catch(() => {})
}
function tool(Icon, title, click, props = {}) {
  return (
    <button type="button" title={title} aria-label={title} onClick={click} {...props}>
      <Icon />
    </button>
  )
}
export function PetControls({ prefs, size = 1, musicState, change }) {
  const music = prefs.music !== false
  const volume = prefs.sound ?? 28
  return (
    <div className="petControls">
      <div className="qline">
        <strong>Pet size</strong>
        <div className="qgroup">
          {[
            ['Tiny', 0.75],
            ['Compact', 1],
            ['Regular', 1.25],
            ['Large', 1.5],
          ].map(([label, n]) => (
            <button
              type="button"
              key={n}
              aria-pressed={size === n}
              onClick={() => api.ui('size', n)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <div className="qline">
        <div>
          <strong>Dance to music</strong>
          <small>
            {prefs.quiet
              ? 'Paused for reduced motion'
              : musicState === 'unavailable'
                ? 'Install Windows audio dependencies'
                : musicState === 'playing'
                  ? 'Following playback'
                  : music
                    ? 'Uses Windows media and output levels'
                    : 'Off'}
          </small>
        </div>
        <button
          type="button"
          className={'toggle ' + (music ? 'enabled' : '')}
          role="switch"
          aria-label="Dance to music"
          aria-checked={music}
          onClick={() => change({ music: !music })}
        >
          <i />
        </button>
      </div>
      <div className="qline">
        <strong>Sound effects</strong>
        {tool(volume ? Volume2 : VolumeX, volume ? 'Mute effects' : 'Unmute effects', () => {
          change({ sound: volume ? 0 : 28 })
          if (!volume) playCue({ sound: 28 }, 'pop')
        })}
        <input
          aria-label="Effects volume"
          type="range"
          min="0"
          max="100"
          value={volume}
          onChange={(e) => change({ sound: Number(e.target.value) })}
          onPointerUp={(e) => playCue({ sound: Number(e.currentTarget.value) }, 'chime')}
        />
        <small>{volume}%</small>
      </div>
    </div>
  )
}
export function Quick() {
  const [s, set] = useState({
    index: 0,
    history: [],
    prefs: {},
    timer: {},
    mode: 'chat',
    input: '',
  })
  const [panel, view] = useState('chat'),
    [bounds, place] = useState({ top: true, tip: 310 })
  const [draft, write] = useState(''),
    [preview, setPreview] = useState(false)
  const wrap = useRef(),
    field = useRef(),
    messages = useRef(),
    editing = useRef(false)
  const current = pets[s.index]
  const canSpeak = speechReady(s, s.prefs)
  const placeholder = intro(s.prefs.language, current.name, s.index)[2]
  const controls = panel === 'controls'
  const inChat = panel === 'chat'
  function go(p) {
    view(p)
    cmd('error')
    setPreview(false)
  }
  function switchChat(id) {
    editing.current = false
    cmd('switchChat', id)
    go('chat')
  }
  function close() {
    api.ui('dismiss')
  }
  useEffect(() => {
    const off = [
      api.on('preview', (screen) => {
        set((s) => ({ ...s, screen }))
        setPreview(false)
      }),
      api.on('sync', (next) => {
        set((old) => ({ ...next, screen: old.screen }))
        if (!editing.current || !next.input || next.busy || next.recording) write(next.input)
        document.body.classList.toggle('quiet', !!next.prefs.quiet)
      }),
      api.on('bounds', place),
      api.on('quickFocus', (v) => {
        view(v || 'chat')
        setPreview(false)

        editing.current = false
        setTimeout(() => field.current?.focus(), 70)
      }),
    ]
    const escape = (e) => {
      if (e.key === 'Escape') {
        if (preview) setPreview(false)
        else if (!inChat) go('chat')
        else close()
      }
    }
    window.addEventListener('keydown', escape)
    return () => {
      off.forEach((f) => f())
      window.removeEventListener('keydown', escape)
    }
  }, [inChat, preview])
  useLayoutEffect(() => {
    const o = new ResizeObserver(() => api.ui('quickHeight', wrap.current.offsetHeight + 28))
    o.observe(wrap.current)
    return () => o.disconnect()
  }, [])
  useEffect(() => {
    if (messages.current) messages.current.scrollTop = messages.current.scrollHeight
  }, [s.history.length, s.busy, s.talking, inChat])
  useEffect(() => {
    if (!s.busy && inChat && !s.recording) field.current?.focus()
  }, [inChat, s.busy, s.recording])
  const patch = (value) => cmd('prefs', value)
  const setDraft = (t) => {
    write(t)
    cmd('draft', t)
  }
  const send = () => {
    if (s.busy || s.recording || !draft.trim()) return
    editing.current = false
    if (!s.ready && (!command(draft) || s.screen || s.file)) {
      go('keys')
      return
    }
    cmd('send', draft)
  }
  const status = s.recording
    ? 'Listening…'
    : s.busy ||
      (s.speaking
        ? 'Speaking'
        : s.timer.running
          ? s.timer.label + ' left'
          : s.musicState === 'playing'
            ? 'Dancing to music'
            : 'Quick chat')
  return (
    <div
      className={'qb ' + (bounds.top ? 'above' : 'belowPet')}
      ref={wrap}
      style={{ '--tip': bounds.tip + 'px' }}
    >
      <div className="qh">
        {inChat ? (
          <button
            className="miniStamp"
            title="Change pet"
            style={{ background: current.color }}
            onClick={() => go('controls')}
          >
            <Pet index={s.index} mini />
          </button>
        ) : (
          tool(ArrowLeft, 'Back to chat', () => go('chat'))
        )}
        <div className="qt">
          <b>
            {inChat
              ? current.name
              : panel === 'history'
                ? 'Chat history'
                : panel === 'clear'
                  ? 'Clear this chat?'
                  : controls
                    ? 'Pet controls'
                    : panel === 'tools'
                      ? 'Pet tools'
                      : panel === 'keys'
                        ? 'Connect AI'
                        : panel === 'focus'
                          ? 'Focus timer'
                          : 'Play together'}
          </b>
          {inChat && (
            <small>
              <i />
              {status}
            </small>
          )}
        </div>
        {inChat && tool(Brain, 'Pet tools', () => go('tools'))}
        {inChat && tool(SlidersHorizontal, 'Pet controls', () => go('controls'))}
        {tool(Expand, 'Open full Kibi', () => api.ui('open', 'chat'))}
        {tool(X, 'Close quick chat', close)}
      </div>
      {panel === 'history' && <ChatList threads={s.threads || []} open={switchChat} />}
      {panel === 'clear' && (
        <ClearPrompt
          cancel={() => go('chat')}
          confirm={() => {
            editing.current = false
            cmd('clearChat')
            go('chat')
          }}
        />
      )}
      {inChat && (
        <ChatBar
          disabled={!!s.busy || s.recording}
          hasContent={!!(s.history.length || draft || s.file || s.screen)}
          onAction={(a) => (a === 'new' ? switchChat() : go(a))}
        />
      )}
      {panel === 'tools' && (
        <div className="qpad petTools">
          <div className="qline">
            <button onClick={() => api.ui('open', 'journal')}>
              <NotebookPen />
              Notebook
            </button>
            <button onClick={() => api.ui('open', 'screen')}>
              <ScanEye />
              Desktop assist
            </button>
          </div>
          <small>Choose a draft to edit and send, or speak with {s.voiceShortcut || 'Talk'}.</small>
          <div className="repertoire">
            {examples.map(([label, value]) => (
              <button
                key={label}
                onClick={() => {
                  go('chat')
                  setDraft(value)
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
      {controls && (
        <div className="qpad voiceControls">
          <div className="cast">
            {pets.map((p, i) => (
              <button key={p.name} aria-pressed={i === s.index} onClick={() => cmd('pick', i)}>
                <Pet index={i} mini />
                {p.name}
              </button>
            ))}
          </div>
          <PetControls prefs={s.prefs} size={s.size} musicState={s.musicState} change={patch} />
          <div className="qline">
            <strong>Reply language</strong>
            <Language
              config={s}
              prefs={s.prefs}
              change={patch}
              quick
              disabled={!!s.busy || s.recording}
            />
          </div>
          {!hasVoice(s, s.prefs.language) && (
            <div className="qline">
              <strong>Spoken translation</strong>
              <Fallback prefs={s.prefs} change={patch} />
            </div>
          )}
          <LanguageNote config={s} prefs={s.prefs} />
          <div className="qline">
            <button onClick={() => patch({ quiet: !s.prefs.quiet })} aria-pressed={!!s.prefs.quiet}>
              {s.prefs.quiet && <Check />}Reduce motion
            </button>
            <button onClick={() => go('keys')}>
              <KeyRound />
              API keys
            </button>
          </div>
        </div>
      )}
      {panel === 'keys' && (
        <ProviderForm
          compact
          config={s}
          busy={s.busy}
          save={(change) => {
            cmd('keys', change)
          }}
        />
      )}
      {panel === 'focus' && (
        <div className="qpad">
          <strong className="qclock">{s.timer.label}</strong>
          <div className="qgroup">
            {[5, 15, 25, 50].map((m) => (
              <button
                key={m}
                disabled={s.timer.running}
                aria-pressed={s.timer.minutes === m}
                onClick={() => cmd('reset', m)}
              >
                {m} min
              </button>
            ))}
          </div>
          <div className="qline">
            <button className="solid grow" onClick={() => cmd('timer')}>
              {s.timer.running ? <Pause /> : <Play />}
              {s.timer.running ? 'Pause' : 'Start focus'}
            </button>
            {tool(RotateCcw, 'Reset timer', () => cmd('reset', s.timer.minutes))}
          </div>
        </div>
      )}
      {panel === 'play' && (
        <div className="repertoire">
          {[
            ['happy', 'Pet', Heart],
            ['wave', 'Wave', Hand],
            ['treat', 'Treat', Cookie],
            ['dance', 'Dance', Music2],
            ['stretch', 'Stretch', Expand],
            ['spin', 'Twirl', RefreshCw],
            ['jump', 'Jump', ArrowUp],
            ['drum', 'Drum', Drum],
            ['nap', s.sleep ? 'Wake' : 'Nap', s.sleep ? Sun : MoonStar],
          ].map(([k, label, I]) => (
            <button key={k} onClick={() => cmd(k === 'nap' ? 'nap' : 'cheer', k)}>
              <I />
              {label}
            </button>
          ))}
        </div>
      )}
      {inChat && (
        <>
          {s.history.length > 0 && (
            <div ref={messages} className="qlog">
              {s.history.map((m, i) => (
                <div className={'qmessage ' + m.role} key={i} dir="auto">
                  <Markdown
                    components={{ img: () => null, a: ({ children }) => <span>{children}</span> }}
                  >
                    {m.text}
                  </Markdown>
                  {m.role === 'assistant' && (
                    <div className="qbuttons">
                      {m.map && (
                        <button style={{ width: 'auto' }} onClick={() => cmd('map', m.map)}>
                          Open mind map
                        </button>
                      )}
                      {tool(Volume2, 'Read answer', () =>
                        cmd('read', { text: m.text, language: m.language }),
                      )}
                      {tool(NotebookPen, 'Save answer', () => cmd('saveAnswer', m.text))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          {s.screen && (
            <div className={'qattach ' + (preview ? 'full' : '')}>
              <button onClick={() => setPreview(!preview)}>
                <img alt="Screen preview" src={s.screen} />
                {!preview && 'Review before sending'}
              </button>
              {tool(X, 'Discard screenshot', () => cmd('discard'))}
            </div>
          )}
          {s.file && (
            <div className="qattach">
              {s.file}
              {tool(X, 'Remove attachment', () => cmd('remove'))}
            </div>
          )}
          {s.talking && (
            <div className="voiceHint" role="status">
              <AudioLines />
              Pause to send · F8 to cancel
            </div>
          )}
          <div className="qinput">
            <textarea
              ref={field}
              rows={2}
              aria-label="Quick message"
              dir="auto"
              disabled={!!s.busy || s.recording}
              maxLength={12000}
              placeholder={s.recording ? 'Listening…' : s.busy ? s.busy + '…' : placeholder}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onFocus={() => (editing.current = true)}
              onBlur={() => (editing.current = false)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  send()
                }
              }}
            />
            <div className="qbuttons">
              {tool(ScanEye, 'Attach screen', () => cmd('capture'), {
                disabled: !!s.busy || s.recording,
              })}
              <select
                aria-label="Quick chat style"
                value={s.mode}
                onChange={(e) => cmd('mode', e.target.value)}
              >
                <option value="chat">Chat</option>
                <option value="tutor">Tutor</option>
                <option value="work">Work</option>
              </select>
              <Language
                config={s}
                prefs={s.prefs}
                change={patch}
                compact
                disabled={!!s.busy || s.recording}
              />
              <div className="push" />
              {tool(
                s.prefs.auto && canSpeak ? Volume2 : VolumeX,
                'Spoken replies',
                () =>
                  canSpeak ? patch({ auto: !s.prefs.auto }) : go(s.sarvam ? 'controls' : 'keys'),
                { 'aria-pressed': !!s.prefs.auto && canSpeak },
              )}
              {tool(
                s.recording ? Square : Mic,
                s.talking ? 'Send voice' : s.recording ? 'Transcribe' : 'Voice input',
                () => (s.sarvam ? cmd('voice') : go('keys')),
                { className: s.recording ? 'activeMic' : '', disabled: !!s.busy },
              )}
              {s.busy || s.speaking
                ? tool(Square, 'Stop', () => api.ui('stop'), { className: 'solid' })
                : tool(ArrowUp, 'Send message', send, {
                    className: 'solid',
                    disabled: !draft.trim() || s.recording,
                  })}
            </div>
          </div>
          <div className="qactions">
            {draft.trim() ? (
              <>
                <button
                  disabled={!!s.busy || s.recording}
                  onClick={() => cmd('read', { text: draft })}
                >
                  <Volume2 />
                  Read
                </button>
                <button disabled={!!s.busy || s.recording} onClick={() => cmd('note', draft)}>
                  <NotebookPen />
                  Save note
                </button>
                <button disabled={!!s.busy || s.recording} onClick={() => cmd('task', draft)}>
                  <ListChecks />
                  Add task
                </button>
              </>
            ) : (
              <>
                <button
                  disabled={!!s.busy}
                  title={s.voiceShortcut || 'Talk to Kibi'}
                  onClick={() => api.ui('talk')}
                >
                  <AudioLines />
                  {s.talking ? 'Send voice' : 'Talk'}
                </button>
                <button onClick={() => go('play')}>
                  <Heart />
                  Play
                </button>
                <button onClick={() => go('focus')}>
                  <Timer />
                  {s.timer.running ? s.timer.label : 'Focus'}
                </button>
              </>
            )}
            <div className="push" />
            {!s.ready ? (
              <button onClick={() => go('keys')}>
                <KeyRound />
                Connect AI
              </button>
            ) : (
              <button
                className="providerLink"
                title={'Provider · ' + s.label}
                onClick={() => go('keys')}
              >
                {s.screen || s.file ? 'Send to ' + s.label : s.label}
              </button>
            )}
          </div>
        </>
      )}
      {(s.error || (s.notice && panel !== 'keys')) && (
        <div role="status" className={'qstatus ' + (s.error ? 'warn' : '')}>
          {s.error || s.notice}
          {s.error && tool(X, 'Dismiss error', () => cmd('error'))}
        </div>
      )}
    </div>
  )
}
