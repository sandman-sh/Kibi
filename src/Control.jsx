import React, { useState, useRef } from 'react'
import {
  Scan,
  MousePointer2,
  Pointer,
  ArrowRight,
  ShieldCheck,
  ScanEye,
  Monitor,
  Target,
  Trash2,
} from 'lucide-react'
const api = window.kibi
const ops = {
  move: 'Point only',
  click: 'Click',
  double: 'Double click',
  right: 'Right click',
  scroll: 'Scroll',
  drag: 'Drag',
  type: 'Type text',
  key: 'Press keys',
}
export function Control({
  capture,
  goal,
  setGoal,
  shot,
  discard,
  run,
  busy,
  ask,
  config,
  language,
  index,
  voice,
  stopVoice,
  showError,
  attach,
  go,
  notify,
}) {
  const [position, setPosition] = useState({}),
    [kind, setKind] = useState('move')
  const [key, setKey] = useState('tab'),
    [amount, setAmount] = useState(-3),
    [text, setText] = useState('')
  const [why, setWhy] = useState(''),
    [second, setSecond] = useState(false)
  const [delay, setDelay] = useState(false)
  const act =
    kind === 'type'
      ? { kind, text }
      : kind === 'key'
        ? { kind, key }
        : { kind, ...position, ...(kind === 'scroll' ? { amount } : {}) }
  const pointNeeded = !['key', 'type'].includes(kind)
  const valid =
    kind === 'type'
      ? text.trim()
      : !pointNeeded || (position.x !== undefined && (kind !== 'drag' || position.end))
  const suggest = async () =>
    run('Reading the screen', async () => {
      const res = await ask({ mode: 'control', text: goal, id: shot.id })
      setWhy(res.why)
      const a = res.action
      if (!a) {
        setKind('move')
        setPosition({})
        setText('')
        return
      }
      setKind(a.kind)
      setPosition({ x: a.x, y: a.y, end: a.end })
      setKey(a.key || 'tab')
      setText(a.text || '')
      setAmount(a.amount || -3)
    })
  function captureNow() {
    setPosition({})
    setWhy('')
    setSecond(false)
    capture(delay ? 3000 : 0)
  }
  function actNow() {
    run('Waiting for approval', async () => {
      const result = await api.invoke('perform', { id: shot.id, action: act })
      if (!result.cancelled) {
        discard()
        setPosition({})
        notify('Input sent. Capture again to see the result.')
      }
    })
  }
  return (
    <div className="page control">
      <div className="row blockTitle">
        <div>
          <h2>Desktop assist</h2>
          <p>One primary-screen snapshot at a time. No background recording.</p>
        </div>
        <div className="push" />
        <button className="outline" aria-pressed={delay} onClick={() => setDelay(!delay)}>
          3s delay {delay ? 'on' : 'off'}
        </button>
        <button className="solid" disabled={!!busy} onClick={captureNow}>
          <Scan />
          {shot ? 'Recapture' : 'Capture'}
        </button>
      </div>
      {!shot ? (
        <div className="emptyCapture">
          <div className="bigGlyph">
            <Monitor />
          </div>
          <h2>What’s on your screen?</h2>
          {goal && (
            <label>
              Action requested from chat
              <input
                aria-label="Requested action"
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
              />
            </label>
          )}
          <p>
            Open a window behind Kibi. Capture hides Kibi and the pet, then previews your desktop
            locally. Select a point to control it, or ask {config.label} about the image.
          </p>
          <button className="solid" disabled={!!busy} onClick={captureNow}>
            <Scan /> Capture screen
          </button>
          <small>Hide private information before sharing. Press F8 to stop.</small>
        </div>
      ) : (
        <>
          <div className="row captureLabel">
            <Monitor />
            <strong>{shot.target.title}</strong>
            <div className="push" />
            <button
              onClick={() => {
                attach()
                go('chat')
              }}
            >
              <ScanEye />
              Attach to chat
            </button>
            <button onClick={discard} title="Discard screenshot">
              <Trash2 />
            </button>
          </div>
          <div className="screenTools">
            <div>
              <div
                className="screenshot"
                onClick={(e) => {
                  const b = e.currentTarget.getBoundingClientRect()
                  const point = {
                    x: Math.round(((e.clientX - b.left) / b.width) * 1000),
                    y: Math.round(((e.clientY - b.top) / b.height) * 1000),
                  }
                  setPosition(kind === 'drag' && second ? { ...position, end: point } : point)
                  if (kind === 'drag') setSecond(!second)
                  setWhy('')
                }}
              >
                <img src={shot.image} draggable="false" />
                {pointNeeded &&
                  [position, kind === 'drag' ? position.end : null].map(
                    (p, k) =>
                      p?.x !== undefined && (
                        <i key={k} style={{ left: p.x / 10 + '%', top: p.y / 10 + '%' }}>
                          <Target />
                        </i>
                      ),
                  )}
              </div>
              <p>
                {pointNeeded
                  ? kind === 'drag'
                    ? 'Choose the start and end points on the picture.'
                    : 'Click the picture to select a target.'
                  : 'Input goes to the focused field in the captured window.'}
              </p>
            </div>
            <div className="box stack">
              <h3>
                <MousePointer2 />
                Manual control
              </h3>
              <select
                value={kind}
                aria-label="Input type"
                onChange={(e) => {
                  setKind(e.target.value)
                  setWhy('')
                  setSecond(false)
                }}
              >
                {Object.entries(ops).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
              {kind === 'type' && (
                <input
                  value={text}
                  maxLength={1000}
                  placeholder="Single line of text"
                  onChange={(e) => setText(e.target.value)}
                />
              )}
              {kind === 'key' && (
                <select value={key} onChange={(e) => setKey(e.target.value)}>
                  {config.keys?.map((k) => (
                    <option key={k} value={k}>
                      {k.toUpperCase()}
                    </option>
                  ))}
                </select>
              )}
              {kind === 'scroll' && (
                <input
                  aria-label="Scroll steps"
                  type="number"
                  min="-10"
                  max="10"
                  value={amount}
                  onChange={(e) => setAmount(+e.target.value)}
                />
              )}
              {pointNeeded && (
                <small>
                  {position.x !== undefined
                    ? 'Target · ' +
                      Math.round((position.x * (shot.target.width - 1)) / 1000) +
                      ', ' +
                      Math.round((position.y * (shot.target.height - 1)) / 1000)
                    : 'Choose a target'}
                </small>
              )}
              <button
                className="solid"
                disabled={!valid || !!busy || !config.stop}
                onClick={actNow}
              >
                <ShieldCheck />
                Review {ops[kind].toLowerCase()}
              </button>
              <small>
                {config.stop
                  ? 'F8 stops an action. A fresh capture is required after each input.'
                  : 'F8 unavailable. Control disabled.'}
              </small>
            </div>
          </div>
          <div className="box stack">
            <h3>
              <Pointer />
              Ask {config.label} to suggest one action
            </h3>
            <div className="row">
              <input
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                placeholder="Where can I change the font size?"
              />
              <button className="solid" disabled={!!busy || !goal.trim()} onClick={suggest}>
                Suggest <ArrowRight />
              </button>
            </div>
            <small>
              Suggest sends this screenshot and question to {config.label}. Inspect the marked point
              before approving.
            </small>
            {why && <p>{why}</p>}
          </div>
        </>
      )}
    </div>
  )
}
