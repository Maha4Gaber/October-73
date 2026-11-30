import { BufferGeometry, Float32BufferAttribute } from 'three'
import { describe, expect, it } from 'vitest'
import { applyTerrainPalette, buildTerrainVertexColors } from '../src/world/terrainPalette'

function makeGeometry(positions: number[], normals: number[]) {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  return geometry
}

describe('terrain material palette', () => {
  it('is deterministic and anchored to absolute map coordinates', () => {
    const first = makeGeometry([0, 0, 0, 100, 0, -100], [0, 1, 0, 0, 1, 0])
    const second = makeGeometry([200, 0, 0, 300, 0, 100], [0, 1, 0, 0, 1, 0])
    const a = buildTerrainVertexColors(first, { easting: 400000, northing: 3300000 }, 1)
    const b = buildTerrainVertexColors(second, { easting: 399900, northing: 3300100 }, 1)
    expect([...a.slice(3, 6)]).toEqual([...b.slice(0, 3)])
    expect([...a]).toEqual([...buildTerrainVertexColors(first, { easting: 400000, northing: 3300000 }, 1)])
    first.dispose()
    second.dispose()
  })

  it('adds finite earth-tone vertex colors and rejects invalid geometry inputs', () => {
    const geometry = makeGeometry([0, 0, 0, 10, 4, 0, 0, 0, 10], [0, 1, 0, 0, 1, 0, 0, 1, 0])
    applyTerrainPalette(geometry, { easting: 400000, northing: 3300000 }, 10)
    const colors = geometry.getAttribute('color')
    expect(colors.count).toBe(3)
    expect([...colors.array].every((value) => Number.isFinite(value) && value >= 0 && value <= 1)).toBe(true)
    expect(() => buildTerrainVertexColors(geometry, { easting: NaN, northing: 0 }, 1)).toThrow('Invalid terrain palette inputs')
    geometry.dispose()
  })
})
