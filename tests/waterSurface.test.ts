import { describe, expect, it } from 'vitest'
import { buildWaterSurfaceGeometry, createWaterSurfaceMaterial, parseWaterSurface, waterTextureOffset } from '../src/world/waterSurface'

describe('water surfaces', () => {
  it('fills only polygon interiors and keeps island holes empty', () => {
    const surface = parseWaterSurface({
      crs: 'EPSG:32636',
      polygons: [[
        [[100, 200], [110, 200], [110, 210], [100, 210], [100, 200]],
        [[103, 203], [103, 207], [107, 207], [107, 203], [103, 203]],
      ]],
      shoreBlend: [[[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]]],
    })
    const geometry = buildWaterSurfaceGeometry(surface, { easting: 100, northing: 200 })
    const positions = geometry.getAttribute('position')
    const indices = geometry.getIndex()
    if (!indices) throw new Error('Expected indexed water geometry.')
    function contains(x: number, z: number) {
      for (let i = 0; i < indices!.count; i += 3) {
        const a = indices!.getX(i)
        const b = indices!.getX(i + 1)
        const c = indices!.getX(i + 2)
        const cross = (first: number, second: number) =>
          (positions.getX(second) - positions.getX(first)) * (z - positions.getZ(first)) -
          (positions.getZ(second) - positions.getZ(first)) * (x - positions.getX(first))
        const values = [cross(a, b), cross(b, c), cross(c, a)]
        if (values.every((value) => value >= 0) || values.every((value) => value <= 0)) return true
      }
      return false
    }
    expect(contains(1, -1)).toBe(true)
    expect(contains(5, -5)).toBe(false)
    expect(contains(12, -5)).toBe(false)
    geometry.dispose()
  })

  it('rejects malformed or unclosed polygon coordinates', () => {
    expect(() => parseWaterSurface({ crs: 'EPSG:4326', polygons: [] })).toThrow()
    expect(() => parseWaterSurface({
      crs: 'EPSG:32636',
      polygons: [[[[0, 0], [1, 0], [1, 1], [0, 1]]]],
    })).toThrow('not closed')
    expect(() => parseWaterSurface({
      crs: 'EPSG:32636',
      polygons: [[[[0, 0], [1, 0], [1, NaN], [0, 0]]]],
    })).toThrow('coordinate')
  })

  it('preserves shoreline weights through triangulation and rejects invalid weights', () => {
    const data = {
      crs: 'EPSG:32636',
      polygons: [[[[100, 200], [110, 200], [110, 210], [100, 210], [100, 200]]]],
      shoreBlend: [[[0, 0.5, 1, 0.5, 0]]],
    }
    const geometry = buildWaterSurfaceGeometry(parseWaterSurface(data), { easting: 100, northing: 200 })
    const positions = geometry.getAttribute('position')
    const weights = geometry.getAttribute('waterShoreBlend')
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i)
      const z = positions.getZ(i)
      expect(weights.getX(i)).toBeCloseTo((x - z) / 20)
    }
    geometry.dispose()
    expect(() => parseWaterSurface({ ...data, shoreBlend: [[[0, 0.5, 2, 0.5, 0]]] })).toThrow('shoreline blend')
    expect(() => parseWaterSurface({ ...data, shoreBlend: [[[0, 0.5, 1, 0.5, 1]]] })).toThrow('shoreline blend')
  })

  it('creates a coverage texture from valid and missing terrain samples', () => {
    const grid = { width: 3, height: 2, spacingX: 2, spacingZ: 3, noData: -9999 }
    const origin = { easting: 100, northing: 200 }
    const { material, texture } = createWaterSurfaceMaterial(new Float32Array([0, -9999, 4, 1, 2, -9999]), grid, origin, true)
    expect(texture.image.data).toEqual(new Uint8Array([255, 0, 255, 255, 255, 0]))
    expect(texture.unpackAlignment).toBe(1)
    material.dispose()
    texture.dispose()
    expect(() => createWaterSurfaceMaterial(new Float32Array([0, 1]), grid, origin, true)).toThrow('coverage grid')
  })

  it('aligns the texture at the same UTM position in both views', () => {
    const position = { easting: 445000, northing: 3355000 }
    const origins = [
      { easting: 538896.9406597861, northing: 3248358.444804168 },
      { easting: 441147.5289641392, northing: 3358776.3104948606 },
    ]
    const modulo = (value: number) => ((value % 8192) + 8192) % 8192
    const coordinates = origins.map((origin) => {
      const offset = waterTextureOffset(origin)
      return [
        modulo(position.easting - origin.easting + offset.x),
        modulo(origin.northing - position.northing + offset.y),
      ]
    })
    expect(coordinates[0][0]).toBeCloseTo(coordinates[1][0], 6)
    expect(coordinates[0][1]).toBeCloseTo(coordinates[1][1], 6)
  })
})
