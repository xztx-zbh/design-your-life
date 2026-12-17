import { describe, expect, it } from 'vitest'
import type { Doc } from '../types'
import { parseDoc, serializeDoc } from './storage'

const valid: Doc = {
  version: 1,
  nodes: [
    { id: 'anchor', x: 0, y: 0, r: 118, text: 'Design Your Life', kind: 'anchor' },
    { id: 'a', x: 200, y: 0, r: 62, text: '副业', kind: 'idea' },
  ],
  edges: [
    { id: 'e1', from: 'anchor', to: 'a', kind: 'user' },
    { id: 'e2', from: 'a', to: 'missing', kind: 'user' },
  ],
}

describe('storage', () => {
  it('导出的 JSON 能完整读回', () => {
    const parsed = parseDoc(serializeDoc(valid))
    expect(parsed?.nodes).toHaveLength(2)
    expect(parsed?.edges).toHaveLength(1)
  })

  it('缺失锚点时会自动补上', () => {
    const raw = JSON.stringify({
      version: 1,
      nodes: [{ id: 'a', x: 1, y: 2, r: 62, text: '想法', kind: 'idea' }],
      edges: [],
    })
    const parsed = parseDoc(raw)
    expect(parsed?.nodes.some((node) => node.kind === 'anchor')).toBe(true)
  })

  it('丢弃连到不存在节点的线', () => {
    const parsed = parseDoc(serializeDoc(valid))
    expect(parsed?.edges.map((edge) => edge.id)).toEqual(['e1'])
  })

  it('非法 JSON 返回 null', () => {
    expect(parseDoc('{oops')).toBeNull()
    expect(parseDoc('null')).toBeNull()
    expect(parseDoc('[]')).toBeNull()
  })

  it('非法节点被过滤', () => {
    const raw = JSON.stringify({
      nodes: [{ id: 'x', x: 'bad', y: 0, r: 62, text: 'a', kind: 'idea' }],
      edges: [],
    })
    const parsed = parseDoc(raw)
    expect(parsed?.nodes).toHaveLength(1)
    expect(parsed?.nodes[0].kind).toBe('anchor')
  })
})
