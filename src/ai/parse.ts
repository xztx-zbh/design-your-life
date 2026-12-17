import type { Doc } from '../types'
import { findEdge, nodeById, pairKey } from '../core/graph'

export interface ParsedSuggestion {
  fromId: string
  toId: string
  reason: string
  comboName: string
  nextStep: string
}

interface RawSuggestion {
  from?: unknown
  to?: unknown
  reason?: unknown
  comboName?: unknown
  nextStep?: unknown
}

function readText(value: unknown, limit: number): string {
  return typeof value === 'string' ? value.trim().slice(0, limit) : ''
}

function extractJson(raw: string): unknown {
  const cleaned = raw.replace(/```json/gi, '').replace(/```/g, '').trim()
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start < 0 || end <= start) {
    throw new Error('模型返回的内容不是合法 JSON')
  }
  try {
    return JSON.parse(cleaned.slice(start, end + 1))
  } catch {
    throw new Error('模型返回的 JSON 解析失败')
  }
}

// 模型输出一律当作不可信输入：id 必须真实存在、不能是锚点、不能重复、不能是已有或已忽略的组合
export function parseSuggestionResponse(
  raw: string,
  doc: Doc,
  suppressedPairs: ReadonlySet<string>
): ParsedSuggestion[] {
  const parsed = extractJson(raw)
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('模型返回的 JSON 结构不对')
  }
  const list = (parsed as { suggestions?: unknown }).suggestions
  if (!Array.isArray(list)) {
    throw new Error('模型返回里没有 suggestions 数组')
  }

  const result: ParsedSuggestion[] = []
  const seen = new Set<string>()

  for (const item of list as RawSuggestion[]) {
    if (result.length >= 2) break
    if (typeof item !== 'object' || item === null) continue

    const fromId = readText(item.from, 100)
    const toId = readText(item.to, 100)
    const reason = readText(item.reason, 300)
    const comboName = readText(item.comboName, 60)
    const nextStep = readText(item.nextStep, 300)

    if (!fromId || !toId || fromId === toId) continue
    if (!reason || !comboName || !nextStep) continue
    if (suppressedPairs.has(pairKey(fromId, toId))) continue
    if (findEdge(doc, fromId, toId)) continue

    const from = nodeById(doc, fromId)
    const to = nodeById(doc, toId)
    if (!from || !to || from.kind !== 'idea' || to.kind !== 'idea') continue

    const key = pairKey(fromId, toId)
    if (seen.has(key)) continue
    seen.add(key)
    result.push({ fromId, toId, reason, comboName, nextStep })
  }

  return result
}
