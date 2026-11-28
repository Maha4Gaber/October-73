import { describe, expect, it } from 'vitest'
import { buildWaterGuidePositions, parseWaterGuides } from '../src/world/waterGuides'

describe('modern water guides', () => {
  const grid = { width: 2, height: 2, spacingX: 100, spacingZ: 100, noData: -9999 }
  const origin = { easting: 1000, northing: 2000 }

  it('rejects malformed or non-finite reference coordinates', () => {
    expect(() => parseWaterGuides({ crs: 'EPSG:4326', features: [] })).toThrow()
    expect(() => parseWaterGuides({ crs: 'EPSG:32636', features: [{ kind: 'canal', lines: [[[0, NaN], [1, 2]]] }] })).toThrow()
  })

  it('clips and drapes projected guides on the correctly oriented terrain', () => {
    const guides = parseWaterGuides({
      crs: 'EPSG:32636',
      features: [
        { kind: 'canal', lines: [[[900, 2000], [1100, 2000]]] },
        { kind: 'bank', lines: [[[1000, 2050], [1000, 1950]]] },
      ],
    })
    const { water, banks } = buildWaterGuidePositions(guides, new Float32Array([0, 10, 20, 30]), grid, origin, 2)
    expect([...water]).toEqual([-50, 30, 0, 0, 40, 0, 0, 40, 0, 50, 50, 0])
    expect([...banks]).toEqual([0, 20, -50, 0, 40, 0, 0, 40, 0, 0, 60, 50])
    const missing = buildWaterGuidePositions(guides, new Float32Array(4).fill(-9999), grid, origin, 1)
    expect(missing.water.length).toBe(0)
    expect(missing.banks.length).toBe(0)
  })
})
