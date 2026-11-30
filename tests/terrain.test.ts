import { describe, expect, it } from 'vitest'
import { buildTerrainGeometry, decodeHeights, terrainGridSize, terrainSpacingMetres } from '../src/world/terrain'

describe('terrain heightmap', () => {
  it('decodes little-endian heights and rejects malformed data', () => {
    const buffer = new ArrayBuffer(16)
    const view = new DataView(buffer)
    ;[1, 2, 3, 4].forEach((value, index) => view.setFloat32(index * 4, value, true))
    expect([...decodeHeights(buffer, 2)]).toEqual([1, 2, 3, 4])
    expect(() => decodeHeights(new ArrayBuffer(12), 2)).toThrow()
    view.setFloat32(0, NaN, true)
    expect(() => decodeHeights(buffer, 2)).toThrow()
  })

  it('maps north to -Z and east to +X, scales height, and faces upward', () => {
    const grid = { width: 2, height: 2, spacingX: 100, spacingZ: 100 }
    const geometry = buildTerrainGeometry(new Float32Array([1, 2, 3, 4]), grid, 2)
    expect([...geometry.getAttribute('position').array]).toEqual([
      -50, 2, -50, 50, 4, -50, -50, 6, 50, 50, 8, 50,
    ])
    expect([...geometry.getIndex()!.array]).toEqual([0, 2, 1, 1, 2, 3])
    expect(geometry.getAttribute('normal').getY(0)).toBeGreaterThan(0)
    geometry.dispose()
    expect(() => buildTerrainGeometry(new Float32Array([1, 2, NaN, 4]), grid, 1)).toThrow()
  })

  it('uses the prototype sampling interval for its physical extent', () => {
    const heights = new Float32Array(terrainGridSize * terrainGridSize)
    const geometry = buildTerrainGeometry(heights, {
      width: terrainGridSize, height: terrainGridSize, spacingX: terrainSpacingMetres, spacingZ: terrainSpacingMetres,
    }, 1)
    const positions = geometry.getAttribute('position')
    expect(positions.getX(terrainGridSize - 1) - positions.getX(0)).toBeCloseTo(14655.074, 2)
    expect(positions.getZ(heights.length - 1) - positions.getZ(0)).toBeCloseTo(14655.074, 2)
    geometry.dispose()
  })

  it('handles rectangular grids and never draws triangles across NoData', () => {
    const buffer = new ArrayBuffer(24)
    const values = [-9999, 2, 3, 3, 4, 5]
    values.forEach((value, index) => new DataView(buffer).setFloat32(index * 4, value, true))
    const heights = decodeHeights(buffer, 3, 2)
    const grid = { width: 3, height: 2, spacingX: 100, spacingZ: 200, noData: -9999 }
    const geometry = buildTerrainGeometry(heights, grid, 1)
    expect([...geometry.getIndex()!.array]).toEqual([1, 3, 4, 1, 4, 2, 2, 4, 5])
    expect([...geometry.getAttribute('position').array].every(Number.isFinite)).toBe(true)
    expect(geometry.getAttribute('position').getX(2)).toBe(100)
    expect(geometry.getAttribute('position').getZ(3)).toBe(100)
    expect([...geometry.getAttribute('uv').array]).toEqual([
      0, 1, 0.5, 1, 1, 1, 0, 0, 0.5, 0, 1, 0,
    ])
    geometry.dispose()
    expect(() => buildTerrainGeometry(new Float32Array(6).fill(-9999), grid, 1)).toThrow('no valid triangles')
    expect(() => decodeHeights(buffer, 2, 2)).toThrow()
  })

  it('matches Three.js normals for irregular terrain with missing and replaced cells', () => {
    const grid = { width: 4, height: 3, spacingX: 75, spacingZ: 120, noData: -9999 }
    const heights = new Float32Array([3, 5, 2, 1, 4, -9999, 6, 8, 3, 1, 10, 4])
    const actual = buildTerrainGeometry(heights, grid, 10, new Set([2]))
    const reference = actual.clone()
    reference.computeVertexNormals()
    const a = actual.getAttribute('normal')
    const b = reference.getAttribute('normal')
    for (let i = 0; i < a.count; i++) {
      expect(a.getX(i)).toBeCloseTo(b.getX(i), 6)
      expect(a.getY(i)).toBeCloseTo(b.getY(i), 6)
      expect(a.getZ(i)).toBeCloseTo(b.getZ(i), 6)
    }
    actual.dispose()
    reference.dispose()
  })
})
