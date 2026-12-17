import type { Camera, Point } from '../types'

export const MIN_ZOOM = 0.3
export const MAX_ZOOM = 2.5

export function clampZoom(zoom: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
}

export function screenToWorld(point: Point, camera: Camera): Point {
  return {
    x: (point.x - camera.x) / camera.z,
    y: (point.y - camera.y) / camera.z,
  }
}

export function worldToScreen(point: Point, camera: Camera): Point {
  return {
    x: point.x * camera.z + camera.x,
    y: point.y * camera.z + camera.y,
  }
}

// 以屏幕上某个点为锚缩放：缩放前后该点对应的世界坐标不变
export function zoomAt(camera: Camera, screenPoint: Point, nextZoom: number): Camera {
  const z = clampZoom(nextZoom)
  const world = screenToWorld(screenPoint, camera)
  return {
    x: screenPoint.x - world.x * z,
    y: screenPoint.y - world.y * z,
    z,
  }
}

export function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y)
}

export interface Segment {
  start: Point
  end: Point
}

// 求两个圆的连线在圆周上的交点，让线不压到文字
export function circleSegment(
  from: Point,
  fromRadius: number,
  to: Point,
  toRadius: number
): Segment {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const length = Math.hypot(dx, dy)
  if (length === 0) return { start: from, end: to }
  const ux = dx / length
  const uy = dy / length
  return {
    start: { x: from.x + ux * fromRadius, y: from.y + uy * fromRadius },
    end: { x: to.x - ux * toRadius, y: to.y - uy * toRadius },
  }
}
