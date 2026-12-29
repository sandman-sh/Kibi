import React, { useState, useRef, useEffect } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Download,
  FileText,
  Focus,
  GraduationCap,
  Layers,
  ListChecks,
  NotebookPen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Timer,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react'
const api = window.kibi
export function useLocal(key, initial) {
  const [value, set] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      window.dispatchEvent(new Event('storage-full'))
    }
  }, [value])
  return [value, set]
}
export function useTimer(cheer) {
  const [timer, update] = useLocal('timer', { minutes: 25, end: null, remaining: 1500 })
  const [now, setNow] = useState(Date.now())
  const remaining = timer.end ? Math.max(0, Math.ceil((timer.end - now) / 1000)) : timer.remaining
  const [history, set] = useLocal('sessions', [])
  useEffect(() => {
    if (!timer.end) return
    const interval = setInterval(() => setNow(Date.now()), 400)
    return () => clearInterval(interval)
  }, [timer.end])
  useEffect(() => {
    if (!timer.end || remaining > 0) return
    set((h) => [...h, { when: Date.now(), minutes: timer.minutes }].slice(-500))
    update({ ...timer, end: null, remaining: timer.minutes * 60 })
    api.invoke('notify', 'Focus session complete. Take a short break.')
    cheer('dance')
  }, [remaining, timer.end])
  function reset(minutes = timer.minutes) {
    update({ minutes, end: null, remaining: minutes * 60 })
  }
  function start(minutes) {
    const time = Date.now()
    setNow(time)
    update({ minutes, end: time + minutes * 60000, remaining: minutes * 60 })
  }
  function toggle() {
    const time = Date.now()
    setNow(time)
    update({ ...timer, end: timer.end ? null : time + 1000 * remaining, remaining })
  }
  const today = history.filter((i) => new Date(i.when).toDateString() === new Date().toDateString())
  const label =
    String(Math.floor(remaining / 60)).padStart(2, '0') + ':' + String(remaining % 60).padStart(2, '0')
  return {
    label,
    minutes: timer.minutes,
    running: !!timer.end,
    toggle,
    start,
    reset,
    completed: today.length,
    focused: today.reduce((acc, t) => acc + t.minutes, 0),
    percent: remaining / (timer.minutes * 60),
  }
}
export function TimerBox({ timer }) {
  return (
    <div className="box stack timerBox">
      <h3>
        <Timer /> Focus timer
      </h3>
      <div className="timerClock" style={{ '--elapsed': timer.percent * 360 + 'deg' }}>
        <div>
          {timer.label}
          <small>{timer.running ? 'In focus' : 'Ready'}</small>
        </div>
      </div>
      <div className="row mins">
        {[5, 15, 25, 50].map((m) => (
          <button key={m} aria-pressed={timer.minutes === m} onClick={() => timer.reset(m)}>
            {m}m
          </button>
        ))}
      </div>
      <div className="row">
        <button className="solid grow" onClick={timer.toggle}>
          {timer.running ? <Pause /> : <Play />}
          {timer.running ? 'Pause' : 'Start focus'}
        </button>
        <button className="outline" title="Reset timer" onClick={() => timer.reset()}>
          <RotateCcw />
        </button>
      </div>
      <small>
        {timer.completed} sessions · {timer.focused} minutes today
      </small>
    </div>
  )
}
export function Work({
  config,
  timer,
  notes,
  setNotes,
  ask,
  run,
  busy,
  notify,
  cheer,
  chat,
  tasks,
  setTasks: set,
}) {
  const [text, write] = useState('')
  const add = (values) =>
    set((old) => [...values.map((text) => ({ id: crypto.randomUUID(), text, done: false })), ...old])
  const done = tasks.filter((t) => t.done).length
  return (
    <div className="page">
      <div className="blockTitle">
        <h2>Work together</h2>
        <p>Capture next steps, write a draft or make room for deep work.</p>
      </div>
      <div className="studyGrid">
        <div className="stack">
          <div className="box stack">
            <h3>
              <ListChecks />
              Tasks{' '}
              <small>
                {done} of {tasks.length} done
              </small>
            </h3>
            <form
              className="row"
              onSubmit={(e) => {
                e.preventDefault()
                if (text.trim()) {
                  add([text.trim()])
                  write('')
                }
              }}
            >
              <input value={text} placeholder="Add a task" onChange={(e) => write(e.target.value)} />
              <button className="solid" aria-label="Add task">
                <Plus />
              </button>
            </form>
            <div className="tasks">
              {tasks.map((t) => (
                <div className="row task" key={t.id}>
                  <button
                    className={'check ' + (t.done ? 'done' : '')}
                    onClick={() => {
                      set(tasks.map((o) => (o.id === t.id ? { ...t, done: !t.done } : o)))
                      if (!t.done) cheer('happy')
                    }}
                  >
                    {t.done ? <CheckCircle2 /> : <Circle />}
                    <span>{t.text}</span>
                  </button>
                  <button onClick={() => set(tasks.filter((o) => o.id !== t.id))} title="Remove task">
                    <Trash2 />
                  </button>
                </div>
              ))}
            </div>
          </div>
          <div className="box stack">
            <h3>
              <NotebookPen />
              Working notes
            </h3>
            <textarea
              rows="6"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Paste meeting notes or rough ideas…"
            />
            <div className="row wrap">
              <button
                className="solid"
                disabled={!!busy || !notes.trim()}
                onClick={() =>
                  run('Extracting tasks', async () => {
                    const data = await ask({
                      mode: 'tasks',
                      text: 'Extract the tasks.',
                      document: notes,
                    })
                    add(data.tasks)
                    notify('Tasks added for review.')
                  })
                }
              >
                <Sparkles />
                Extract tasks
              </button>
              <button
                className="outline"
                disabled={!notes.trim()}
                onClick={() =>
                  chat('Write a concise professional follow-up email from these notes.', 'work', notes)
                }
              >
                Draft email
              </button>
              <button
                className="outline"
                disabled={!notes.trim()}
                onClick={() =>
                  chat('Prepare a brief update with decisions, risks and next steps.', 'work', notes)
                }
              >
                Summarize
              </button>
            </div>
            <small>Notes stay on this PC until you choose to use {config.label}.</small>
          </div>
        </div>
        <TimerBox timer={timer} />
      </div>
    </div>
  )
}
export function Study({ config, chat, ask, run, busy, notify, cheer, speak }) {
  const [source, setSource] = useLocal('study-source', '')
  const [cards, setCards] = useLocal('cards', [])
  const [n, change] = useState(0),
    [flip, reveal] = useState(false),
    [manual, mode] = useState(false)
  const [front, q] = useState(''),
    [back, a] = useState('')
  const i = Math.min(n, Math.max(0, cards.length - 1)),
    card = cards[i]
  function next(step = 1) {
    if (cards.length) change((i + step + cards.length) % cards.length)
    reveal(false)
  }
  function add(arr) {
    setCards([...arr, ...cards])
    change(0)
    reveal(false)
    cheer('jump')
  }
  const quote = (t) => '"' + (/^[=+@-]/.test(t) ? "'" : '') + t.replaceAll('"', '""') + '"'
  return (
    <div className="page">
      <div className="blockTitle">
        <h2>Study room</h2>
        <p>Learn from your own material and check what you remember.</p>
      </div>
      <div className="two">
        <div className="box stack">
          <h3>
            <FileText />
            Source notes <div className="push" />
            <button
              className="link"
              onClick={() =>
                run('Opening notes', async () => {
                  const doc = await api.invoke('document')
                  if (doc) {
                    setSource(doc.text)
                    notify(doc.shortened ? 'Loaded the first 30,000 characters.' : 'Loaded ' + doc.name)
                  }
                })
              }
            >
              <Upload /> Import
            </button>
          </h3>
          <textarea
            rows={10}
            maxLength={30000}
            placeholder="Paste your study notes or import a PDF, Markdown or text file."
            value={source}
            onChange={(e) => setSource(e.target.value)}
          />
          <div className="row wrap">
            <button
              className="solid"
              disabled={!source.trim() || !!busy}
              onClick={() =>
                run('Creating flashcards', async () =>
                  add(
                    (
                      await ask({
                        mode: 'cards',
                        text: 'Create flashcards from these notes.',
                        document: source,
                      })
                    ).cards,
                  ),
                )
              }
            >
              <Sparkles />
              Make flashcards
            </button>
            <button
              className="outline"
              disabled={!source.trim()}
              onClick={() => chat('Explain these notes simply, with an example.', 'tutor', source)}
            >
              Explain
            </button>
            <button
              className="outline"
              disabled={!source.trim()}
              onClick={() =>
                chat('Quiz me one question at a time. Wait for my answer.', 'tutor', source)
              }
            >
              Quiz me
            </button>
          </div>
          <small>
            Making cards sends these notes to {config.label}. You can also add cards manually.
          </small>
        </div>
        <div className="box stack">
          <h3>
            <Layers />
            Flashcards{' '}
            <small>
              {cards.filter((c) => c.known).length} learned · {cards.length} total
            </small>
          </h3>
          {manual ? (
            <form
              className="stack"
              onSubmit={(e) => {
                e.preventDefault()
                if (front.trim() && back.trim()) {
                  add([{ front, back }])
                  q('')
                  a('')
                  mode(false)
                }
              }}
            >
              <input placeholder="Question" value={front} onChange={(e) => q(e.target.value)} required />
              <textarea
                rows="4"
                value={back}
                placeholder="Answer"
                onChange={(e) => a(e.target.value)}
                required
              />
              <button className="solid">Save card</button>
            </form>
          ) : card ? (
            <>
              <div className="row">
                <button title="Previous card" onClick={() => next(-1)}>
                  <ChevronLeft />
                </button>
                <small>
                  {i + 1} / {cards.length}
                </small>
                <button title="Next card" onClick={() => next()}>
                  <ChevronRight />
                </button>
                <div className="push" />
                <button title="Read aloud" onClick={() => speak(flip ? card.back : card.front)}>
                  <Volume2 />
                </button>
                <button
                  title="Remove card"
                  onClick={() => {
                    setCards(cards.filter((_, k) => k !== i))
                    reveal(false)
                  }}
                >
                  <Trash2 />
                </button>
              </div>
              <button className={'review ' + (flip ? 'flipped' : '')} onClick={() => reveal(!flip)}>
                <small>{flip ? 'Answer' : 'Question'}</small>
                <strong>{flip ? card.back : card.front}</strong>
                <small>Tap to flip</small>
              </button>
              <div className="row">
                {[false, true].map((known) => (
                  <button
                    key={String(known)}
                    className={known ? 'solid grow' : 'outline grow'}
                    onClick={() => {
                      setCards(cards.map((v, k) => (k === i ? { ...v, known } : v)))
                      if (known) cheer('happy')
                      next()
                    }}
                  >
                    {known ? 'Got it' : 'Review again'}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="review">
              <GraduationCap />
              Add your first flashcard
            </div>
          )}
          <div className="row">
            <button className="link" onClick={() => mode(!manual)}>
              {manual ? 'Cancel' : '+ Add card'}
            </button>
            <div className="push" />
            <button
              disabled={!cards.length}
              onClick={() =>
                run('Saving cards', () =>
                  api.invoke('save', {
                    name: 'cards',
                    text:
                      'Question,Answer\r\n' +
                      cards.map((c) => quote(c.front) + ',' + quote(c.back)).join('\r\n'),
                  }),
                )
              }
            >
              <Download /> CSV
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
