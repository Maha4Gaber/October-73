import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadRegionalTile, nearbyRegionalTiles, regionalTileAt, regionalTileKey } from '../src/world/regionalTiles'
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
})
