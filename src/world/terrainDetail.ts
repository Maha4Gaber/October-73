import { BufferAttribute, BufferGeometry } from 'three'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin } from './terrainLines'
import type { RegionalTile } from './regionalTiles'

type TerrainDetailPatch = { geometry: BufferGeometry; replacedCells: Set<number>; missingSamples: number }
export type RegionalDetails = {
  tiles: RegionalTile[]
  overviewHeights: Float32Array
  overview: TerrainGrid
  origin: TerrainOrigin
  exaggeration: number
  patches: TerrainDetailPatch[]
  error: string | null
}

export function buildRegionalDetails(
  tiles: RegionalTile[], heights: Float32Array, overview: TerrainGrid, origin: TerrainOrigin,
  exaggeration: number, previous: RegionalDetails | null,
): RegionalDetails {
  const compatible = previous && !previous.error && previous.overviewHeights === heights &&
    previous.overview === overview && previous.origin === origin && previous.exaggeration === exaggeration
  const patches: TerrainDetailPatch[] = []
  const created: TerrainDetailPatch[] = []
  try {
    for (const tile of tiles) {
      const reused = compatible ? previous.patches[previous.tiles.indexOf(tile)] : undefined
      const patch = reused ?? buildTerrainDetail(heights, overview, origin, tile.heights, tile.grid, tile.origin, exaggeration, true)
      if (!reused) created.push(patch)
      patches.push(patch)
    }
    return { tiles, overviewHeights: heights, overview, origin, exaggeration, patches, error: null }
  } catch (reason: unknown) {
    for (const patch of created) patch.geometry.dispose()
    return { tiles, overviewHeights: heights, overview, origin, exaggeration, patches: [], error: reason instanceof Error ? reason.message : String(reason) }
  }
}

export function disposeUnusedRegionalDetails(previous: RegionalDetails | null, next: RegionalDetails | null) {
  const retained = new Set(next?.patches.map((patch) => patch.geometry))
  for (const patch of previous?.patches ?? []) {
    if (!retained.has(patch.geometry)) patch.geometry.dispose()
  }
}

function sampleHeight(heights: Float32Array, grid: TerrainGrid, column: number, row: number): number | null {
  const { width, height, noData } = grid
  if (column < 0 || column > width - 1 || row < 0 || row > height - 1) return null
  const col = Math.min(Math.floor(column), width - 2)
  const r = Math.min(Math.floor(row), height - 2)
  const fx = column - col
  const fz = row - r
  const nw = heights[r * width + col]
  const ne = heights[r * width + col + 1]
  const sw = heights[(r + 1) * width + col]
  const se = heights[(r + 1) * width + col + 1]
  const first = fx + fz <= 1 ? nw : ne
  const second = fx + fz <= 1 ? ne : sw
  const third = fx + fz <= 1 ? sw : se
  if (first === noData || second === noData || third === noData ||
      !Number.isFinite(first) || !Number.isFinite(second) || !Number.isFinite(third)) return null
  return fx + fz <= 1
    ? nw * (1 - fx - fz) + ne * fx + sw * fz
    : ne * (1 - fz) + sw * (1 - fx) + se * (fx + fz - 1)
}

