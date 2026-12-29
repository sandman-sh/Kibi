import React, { useState } from 'react'
import { Network, Plus, Trash2, Download, Sparkles, NotebookPen, Volume2 } from 'lucide-react'
import { outline } from './companion.mjs'
import './notebook.css'

function Branch({ item }) {
  const [fold, set] = useState(false)
  return (
    <li>
      <button
        type="button"
        disabled={!item.children.length}
        aria-expanded={item.children.length ? !fold : undefined}
        onClick={() => set(!fold)}
      >
        {item.label}
        {item.children.length ? (fold ? ' +' : ' −') : ''}
      </button>
      {!fold && item.children.length > 0 && (
        <ul>
          {item.children.map((child, i) => (
            <Branch item={child} key={i} />
          ))}
        </ul>
      )}
    </li>
  )
}
export function Maps({
  maps,
  setMaps,
  selected,
  choose,
  createMap,
  generateMap,
  notes,
  setNotes,
  run,
  notify,
  speak,
  busy,
}) {
  const [topic, set] = useState('')
  const [remove, confirm] = useState('')
  const [zoom, scale] = useState(100)
  const current = maps.find((m) => m.id === selected) || maps[0]
  const update = (change) =>
    setMaps((old) => old.map((m) => (m.id === current.id ? { ...m, ...change } : m)))
  const markdown =
    current &&
    '# ' +
      current.title +
      '\n\n' +
      current.body
        .split('\n')
        .map((s) => s.replace(/^(\s*)/, '$1- '))
        .join('\n')
  const generate = (source) =>
    run('Creating mind map', async () => {
      await generateMap(source ? 'Map my notes' : topic, source)
      set('')
    })
  return (
    <section className="box stack maps">
      <h3>
        <Network /> Mind maps <small>{maps.length} saved locally</small>
      </h3>
      <div className="row wrap">
        <input
          className="mapTopic"
          aria-label="Mind map topic"
          placeholder="Topic, e.g. The water cycle"
          value={topic}
          maxLength={300}
          onChange={(e) => set(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && topic.trim() && !busy) generate('')
          }}
        />
        <button className="solid" disabled={!!busy || !topic.trim()} onClick={() => generate('')}>
          <Sparkles />
          Generate
        </button>
        <button
          className="outline"
          onClick={() => {
            createMap({ title: topic.trim() || 'New mind map', body: '' })
            set('')
          }}
        >
          <Plus />
          Blank map
        </button>
      </div>
      <div className="row wrap">
        <button className="link" disabled={!!busy || !notes.trim()} onClick={() => generate(notes)}>
          Generate from working notes
        </button>
        <small>Generation shares the topic or working notes with your AI provider.</small>
      </div>
      {current && (
        <>
          <div className="row wrap">
            <select
              aria-label="Saved mind maps"
              value={current.id}
              onChange={(e) => {
                choose(e.target.value)
                confirm('')
              }}
            >
              {maps.map((m) => (
                <option value={m.id} key={m.id}>
                  {m.title || 'Untitled'}
                </option>
              ))}
            </select>
            <div className="push" />
            <button className="link" onClick={() => scale((v) => Math.max(50, v - 10))}>
              −
            </button>
            {zoom}%
            <button className="link" onClick={() => scale((v) => Math.min(160, v + 10))}>
              +
            </button>
          </div>
          <div className="mapCanvas">
            <ul key={current.id} style={{ zoom: zoom / 100 }}>
              <Branch
                item={{ label: current.title || 'Untitled', children: outline(current.body) }}
              />
            </ul>
          </div>
          <label>
            Topic
            <input
              value={current.title}
              maxLength={300}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <label>
            Outline · two spaces per level
            <textarea
              rows={6}
              value={current.body}
              maxLength={16000}
              onChange={(e) => update({ body: e.target.value })}
              placeholder={'First branch\n  A supporting detail\nSecond branch'}
            />
          </label>
          <small>Click a branch to fold it. Preview shows up to 120 lines and six levels.</small>
          <div className="row wrap">
            <button
              className="outline"
              onClick={() => {
                setNotes((n) => [n, markdown].filter(Boolean).join('\n\n'))
                notify('Added to working notes')
              }}
            >
              <NotebookPen />
              Add to notes
            </button>
            <button className="outline" onClick={() => speak(current.title + '\n' + current.body)}>
              <Volume2 />
              Read aloud
            </button>
            <button
              className="outline"
              onClick={() =>
                run('Exporting map', () =>
                  window.kibi.invoke('save', { name: 'map', text: markdown }),
                )
              }
            >
              <Download />
              Export
            </button>
            <div className="push" />
            {remove === current.id ? (
              <>
                <button className="link" onClick={() => confirm('')}>
                  Cancel
                </button>
                <button
                  className="outline"
                  onClick={() => {
                    setMaps((old) => old.filter((m) => m.id !== current.id))
                    confirm('')
                  }}
                >
                  Confirm delete
                </button>
              </>
            ) : (
              <button className="link" onClick={() => confirm(current.id)}>
                <Trash2 />
                Delete
              </button>
            )}
          </div>
        </>
      )}
    </section>
  )
}
