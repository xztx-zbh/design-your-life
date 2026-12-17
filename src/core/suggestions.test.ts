import { describe, expect, it } from 'vitest'
import type { Doc, IdeaNode } from '../types'
import { generateSuggestions } from './suggestions'

function idea(id: string, text: string, x: number, y: number): IdeaNode {
  return { id, x, y, r: 62, text, kind: 'idea' }
}

function makeDoc(nodes: IdeaNode[], edges: Doc['edges'] = []): Doc {
  return {
    version: 1,
    nodes: [
      { id: 'anchor', x: 0, y: 0, r: 118, text: 'Design Your Life', kind: 'anchor' },
      ...nodes,
    ],
    edges,
  }
}

describe('generateSuggestions', () => {
  it('会把同属“收入”的副业与稳定收入连起来', () => {
    const doc = makeDoc([idea('a', '副业', 200, 0), idea('b', '稳定收入', 0, 200)])
    const drafts = generateSuggestions(doc, new Set())
    expect(drafts).toHaveLength(1)
    expect([drafts[0].fromId, drafts[0].toId].sort()).toEqual(['a', 'b'])
    expect(drafts[0].reason).toContain('收入')
    expect(drafts[0].comboName).toContain('×')
    expect(drafts[0].nextStep).toContain('可忽略')
  })

  it('没有相关性时宁可不出', () => {
    const doc = makeDoc([idea('a', '写作', 200, 0), idea('b', '睡眠', 0, 200)])
    expect(generateSuggestions(doc, new Set())).toEqual([])
  })

  it('已有连线的组合不再建议', () => {
    const doc = makeDoc(
      [idea('a', '副业', 200, 0), idea('b', '稳定收入', 0, 200)],
      [{ id: 'e1', from: 'a', to: 'b', kind: 'user' }]
    )
    expect(generateSuggestions(doc, new Set())).toEqual([])
  })

  it('不再提示的组合被过滤', () => {
    const doc = makeDoc([idea('a', '副业', 200, 0), idea('b', '稳定收入', 0, 200)])
    expect(generateSuggestions(doc, new Set(['a|b']))).toEqual([])
  })

  it('共同连到中心锚点不算相关性', () => {
    const doc = makeDoc(
      [idea('a', '写作', 200, 0), idea('b', '睡眠', 0, 200)],
      [
        { id: 'e1', from: 'anchor', to: 'a', kind: 'user' },
        { id: 'e2', from: 'anchor', to: 'b', kind: 'user' },
      ]
    )
    expect(generateSuggestions(doc, new Set())).toEqual([])
  })

  it('每轮最多两条', () => {
    const doc = makeDoc([
      idea('a', '副业收入', 200, 0),
      idea('b', '稳定收入', 0, 200),
      idea('c', '赚钱副业', -200, 0),
      idea('d', '写作创作', 0, -200),
      idea('e', '画画创作', 0, 400),
    ])
    expect(generateSuggestions(doc, new Set(), 2)).toHaveLength(2)
  })

  it('忽略空文本节点', () => {
    const doc = makeDoc([idea('a', '', 200, 0), idea('b', '', 0, 200)])
    expect(generateSuggestions(doc, new Set())).toEqual([])
  })
})
