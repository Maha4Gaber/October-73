import { describe, expect, it } from 'vitest'
import { landmarkPositions } from '../src/world/landmarks'
import type { Landmark } from '../src/world/landmarks'

describe('modern location markers', () => {
  const grid = { width: 3, height: 3, spacingX: 100, spacingZ: 100, noData: -9999 }
  const origin = { easting: 1000, northing: 2000 }
  const point: Landmark = { name: 'Example', easting: 1025, northing: 2025, source: 'example' }
  const heights = new Float32Array([0, 10, 20, 20, 30, 40, 40, 50, 60])

  it('places an in-bounds point using the current view origin and terrain height', () => {
    const positions = landmarkPositions([point], heights, grid, origin, 2)
    expect(positions).toEqual([{ landmark: point, position: [25, 255, -25] }])
    const shifted = landmarkPositions([point], heights, grid, { easting: 1050, northing: 2050 }, 1)
    expect(shifted[0].position[0]).toBe(-25)
    expect(shifted[0].position[2]).toBe(25)
  })

  it('omits points outside the grid or over missing terrain and rejects invalid input', () => {
    const missing = heights.slice()
    missing[4] = -9999
    const outside = { ...point, easting: 2000 }
    expect(landmarkPositions([point, outside], missing, grid, origin, 1)).toEqual([])
    expect(() => landmarkPositions([point], new Float32Array(1), grid, origin, 1)).toThrow('Invalid terrain')
    expect(() => landmarkPositions([{ ...point, northing: NaN }], heights, grid, origin, 1)).toThrow('Invalid landmark')
  })
})
