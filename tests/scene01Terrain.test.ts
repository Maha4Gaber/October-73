import { describe, expect, it } from 'vitest'
import { SCENE01_FAYID_ANCHOR } from '../src/world/sceneSiteAnchors'
import type { RegionalTile } from '../src/world/regionalTiles'
import { buildScene01Terrain, scene01GroundHeightAt } from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Terrain'

describe('SC01 Fayid terrain patch', () => {
  function makePlaneTile(): RegionalTile {
    const grid = { width: 85, height: 85, spacingX: 56.78, spacingZ: 56.69 }
    const heights = new Float32Array(grid.width * grid.height)
    for (let row = 0; row < grid.height; row++) {
      for (let column = 0; column < grid.width; column++) {
        const east = (column - 42) * grid.spacingX
        const south = (row - 42) * grid.spacingZ
        heights[row * grid.width + column] = 20 + east * 0.01 + south * 0.02
      }
    }
    return {
      id: { row: 1, column: 1 },
      heights,
      grid,
      origin: {
        easting: SCENE01_FAYID_ANCHOR.easting,
        northing: SCENE01_FAYID_ANCHOR.northing,
      },
    }
  }

  it('builds a local surface relative to the Fayid anchor and samples ground height', () => {
    const terrain = buildScene01Terrain(makePlaneTile())
    expect(terrain.grid).toEqual({ width: 79, height: 79, spacingX: 56.78, spacingZ: 56.69, noData: -9999 })
    expect(terrain.anchorElevation).toBeCloseTo(20)
    expect(scene01GroundHeightAt(terrain, 0, 0)).toBeCloseTo(0)
    expect(scene01GroundHeightAt(terrain, 10, 18)).toBeCloseTo(0.46)
    expect(() => scene01GroundHeightAt(terrain, 2220, 0)).toThrow('unavailable')
  })

  it('rejects a scene footprint that overlaps missing terrain samples', () => {
    const tile = makePlaneTile()
    tile.heights.fill(-9999)
    tile.grid.noData = -9999
    expect(() => buildScene01Terrain(tile)).toThrow('no valid terrain sample')
  })

  it('does not substitute a flat height when a GIS ground sample is NoData', () => {
    const terrain = buildScene01Terrain(makePlaneTile())
    const noData = terrain.grid.noData
    if (noData === undefined) throw new Error('Expected the scene terrain NoData value.')
    terrain.heights[39 * terrain.grid.width + 39] = noData
    expect(() => scene01GroundHeightAt(terrain, 0, 0)).toThrow('terrain is unavailable')
  })
})
