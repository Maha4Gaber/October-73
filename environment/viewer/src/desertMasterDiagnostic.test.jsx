import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createDesertMasterHeight } from './desertMasterDiagnostic.jsx'
import { createHeightfield } from './heightfield.jsx'
import { createSandWorld } from './sandWorld.jsx'

describe('diagnostic desert master height', () => {
  const data = { seed: 1973, amplitude: 70, frequency: 0.001 }

  it('creates deterministic, varied elevations across a 4096 m square', () => {
    const height = createDesertMasterHeight(data)
    const repeat = createDesertMasterHeight(data)
    const samples = []
    for (let z = -2048; z <= 2048; z += 512) {
      for (let x = -2048; x <= 2048; x += 512) {
        expect(height(x, z)).toBe(repeat(x, z))
        samples.push(height(x, z))
      }
    }
    expect(Math.max(...samples) - Math.min(...samples)).toBeGreaterThan(150)
    expect(() => height(NaN, 0)).toThrow()
    expect(createDesertMasterHeight({ ...data, amplitude: 0 })(500, 300)).toBe(0)
  })

  it('keeps neighboring 2048 m chunks aligned at their shared edge', () => {
    const heightAt = createDesertMasterHeight(data)
    const left = createHeightfield({ size: 2048, segments: 64, centerX: -1024, heightAt })
    const right = createHeightfield({ size: 2048, segments: 64, centerX: 1024, heightAt })
    for (let row = 0; row <= 64; row += 1) {
      expect(left.vertexHeight(64, row)).toBe(right.vertexHeight(0, row))
    }
  })

  it('joins the actual mixed-resolution preview chunks within one millimetre', () => {
    const textures = Array.from({ length: 3 }, () => new THREE.Texture())
    const world = createSandWorld({ ...data, size: 2048 }, textures, createDesertMasterHeight(data))
    try {
      const fine = world.meshes[0].geometry.getAttribute('position')
      const east = world.meshes[1].geometry.getAttribute('position')
      const south = world.meshes[2].geometry.getAttribute('position')
      for (let i = 0; i <= 128; i += 1) {
        const lower = Math.floor(i / 2)
        const upper = Math.min(lower + 1, 64)
        const fraction = (i % 2) / 2
        const eastHeight = THREE.MathUtils.lerp(east.getY(lower * 65), east.getY(upper * 65), fraction)
        const southHeight = THREE.MathUtils.lerp(south.getY(lower), south.getY(upper), fraction)
        expect(Math.abs(fine.getY(i * 129 + 128) - eastHeight)).toBeLessThanOrEqual(0.001)
        expect(Math.abs(fine.getY(128 * 129 + i) - southHeight)).toBeLessThanOrEqual(0.001)
      }
    } finally {
      world.dispose()
    }
  }, 30000)
})
