import { describe, expect, it } from 'vitest'
import type { Doc } from '../types'
import { findEdge, linkCounts, pairKey, removeNode } from './graph'

function doc(): Doc {
  return {
    version: 1,
    nodes: [
      { id: 'anchor', x: 0, y: 0, r: 118, text: 'Design Your Life', kind: 'anchor' },
      { id: 'a', x: 200, y: 0, r: 62, text: '副业', kind: 'idea' },
      { id: 'b', x: 0, y: 200, r: 62, text: '写作', kind: 'idea' },
    ],
    edges: [
      { id: 'e1', from: 'anchor', to: 'a', kind: 'user' },
      { id: 'e2', from: 'a', to: 'b', kind: 'user' },
      { id: 'ai1', from: 'anchor', to: 'b', kind: 'ai', status: 'pending' },
    ],
  }
}

describe('graph', () => {
  it('pairKey 与顺序无关', () => {
    expect(pairKey('a', 'b')).toBe(pairKey('b', 'a'))
  })

  it('链接数统计进和出，且忽略 AI 线', () => {
    const counts = linkCounts(doc())
    expect(counts.anchor).toBe(1)
    expect(counts.a).toBe(2)
    expect(counts.b).toBe(1)
  })

  it('findEdge 不区分方向', () => {
    expect(findEdge(doc(), 'b', 'a', 'user')?.id).toBe('e2')
    expect(findEdge(doc(), 'a', 'b', 'ai')).toBeUndefined()
  })

  it('删除节点会同时删除相关连线', () => {
    const next = removeNode(doc(), 'a')
    expect(next.nodes.some((node) => node.id === 'a')).toBe(false)
    expect(next.edges.some((edge) => edge.from === 'a' || edge.to === 'a')).toBe(false)
  })
})
