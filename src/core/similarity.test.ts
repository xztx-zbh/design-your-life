import { describe, expect, it } from 'vitest'
import { dice, jaccard, sharedConcepts, tokenize } from './similarity'

describe('similarity', () => {
  it('相同文本相似度为 1', () => {
    const text = '我想做点副业'
    expect(dice(tokenize(text), tokenize(text))).toBe(1)
  })

  it('完全无关的文本相似度为 0', () => {
    expect(dice(tokenize('写作'), tokenize('睡眠'))).toBe(0)
  })

  it('同概念不同说法能被识别', () => {
    expect(sharedConcepts('副业', '稳定收入')).toContain('收入')
    expect(sharedConcepts('写作', '画画')).toContain('创作')
  })

  it('概念标签会进入词集合', () => {
    expect(tokenize('副业').has('#收入')).toBe(true)
  })

  it('jaccard 处理空集合', () => {
    expect(jaccard(new Set(), new Set())).toBe(0)
    expect(jaccard(new Set(['a']), new Set(['a']))).toBe(1)
  })
})
