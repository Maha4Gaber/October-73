import { afterEach, describe, expect, it, vi } from 'vitest'
import { isCoarseAtDistance, loadRegionalTile, nearbyRegionalTiles, regionalFlyHeight, regionalTileAt, regionalTileKey } from '../src/world/regionalTiles'
import { overviewGrid } from '../src/world/worldGrid'

afterEach(() => vi.unstubAllGlobals())

describe('regional terrain tiles', () => {
  it('limits focus to the grid and selects only nearby cells with valid overview terrain', () => {
    expect(regionalTileAt(-1e9, -1e9)).toEqual({ row: 0, column: 0 })
    expect(regionalTileAt(1e9, 1e9)).toEqual({ row: 36, column: 31 })
    const heights = new Float32Array(overviewGrid.width * overviewGrid.height).fill(-9999)
    const index = 24 * overviewGrid.width + 16
    heights[index] = heights[index + 1] = heights[index + overviewGrid.width] = heights[index + overviewGrid.width + 1] = 0
    expect(nearbyRegionalTiles({ row: 0, column: 0 }, heights).map(regionalTileKey)).toEqual(['1-1'])
    expect(() => nearbyRegionalTiles({ row: 0, column: 0 }, new Float32Array(1))).toThrow()
  })

  it('requests exactly one tile and rejects servers without byte-range support', async () => {
    const data = new ArrayBuffer(161 * 241 * 4)
    const fetchMock = vi.fn().mockResolvedValue(new Response(data, {
      status: 206, headers: { 'Content-Range': 'bytes 0-155203/183761536' },
    }))
    vi.stubGlobal('fetch', fetchMock)
    const tile = await loadRegionalTile({ row: 0, column: 0 }, new AbortController().signal)
    expect(tile.heights.length).toBe(161 * 241)
    expect(fetchMock.mock.calls[0][1].headers.Range).toBe('bytes=0-155203')
    fetchMock.mockResolvedValue(new Response(new ArrayBuffer(1), { status: 200 }))
    await expect(loadRegionalTile({ row: 0, column: 0 }, new AbortController().signal)).rejects.toThrow('byte-range support')
    await expect(loadRegionalTile({ row: -1, column: 0 }, new AbortController().signal)).rejects.toThrow('tile ID')
  })

  it('switches distance detail with hysteresis and keeps detail when terrain height is unknown', () => {
    expect(isCoarseAtDistance(false, 119999)).toBe(false)
    expect(isCoarseAtDistance(false, 120000)).toBe(true)
    expect(isCoarseAtDistance(true, 90001)).toBe(true)
    expect(isCoarseAtDistance(true, 90000)).toBe(false)
    expect(isCoarseAtDistance(true, null)).toBe(false)
    expect(() => isCoarseAtDistance(false, NaN)).toThrow('Invalid regional detail distance')

    const heights = new Float32Array(overviewGrid.width * overviewGrid.height).fill(100)
    expect(regionalFlyHeight(0, 100000, 0, heights, 10)).toBe(99000)
    expect(regionalFlyHeight(0, 500, 0, heights, 10)).toBe(0)
    expect(regionalFlyHeight(1e9, 100000, 0, heights, 10)).toBeNull()
    heights[444 * overviewGrid.width + 256] = -9999
    expect(regionalFlyHeight(0, 100000, 0, heights, 10)).toBeNull()
    expect(() => regionalFlyHeight(0, 100000, 0, new Float32Array(1), 10)).toThrow('Invalid regional camera or overview data')
  })
})
