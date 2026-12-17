import { useEffect, useRef, useState } from 'react'
import type { ChatMessage } from '../types'

interface Props {
  open: boolean
  messages: ChatMessage[]
  thinking: boolean
  sourceLabel: string
  onSend: (text: string) => void
  onClose: () => void
  onLookAtCanvas: () => void
}

const QUICK_PROMPTS = ['我有点卡住', '给我一个小下一步', '帮我看看画布'] as const

export function ChatPanel({
  open,
  messages,
  thinking,
  sourceLabel,
  onSend,
  onClose,
  onLookAtCanvas,
}: Props) {
  const [draft, setDraft] = useState('')
  const listRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return
    const element = listRef.current
    if (element) element.scrollTop = element.scrollHeight
  }, [messages.length, open, thinking])

  if (!open) return null

  const submit = () => {
    const text = draft.trim()
    if (!text || thinking) return
    onSend(text)
    setDraft('')
  }

  return (
    <aside className="chat-panel" onPointerDown={(event) => event.stopPropagation()}>
      <div className="chat-panel__head">
        <div>
          <h2>聊一会</h2>
          <p>{sourceLabel} · 只做镜子：映照、反问、整理，不替你决定。</p>
        </div>
        <button
          type="button"
          className="btn btn--icon"
          onClick={onClose}
          title="收起对话"
          aria-label="收起对话"
        >
          ×
        </button>
      </div>

      <div className="chat-panel__list" ref={listRef}>
        {messages.length === 0 && (
          <p className="chat-panel__empty">
            可以什么都不说。想开口时，写一句此刻最想理清的事。
          </p>
        )}
        {messages.map((message) => (
          <div key={message.id} className={`chat-bubble chat-bubble--${message.role}`}>
            {message.text}
          </div>
        ))}
        {thinking && <div className="chat-bubble chat-bubble--ai chat-bubble--thinking">正在想…</div>}
      </div>

      <div className="chat-panel__quick">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            className="chip"
            disabled={thinking}
            onClick={() => (prompt === '帮我看看画布' ? onLookAtCanvas() : onSend(prompt))}
          >
            {prompt}
          </button>
        ))}
      </div>

      <div className="chat-panel__input">
        <textarea
          value={draft}
          placeholder="写一句…（Enter 发送，Shift+Enter 换行）"
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey) {
              event.preventDefault()
              submit()
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              onClose()
            }
          }}
        />
        <button
          type="button"
          className="btn btn--primary"
          onClick={submit}
          disabled={!draft.trim() || thinking}
        >
          发送
        </button>
      </div>
    </aside>
  )
}
