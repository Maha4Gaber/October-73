import { describe, expect, it } from 'vitest'
import { SCENE01_FAYID_ANCHOR } from '../src/world/sceneSiteAnchors'
import type { RegionalTile } from '../src/world/regionalTiles'
import { buildScene01Terrain, scene01GroundHeightAt } from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Terrain'
import {
  buildScene01GroundGeometry,
  createScene01GroundField,
} from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundField'
import { WIND_BASE_SPEED, getWindAt } from '../src/world/wind'
import { ALTERNATIVE_FACILITIES, ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY } from '../src/world/fayid/FayidAlternativePlan'

function makeTerrain() {
  const grid = { width: 85, height: 85, spacingX: 56.78, spacingZ: 56.69 }
  const heights = new Float32Array(grid.width * grid.height)
  for (let row = 0; row < grid.height; row++) {
    for (let column = 0; column < grid.width; column++) {
      heights[row * grid.width + column] = 20 + (column - 42) * grid.spacingX * 0.01 + (row - 42) * grid.spacingZ * 0.02
    }
  }
  const tile: RegionalTile = {
    id: { row: 1, column: 1 },
    heights,
    grid,
    origin: { easting: SCENE01_FAYID_ANCHOR.easting, northing: SCENE01_FAYID_ANCHOR.northing },
  }
  return buildScene01Terrain(tile)
}

describe('SC01 natural ground field', () => {
  const terrain = makeTerrain()
  const field = createScene01GroundField(terrain)

  it('keeps the ground flat-faithful to the GIS surface under developed areas', () => {
    expect(field.developedMaskAt(30, 90)).toBe(0)
    expect(field.heightAt(30, 90)).toBeCloseTo(scene01GroundHeightAt(terrain, 30, 90), 1)
  })

  it('adds bounded natural relief away from the base and is deterministic', () => {
    const x = -640
    const z = -430
    expect(field.developedMaskAt(x, z)).toBeGreaterThan(0.9)
    const relief = field.heightAt(x, z) - scene01GroundHeightAt(terrain, x, z)
    expect(Math.abs(relief)).toBeGreaterThan(0.001)
    expect(Math.abs(relief)).toBeLessThan(3)
    expect(field.heightAt(x, z)).toBe(field.heightAt(x, z))
  })

  it('uses the selected layout to keep terrain detail away from its buildings and roads', () => {
    const alternative = createScene01GroundField(terrain, {
      facilities: ALTERNATIVE_FACILITIES,
      routes: [...ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY],
    })
    expect(alternative.developedMaskAt(440, -290)).toBe(0)
    expect(alternative.developedMaskAt(560, -150)).toBe(0)
    expect(alternative.heightAt(440, -290)).toBeCloseTo(scene01GroundHeightAt(terrain, 440, -290), 1)
    expect(field.developedMaskAt(440, -290)).toBeGreaterThan(0)
  })

  it('builds finite geometry whose vertices follow the height field', () => {
    const geometry = buildScene01GroundGeometry(field)
    const position = geometry.getAttribute('position')
    for (let i = 0; i < position.count; i += 997) {
      expect(Number.isFinite(position.getY(i))).toBe(true)
      expect(position.getY(i)).toBeCloseTo(field.heightAt(position.getX(i), position.getZ(i)), 4)
    }
    geometry.dispose()
  })
})

describe('shared wind state', () => {
  it('stays within a plausible band around the base speed with a unit direction', () => {
    for (let t = 0; t < 300; t += 7) {
      const wind = getWindAt(t)
      expect(wind.speed).toBeGreaterThanOrEqual(WIND_BASE_SPEED * 0.75)
      expect(wind.speed).toBeLessThanOrEqual(WIND_BASE_SPEED * 1.65)
      expect(Math.hypot(...wind.direction)).toBeCloseTo(1)
    }
  })
})
