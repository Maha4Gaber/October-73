import { describe, expect, it } from 'vitest'
import { createDuneHeight } from './dunes.jsx'

describe('diagnostic dune field', () => {
  it('is deterministic and bounded across the large terrain extent', () => {
    const options = { seed: 1973, amplitude: 42, frequency: 0.0015 }
    const first = createDuneHeight(options)
    const repeat = createDuneHeight(options)
    const points = [[-1024, -1024], [-512, 0], [0, 0], [512, 512], [1024, 1024]]
    const heights = points.map(([x, z]) => first(x, z))
    expect(heights).toEqual(points.map(([x, z]) => repeat(x, z)))
    expect(new Set(heights).size).toBeGreaterThan(2)
    expect(heights.every((height) => Number.isFinite(height) && Math.abs(height) <= options.amplitude * 0.6))
      .toBe(true)
  })

  it('rejects invalid parameters and coordinates', () => {
    expect(() => createDuneHeight({ seed: -1, amplitude: 1, frequency: 0.1 })).toThrow()
    const heightAt = createDuneHeight({ seed: 1, amplitude: 1, frequency: 0.1 })
    expect(() => heightAt(NaN, 0)).toThrow()
  })
})
