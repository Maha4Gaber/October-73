import { describe, expect, it } from 'vitest'
import { buildChunkBoundaryPositions, overviewChunkAt, overviewChunks, overviewGrid, utmToWorld, worldOrigin, worldToUtm } from '../src/world/worldGrid'
import { regionExtentOutline, regionManifest } from '../src/world/regionManifest'
import { buildDrapedLinePositions } from '../src/world/terrainLines'

describe('overview chunk grid', () => {
  it('converts UTM coordinates to east/south world coordinates and back', () => {
    const world = utmToWorld(worldOrigin.easting + 1200, worldOrigin.northing - 300)
    expect(world).toEqual({ x: 1200, z: 300 })
    expect(worldToUtm(world.x, world.z)).toEqual({ easting: worldOrigin.easting + 1200, northing: worldOrigin.northing - 300 })
    expect(() => utmToWorld(NaN, 0)).toThrow()
  })

  it('partitions the sampled extent into contiguous chunks with reciprocal neighbors', () => {
    expect(overviewChunks).toHaveLength(16)
    const chunks = new Map(overviewChunks.map((chunk) => [chunk.id, chunk]))
    expect(chunks.get('overview-0-0')?.neighbors).toEqual(['overview-0-1', 'overview-1-0'])
    for (const chunk of overviewChunks) {
      for (const id of chunk.neighbors) expect(chunks.get(id)?.neighbors).toContain(chunk.id)
      const east = chunks.get(`overview-${chunk.row}-${chunk.column + 1}`)
      const south = chunks.get(`overview-${chunk.row + 1}-${chunk.column}`)
      if (east) expect(chunk.bounds.maxX).toBe(east.bounds.minX)
      if (south) expect(chunk.bounds.maxZ).toBe(south.bounds.minZ)
    }
    expect(chunks.get('overview-3-3')!.bounds.maxX - chunks.get('overview-0-0')!.bounds.minX).toBeCloseTo(290732.164)
    expect(chunks.get('overview-3-3')!.bounds.maxZ - chunks.get('overview-0-0')!.bounds.minZ).toBeCloseTo(503373.138)
    const northWest = utmToWorld(393530.85878844105, 3500045.0139830206)
    expect(chunks.get('overview-0-0')!.bounds.minX).toBeCloseTo(northWest.x, 6)
    expect(chunks.get('overview-0-0')!.bounds.minZ).toBeCloseTo(northWest.z, 6)
  })

  it('omits boundary segments touching NoData', () => {
    const heights = new Float32Array(overviewGrid.width * overviewGrid.height)
    const complete = buildChunkBoundaryPositions(heights, 2)
    heights[0] = -9999
    const clipped = buildChunkBoundaryPositions(heights, 2)
    expect(complete.length - clipped.length).toBe(12)
    expect([...clipped].every(Number.isFinite)).toBe(true)
    expect(() => buildChunkBoundaryPositions(new Float32Array(1), 1)).toThrow()
  })

  it('identifies the chunk at shared and outer boundaries without clamping outside points', () => {
    const first = overviewChunks[0].bounds
    const last = overviewChunks[15].bounds
    expect(overviewChunkAt(first.minX, first.minZ)).toBe('overview-0-0')
    expect(overviewChunkAt(first.maxX, first.maxZ)).toBe('overview-1-1')
    expect(overviewChunkAt(last.maxX, last.maxZ)).toBe('overview-3-3')
    expect(overviewChunkAt(first.minX - 1, first.minZ)).toBeNull()
    expect(overviewChunkAt(last.maxX, last.maxZ + 1)).toBeNull()
    expect(() => overviewChunkAt(NaN, 0)).toThrow('position')
  })

  it('places the central preview extent inside the overview in UTM sample-center coordinates', () => {
    const outline = regionExtentOutline(regionManifest.central)
    expect(regionManifest.central.parentId).toBe('overview')
    expect(outline[0][0]).toBeCloseTo(433819.9920144951, 5)
    expect(outline[0][1]).toBeCloseTo(3366103.8474445045, 5)
    expect(outline[2][0]).toBeCloseTo(448475.0659137833, 5)
    expect(outline[2][1]).toBeCloseTo(3351448.7735452163, 5)
    expect(outline[4]).toEqual(outline[0])
    const overview = regionExtentOutline(regionManifest.overview)
    expect(outline[0][0]).toBeGreaterThan(overview[0][0])
    expect(outline[2][0]).toBeLessThan(overview[2][0])
    expect(outline[0][1]).toBeLessThan(overview[0][1])
    expect(outline[2][1]).toBeGreaterThan(overview[2][1])
  })

  it('drapes preview outlines without drawing over missing terrain', () => {
    const grid = { width: 3, height: 3, spacingX: 100, spacingZ: 100, noData: -9999 }
    const outline = [[-50, 50], [50, 50], [50, -50], [-50, -50], [-50, 50]] as [number, number][]
    const heights = new Float32Array(9)
    const complete = buildDrapedLinePositions([outline], heights, grid, { easting: 0, northing: 0 }, 1)
    expect(complete.length).toBeGreaterThan(0)
    heights[4] = -9999
    const clipped = buildDrapedLinePositions([outline], heights, grid, { easting: 0, northing: 0 }, 1)
    expect(clipped.length).toBeLessThan(complete.length)
    expect([...clipped].every(Number.isFinite)).toBe(true)
  })
})
