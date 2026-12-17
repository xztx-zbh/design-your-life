import { describe, expect, it } from 'vitest'
import type { Doc } from '../types'
import { parseSuggestionResponse } from './parse'

const doc: Doc = {
  version: 1,
  nodes: [
    { id: 'anchor', x: 0, y: 0, r: 118, text: 'Design Your Life', kind: 'anchor' },
    { id: 'a', x: 200, y: 0, r: 62, text: '副业', kind: 'idea' },
    { id: 'b', x: 0, y: 200, r: 62, text: '稳定收入', kind: 'idea' },
    { id: 'c', x: -200, y: 0, r: 62, text: '写作', kind: 'idea' },
  ],
  edges: [{ id: 'e1', from: 'a', to: 'b', kind: 'user' }],
}

function payload(suggestions: unknown[]): string {
  return JSON.stringify({ suggestions })
}

const valid = {
  from: 'b',
  to: 'c',
  reason: '「稳定收入」和「写作」都在说明你想把表达变成可持续的东西。',
  comboName: '可持续表达',
  nextStep: '用 5 分钟写下「写作」每月能带来什么。',
}

describe('parseSuggestionResponse', () => {
  it('解析合法的 JSON，并兼容 markdown 代码块', () => {
    const raw = '```json\n' + payload([valid]) + '\n```'
    const result = parseSuggestionResponse(raw, doc, new Set())
    expect(result).toHaveLength(1)
    expect(result[0].fromId).toBe('b')
    expect(result[0].comboName).toBe('可持续表达')
  })

  it('拒绝不存在的节点、锚点和自连', () => {
    const result = parseSuggestionResponse(
      payload([
        { ...valid, from: 'missing' },
        { ...valid, from: 'anchor', to: 'c' },
        { ...valid, from: 'c', to: 'c' },
      ]),
      doc,
      new Set()
    )
    expect(result).toEqual([])
  })

  it('拒绝已有连线与已忽略组合', () => {
    const existing = parseSuggestionResponse(payload([{ ...valid, from: 'a', to: 'b' }]), doc, new Set())
    expect(existing).toEqual([])
    const muted = parseSuggestionResponse(
      payload([valid]),
      doc,
      new Set(['b|c'])
    )
    expect(muted).toEqual([])
  })

  it('三件套缺一不出，最多两条', () => {
    const result = parseSuggestionResponse(
      payload([
        { ...valid, reason: '  ' },
        { ...valid, to: 'a' },
        { ...valid, from: 'a', to: 'c' },
      ]),
      doc,
      new Set()
    )
    expect(result).toHaveLength(1)
  })

  it('非法 JSON 会抛错，便于回退到本地启发式', () => {
    expect(() => parseSuggestionResponse('我觉得它们挺像的', doc, new Set())).toThrow()
    expect(() => parseSuggestionResponse('{"foo":1}', doc, new Set())).toThrow()
  })
})
