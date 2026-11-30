import type { TerrainGrid } from './terrain'

export const overviewGrid: TerrainGrid = {
  width: 513,
  height: 889,
  spacingX: 567.8362573099415,
  spacingZ: 566.8616422947131,
  noData: -9999,
}

export const worldOrigin = { easting: 538896.9406597861, northing: 3248358.444804168 }
const columns = 4
const rows = 4
const chunkColumns = (overviewGrid.width - 1) / columns
const chunkRows = (overviewGrid.height - 1) / rows

export function utmToWorld(easting: number, northing: number) {
  if (!Number.isFinite(easting) || !Number.isFinite(northing)) throw new Error('Invalid UTM coordinate.')
  return { x: easting - worldOrigin.easting, z: worldOrigin.northing - northing }
}

export function worldToUtm(x: number, z: number) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error('Invalid world coordinate.')
  return { easting: x + worldOrigin.easting, northing: worldOrigin.northing - z }
}

function chunkId(row: number, column: number) {
  return `overview-${row}-${column}`
}

export const overviewChunks = Array.from({ length: rows * columns }, (_, index) => {
  const row = Math.floor(index / columns)
  const column = index % columns
  const halfWidth = (overviewGrid.width - 1) * overviewGrid.spacingX / 2
  const halfDepth = (overviewGrid.height - 1) * overviewGrid.spacingZ / 2
  return {
    id: chunkId(row, column),
    row,
    column,
    bounds: {
      minX: column * chunkColumns * overviewGrid.spacingX - halfWidth,
      maxX: (column + 1) * chunkColumns * overviewGrid.spacingX - halfWidth,
      minZ: row * chunkRows * overviewGrid.spacingZ - halfDepth,
      maxZ: (row + 1) * chunkRows * overviewGrid.spacingZ - halfDepth,
    },
    neighbors: [
      ...(row > 0 ? [chunkId(row - 1, column)] : []),
      ...(column < columns - 1 ? [chunkId(row, column + 1)] : []),
      ...(row < rows - 1 ? [chunkId(row + 1, column)] : []),
      ...(column > 0 ? [chunkId(row, column - 1)] : []),
    ],
  }
})

export function overviewChunkAt(x: number, z: number): string | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new Error('Invalid overview chunk position.')
  const first = overviewChunks[0].bounds
  const last = overviewChunks[overviewChunks.length - 1].bounds
  if (x < first.minX || x > last.maxX || z < first.minZ || z > last.maxZ) return null
  const column = Math.min(columns - 1, Math.floor((x - first.minX) / (chunkColumns * overviewGrid.spacingX)))
  const row = Math.min(rows - 1, Math.floor((z - first.minZ) / (chunkRows * overviewGrid.spacingZ)))
  return chunkId(row, column)
}

export function buildChunkBoundaryPositions(heights: Float32Array, exaggeration: number): Float32Array {
  const { width, height, spacingX, spacingZ, noData } = overviewGrid
  if (heights.length !== width * height || !Number.isFinite(exaggeration) || exaggeration <= 0) {
    throw new Error('Invalid data for chunk boundaries.')
  }
  const positions: number[] = []
  const halfWidth = (width - 1) * spacingX / 2
  const halfDepth = (height - 1) * spacingZ / 2
  function addSegment(row1: number, col1: number, row2: number, col2: number) {
    const first = heights[row1 * width + col1]
    const second = heights[row2 * width + col2]
    if (!Number.isFinite(first) || !Number.isFinite(second)) throw new Error('Invalid chunk boundary elevation.')
    if (first === noData || second === noData) return
    positions.push(
      col1 * spacingX - halfWidth, first * exaggeration + 150, row1 * spacingZ - halfDepth,
      col2 * spacingX - halfWidth, second * exaggeration + 150, row2 * spacingZ - halfDepth,
    )
  }
  for (let column = 0; column <= columns; column++) {
    const col = column * chunkColumns
    for (let row = 0; row < height - 1; row++) addSegment(row, col, row + 1, col)
  }
  for (let row = 0; row <= rows; row++) {
    const sampleRow = row * chunkRows
    for (let col = 0; col < width - 1; col++) addSegment(sampleRow, col, sampleRow, col + 1)
  }
  return new Float32Array(positions)
}
