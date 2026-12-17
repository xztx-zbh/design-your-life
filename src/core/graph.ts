import type { Doc, Edge, IdeaNode } from '../types'

export function nodeById(doc: Doc, id: string): IdeaNode | undefined {
  return doc.nodes.find((node) => node.id === id)
}

export function pairKey(a: string, b: string): string {
  return [a, b].sort().join('|')
}

export function findEdge(doc: Doc, from: string, to: string, kind?: Edge['kind']): Edge | undefined {
  const key = pairKey(from, to)
  return doc.edges.find(
    (edge) => pairKey(edge.from, edge.to) === key && (kind ? edge.kind === kind : true)
  )
}

// 链接数只统计用户线（含自动从中心拉出的线），AI 建议线不计数
export function linkCounts(doc: Doc): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const node of doc.nodes) counts[node.id] = 0
  for (const edge of doc.edges) {
    if (edge.kind !== 'user') continue
    if (edge.from in counts) counts[edge.from] += 1
    if (edge.to in counts) counts[edge.to] += 1
  }
  return counts
}

export function removeNode(doc: Doc, id: string): Doc {
  return {
    ...doc,
    nodes: doc.nodes.filter((node) => node.id !== id),
    edges: doc.edges.filter((edge) => edge.from !== id && edge.to !== id),
  }
}

export function updateNode(doc: Doc, id: string, patch: Partial<IdeaNode>): Doc {
  return {
    ...doc,
    nodes: doc.nodes.map((node) => (node.id === id ? { ...node, ...patch } : node)),
  }
}

export function updateEdge(doc: Doc, id: string, patch: Partial<Edge>): Doc {
  return {
    ...doc,
    edges: doc.edges.map((edge) => (edge.id === id ? { ...edge, ...patch } : edge)),
  }
}
