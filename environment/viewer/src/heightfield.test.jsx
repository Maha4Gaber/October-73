import { describe, expect, it } from 'vitest'
import { createHeightfield } from './heightfield.jsx'
import { createDiagnosticWorld } from './world.jsx'

describe('heightfield', () => {
  it('samples the same triangle surfaces and slopes as the generated mesh', () => {
    const field = createHeightfield({ size: 2, segments: 1, heightAt: (x, z) => x === 1 && z === 1 ? 2 : 0 })
    expect(field.sample(-0.5, -0.5)).toEqual({ height: 0, slopeRadians: 0 })
    expect(field.sample(0.5, 0.5).height).toBeCloseTo(1)
    expect(field.sample(0.5, 0.5).slopeRadians).toBeCloseTo(Math.atan(Math.SQRT2))
    expect(field.sample(1, 1).height).toBe(2)
    expect(field.sample(1.001, 0)).toBeNull()
  })

  it('keeps independently generated neighboring edges aligned', () => {
    const heightAt = (x, z) => Math.sin(x * 0.1) + Math.cos(z * 0.2)
    const left = createHeightfield({ size: 10, segments: 10, centerX: -5, heightAt })
    const right = createHeightfield({ size: 10, segments: 10, centerX: 5, heightAt })
    for (let row = 0; row <= 10; row += 1) {
      expect(Math.abs(left.vertexHeight(10, row) - right.vertexHeight(0, row))).toBeLessThanOrEqual(0.001)
      expect(left.sample(0, row - 5).height).toBe(right.sample(0, row - 5).height)
    }
  })

  it('rejects invalid parameters, samples and generated values', () => {
    expect(() => createHeightfield({ size: 0, segments: 1, heightAt: () => 0 })).toThrow()
    expect(() => createHeightfield({ size: 2, segments: 2, heightAt: () => NaN })).toThrow()
    expect(() => createHeightfield({ size: Number.MIN_VALUE, segments: 2, heightAt: () => 0 })).toThrow()
    expect(() => createHeightfield({ size: Number.MAX_VALUE, segments: 1, centerX: Number.MAX_VALUE, heightAt: () => 0 })).toThrow()
    expect(() => createHeightfield({ size: 2, segments: 1, centerX: Number.MAX_VALUE, heightAt: () => 0 })).toThrow()
    const field = createHeightfield({ size: 2, segments: 1, heightAt: () => 0 })
    expect(() => field.sample(NaN, 0)).toThrow()
    expect(() => field.vertexHeight(2, 0)).toThrow()
  })

  it('matches the diagnostic mesh raycast at representative positions', () => {
    const data = { size: 64, amplitude: 3, frequency: 0.13, color: '#a58b6a' }
    const field = createHeightfield({
      size: data.size,
      segments: 64,
      heightAt: (x, z) => data.amplitude * (
        0.6 * Math.sin(x * data.frequency) * Math.cos(z * data.frequency * 0.7)
        + 0.4 * Math.sin((x + z) * data.frequency * 0.54)
      ),
    })
    const world = createDiagnosticWorld(data)
    try {
      for (const [x, z] of [[-30.7, -23.8], [-7.3, 5.2], [0.6, 0.8], [31.3, -29.9]]) {
        expect(field.sample(x, z).height).toBeCloseTo(world.sampleHeight(x, z), 5)
      }
    } finally {
      world.dispose()
    }
  })
})
