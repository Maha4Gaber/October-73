import { describe, expect, it } from 'vitest'
import { createLandformHeight } from './landforms.jsx'
import { createDiagnosticWorld } from './world.jsx'

describe('diagnostic landforms', () => {
  it('is deterministic for the same seed and varies with the seed and coordinates', () => {
    const options = { seed: 1973, amplitude: 8, frequency: 0.08 }
    const first = createLandformHeight(options)
    const repeat = createLandformHeight(options)
    const other = createLandformHeight({ ...options, seed: 1974 })
    const points = [[-32.5, 0], [0, 0], [15.25, -10.5], [63, 63]]
    const heights = points.map(([x, z]) => first(x, z))
    expect(heights).toEqual(points.map(([x, z]) => repeat(x, z)))
    expect(new Set(heights).size).toBeGreaterThan(1)
    expect(heights).not.toEqual(points.map(([x, z]) => other(x, z)))
    expect(heights.every(Number.isFinite)).toBe(true)
  })

  it('supports low-frequency elevation across kilometer-scale coordinates', () => {
    const heightAt = createLandformHeight({ seed: 1973, amplitude: 100, frequency: 0.0001 })
    const samples = [[-1024, -1024], [0, 0], [1024, 1024]].map(([x, z]) => heightAt(x, z))
    expect(samples.every((height) => Number.isFinite(height) && Math.abs(height) <= 100)).toBe(true)
    expect(new Set(samples).size).toBeGreaterThan(1)
  })

  it('rejects invalid parameters and coordinates', () => {
    expect(() => createLandformHeight({ seed: -1, amplitude: 1, frequency: 0.1 })).toThrow()
    expect(() => createLandformHeight({ seed: 1, amplitude: 1, frequency: 0 })).toThrow()
    const heightAt = createLandformHeight({ seed: 1, amplitude: 1, frequency: 0.1 })
    expect(() => heightAt(NaN, 0)).toThrow()
  })

  it('samples the diagnostic mesh generated from the landform field', () => {
    const world = createDiagnosticWorld({ kind: 'landforms', seed: 1973, size: 128, amplitude: 8, frequency: 0.08, color: '#a58b6a' })
    try {
      const heightAt = createLandformHeight({ seed: 1973, amplitude: 8, frequency: 0.08 })
      expect(world.sampleHeight(0, 0)).toBeCloseTo(heightAt(0, 0), 5)
      expect(world.sampleHeight(100, 0)).toBeNull()
      world.setAppearance(0.85, false, false)
      expect(world.mesh.material.vertexColors).toBe(true)
      const soil = world.mesh.geometry.getAttribute('color').array.slice()
      world.setAppearance(0.85, false, true)
      expect(world.mesh.geometry.getAttribute('color').array).not.toEqual(soil)
      world.setAppearance(0.85, false, false)
      expect(world.mesh.geometry.getAttribute('color').array).toEqual(soil)
      expect(world.vegetation.count).toBe(160)
      world.setVegetationVisible(false)
      expect(world.vegetation.visible).toBe(false)
    } finally {
      world.dispose()
    }
  })
})
