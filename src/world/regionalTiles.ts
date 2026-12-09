import { decodeHeights, sampleTerrainHeight } from './terrain'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin } from './terrainLines'
import { overviewGrid, worldOrigin } from './worldGrid'

const cellsX = 16
const cellsZ = 24
const scale = 10
const columns = 32
const rows = 37
const tileWidth = cellsX * scale + 1
const tileHeight = cellsZ * scale + 1
const tileBytes = tileWidth * tileHeight * 4
const archiveBytes = columns * rows * tileBytes

export type RegionalTileId = { row: number; column: number }
export type RegionalTile = { id: RegionalTileId; heights: Float32Array; grid: TerrainGrid; origin: TerrainOrigin }

export function isCoarseAtDistance(previous: boolean, distance: number | null): boolean {
  if (distance === null) return false
  if (!Number.isFinite(distance) || distance < 0) throw new Error('Invalid regional detail distance.')
  return previous ? distance > 90000 : distance >= 120000
}

export function regionalFlyHeight(x: number, y: number, z: number, heights: Float32Array, exaggeration: number): number | null {
  if (![x, y, z, exaggeration].every(Number.isFinite) || exaggeration <= 0 ||
      heights.length !== overviewGrid.width * overviewGrid.height) {
    throw new Error('Invalid regional camera or overview data.')
  }
  const column = x / overviewGrid.spacingX + (overviewGrid.width - 1) / 2
  const row = z / overviewGrid.spacingZ + (overviewGrid.height - 1) / 2
  const ground = sampleTerrainHeight(heights, overviewGrid, column, row)
  return ground === null ? null : Math.max(0, y - ground * exaggeration)
}

export function regionalTileAt(x: number, z: number): RegionalTileId {
  const halfX = (overviewGrid.width - 1) * overviewGrid.spacingX / 2
  const halfZ = (overviewGrid.height - 1) * overviewGrid.spacingZ / 2
  return {
    column: Math.max(0, Math.min(columns - 1, Math.floor((x + halfX) / (cellsX * overviewGrid.spacingX)))),
    row: Math.max(0, Math.min(rows - 1, Math.floor((z + halfZ) / (cellsZ * overviewGrid.spacingZ)))),
  }
}

export function nearbyRegionalTiles(focus: RegionalTileId, heights: Float32Array): RegionalTileId[] {
  if (heights.length !== overviewGrid.width * overviewGrid.height) throw new Error('Invalid overview data for regional tiles.')
  const tiles: RegionalTileId[] = []
  for (let row = Math.max(0, focus.row - 1); row <= Math.min(rows - 1, focus.row + 1); row++) {
    for (let column = Math.max(0, focus.column - 1); column <= Math.min(columns - 1, focus.column + 1); column++) {
      let valid = false
      for (let r = row * cellsZ; r < (row + 1) * cellsZ && !valid; r++) {
        for (let c = column * cellsX; c < (column + 1) * cellsX; c++) {
          const nw = r * overviewGrid.width + c
          const samples = [heights[nw], heights[nw + 1], heights[nw + overviewGrid.width], heights[nw + overviewGrid.width + 1]]
          if (samples.every((value) => Number.isFinite(value) && value !== overviewGrid.noData)) {
            valid = true
            break
          }
        }
      }
      if (valid) tiles.push({ row, column })
    }
  }
  return tiles
}

export function regionalTileKey(id: RegionalTileId): string {
  return `${id.row}-${id.column}`
}

function throwIfAborted(signal: AbortSignal): void {
  if (signal.aborted) throw signal.reason ?? new DOMException('The operation was aborted.', 'AbortError')
}

export async function loadRegionalTile(id: RegionalTileId, signal: AbortSignal): Promise<RegionalTile> {
  if (!Number.isInteger(id.row) || id.row < 0 || id.row >= rows ||
      !Number.isInteger(id.column) || id.column < 0 || id.column >= columns) {
    throw new Error('Invalid regional tile ID.')
  }
  const start = (id.row * columns + id.column) * tileBytes
  const end = start + tileBytes - 1
  let buffer: ArrayBuffer | null = null

  for (let attempt = 0; attempt < 2; attempt++) {
    throwIfAborted(signal)
    const response = await fetch(`${import.meta.env.BASE_URL}assets/terrain/regional_detail.f32`, {
      headers: { Range: `bytes=${start}-${end}` },
      signal,
    })
    throwIfAborted(signal)
    if (response.status !== 206 || response.headers.get('Content-Range') !== `bytes ${start}-${end}/${archiveBytes}`) {
      if (response.body) await response.body.cancel()
      throw new Error('Regional detail requires the correct archive and HTTP byte-range support.')
    }

    buffer = await response.arrayBuffer()
    throwIfAborted(signal)
    if (buffer.byteLength === tileBytes) break
    if (buffer.byteLength > tileBytes || attempt === 1) {
      throw new Error(`Regional detail tile ${regionalTileKey(id)} returned ${buffer.byteLength} bytes; expected ${tileBytes}.`)
    }
  }

  if (!buffer || buffer.byteLength !== tileBytes) {
    throw new Error(`Regional detail tile ${regionalTileKey(id)} did not return the expected byte range.`)
  }

  const heights = decodeHeights(buffer, tileWidth, tileHeight)
  const halfX = (overviewGrid.width - 1) * overviewGrid.spacingX / 2
  const halfZ = (overviewGrid.height - 1) * overviewGrid.spacingZ / 2
  return {
    id,
    heights,
    grid: { width: tileWidth, height: tileHeight, spacingX: overviewGrid.spacingX / scale, spacingZ: overviewGrid.spacingZ / scale, noData: -9999 },
    origin: {
      easting: worldOrigin.easting - halfX + (id.column * cellsX + cellsX / 2) * overviewGrid.spacingX,
      northing: worldOrigin.northing + halfZ - (id.row * cellsZ + cellsZ / 2) * overviewGrid.spacingZ,
    },
  }
}
