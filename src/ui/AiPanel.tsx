import type { Edge } from '../types'

interface Props {
  suggestion: Edge | null
  hint: string
  busy: boolean
  sourceLabel: string
  onAccept: (edge: Edge) => void
  onReject: (edge: Edge) => void
  onMute: (edge: Edge) => void
}

export function AiPanel({ suggestion, hint, busy, sourceLabel, onAccept, onReject, onMute }: Props) {
  if (!suggestion && !hint && !busy) return null

  return (
    <div className="ai-panel" onPointerDown={(event) => event.stopPropagation()}>
      {suggestion && !busy ? (
        <div className="ai-card" role="dialog" aria-label="AI 建议">
          <div className="ai-card__head">
            <span className="ai-card__mark">AI 看到的线</span>
            <span className="ai-card__source">{sourceLabel}</span>
          </div>
          <div className="ai-card__row">
            <span className="ai-card__tag">为什么连</span>
            <p>{suggestion.reason}</p>
          </div>
          <div className="ai-card__row">
            <span className="ai-card__tag">组合叫什么</span>
            <p>{suggestion.comboName}</p>
          </div>
          <div className="ai-card__row">
            <span className="ai-card__tag">可忽略的下一步</span>
            <p>{suggestion.nextStep}</p>
          </div>
          <div className="ai-card__actions">
            <button type="button" className="btn btn--primary" onClick={() => onAccept(suggestion)}>
              接受
            </button>
            <button type="button" className="btn" onClick={() => onReject(suggestion)}>
              否决
            </button>
            <button type="button" className="btn btn--text" onClick={() => onMute(suggestion)}>
              不再提示
            </button>
          </div>
        </div>
      ) : null}

      {busy && <p className="ai-hint ai-hint--busy">AI 正在看你的画布…</p>}
      {hint && !busy && <p className="ai-hint">{hint}</p>}
    </div>
  )
}
