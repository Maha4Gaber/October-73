import { afterEach, describe, expect, it, vi } from 'vitest'
import { isCoarseAtDistance, loadRegionalTile, nearbyRegionalTiles, regionalFlyHeight, regionalTileAt, regionalTileKey } from '../src/world/regionalTiles'
import { overviewGrid } from '../src/world/worldGrid'

afterEach(() => vi.unstubAllGlobals())

describe('regional terrain tiles', () => {
  const tileBytes = 161 * 241 * 4
  const tileResponse = (data: ArrayBuffer) => new Response(data, {
    status: 206, headers: { 'Content-Range': 'bytes 0-155203/183761536' },
  })

  it('limits focus to the grid and selects only nearby cells with valid overview terrain', () => {
    expect(regionalTileAt(-1e9, -1e9)).toEqual({ row: 0, column: 0 })
    expect(regionalTileAt(1e9, 1e9)).toEqual({ row: 36, column: 31 })
    const heights = new Float32Array(overviewGrid.width * overviewGrid.height).fill(-9999)
    const index = 24 * overviewGrid.width + 16
    heights[index] = heights[index + 1] = heights[index + overviewGrid.width] = heights[index + overviewGrid.width + 1] = 0
    expect(nearbyRegionalTiles({ row: 0, column: 0 }, heights).map(regionalTileKey)).toEqual(['1-1'])
    expect(() => nearbyRegionalTiles({ row: 0, column: 0 }, new Float32Array(1))).toThrow()
  })

  it('accepts a valid 206 response and requests exactly one byte range', async () => {
    const fetchMock = vi.fn().mockResolvedValue(tileResponse(new ArrayBuffer(tileBytes)))
    vi.stubGlobal('fetch', fetchMock)
    const tile = await loadRegionalTile({ row: 0, column: 0 }, new AbortController().signal)
    expect(tile.heights.length).toBe(161 * 241)
    expect(fetchMock.mock.calls[0][1].headers.Range).toBe('bytes=0-155203')
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('retries an empty 206 response only once, then reports its byte length', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(0)))
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(0)))
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadRegionalTile({ row: 0, column: 0 }, new AbortController().signal))
      .rejects.toThrow('returned 0 bytes; expected 155204')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('retries a short 206 response only once', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(4)))
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(4)))
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadRegionalTile({ row: 0, column: 0 }, new AbortController().signal))
      .rejects.toThrow('returned 4 bytes; expected 155204')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('recovers when one short 206 response is followed by a valid response', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(0)))
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(tileBytes)))
    vi.stubGlobal('fetch', fetchMock)
    const tile = await loadRegionalTile({ row: 0, column: 0 }, new AbortController().signal)
    expect(tile.heights.length).toBe(161 * 241)
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('does not read or retry a response when cancelled before body reading', async () => {
    const controller = new AbortController()
    const response = tileResponse(new ArrayBuffer(tileBytes))
    const readBody = vi.spyOn(response, 'arrayBuffer')
    const fetchMock = vi.fn().mockImplementation(async () => {
      controller.abort()
      return response
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(loadRegionalTile({ row: 0, column: 0 }, controller.signal))
      .rejects.toMatchObject({ name: 'AbortError' })
    expect(readBody).not.toHaveBeenCalled()
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not retry or decode when cancelled during body reading', async () => {
    const controller = new AbortController()
    let resolveBody!: (data: ArrayBuffer) => void
    let markBodyRead!: () => void
    const bodyRead = new Promise<void>((resolve) => { markBodyRead = resolve })
    const body = new Promise<ArrayBuffer>((resolve) => { resolveBody = resolve })
    const response = tileResponse(new ArrayBuffer(0))
    vi.spyOn(response, 'arrayBuffer').mockImplementation(() => {
      markBodyRead()
      return body
    })
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)

    const request = loadRegionalTile({ row: 0, column: 0 }, controller.signal)
    await bodyRead
    controller.abort()
    resolveBody(new ArrayBuffer(0))
    await expect(request).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('does not return a stale request that finishes after a newer request', async () => {
    const oldController = new AbortController()
    const newController = new AbortController()
    let resolveOldBody!: (data: ArrayBuffer) => void
    let markOldBodyRead!: () => void
    const oldBodyRead = new Promise<void>((resolve) => { markOldBodyRead = resolve })
    const oldBody = new Promise<ArrayBuffer>((resolve) => { resolveOldBody = resolve })
    const oldResponse = tileResponse(new ArrayBuffer(0))
    vi.spyOn(oldResponse, 'arrayBuffer').mockImplementation(() => {
      markOldBodyRead()
      return oldBody
    })
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(oldResponse)
      .mockResolvedValueOnce(tileResponse(new ArrayBuffer(tileBytes)))
    vi.stubGlobal('fetch', fetchMock)

    const staleRequest = loadRegionalTile({ row: 0, column: 0 }, oldController.signal)
    await oldBodyRead
    const currentTile = await loadRegionalTile({ row: 0, column: 0 }, newController.signal)
    oldController.abort()
    resolveOldBody(new ArrayBuffer(tileBytes))

    expect(currentTile.heights.length).toBe(161 * 241)
    await expect(staleRequest).rejects.toMatchObject({ name: 'AbortError' })
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  it('rejects servers without byte-range support and invalid tile IDs', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(new ArrayBuffer(1), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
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
