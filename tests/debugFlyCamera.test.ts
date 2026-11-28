import { describe, expect, it } from 'vitest'
import { Vector3 } from 'three'
import { keepOrbitTargetInBounds, moveDebugCamera } from '../src/world/DebugFlyCamera'

describe('debug fly camera', () => {
  const bounds = { width: 200, depth: 400, maxHeight: 600 }

  it('moves relative to heading and normalizes diagonal horizontal movement', () => {
    const position = new Vector3(0, 100, 0)
    moveDebugCamera(position, Math.PI / 2, { forward: 1, strafe: 0, vertical: 0 }, 10, bounds)
    expect(position.x).toBeCloseTo(-10)
    expect(position.z).toBeCloseTo(0)
    position.set(0, 100, 0)
    moveDebugCamera(position, 0, { forward: 1, strafe: 1, vertical: 0 }, 10, bounds)
    expect(Math.hypot(position.x, position.z)).toBeCloseTo(10)
    expect(position.x).toBeGreaterThan(0)
    expect(position.z).toBeLessThan(0)
  })

  it('clamps movement to the view bounds and altitude limits', () => {
    const position = new Vector3(99, 599, -199)
    moveDebugCamera(position, 0, { forward: 1, strafe: 1, vertical: 1 }, 100, bounds)
    expect(position.toArray()).toEqual([100, 600, -200])
    moveDebugCamera(position, 0, { forward: 0, strafe: 0, vertical: -1 }, 1000, bounds)
    expect(position.y).toBe(-100)
  })

  it('limits orbit panning while preserving the camera offset', () => {
    const target = new Vector3(150, 700, -250)
    const position = new Vector3(170, 730, -210)
    keepOrbitTargetInBounds(target, position, bounds)
    expect(target.toArray()).toEqual([100, 600, -200])
    expect(position.clone().sub(target).toArray()).toEqual([20, 30, 40])
    keepOrbitTargetInBounds(target, position, bounds)
    expect(position.toArray()).toEqual([120, 630, -160])
  })
})
