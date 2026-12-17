import { describe, expect, it } from 'vitest'
import { circleSegment, screenToWorld, worldToScreen, zoomAt } from './geometry'

describe('geometry', () => {
  it('屏幕坐标与世界坐标可逆', () => {
    const camera = { x: 120, y: -40, z: 1.7 }
    const world = { x: 33.5, y: -18 }
    const screen = worldToScreen(world, camera)
    const back = screenToWorld(screen, camera)
    expect(back.x).toBeCloseTo(world.x, 6)
    expect(back.y).toBeCloseTo(world.y, 6)
  })

  it('以光标为锚缩放后，光标下的世界坐标不变', () => {
    const camera = { x: 10, y: 20, z: 1 }
    const cursor = { x: 300, y: 200 }
    const before = screenToWorld(cursor, camera)
    const after = screenToWorld(cursor, zoomAt(camera, cursor, 2))
    expect(after.x).toBeCloseTo(before.x, 6)
    expect(after.y).toBeCloseTo(before.y, 6)
  })

  it('缩放会被限制在 0.3–2.5', () => {
    const camera = { x: 0, y: 0, z: 1 }
    expect(zoomAt(camera, { x: 0, y: 0 }, 99).z).toBe(2.5)
    expect(zoomAt(camera, { x: 0, y: 0 }, 0.01).z).toBe(0.3)
  })

  it('连线从圆周出发，不压到文字', () => {
    const segment = circleSegment({ x: 0, y: 0 }, 10, { x: 100, y: 0 }, 20)
    expect(segment.start).toEqual({ x: 10, y: 0 })
    expect(segment.end).toEqual({ x: 80, y: 0 })
  })
})
