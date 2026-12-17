import { completionsUrl, type AiSettings } from './settings'

export interface ChatPayload {
  role: 'system' | 'user' | 'assistant'
  content: string
}

export class AiError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AiError'
  }
}

interface CompletionResponse {
  choices?: Array<{ message?: { content?: unknown } }>
  error?: { message?: unknown }
}

export interface ChatOptions {
  temperature?: number
  maxTokens?: number
  timeoutMs?: number
}

// 浏览器直连 OpenAI 兼容接口；Key 只存在本机 localStorage，不经过任何中转服务器
export async function chatCompletion(
  settings: AiSettings,
  messages: ChatPayload[],
  options: ChatOptions = {}
): Promise<string> {
  const url = completionsUrl(settings.baseUrl)
  if (!url) throw new AiError('还没有填写 Base URL')

  const controller = new AbortController()
  const timeout = window.setTimeout(() => controller.abort(), options.timeoutMs ?? 45000)

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${settings.apiKey.trim()}`,
      },
      body: JSON.stringify({
        model: settings.model.trim(),
        messages,
        ...(options.temperature !== undefined ? { temperature: options.temperature } : {}),
        ...(options.maxTokens ? { max_tokens: options.maxTokens } : {}),
      }),
      signal: controller.signal,
    })

    const text = await response.text()
    let data: CompletionResponse | null = null
    try {
      data = JSON.parse(text) as CompletionResponse
    } catch {
      data = null
    }

    if (!response.ok) {
      const detail = data?.error?.message
      throw new AiError(
        `HTTP ${response.status}${typeof detail === 'string' ? `：${detail}` : '（服务端没有返回错误详情）'}`
      )
    }

    const content = data?.choices?.[0]?.message?.content
    if (typeof content !== 'string' || !content.trim()) {
      throw new AiError('模型没有返回内容，检查一下模型名是否正确')
    }
    return content.trim()
  } catch (error) {
    if (error instanceof AiError) throw error
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new AiError('请求超时，检查网络或代理地址')
    }
    throw new AiError(
      `请求失败：${error instanceof Error ? error.message : '未知错误'}（若是浏览器跨域限制，可填写自己的代理地址）`
    )
  } finally {
    window.clearTimeout(timeout)
  }
}

export async function testConnection(settings: AiSettings): Promise<void> {
  await chatCompletion(
    settings,
    [
      { role: 'system', content: '你是一个连通性测试助手。' },
      { role: 'user', content: '只回复两个字母：ok' },
    ],
    { timeoutMs: 20000 }
  )
}
