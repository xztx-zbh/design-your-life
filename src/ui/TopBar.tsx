import { useRef } from 'react'

interface Props {
  chatOpen: boolean
  aiBusy: boolean
  canUndo: boolean
  canRedo: boolean
  onRunAi: () => void
  onToggleChat: () => void
  onExport: () => void
  onImport: (file: File) => void
  onUndo: () => void
  onRedo: () => void
  onResetView: () => void
  onHelp: () => void
  onSettings: () => void
}

export function TopBar({
  chatOpen,
  aiBusy,
  canUndo,
  canRedo,
  onRunAi,
  onToggleChat,
  onExport,
  onImport,
  onUndo,
  onRedo,
  onResetView,
  onHelp,
  onSettings,
}: Props) {
  const fileRef = useRef<HTMLInputElement | null>(null)

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand__dot" />
        <span className="brand__name">Design Your Life</span>
        <span className="brand__sub">把想法摊开，慢慢看清楚</span>
      </div>

      <div className="topbar__actions">
        <button type="button" className="btn btn--primary" onClick={onRunAi} disabled={aiBusy}>
          {aiBusy ? 'AI 正在看…' : '让 AI 看看'}
        </button>
        <button
          type="button"
          className={`btn${chatOpen ? ' is-active' : ''}`}
          onClick={onToggleChat}
        >
          对话
        </button>
        <span className="topbar__divider" />
        <button type="button" className="btn btn--icon" onClick={onUndo} disabled={!canUndo} title="撤销 Ctrl+Z">
          ↺
        </button>
        <button type="button" className="btn btn--icon" onClick={onRedo} disabled={!canRedo} title="重做 Ctrl+Shift+Z">
          ↻
        </button>
        <button type="button" className="btn" onClick={onResetView} title="回到中心 Home">
          回到中心
        </button>
        <button type="button" className="btn" onClick={onExport}>
          导出
        </button>
        <button type="button" className="btn" onClick={() => fileRef.current?.click()}>
          导入
        </button>
        <button
          type="button"
          className="btn btn--icon"
          onClick={onSettings}
          title="接入你自己的 AI"
          aria-label="AI 设置"
        >
          ⚙
        </button>
        <button type="button" className="btn btn--icon" onClick={onHelp} title="使用说明">
          ?
        </button>
      </div>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="visually-hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) onImport(file)
          event.target.value = ''
        }}
      />
    </header>
  )
}
