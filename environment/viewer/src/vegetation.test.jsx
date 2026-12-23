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

  it('keeps stable namespaced IDs and enforces spacing until the candidate budget is exhausted', () => {
    const settings = { ...options, count: 40, maxCandidates: 500, minSpacing: 1.5, namespace: 'chunk-a' }
    const result = distributeVegetation(settings)
    expect(result).toEqual(distributeVegetation(settings))
    expect(new Set(result.instances.map((item) => item.id)).size).toBe(result.instances.length)
    expect(result.instances.every((item) => item.id.startsWith('chunk-a:1973:'))).toBe(true)
    for (let i = 0; i < result.instances.length; i += 1) {
      for (let j = i + 1; j < result.instances.length; j += 1) {
        expect(Math.hypot(result.instances[i].x - result.instances[j].x,
          result.instances[i].z - result.instances[j].z)).toBeGreaterThanOrEqual(1.5)
      }
    }
    expect(result.instances.length).toBeLessThan(40)
    expect(result.attempts).toBe(500)
    const prefix = distributeVegetation({ ...settings, count: 5 }).instances
    expect(result.instances.slice(0, 5)).toEqual(prefix)
    expect(distributeVegetation({ ...settings, count: 5, namespace: 'chunk-b' }).instances[0].id)
      .not.toBe(prefix[0].id)
  })

  it('respects placements supplied by an adjacent chunk', () => {
    const shared = {
      seed: 3, count: 30, maxCandidates: 3000, minSpacing: 1.2,
      sampleSurface: () => ({ height: 0, slopeRadians: 0, moisture: 0.5 }),
      maxSlopeRadians: 0.3, minMoisture: 0,
    }
    const west = distributeVegetation({ ...shared, namespace: 'west', bounds: { minX: -10, maxX: 0, minZ: 0, maxZ: 10 } })
    const east = distributeVegetation({
      ...shared, namespace: 'east', bounds: { minX: 0, maxX: 10, minZ: 0, maxZ: 10 },
      existingPoints: west.instances,
    })
    expect(west.instances).toHaveLength(30)
    expect(east.instances).toHaveLength(30)
    for (const a of west.instances) {
      for (const b of east.instances) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThanOrEqual(1.2)
    }
    expect(() => distributeVegetation({ ...options, existingPoints: [{ x: 0, z: 0 }] })).toThrow()
    expect(() => distributeVegetation({ ...options, minSpacing: 1, existingPoints: [{ x: NaN, z: 0 }] })).toThrow()
  })

  it('rejects invalid parameters and unavailable surface data', () => {
    expect(() => distributeVegetation({ ...options, count: -1 })).toThrow()
    expect(() => distributeVegetation({ ...options, isExcluded: () => false, sampleSurface: () => null }))
      .toThrow('Missing or invalid vegetation surface sample')
    expect(() => distributeVegetation({ ...options, minSpacing: -1 })).toThrow()
    expect(() => distributeVegetation({ ...options, minSpacing: Number.MIN_VALUE })).toThrow()
  })
})
