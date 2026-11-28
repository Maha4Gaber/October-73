import { describe, expect, it } from 'vitest'
import { buildTerrainGeometry } from '../src/world/terrain'
import { buildRegionalDetails, buildTerrainDetail, disposeUnusedRegionalDetails } from '../src/world/terrainDetail'
import type { RegionalTile } from '../src/world/regionalTiles'

describe('terrain detail integration', () => {
  const overview = { width: 7, height: 7, spacingX: 100, spacingZ: 100, noData: -9999 }
  const detail = { width: 9, height: 9, spacingX: 25, spacingZ: 25, noData: -9999 }
  const origin = { easting: 1000, northing: 2000 }

  it('replaces coarse cells and blends fine heights to the overview at the edge', () => {
    const coarse = new Float32Array(49)
    const fine = new Float32Array(81).fill(20)
    const patch = buildTerrainDetail(coarse, overview, origin, fine, detail, origin, 2)
    const geometry = buildTerrainGeometry(coarse, overview, 2, patch.replacedCells)
    expect(patch.replacedCells.size).toBe(4)
    expect(geometry.getIndex()!.count).toBe((36 - 4) * 6)
    const positions = patch.geometry.getAttribute('position')
    const centerHeights: number[] = []
    const edgeHeights: number[] = []
    for (let i = 0; i < positions.count; i++) {
      if (positions.getX(i) === 0 && positions.getZ(i) === 0) centerHeights.push(positions.getY(i))
      if (positions.getX(i) === -100 && positions.getZ(i) === 0) edgeHeights.push(positions.getY(i))
    }
    expect(centerHeights.length).toBeGreaterThan(0)
    expect(centerHeights.every((height) => height === 20)).toBe(true)
    expect(edgeHeights.length).toBeGreaterThan(0)
    expect(edgeHeights.every((height) => height === 0)).toBe(true)
    geometry.dispose()
    patch.geometry.dispose()
  })

  it('does not replace cells touching overview NoData and rejects missing detail', () => {
    const coarse = new Float32Array(49)
    coarse[2 * 7 + 2] = -9999
    const fine = new Float32Array(81).fill(20)
    const patch = buildTerrainDetail(coarse, overview, origin, fine, detail, origin, 1)
    expect(patch.replacedCells.has(2 * 6 + 2)).toBe(false)
    expect(patch.replacedCells.size).toBe(3)
    expect(patch.geometry.getAttribute('position').count).toBe(65)
    const indices = patch.geometry.getIndex()!
    expect(indices.count).toBe(3 * 4 * 4 * 6)
    expect(Math.max(...indices.array)).toBe(64)
    patch.geometry.dispose()
    fine.fill(-9999)
    expect(() => buildTerrainDetail(new Float32Array(49), overview, origin, fine, detail, origin, 1)).toThrow('missing samples')
    const missing = buildTerrainDetail(new Float32Array(49), overview, origin, fine, detail, origin, 1, true)
    expect(missing.missingSamples).toBeGreaterThan(0)
    const positions = missing.geometry.getAttribute('position')
    for (let i = 0; i < positions.count; i++) expect(positions.getY(i)).toBe(0)
    missing.geometry.dispose()
  })

  it('places detail east and north relative to the overview origin', () => {
    const detailOrigin = { easting: origin.easting + 100, northing: origin.northing + 100 }
    const patch = buildTerrainDetail(new Float32Array(49), overview, origin, new Float32Array(81).fill(20), detail, detailOrigin, 1)
    const positions = patch.geometry.getAttribute('position')
    let heightAtCenter: number | undefined
    for (let i = 0; i < positions.count; i++) {
      if (positions.getX(i) === 100 && positions.getZ(i) === -100) heightAtCenter = positions.getY(i)
    }
    expect(heightAtCenter).toBe(10)
    patch.geometry.dispose()
  })

  it('reuses unchanged regional patches and disposes only those no longer used', () => {
    const coarse = new Float32Array(49)
    const first: RegionalTile = { id: { row: 0, column: 0 }, heights: new Float32Array(81).fill(20), grid: detail, origin }
    const second: RegionalTile = { id: { row: 0, column: 1 }, heights: new Float32Array(81).fill(10), grid: detail, origin }
    const third: RegionalTile = { id: { row: 0, column: 2 }, heights: new Float32Array(81).fill(5), grid: detail, origin }
    const initial = buildRegionalDetails([first, second], coarse, overview, origin, 1, null)
    const removed = initial.patches[0].geometry
    const kept = initial.patches[1].geometry
    let removedDisposals = 0
    let keptDisposals = 0
    removed.addEventListener('dispose', () => removedDisposals++)
    kept.addEventListener('dispose', () => keptDisposals++)

    const moved = buildRegionalDetails([second, third], coarse, overview, origin, 1, initial)
    expect(moved.patches[0].geometry).toBe(kept)
    disposeUnusedRegionalDetails(initial, moved)
    expect(removedDisposals).toBe(1)
    expect(keptDisposals).toBe(0)

    const invalid = { ...third, heights: new Float32Array(1) }
    const failed = buildRegionalDetails([second, invalid], coarse, overview, origin, 1, moved)
    expect(failed.error).toContain('Invalid terrain detail grid')
    expect(failed.patches).toHaveLength(0)
    expect(keptDisposals).toBe(0)

    const changed = buildRegionalDetails([second, third], coarse, overview, origin, 2, moved)
    expect(changed.patches[0].geometry).not.toBe(kept)
    disposeUnusedRegionalDetails(moved, changed)
    expect(keptDisposals).toBe(1)
    disposeUnusedRegionalDetails(changed, null)
  })
})
