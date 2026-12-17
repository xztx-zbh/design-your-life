import { STORAGE_KEYS } from '../core/storage'

export type ProviderId = 'openai' | 'deepseek' | 'moonshot' | 'custom'

export interface AiSettings {
  providerId: ProviderId
  baseUrl: string
  model: string
  apiKey: string
}

export interface ProviderPreset {
  id: ProviderId
  label: string
  baseUrl: string
  model: string
  note: string
}

export const PROVIDERS: readonly ProviderPreset[] = [
  {
    id: 'deepseek',
    label: 'DeepSeek',
    baseUrl: 'https://api.deepseek.com/v1',
    model: 'deepseek-chat',
    note: '国内可直连，价格低，适合先试。',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    baseUrl: 'https://api.openai.com/v1',
    model: 'gpt-4o-mini',
    note: '需要能访问 api.openai.com。',
  },
  {
    id: 'moonshot',
    label: 'Moonshot（Kimi）',
    baseUrl: 'https://api.moonshot.cn/v1',
    model: 'moonshot-v1-8k',
    note: '国内可直连。',
  },
  {
    id: 'custom',
    label: '自定义（OpenAI 兼容）',
    baseUrl: '',
    model: '',
    note: '任何兼容 /chat/completions 的服务或你自己的代理地址。',
  },
]

export function providerPreset(id: ProviderId): ProviderPreset {
  return PROVIDERS.find((provider) => provider.id === id) ?? PROVIDERS[PROVIDERS.length - 1]
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

export function completionsUrl(baseUrl: string): string {
  const normalized = normalizeBaseUrl(baseUrl)
  if (!normalized) return ''
  if (normalized.endsWith('/chat/completions')) return normalized
  return `${normalized}/chat/completions`
}

export function isConfigured(settings: AiSettings | null): settings is AiSettings {
  return Boolean(
    settings &&
      settings.apiKey.trim() &&
      normalizeBaseUrl(settings.baseUrl) &&
      settings.model.trim()
  )
}

export function loadAiSettings(): AiSettings | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const raw: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.aiSettings) ?? 'null')
    if (typeof raw !== 'object' || raw === null) return null
    const record = raw as Record<string, unknown>
    const providerId =
      record.providerId === 'openai' ||
      record.providerId === 'deepseek' ||
      record.providerId === 'moonshot' ||
      record.providerId === 'custom'
        ? record.providerId
        : 'custom'
    const baseUrl = typeof record.baseUrl === 'string' ? record.baseUrl : ''
    const model = typeof record.model === 'string' ? record.model : ''
    const apiKey = typeof record.apiKey === 'string' ? record.apiKey : ''
    const settings: AiSettings = { providerId, baseUrl, model, apiKey }
    return isConfigured(settings) ? settings : null
  } catch {
    return null
  }
}

export function saveAiSettings(settings: AiSettings): void {
  if (typeof localStorage === 'undefined') return
  const clean: AiSettings = {
    providerId: settings.providerId,
    baseUrl: normalizeBaseUrl(settings.baseUrl),
    model: settings.model.trim(),
    apiKey: settings.apiKey.trim(),
  }
  localStorage.setItem(STORAGE_KEYS.aiSettings, JSON.stringify(clean))
}

export function clearAiSettings(): void {
  if (typeof localStorage === 'undefined') return
  localStorage.removeItem(STORAGE_KEYS.aiSettings)
}
