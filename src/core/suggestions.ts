import type { Doc, IdeaNode } from '../types'
import { findEdge, pairKey } from './graph'
import { dice, jaccard, sharedConcepts, tokenize } from './similarity'

export interface SuggestionDraft {
  fromId: string
  toId: string
  reason: string
  comboName: string
  nextStep: string
  score: number
}

function shortLabel(node: IdeaNode): string {
  const text = node.text.replace(/\s+/g, ' ').trim()
  if (!text) return '未命名想法'
  return text.length > 12 ? `${text.slice(0, 12)}…` : text
}

function neighborSets(doc: Doc): Record<string, Set<string>> {
  const map: Record<string, Set<string>> = {}
  const anchors = new Set<string>()
  for (const node of doc.nodes) {
    map[node.id] = new Set()
    if (node.kind === 'anchor') anchors.add(node.id)
  }
  for (const edge of doc.edges) {
    if (edge.kind !== 'user') continue
    // 中心锚点和所有人相连，不能算作“共同邻居”，否则任意两个圈都会被硬凑成相关
    if (anchors.has(edge.from) || anchors.has(edge.to)) continue
    if (map[edge.from]) map[edge.from].add(edge.to)
    if (map[edge.to]) map[edge.to].add(edge.from)
  }
  return map
}

function scorePair(
  a: IdeaNode,
  b: IdeaNode,
  neighbors: Record<string, Set<string>>
): { score: number; shared: string[] } {
  const textScore = dice(tokenize(a.text), tokenize(b.text))
  const concepts = sharedConcepts(a.text, b.text)
  const graphScore = jaccard(neighbors[a.id] ?? new Set(), neighbors[b.id] ?? new Set())

  let score = textScore * 0.75 + graphScore * 0.25
  if (concepts.length > 0) score += 0.18

  return { score, shared: concepts }
}

// 本地启发式“相关性”：文本相似 + 概念标签 + 共同邻居。没有相关性时宁可不出。
export function generateSuggestions(
  doc: Doc,
  mutedPairs: ReadonlySet<string>,
  max = 2,
  threshold = 0.12
): SuggestionDraft[] {
  const nodes = doc.nodes.filter(
    (node) => node.kind === 'idea' && node.text.trim().length > 0
  )
  if (nodes.length < 2) return []

  const neighbors = neighborSets(doc)
  const drafts: SuggestionDraft[] = []

  for (let i = 0; i < nodes.length; i += 1) {
    for (let j = i + 1; j < nodes.length; j += 1) {
      const a = nodes[i]
      const b = nodes[j]
      if (mutedPairs.has(pairKey(a.id, b.id))) continue
      if (findEdge(doc, a.id, b.id)) continue

      const { score, shared } = scorePair(a, b, neighbors)
      if (score < threshold) continue

      const nameA = shortLabel(a)
      const nameB = shortLabel(b)
      const sharedIds = [...(neighbors[a.id] ?? [])].filter((id) => neighbors[b.id]?.has(id))
      const bridge = doc.nodes.find((node) => sharedIds.includes(node.id))

      let reason: string
      if (shared.length > 0) {
        reason = `「${nameA}」和「${nameB}」都指向「${shared.slice(0, 2).join('、')}」——像是同一件事的两个入口。`
      } else if (bridge) {
        reason = `「${nameA}」和「${nameB}」都连到了「${shortLabel(bridge)}」——它们可能绕着同一个主题转。`
      } else {
        reason = `「${nameA}」和「${nameB}」用了相近的说法——也许你在描述同一种感觉。`
      }

      drafts.push({
        fromId: a.id,
        toId: b.id,
        reason,
        comboName: `「${nameA} × ${nameB}」`,
        nextStep: `可忽略：用 5 分钟写一句「${nameA}」可以怎么借到「${nameB}」的力。`,
        score,
      })
    }
  }

  drafts.sort((left, right) => right.score - left.score)
  return drafts.slice(0, max)
}
