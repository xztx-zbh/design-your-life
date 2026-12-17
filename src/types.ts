export type NodeKind = 'anchor' | 'idea'

export interface IdeaNode {
  id: string
  x: number
  y: number
  r: number
  text: string
  kind: NodeKind
}

export type EdgeKind = 'user' | 'ai'
export type EdgeStatus = 'pending' | 'accepted'

export interface Edge {
  id: string
  from: string
  to: string
  kind: EdgeKind
  status?: EdgeStatus
  reason?: string
  comboName?: string
  nextStep?: string
  score?: number
}

export interface ChatMessage {
  id: string
  role: 'user' | 'ai'
  text: string
  createdAt: number
}

export interface Doc {
  version: 1
  nodes: IdeaNode[]
  edges: Edge[]
}

export interface Camera {
  x: number
  y: number
  z: number
}

export interface Point {
  x: number
  y: number
}
