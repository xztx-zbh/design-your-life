import type { Camera, ChatMessage, Doc, Edge, IdeaNode } from '../types'

export const STORAGE_KEYS = {
  doc: 'dyl.doc.v1',
  corruptDoc: 'dyl.doc.corrupt.v1',
  camera: 'dyl.camera.v1',
  muted: 'dyl.muted.v1',
  chat: 'dyl.chat.v1',
  aiSettings: 'dyl.ai.v1',
} as const

export const ANCHOR_RADIUS = 118
export const NODE_RADIUS = 62

let idCounter = 0

export function newId(prefix: string): string {
  idCounter += 1
  return `${prefix}-${Date.now().toString(36)}-${idCounter.toString(36)}`
}

export function createAnchor(): IdeaNode {
  return {
    id: 'anchor',
    x: 0,
    y: 0,
    r: ANCHOR_RADIUS,
    text: 'Design Your Life',
    kind: 'anchor',
  }
}

export function createInitialDoc(): Doc {
  return { version: 1, nodes: [createAnchor()], edges: [] }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null
}

function readString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function parseNode(value: unknown): IdeaNode | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const x = readNumber(value.x)
  const y = readNumber(value.y)
  const r = readNumber(value.r)
  const text = readString(value.text)
  const kind = value.kind === 'anchor' || value.kind === 'idea' ? value.kind : null
  if (!id || x === null || y === null || r === null || text === null || !kind) return null
  return { id, x, y, r: Math.min(200, Math.max(36, r)), text, kind }
}

function parseEdge(value: unknown, nodeIds: ReadonlySet<string>): Edge | null {
  if (!isRecord(value)) return null
  const id = readString(value.id)
  const from = readString(value.from)
  const to = readString(value.to)
  const kind = value.kind === 'user' || value.kind === 'ai' ? value.kind : null
  if (!id || !from || !to || !kind || from === to) return null
  if (!nodeIds.has(from) || !nodeIds.has(to)) return null
  const status = value.status === 'pending' || value.status === 'accepted' ? value.status : undefined
  return {
    id,
    from,
    to,
    kind,
    status,
    reason: readString(value.reason) ?? undefined,
    comboName: readString(value.comboName) ?? undefined,
    nextStep: readString(value.nextStep) ?? undefined,
    score: readNumber(value.score) ?? undefined,
  }
}

export function parseDoc(raw: string): Doc | null {
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!isRecord(parsed)) return null
    const rawNodes = Array.isArray(parsed.nodes) ? parsed.nodes : []
    const nodes: IdeaNode[] = []
    for (const item of rawNodes) {
      const node = parseNode(item)
      if (node && !nodes.some((existing) => existing.id === node.id)) nodes.push(node)
    }
    if (!nodes.some((node) => node.kind === 'anchor')) nodes.unshift(createAnchor())

    const nodeIds = new Set(nodes.map((node) => node.id))
    const rawEdges = Array.isArray(parsed.edges) ? parsed.edges : []
    const edges: Edge[] = []
    for (const item of rawEdges) {
      const edge = parseEdge(item, nodeIds)
      if (edge && !edges.some((existing) => existing.id === edge.id)) edges.push(edge)
    }
    return { version: 1, nodes, edges }
  } catch {
    return null
  }
}

export function loadDoc(): Doc | null {
  if (typeof localStorage === 'undefined') return null
  const raw = localStorage.getItem(STORAGE_KEYS.doc)
  if (!raw) return null
  const doc = parseDoc(raw)
  if (!doc) {
    try {
      localStorage.setItem(STORAGE_KEYS.corruptDoc, raw)
    } catch {
      // 连备份都写不进去时只能放弃
    }
    console.warn('[dyl] 画布数据无法解析，原始副本已保留在 dyl.doc.corrupt.v1')
    return null
  }
  return doc
}

export function saveDoc(doc: Doc): void {
  if (typeof localStorage === 'undefined') return
  try {
    localStorage.setItem(STORAGE_KEYS.doc, JSON.stringify(doc))
  } catch (error) {
    console.warn('[dyl] 本地保存失败', error)
  }
}

export function serializeDoc(doc: Doc): string {
  return JSON.stringify(doc, null, 2)
}

export function loadMutedPairs(): string[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.muted) ?? '[]')
    if (!Array.isArray(parsed)) return []
    return parsed.filter((item): item is string => typeof item === 'string')
  } catch {
    return []
  }
}

export function saveMutedPairs(pairs: readonly string[]): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.muted, JSON.stringify([...new Set(pairs)]))
}

export function loadCamera(): Camera | null {
  if (typeof localStorage === 'undefined') return null
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.camera) ?? 'null')
    if (!isRecord(parsed)) return null
    const x = readNumber(parsed.x)
    const y = readNumber(parsed.y)
    const z = readNumber(parsed.z)
    if (x === null || y === null || z === null || z <= 0) return null
    return { x, y, z }
  } catch {
    return null
  }
}

export function saveCamera(camera: Camera): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.camera, JSON.stringify(camera))
}

export function loadChat(): ChatMessage[] {
  if (typeof localStorage === 'undefined') return []
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEYS.chat) ?? '[]')
    if (!Array.isArray(parsed)) return []
    const messages: ChatMessage[] = []
    for (const item of parsed) {
      if (!isRecord(item)) continue
      const id = readString(item.id)
      const role = item.role === 'user' || item.role === 'ai' ? item.role : null
      const text = readString(item.text)
      const createdAt = readNumber(item.createdAt)
      if (id && role && text !== null && createdAt !== null) {
        messages.push({ id, role, text, createdAt })
      }
    }
    return messages
  } catch {
    return []
  }
}

export function saveChat(messages: readonly ChatMessage[]): void {
  if (typeof localStorage === 'undefined') return
  localStorage.setItem(STORAGE_KEYS.chat, JSON.stringify(messages.slice(-80)))
}