export function buildTerrainDetail(
  overviewHeights: Float32Array,
  overview: TerrainGrid,
  overviewOrigin: TerrainOrigin,
  detailHeights: Float32Array,
  detail: TerrainGrid,
  detailOrigin: TerrainOrigin,
  exaggeration: number,
  allowMissingDetail = false,
): TerrainDetailPatch {
  for (const [grid, heights, origin] of [
    [overview, overviewHeights, overviewOrigin],
    [detail, detailHeights, detailOrigin],
  ] as const) {
    if (!Number.isInteger(grid.width) || grid.width < 2 || !Number.isInteger(grid.height) || grid.height < 2 ||
        heights.length !== grid.width * grid.height || !Number.isFinite(grid.spacingX) || grid.spacingX <= 0 ||
        !Number.isFinite(grid.spacingZ) || grid.spacingZ <= 0 || !Number.isFinite(origin.easting) ||
        !Number.isFinite(origin.northing) || (grid.noData !== undefined && !Number.isFinite(grid.noData))) {
      throw new Error('Invalid terrain detail grid.')
    }
  }
  if (!Number.isFinite(exaggeration) || exaggeration <= 0) throw new Error('Invalid terrain detail exaggeration.')

  const halfX = (overview.width - 1) * overview.spacingX / 2
  const halfZ = (overview.height - 1) * overview.spacingZ / 2
  const detailHalfX = (detail.width - 1) * detail.spacingX / 2
  const detailHalfZ = (detail.height - 1) * detail.spacingZ / 2
  const centerX = detailOrigin.easting - overviewOrigin.easting
  const centerZ = overviewOrigin.northing - detailOrigin.northing
  const minCol = Math.max(0, Math.floor((centerX - detailHalfX + halfX) / overview.spacingX + 1e-8))
  const maxCol = Math.min(overview.width - 2, Math.ceil((centerX + detailHalfX + halfX) / overview.spacingX - 1e-8) - 1)
  const minRow = Math.max(0, Math.floor((centerZ - detailHalfZ + halfZ) / overview.spacingZ + 1e-8))
  const maxRow = Math.min(overview.height - 2, Math.ceil((centerZ + detailHalfZ + halfZ) / overview.spacingZ - 1e-8) - 1)
  if (minCol > maxCol || minRow > maxRow) throw new Error('Central terrain does not overlap valid overview cells.')
  const divisionsX = Math.ceil(overview.spacingX / detail.spacingX)
  const divisionsZ = Math.ceil(overview.spacingZ / detail.spacingZ)
  const blendWidth = Math.max(overview.spacingX, overview.spacingZ) * 2
  const cellsX = maxCol - minCol + 1
  const cellsZ = maxRow - minRow + 1
  const vertexWidth = cellsX * divisionsX + 1
  const maxVertices = vertexWidth * (cellsZ * divisionsZ + 1)
  const positions = new Float32Array(maxVertices * 3)
  const uvs = new Float32Array(maxVertices * 2)
  const indices = new Uint32Array(cellsX * cellsZ * divisionsX * divisionsZ * 6)
  const replacedCells = new Set<number>()
  const vertices = new Int32Array(maxVertices).fill(-1)
  const cellVertices = new Uint32Array((divisionsX + 1) * (divisionsZ + 1))
  let vertexCount = 0
  let indexCount = 0
  let missingSamples = 0

  for (let row = minRow; row <= maxRow; row++) {
    for (let col = minCol; col <= maxCol; col++) {
      const nw = overviewHeights[row * overview.width + col]
      const ne = overviewHeights[row * overview.width + col + 1]
      const sw = overviewHeights[(row + 1) * overview.width + col]
      const se = overviewHeights[(row + 1) * overview.width + col + 1]
      if (nw === overview.noData || ne === overview.noData || sw === overview.noData || se === overview.noData ||
          !Number.isFinite(nw) || !Number.isFinite(ne) || !Number.isFinite(sw) || !Number.isFinite(se)) continue
      replacedCells.add(row * (overview.width - 1) + col)
      for (let subRow = 0; subRow <= divisionsZ; subRow++) {
        for (let subCol = 0; subCol <= divisionsX; subCol++) {
          const key = ((row - minRow) * divisionsZ + subRow) * vertexWidth + (col - minCol) * divisionsX + subCol
          const cellOffset = subRow * (divisionsX + 1) + subCol
          const existing = vertices[key]
          if (existing !== -1) {
            cellVertices[cellOffset] = existing
            continue
          }
          const gridCol = col + subCol / divisionsX
          const gridRow = row + subRow / divisionsZ
          const x = gridCol * overview.spacingX - halfX
          const z = gridRow * overview.spacingZ - halfZ
          const fx = subCol / divisionsX
          const fz = subRow / divisionsZ
          const base = fx + fz <= 1
            ? nw * (1 - fx - fz) + ne * fx + sw * fz
            : ne * (1 - fz) + sw * (1 - fx) + se * (fx + fz - 1)
          const localX = x - centerX
          const localZ = z - centerZ
          const edge = Math.min(detailHalfX - Math.abs(localX), detailHalfZ - Math.abs(localZ))
          const weight = Math.max(0, Math.min(1, edge / blendWidth))
          const fine = weight > 0
            ? sampleHeight(detailHeights, detail, (localX + detailHalfX) / detail.spacingX, (localZ + detailHalfZ) / detail.spacingZ)
            : null
          if (weight > 0 && fine === null) {
            if (!allowMissingDetail) throw new Error('Detail terrain has missing samples inside the preview extent.')
            missingSamples++
          }
          const elevation = fine === null ? base : base + (fine - base) * weight
          const index = vertexCount++
          vertices[key] = index
          cellVertices[cellOffset] = index
          positions[index * 3] = x
          positions[index * 3 + 1] = elevation * exaggeration
          positions[index * 3 + 2] = z
          uvs[index * 2] = gridCol / (overview.width - 1)
          uvs[index * 2 + 1] = 1 - gridRow / (overview.height - 1)
        }
      }
      for (let subRow = 0; subRow < divisionsZ; subRow++) {
        for (let subCol = 0; subCol < divisionsX; subCol++) {
          const offset = subRow * (divisionsX + 1) + subCol
          const nw = cellVertices[offset]
          const ne = cellVertices[offset + 1]
          const sw = cellVertices[offset + divisionsX + 1]
          const se = cellVertices[offset + divisionsX + 2]
          indices[indexCount++] = nw
          indices[indexCount++] = sw
          indices[indexCount++] = ne
          indices[indexCount++] = ne
          indices[indexCount++] = sw
          indices[indexCount++] = se
        }
      }
    }
  }
  if (replacedCells.size === 0) throw new Error('Central terrain does not overlap valid overview cells.')
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new BufferAttribute(positions.subarray(0, vertexCount * 3), 3))
  geometry.setAttribute('uv', new BufferAttribute(uvs.subarray(0, vertexCount * 2), 2))
  geometry.setIndex(new BufferAttribute(indices.subarray(0, indexCount), 1))
  geometry.computeVertexNormals()
  return { geometry, replacedCells, missingSamples }
}
