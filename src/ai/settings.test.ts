import { describe, expect, it } from 'vitest'
import { completionsUrl, isConfigured, normalizeBaseUrl, type AiSettings } from './settings'

const base: AiSettings = {
  providerId: 'deepseek',
  baseUrl: 'https://api.deepseek.com/v1/',
  model: 'deepseek-chat',
  apiKey: 'test-key-not-real',
}

describe('AI settings', () => {
  it('去掉末尾斜杠', () => {
    expect(normalizeBaseUrl(' https://a.com/v1/// ')).toBe('https://a.com/v1')
  })

  it('拼接 chat/completions，不重复拼接', () => {
    expect(completionsUrl('https://a.com/v1')).toBe('https://a.com/v1/chat/completions')
    expect(completionsUrl('https://a.com/v1/chat/completions')).toBe(
      'https://a.com/v1/chat/completions'
    )
  })

  it('Key / 地址 / 模型缺一不可用', () => {
    expect(isConfigured(base)).toBe(true)
    expect(isConfigured({ ...base, apiKey: '  ' })).toBe(false)
    expect(isConfigured({ ...base, baseUrl: '' })).toBe(false)
    expect(isConfigured({ ...base, model: '' })).toBe(false)
    expect(isConfigured(null)).toBe(false)
  })
})
