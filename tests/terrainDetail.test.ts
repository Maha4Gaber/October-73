import { describe, expect, it } from 'vitest'
import type { BufferGeometry } from 'three'
import { buildTerrainGeometry } from '../src/world/terrain'
import { buildRegionalDetails, buildTerrainDetail, disposeUnusedRegionalDetails } from '../src/world/terrainDetail'
import type { RegionalTile } from '../src/world/regionalTiles'

describe('terrain detail integration', () => {
  const overview = { width: 7, height: 7, spacingX: 100, spacingZ: 100, noData: -9999 }
  const detail = { width: 9, height: 9, spacingX: 25, spacingZ: 25, noData: -9999 }
  const origin = { easting: 1000, northing: 2000 }

  function expectThreeNormals(geometry: BufferGeometry) {
    const reference = geometry.clone()
    reference.computeVertexNormals()
    expect(Array.from(geometry.getAttribute('normal').array))
      .toEqual(Array.from(reference.getAttribute('normal').array))
    reference.dispose()
  }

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

  it.each([
    { side: 'north', missing: [3, 4], neighbor: [3, 4], point: (t: number) => [t, 0] },
    { side: 'east', missing: [5, 6], neighbor: [4, 5], point: (t: number) => [100, t] },
    { side: 'south', missing: [6, 5], neighbor: [5, 4], point: (t: number) => [t, 100] },
    { side: 'west', missing: [4, 3], neighbor: [4, 3], point: (t: number) => [0, t] },
  ])('meets a surviving coarse triangle on the $side NoData edge', ({ missing, neighbor, point }) => {
    const coarseGrid = { width: 9, height: 9, spacingX: 100, spacingZ: 100, noData: -9999 }
    const coarse = new Float32Array(81)
    coarse[missing[0] * 9 + missing[1]] = -9999
    const largerDetail = { width: 25, height: 25, spacingX: 25, spacingZ: 25, noData: -9999 }
    const patch = buildTerrainDetail(coarse, coarseGrid, origin, new Float32Array(625).fill(20), largerDetail, origin, 1)
    expect(patch.replacedCells.has(4 * 8 + 4)).toBe(true)
    expect(patch.replacedCells.has(neighbor[0] * 8 + neighbor[1])).toBe(false)
    const positions = patch.geometry.getAttribute('position')
    for (const distance of [0, 25, 50, 75, 100]) {
      const [x, z] = point(distance)
      let found = false
      for (let i = 0; i < positions.count; i++) {
        if (positions.getX(i) === x && positions.getZ(i) === z) {
          expect(positions.getY(i)).toBe(0)
          found = true
        }
      }
      expect(found).toBe(true)
    }
    patch.geometry.dispose()
  })

  it('matches Three.js normals for uneven terrain with missing samples', () => {
    const coarse = Float32Array.from({ length: 49 }, (_, i) => (i * 13) % 17)
    coarse[2 * 7 + 2] = -9999
    const fine = Float32Array.from({ length: 81 }, (_, i) => (i * 7) % 23)
    fine[6 * 9 + 6] = -9999
    const patch = buildTerrainDetail(coarse, overview, origin, fine, detail, origin, 3, true)
    expect(patch.missingSamples).toBeGreaterThan(0)
    expectThreeNormals(patch.geometry)
    patch.geometry.dispose()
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

  it('retains detail across shared edges and blends the outer boundary', () => {
    const coarseGrid = { width: 13, height: 13, spacingX: 100, spacingZ: 100, noData: -9999 }
    const tileGrid = { width: 17, height: 17, spacingX: 25, spacingZ: 25, noData: -9999 }
    const heights = new Float32Array(13 * 13)
    const west: RegionalTile = { id: { row: 0, column: 0 }, heights: new Float32Array(17 * 17).fill(20), grid: tileGrid, origin: { easting: origin.easting - 200, northing: origin.northing } }
    const east: RegionalTile = { id: { row: 0, column: 1 }, heights: new Float32Array(17 * 17).fill(20), grid: tileGrid, origin: { easting: origin.easting + 200, northing: origin.northing } }
    west.heights[8 * 17 + 15] = -9999
    const regional = buildRegionalDetails([west, east], heights, coarseGrid, origin, 1, null)
    expect(regional.error).toBeNull()
    function heightAt(patch: typeof regional.patches[number], x: number, z: number) {
      const positions = patch.geometry.getAttribute('position')
      for (let i = 0; i < positions.count; i++) {
        if (positions.getX(i) === x && positions.getZ(i) === z) return positions.getY(i)
      }
      throw new Error('Expected terrain vertex not found.')
    }
    for (let z = -200; z <= 200; z += 25) {
      expect(heightAt(regional.patches[0], 0, z)).toBe(heightAt(regional.patches[1], 0, z))
    }
    expect(heightAt(regional.patches[0], 0, 0)).toBe(20)
    expect(heightAt(regional.patches[0], 0, -175)).toBe(5)
    expect(heightAt(regional.patches[0], -100, 0)).toBe(20)
    expect(heightAt(regional.patches[1], 100, 0)).toBe(20)
    expect(heightAt(regional.patches[1], 50, 0)).toBe(20)
    disposeUnusedRegionalDetails(regional, null)
  })

  it('retains the NoData boundary blend when regional neighbors change', () => {
    const coarseGrid = { width: 13, height: 13, spacingX: 100, spacingZ: 100, noData: -9999 }
    const tileGrid = { width: 17, height: 17, spacingX: 25, spacingZ: 25, noData: -9999 }
    const heights = new Float32Array(169)
    heights[7 * 13 + 6] = -9999
    const west: RegionalTile = { id: { row: 0, column: 0 }, heights: new Float32Array(289).fill(20), grid: tileGrid, origin: { easting: origin.easting - 200, northing: origin.northing } }
    const east: RegionalTile = { id: { row: 0, column: 1 }, heights: new Float32Array(289).fill(20), grid: tileGrid, origin: { easting: origin.easting + 200, northing: origin.northing } }
    const initial = buildRegionalDetails([west], heights, coarseGrid, origin, 1, null)
    const changed = buildRegionalDetails([west, east], heights, coarseGrid, origin, 1, initial)
    const rebuilt = buildRegionalDetails([west, east], heights, coarseGrid, origin, 1, null)
    expect(changed.error).toBeNull()
    const positions = changed.patches[0].geometry.getAttribute('position')
    const vertex = (x: number, z: number) => {
      for (let i = 0; i < positions.count; i++) {
        if (positions.getX(i) === x && positions.getZ(i) === z) return positions.getY(i)
      }
      throw new Error('Expected terrain vertex not found.')
    }
    expect(vertex(-100, 25)).toBe(0)
    expect(vertex(-200, 25)).toBe(20)
    expect(Array.from(positions.array)).toEqual(Array.from(rebuilt.patches[0].geometry.getAttribute('position').array))
    expect(Array.from(changed.patches[0].geometry.getAttribute('normal').array))
      .toEqual(Array.from(rebuilt.patches[0].geometry.getAttribute('normal').array))
    disposeUnusedRegionalDetails(initial, changed)
    disposeUnusedRegionalDetails(changed, null)
    disposeUnusedRegionalDetails(rebuilt, null)
  })

  it('blends around a missing diagonal without gaps on the adjoining seam', () => {
    const coarseGrid = { width: 13, height: 13, spacingX: 100, spacingZ: 100, noData: -9999 }
    const tileGrid = { width: 17, height: 17, spacingX: 25, spacingZ: 25, noData: -9999 }
    const tile = (row: number, column: number): RegionalTile => ({
      id: { row, column }, heights: new Float32Array(17 * 17).fill(20), grid: tileGrid,
      origin: { easting: origin.easting + (column ? 200 : -200), northing: origin.northing + (row ? -200 : 200) },
    })
    const regional = buildRegionalDetails([tile(0, 1), tile(1, 0), tile(1, 1)], new Float32Array(169), coarseGrid, origin, 1, null)
    expect(regional.error).toBeNull()
    const heightAt = (index: number, x: number, z: number) => {
      const positions = regional.patches[index].geometry.getAttribute('position')
      for (let i = 0; i < positions.count; i++) {
        if (positions.getX(i) === x && positions.getZ(i) === z) return positions.getY(i)
      }
      throw new Error('Expected terrain vertex not found.')
    }
    expect(heightAt(0, 25, 0)).toBe(5)
    expect(heightAt(2, 25, 0)).toBe(5)
    expect(heightAt(2, 25, 25)).toBeCloseTo(20 * Math.SQRT2 / 4)
    disposeUnusedRegionalDetails(regional, null)
  })

  it('smooths shared normals at edges and four-way corners without mutating previous geometry', () => {
    const coarseGrid = { width: 13, height: 13, spacingX: 100, spacingZ: 100, noData: -9999 }
    const tileGrid = { width: 17, height: 17, spacingX: 25, spacingZ: 25, noData: -9999 }
    const tile = (row: number, column: number): RegionalTile => ({
      id: { row, column },
      heights: Float32Array.from({ length: 17 * 17 }, (_, i) =>
        10 + Math.abs((column - 1) * 400 + (i % 17) * 25) / 25 + Math.abs((row - 1) * 400 + Math.floor(i / 17) * 25) / 50),
      grid: tileGrid,
      origin: { easting: origin.easting + (column ? 200 : -200), northing: origin.northing + (row ? -200 : 200) },
    })
    const tiles = [tile(0, 0), tile(0, 1), tile(1, 0), tile(1, 1)]
    const heights = new Float32Array(169)
    const initial = buildRegionalDetails(tiles, heights, coarseGrid, origin, 2, null)
    expect(initial.error).toBeNull()
    const normalAt = (patch: typeof initial.patches[number], x: number, z: number) => {
      const positions = patch.geometry.getAttribute('position')
      const normal = patch.geometry.getAttribute('normal')
      for (let i = 0; i < positions.count; i++) {
        if (positions.getX(i) === x && positions.getZ(i) === z) return [normal.getX(i), normal.getY(i), normal.getZ(i)]
      }
      throw new Error('Expected terrain vertex not found.')
    }
    const corner = normalAt(initial.patches[0], 0, 0)
    for (const patch of initial.patches) expect(normalAt(patch, 0, 0)).toEqual(corner)
    expect(normalAt(initial.patches[0], 0, -100)).toEqual(normalAt(initial.patches[1], 0, -100))
    const changed = buildRegionalDetails([tiles[0]], heights, coarseGrid, origin, 2, initial)
    expect(changed.error).toBeNull()
    expect(normalAt(initial.patches[0], 0, 0)).toEqual(corner)
    expectThreeNormals(changed.patches[0].geometry)
    disposeUnusedRegionalDetails(initial, changed)
    disposeUnusedRegionalDetails(changed, null)
  })

  it('reuses unchanged regional patches and disposes only those no longer used', () => {
    const coarse = new Float32Array(49)
    const first: RegionalTile = { id: { row: 0, column: 0 }, heights: new Float32Array(81).fill(20), grid: detail, origin: { easting: 800, northing: 2000 } }
    const second: RegionalTile = { id: { row: 0, column: 1 }, heights: new Float32Array(81).fill(20), grid: detail, origin }
    const third: RegionalTile = { id: { row: 0, column: 2 }, heights: new Float32Array(81).fill(20), grid: detail, origin: { easting: 1200, northing: 2000 } }
    const isolated: RegionalTile = { ...second, id: { row: 4, column: 4 } }
    const initial = buildRegionalDetails([first, second, isolated], coarse, overview, origin, 1, null)
    const removed = initial.patches[0].geometry
    const changedNeighbor = initial.patches[1].geometry
    const kept = initial.patches[2].geometry
    let removedDisposals = 0
    let keptDisposals = 0
    removed.addEventListener('dispose', () => removedDisposals++)
    kept.addEventListener('dispose', () => keptDisposals++)

    const moved = buildRegionalDetails([second, third, isolated], coarse, overview, origin, 1, initial)
    expect(moved.patches[0].geometry).not.toBe(changedNeighbor)
    expect(moved.patches[2].geometry).toBe(kept)
    const oldPositions = changedNeighbor.getAttribute('position')
    const newPositions = moved.patches[0].geometry.getAttribute('position')
    const boundary = Array.from({ length: oldPositions.count }, (_, i) => i)
      .find((i) => oldPositions.getX(i) === -100 && oldPositions.getZ(i) === 0)!
    expect(oldPositions.getY(boundary)).toBe(20)
    expect(newPositions.getY(boundary)).toBe(0)
    const rebuilt = buildRegionalDetails([second, third, isolated], coarse, overview, origin, 1, null)
    expect(Array.from(moved.patches[0].geometry.getAttribute('position').array))
      .toEqual(Array.from(rebuilt.patches[0].geometry.getAttribute('position').array))
    expect(Array.from(moved.patches[0].geometry.getAttribute('normal').array))
      .toEqual(Array.from(rebuilt.patches[0].geometry.getAttribute('normal').array))
    disposeUnusedRegionalDetails(rebuilt, null)
    disposeUnusedRegionalDetails(initial, moved)
    expect(removedDisposals).toBe(1)
    expect(keptDisposals).toBe(0)

    const invalid = { ...third, heights: new Float32Array(1) }
    const failed = buildRegionalDetails([isolated, invalid], coarse, overview, origin, 1, moved)
    expect(failed.error).toContain('Invalid terrain detail grid')
    expect(failed.patches).toHaveLength(0)
    expect(keptDisposals).toBe(0)

    const changed = buildRegionalDetails([second, third, isolated], coarse, overview, origin, 2, moved)
    expect(changed.patches[2].geometry).not.toBe(kept)
    disposeUnusedRegionalDetails(moved, changed)
    expect(keptDisposals).toBe(1)
    disposeUnusedRegionalDetails(changed, null)
  })

  it('rejects mismatched shared regional edges', () => {
    const west: RegionalTile = { id: { row: 0, column: 0 }, heights: new Float32Array(81).fill(20), grid: detail, origin: { easting: 900, northing: 2000 } }
    const east: RegionalTile = { id: { row: 0, column: 1 }, heights: new Float32Array(81).fill(20), grid: detail, origin: { easting: 1100, northing: 2000 } }
    east.heights[0] = 10
    const regional = buildRegionalDetails([west, east], new Float32Array(49), overview, origin, 1, null)
    expect(regional.error).toContain('edges do not match')
    expect(regional.patches).toHaveLength(0)
  })
})
