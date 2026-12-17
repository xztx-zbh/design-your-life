import type { Point } from '../types'

export function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state += 0x6d2b79f5
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function fmt(value: number): string {
  return (Math.round(value * 100) / 100).toString()
}

function midpoint(a: Point, b: Point): Point {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
}

// 用抖动后的采样点 + 二次曲线平滑，得到“手画圆”的质感（确定性，同一 seed 永远同一笔）
export function sketchCirclePath(cx: number, cy: number, r: number, seed: number, wobble = 2.4): string {
  const random = mulberry32(seed)
  const count = 16
  const points: Point[] = []
  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * Math.PI * 2
    const radius = r + (random() * 2 - 1) * wobble
    points.push({ x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius })
  }

  const start = midpoint(points[count - 1], points[0])
  let d = `M ${fmt(start.x)} ${fmt(start.y)}`
  for (let i = 0; i < count; i += 1) {
    const current = points[i]
    const next = points[(i + 1) % count]
    const end = midpoint(current, next)
    d += ` Q ${fmt(current.x)} ${fmt(current.y)} ${fmt(end.x)} ${fmt(end.y)}`
  }
  return `${d} Z`
}

export function sketchLinePath(a: Point, b: Point, seed: number, wobble = 2.2): string {
  const random = mulberry32(seed)
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = Math.hypot(dx, dy)
  const nx = length === 0 ? 0 : -dy / length
  const ny = length === 0 ? 0 : dx / length
  const offset = (random() * 2 - 1) * wobble
  const control = {
    x: (a.x + b.x) / 2 + nx * offset,
    y: (a.y + b.y) / 2 + ny * offset,
  }
  return `M ${fmt(a.x)} ${fmt(a.y)} Q ${fmt(control.x)} ${fmt(control.y)} ${fmt(b.x)} ${fmt(b.y)}`
}
