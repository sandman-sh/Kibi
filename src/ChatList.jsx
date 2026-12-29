import React, { useState } from 'react'
import { History, MessageCircle, Plus, Trash2 } from 'lucide-react'
import './chats.css'

export function ChatBar({ disabled, hasContent, onAction }) {
  return (
    <div className="chatBar">
      <button disabled={disabled} onClick={() => onAction('new')}>
        <Plus />
        New chat
      </button>
      <button disabled={disabled} onClick={() => onAction('history')}>
        <History />
        History
      </button>
      <button disabled={disabled || !hasContent} onClick={() => onAction('clear')}>
        <Trash2 />
        Clear chat
      </button>
    </div>
  )
}

export function ChatList({ threads, open }) {
  const [filter, set] = useState('')
  const matches = threads.filter((item) =>
    item.title.toLowerCase().includes(filter.trim().toLowerCase()),
  )
  return (
    <div className="chatList">
      <input
        placeholder="Search chat titles"
        aria-label="Search chat titles"
        value={filter}
        onChange={(e) => set(e.target.value)}
      />
      <div>
        {matches.map((item) => (
          <button key={item.id} onClick={() => open(item.id)}>
            <MessageCircle />
            <span>
              <b dir="auto">{item.title}</b>
              <small>
                {item.count ? item.count + ' messages' : 'Draft'} ·{' '}
                {new Date(item.saved).toLocaleDateString()}
              </small>
            </span>
          </button>
        ))}
        {!matches.length && (
          <p>
            {threads.length
              ? 'No matching chat.'
              : 'Start a new chat to keep the current one here.'}
          </p>
        )}
      </div>
    </div>
  )
}
export function ClearPrompt({ cancel, confirm }) {
  return (
    <div className="clearPrompt">
      <p>Remove the current messages and draft? Other chats, notes and tasks will stay.</p>
      <div className="row">
        <button className="outline" onClick={cancel}>
          Cancel
        </button>
        <button className="solid" onClick={confirm}>
          Confirm clear
        </button>
      </div>
    </div>
  )
}
