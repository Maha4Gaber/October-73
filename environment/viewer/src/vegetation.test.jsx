import { describe, expect, it } from 'vitest'
import { distributeVegetation } from './vegetation.jsx'

describe('vegetation placement', () => {
  const options = {
    seed: 1973,
    count: 40,
    maxCandidates: 500,
    bounds: { minX: -10, maxX: 10, minZ: -10, maxZ: 10 },
    sampleSurface: (x, z) => ({ height: x + z, slopeRadians: x < 0 ? 1 : 0.1, moisture: z > 0 ? 0.8 : 0.1 }),
    isExcluded: (x) => x > 8,
    maxSlopeRadians: 0.3,
    minMoisture: 0.5,
  }

  it('is repeatable and respects slope, moisture, bounds and exclusion', () => {
    const result = distributeVegetation(options)
    expect(result).toEqual(distributeVegetation(options))
    expect(result.instances).toHaveLength(40)
    expect(result.rejected).toBeGreaterThan(0)
    expect(result.instances.every(({ x, y, z }) => x >= 0 && x <= 8 && z > 0 && z < 10 && y === x + z)).toBe(true)
    expect(distributeVegetation({ ...options, seed: 1974 }).instances).not.toEqual(result.instances)
  })

  it('reports an exhausted candidate budget without inventing placements', () => {
    const result = distributeVegetation({ ...options, isExcluded: () => true })
    expect(result).toEqual({ instances: [], attempts: 500, rejected: 500 })
  })

  it('rejects invalid parameters and unavailable surface data', () => {
    expect(() => distributeVegetation({ ...options, count: -1 })).toThrow()
    expect(() => distributeVegetation({ ...options, isExcluded: () => false, sampleSurface: () => null }))
      .toThrow('Missing or invalid vegetation surface sample')
  })
})
