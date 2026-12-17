import { useEffect, useState } from 'react'
import { testConnection } from '../ai/client'
import {
  PROVIDERS,
  providerPreset,
  type AiSettings,
  type ProviderId,
} from '../ai/settings'

interface Props {
  open: boolean
  settings: AiSettings | null
  onClose: () => void
  onSave: (settings: AiSettings) => void
  onClear: () => void
}

type TestState = { status: 'idle' | 'testing' | 'ok' | 'fail'; message: string }

const EMPTY: AiSettings = {
  providerId: 'deepseek',
  baseUrl: providerPreset('deepseek').baseUrl,
  model: providerPreset('deepseek').model,
  apiKey: '',
}

export function SettingsDialog({ open, settings, onClose, onSave, onClear }: Props) {
  const [draft, setDraft] = useState<AiSettings>(settings ?? EMPTY)
  const [showKey, setShowKey] = useState(false)
  const [test, setTest] = useState<TestState>({ status: 'idle', message: '' })

  useEffect(() => {
    if (!open) return
    setDraft(settings ?? EMPTY)
    setShowKey(false)
    setTest({ status: 'idle', message: '' })
  }, [open, settings])

  if (!open) return null

  const changeProvider = (id: ProviderId) => {
    const preset = providerPreset(id)
    setDraft((current) => ({
      ...current,
      providerId: id,
      baseUrl: preset.baseUrl || current.baseUrl,
      model: preset.model || current.model,
    }))
    setTest({ status: 'idle', message: '' })
  }

  const update = (patch: Partial<AiSettings>) => {
    setDraft((current) => ({ ...current, ...patch }))
    setTest({ status: 'idle', message: '' })
  }

  const runTest = async () => {
    setTest({ status: 'testing', message: '正在请求…' })
    try {
      await testConnection(draft)
      setTest({ status: 'ok', message: '连上了，可以保存。' })
    } catch (error) {
      setTest({
        status: 'fail',
        message: error instanceof Error ? error.message : '连接失败',
      })
    }
  }

  const canSubmit = Boolean(draft.apiKey.trim() && draft.baseUrl.trim() && draft.model.trim())
  const preset = providerPreset(draft.providerId)

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-label="AI 设置" onClick={onClose}>
      <div className="modal__card modal__card--settings" onClick={(event) => event.stopPropagation()}>
        <div className="settings__head">
          <div>
            <h2>接入你自己的 AI</h2>
            <p className="modal__lead">
              填一个 OpenAI 兼容的 API Key。请求从你的浏览器直接发往服务商，不经过任何中转服务器。
            </p>
          </div>
          <button type="button" className="btn btn--icon" onClick={onClose} aria-label="关闭设置">
            ×
          </button>
        </div>

        <label className="field">
          <span className="field__label">服务商</span>
          <select
            value={draft.providerId}
            onChange={(event) => changeProvider(event.target.value as ProviderId)}
          >
            {PROVIDERS.map((provider) => (
              <option key={provider.id} value={provider.id}>
                {provider.label}
              </option>
            ))}
          </select>
          <span className="field__note">{preset.note}</span>
        </label>

        <label className="field">
          <span className="field__label">Base URL</span>
          <input
            type="url"
            value={draft.baseUrl}
            placeholder="https://api.deepseek.com/v1"
            onChange={(event) => update({ baseUrl: event.target.value })}
          />
          <span className="field__note">会自动拼接 /chat/completions；也可以直接填完整地址。</span>
        </label>

        <label className="field">
          <span className="field__label">模型名</span>
          <input
            type="text"
            value={draft.model}
            placeholder="deepseek-chat"
            onChange={(event) => update({ model: event.target.value })}
          />
        </label>

        <label className="field">
          <span className="field__label">API Key</span>
          <div className="field__row">
            <input
              type={showKey ? 'text' : 'password'}
              value={draft.apiKey}
              placeholder="粘贴你的 Key"
              autoComplete="off"
              onChange={(event) => update({ apiKey: event.target.value })}
            />
            <button type="button" className="btn" onClick={() => setShowKey((value) => !value)}>
              {showKey ? '隐藏' : '显示'}
            </button>
          </div>
          <span className="field__note">
            项目本身不包含任何 Key。填写的 Key 只保存在这台电脑的浏览器 localStorage 里，不会写进项目、不会上传。公共电脑上请勿使用。
          </span>
        </label>

        {test.status !== 'idle' && (
          <p
            className={`settings__test settings__test--${test.status}`}
            role={test.status === 'fail' ? 'alert' : undefined}
          >
            {test.message}
          </p>
        )}

        <div className="settings__actions">
          <button
            type="button"
            className="btn"
            onClick={runTest}
            disabled={!canSubmit || test.status === 'testing'}
          >
            {test.status === 'testing' ? '测试中…' : '测试连接'}
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => onSave(draft)}
            disabled={!canSubmit}
          >
            保存
          </button>
          {settings && (
            <button type="button" className="btn btn--text" onClick={onClear}>
              清除 Key
            </button>
          )}
        </div>

        <p className="modal__privacy">
          不填 Key 也能用：AI 建议和多轮对话会自动退回本地规则（关键词 / 概念 / 共同邻居），完全离线。
        </p>
      </div>
    </div>
  )
}
