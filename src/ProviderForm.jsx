import React, { useState } from 'react'
import { CheckCircle2, LoaderCircle, PlugZap, ArrowUpRight } from 'lucide-react'
import './provider.css'

export function ProviderForm({ config = {}, busy, save, compact = false }) {
  const [provider, select] = useState(config.provider === 'custom' ? 'custom' : 'meta')
  const [base, setBase] = useState(config.base || '')
  const [model, setModel] = useState(config.customModel || '')
  const [key, setKey] = useState(''),
    [sarvam, setVoice] = useState('')
  const [result, report] = useState(null),
    [testing, setTesting] = useState(false)
  const [clearKey, clear] = useState(false)
  const custom = provider === 'custom'
  const same = base.trim().replace(/\/+$/, '') === config.base
  const saved = custom ? config.customKey && same : config.meta
  const changes = {
    provider,
    base,
    customModel: model,
    clearKey,
    [custom ? 'customKey' : 'meta']: key,
    sarvam,
  }
  const incomplete = custom && (!model.trim() || !base.trim())
  async function test() {
    report(null)
    setTesting(true)
    try {
      report({ ok: true, message: await window.kibi.invoke('testProvider', changes) })
    } catch (e) {
      report({ ok: false, message: e.message })
    } finally {
      setTesting(false)
    }
  }
  async function submit(e) {
    e.preventDefault()
    if (busy || testing || incomplete) return
    if (await save(changes)) {
      setKey('')
      setVoice('')
      clear(false)
      report(null)
    }
  }
  return (
    <form
      className={'connection ' + (compact ? 'slim' : '')}
      onSubmit={submit}
      onChange={() => report(null)}
    >
      <fieldset disabled={testing || !!busy}>
        <div className="chooseLLM" role="group" aria-label="AI provider">
          {['meta', 'custom'].map((id) => (
            <button
              type="button"
              aria-pressed={provider === id}
              key={id}
              onClick={() => {
                if (provider !== id) {
                  select(id)
                  report(null)
                  setKey('')
                  clear(false)
                }
              }}
            >
              {id === 'meta' ? 'Meta AI' : 'Custom provider'}
            </button>
          ))}
        </div>
        {custom && (
          <>
            <small>OpenAI-compatible Chat Completions · Screenshots need a vision model.</small>
            <div className="connectionPair">
              <label>
                API base URL
                <input
                  aria-label="API base URL"
                  placeholder="https://your-provider.com/v1"
                  autoComplete="off"
                  spellCheck={false}
                  value={base}
                  onChange={(e) => {
                    setBase(e.target.value)
                    setKey('')
                    clear(false)
                  }}
                />
              </label>
              <label>
                Model ID
                <input
                  placeholder="Exact model name"
                  autoComplete="off"
                  spellCheck={false}
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                />
              </label>
            </div>
            {config.customKey && !same && (
              <small>Changing the URL clears the saved custom key. Enter a new key if needed.</small>
            )}
          </>
        )}
        <div className="connectionPair">
          <label>
            <span>
              {custom ? 'Provider API key' : 'Meta API key'}{' '}
              {saved && !clearKey && <small className="flag yes">Saved</small>}
            </span>
            <input
              aria-label={custom ? 'Provider API key' : 'Meta API key'}
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={key}
              onChange={(e) => {
                setKey(e.target.value)
                clear(false)
              }}
              placeholder={
                saved && !clearKey
                  ? 'Leave blank to keep'
                  : custom
                    ? 'Optional for local models'
                    : 'Paste your Meta key'
              }
            />
          </label>
          <label>
            <span>Sarvam voice key {config.sarvam && <small className="flag yes">Saved</small>}</span>
            <input
              aria-label="Sarvam voice key"
              type="password"
              autoComplete="off"
              spellCheck={false}
              value={sarvam}
              onChange={(e) => setVoice(e.target.value)}
              placeholder={config.sarvam ? 'Leave blank to keep' : 'Optional for voice'}
            />
          </label>
        </div>
        {custom && saved && !key && (
          <label className="removeCustom">
            <input type="checkbox" checked={clearKey} onChange={(e) => clear(e.target.checked)} />
            Remove saved custom key
          </label>
        )}
        {!compact && (
          <div className="row wrap">
            {!custom && (
              <button
                className="link"
                type="button"
                onClick={() => window.kibi.invoke('launch', 'meta')}
              >
                {config.model}
                <ArrowUpRight />
              </button>
            )}
            <button
              type="button"
              className="link"
              onClick={() => window.kibi.invoke('launch', 'sarvam')}
            >
              Sarvam AI <ArrowUpRight />
            </button>
          </div>
        )}
        {result && (
          <small role="status" className={'testReport ' + (result.ok ? 'success' : '')}>
            {result.ok && <CheckCircle2 />}
            {result.message}
          </small>
        )}
        <div className="row actionsBar">
          <button
            type="button"
            className="outline"
            disabled={incomplete}
            title="Send a short test prompt to this model without your data"
            onClick={test}
          >
            {testing ? <LoaderCircle /> : <PlugZap />}
            {testing ? 'Testing…' : 'Test connection'}
          </button>
          <button className="solid" type="submit" disabled={incomplete}>
            Save settings
          </button>
        </div>
        {!compact && (
          <small>
            Test connection sends a short prompt to the selected model and may use credits. Keys are
            stored in your local .env file.
          </small>
        )}
      </fieldset>
    </form>
  )
}
