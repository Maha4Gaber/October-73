import { describe, expect, it } from 'vitest'
import { buildScrubInstances } from '../src/world/vegetation'
import type { WaterSurface } from '../src/world/waterSurface'

const grid = { width: 21, height: 21, spacingX: 100, spacingZ: 100, noData: -9999 }
const origin = { easting: 400000, northing: 3300000 }
const heights = new Float32Array(grid.width * grid.height).fill(10)

function water(polygons: WaterSurface['polygons']): WaterSurface {
  return { crs: 'EPSG:32636', polygons }
}

describe('illustrative scrub placement', () => {
  it('is deterministic and scales monotonically with the density control', () => {
    const densityGrid = { width: 301, height: 301, spacingX: 100, spacingZ: 100, noData: -9999 }
    const densityHeights = new Float32Array(densityGrid.width * densityGrid.height).fill(10)
    const emptyWater = water([[
      [[370000, 3260000], [370100, 3260000], [370100, 3260100], [370000, 3260100], [370000, 3260000]],
    ]])
    const sparse = buildScrubInstances(densityHeights, densityGrid, origin, 1, emptyWater, 50)
    const dense = buildScrubInstances(densityHeights, densityGrid, origin, 1, emptyWater, 100)
    expect(sparse.length).toBeGreaterThan(0)
    expect(sparse.length).toBeLessThanOrEqual(dense.length)
    expect(sparse.length).toBe(1250)
    expect(dense.length).toBe(2500)
    expect(sparse).toEqual(buildScrubInstances(densityHeights, densityGrid, origin, 1, emptyWater, 50))
    expect(sparse).toEqual(dense.slice(0, sparse.length))
    expect(buildScrubInstances(densityHeights, densityGrid, origin, 1, emptyWater, 0)).toEqual([])
  })

  it('excludes mapped water while allowing a hole in the water polygon', () => {
    const mappedWater = water([[
      [[398900, 3298900], [401100, 3298900], [401100, 3301100], [398900, 3301100], [398900, 3298900]],
      [[399600, 3299600], [399600, 3300400], [400400, 3300400], [400400, 3299600], [399600, 3299600]],
    ]])
    const instances = buildScrubInstances(heights, grid, origin, 1, mappedWater, 100)
    expect(instances.length).toBeGreaterThan(0)
    for (const { position: [x, , z] } of instances) {
      const easting = origin.easting + x
      const northing = origin.northing - z
      expect(easting).toBeGreaterThanOrEqual(399600)
      expect(easting).toBeLessThanOrEqual(400400)
      expect(northing).toBeGreaterThanOrEqual(3299600)
      expect(northing).toBeLessThanOrEqual(3300400)
    }
  })

  it('skips missing terrain and rejects an invalid density', () => {
    const noWater = water([[
      [[399000, 3299000], [399100, 3299000], [399100, 3299100], [399000, 3299100], [399000, 3299000]],
    ]])
    expect(buildScrubInstances(new Float32Array(heights.length).fill(-9999), grid, origin, 1, noWater, 100)).toEqual([])
    expect(() => buildScrubInstances(heights, grid, origin, 1, noWater, 101)).toThrow('Invalid scrub placement inputs')
  })
})
