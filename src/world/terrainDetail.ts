import { BufferAttribute, BufferGeometry } from 'three'
import { sampleTerrainHeight } from './terrain'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin } from './terrainLines'
import type { RegionalTile } from './regionalTiles'

type TileNeighbors = { north: boolean; east: boolean; south: boolean; west: boolean; northWest: boolean; northEast: boolean; southWest: boolean; southEast: boolean }
type RegionalSamples = { base: Float64Array; fine: Float64Array; x: Float64Array; z: Float64Array; halfX: number; halfZ: number; blendWidth: number }
type TerrainDetailPatch = { geometry: BufferGeometry; replacedCells: Set<number>; missingSamples: number; neighborKey?: string; regionalSamples?: RegionalSamples; baseNormals?: Float32Array }

function computeDetailNormals(geometry: BufferGeometry): Float32Array {
  const positions = geometry.getAttribute('position')
  const indices = geometry.getIndex()
  if (!(positions instanceof BufferAttribute) || !(positions.array instanceof Float32Array) ||
      !indices || !(indices.array instanceof Uint32Array)) {
    throw new Error('Invalid terrain detail geometry.')
  }
  const p = positions.array
  const index = indices.array
  const normals = new Float32Array(p.length)
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i] * 3
    const b = index[i + 1] * 3
    const c = index[i + 2] * 3
    const cbx = p[c] - p[b]
    const cby = p[c + 1] - p[b + 1]
    const cbz = p[c + 2] - p[b + 2]
    const abx = p[a] - p[b]
    const aby = p[a + 1] - p[b + 1]
    const abz = p[a + 2] - p[b + 2]
    const x = cby * abz - cbz * aby
    const y = cbz * abx - cbx * abz
    const z = cbx * aby - cby * abx
    normals[a] += x
    normals[a + 1] += y
    normals[a + 2] += z
    normals[b] += x
    normals[b + 1] += y
    normals[b + 2] += z
    normals[c] += x
    normals[c + 1] += y
    normals[c + 2] += z
  }
  for (let i = 0; i < normals.length; i += 3) {
    const x = normals[i]
    const y = normals[i + 1]
    const z = normals[i + 2]
    const scale = 1 / (Math.sqrt(x * x + y * y + z * z) || 1)
    normals[i] = x * scale
    normals[i + 1] = y * scale
    normals[i + 2] = z * scale
  }
  geometry.setAttribute('normal', new BufferAttribute(normals, 3))
  return normals
}

function regionalWeight(x: number, z: number, halfX: number, halfZ: number, blendWidth: number, neighbors: TileNeighbors): number {
  const west = x + halfX
  const east = halfX - x
  const north = z + halfZ
  const south = halfZ - z
  if (west >= blendWidth && east >= blendWidth && north >= blendWidth && south >= blendWidth) return 1
  const edge = Math.min(
    neighbors.west ? Infinity : west, neighbors.east ? Infinity : east,
    neighbors.north ? Infinity : north, neighbors.south ? Infinity : south,
    neighbors.north && neighbors.west && !neighbors.northWest ? Math.hypot(west, north) : Infinity,
    neighbors.north && neighbors.east && !neighbors.northEast ? Math.hypot(east, north) : Infinity,
    neighbors.south && neighbors.west && !neighbors.southWest ? Math.hypot(west, south) : Infinity,
    neighbors.south && neighbors.east && !neighbors.southEast ? Math.hypot(east, south) : Infinity,
  )
  return Math.max(0, Math.min(1, edge / blendWidth))
}

function reblendRegionalPatch(patch: TerrainDetailPatch, neighbors: TileNeighbors, exaggeration: number): TerrainDetailPatch {
  const samples = patch.regionalSamples
  if (!samples) throw new Error('Regional terrain samples are unavailable.')
  const geometry = patch.geometry.clone()
  try {
    const positions = geometry.getAttribute('position')
    let missingSamples = 0
    for (let i = 0; i < positions.count; i++) {
      if (samples.x[i] + samples.halfX >= samples.blendWidth && samples.halfX - samples.x[i] >= samples.blendWidth &&
          samples.z[i] + samples.halfZ >= samples.blendWidth && samples.halfZ - samples.z[i] >= samples.blendWidth) {
        if (!Number.isFinite(samples.fine[i])) missingSamples++
        continue
      }
      const weight = regionalWeight(samples.x[i], samples.z[i], samples.halfX, samples.halfZ, samples.blendWidth, neighbors)
      const fine = samples.fine[i]
      if (weight > 0 && !Number.isFinite(fine)) missingSamples++
      positions.setY(i, (Number.isFinite(fine) ? samples.base[i] + (fine - samples.base[i]) * weight : samples.base[i]) * exaggeration)
    }
    positions.needsUpdate = true
    const baseNormals = computeDetailNormals(geometry)
    return { ...patch, geometry, missingSamples, baseNormals }
  } catch (reason: unknown) {
    geometry.dispose()
    throw reason
  }
}

function stitchRegionalNormals(patches: TerrainDetailPatch[], tiles: RegionalTile[], previous: RegionalDetails | null, created: TerrainDetailPatch[]) {
  const boundaries = new Map<string, { patch: number; vertex: number }[]>()
  const normals = patches.map((patch) => {
    if (!patch.baseNormals || !patch.regionalSamples) throw new Error('Regional terrain normals are unavailable.')
    return patch.baseNormals.slice()
  })
  for (let patchIndex = 0; patchIndex < patches.length; patchIndex++) {
    const patch = patches[patchIndex]
    const samples = patch.regionalSamples!
    const positions = patch.geometry.getAttribute('position')
    for (let vertex = 0; vertex < positions.count; vertex++) {
      if (Math.abs(Math.abs(samples.x[vertex]) - samples.halfX) > 1e-6 &&
          Math.abs(Math.abs(samples.z[vertex]) - samples.halfZ) > 1e-6) continue
      const key = `${positions.getX(vertex)},${positions.getZ(vertex)}`
      const group = boundaries.get(key) ?? []
      group.push({ patch: patchIndex, vertex })
      boundaries.set(key, group)
    }
  }
  for (const group of boundaries.values()) {
    const visited = new Set<number>()
    for (let start = 0; start < group.length; start++) {
      if (visited.has(start)) continue
      const connected = [start]
      visited.add(start)
      for (let i = 0; i < connected.length; i++) {
        const id = tiles[group[connected[i]].patch].id
        for (let next = 0; next < group.length; next++) {
          if (visited.has(next)) continue
          const other = tiles[group[next].patch].id
          if (Math.abs(id.row - other.row) + Math.abs(id.column - other.column) === 1) {
            connected.push(next)
            visited.add(next)
          }
        }
      }
      if (connected.length < 2) continue
      let x = 0
      let y = 0
      let z = 0
      for (const member of connected) {
        const { patch, vertex } = group[member]
        const base = patches[patch].baseNormals!
        x += base[vertex * 3]
        y += base[vertex * 3 + 1]
        z += base[vertex * 3 + 2]
      }
      const length = Math.hypot(x, y, z)
      if (length === 0) continue
      for (const member of connected) {
        const { patch, vertex } = group[member]
        normals[patch][vertex * 3] = x / length
        normals[patch][vertex * 3 + 1] = y / length
        normals[patch][vertex * 3 + 2] = z / length
      }
    }
  }
  const previousGeometry = new Set(previous?.patches.map((patch) => patch.geometry))
  for (let i = 0; i < patches.length; i++) {
    const current = patches[i].geometry.getAttribute('normal').array
    const next = normals[i]
    let changed = false
    for (let j = 0; j < next.length; j++) {
      if (next[j] !== current[j]) { changed = true; break }
    }
    if (!changed) continue
    if (previousGeometry.has(patches[i].geometry)) {
      const patch = { ...patches[i], geometry: patches[i].geometry.clone() }
      created.push(patch)
      patches[i] = patch
    }
    patches[i].geometry.setAttribute('normal', new BufferAttribute(next, 3))
  }
}

function sampleRegionalHeight(heights: Float32Array, grid: TerrainGrid, column: number, row: number): number | null {
  const epsilon = 1e-7
  if (column < -epsilon || column > grid.width - 1 + epsilon || row < -epsilon || row > grid.height - 1 + epsilon) return null
  column = Math.max(0, Math.min(grid.width - 1, column))
  row = Math.max(0, Math.min(grid.height - 1, row))
  const edgeColumn = column < epsilon ? 0 : column > grid.width - 1 - epsilon ? grid.width - 1 : null
  const edgeRow = row < epsilon ? 0 : row > grid.height - 1 - epsilon ? grid.height - 1 : null
  if (edgeColumn === null && edgeRow === null) return sampleTerrainHeight(heights, grid, column, row)
  const coordinate = edgeColumn === null ? column : row
  const last = edgeColumn === null ? grid.width - 1 : grid.height - 1
  const start = Math.min(Math.floor(coordinate), last - 1)
  const fraction = coordinate - start
  const first = edgeColumn === null ? heights[edgeRow! * grid.width + start] : heights[start * grid.width + edgeColumn]
  const second = edgeColumn === null ? heights[edgeRow! * grid.width + start + 1] : heights[(start + 1) * grid.width + edgeColumn]
  if (fraction >= 1 - epsilon) return Number.isFinite(second) && second !== grid.noData ? second : null
  if (!Number.isFinite(first) || first === grid.noData || (fraction > epsilon && (!Number.isFinite(second) || second === grid.noData))) return null
  if (fraction <= epsilon) return first
  return first * (1 - fraction) + second * fraction
}

function validateSharedEdge(tile: RegionalTile, neighbor: RegionalTile, horizontal: boolean) {
  const a = tile.grid
  const b = neighbor.grid
  if (tile.heights.length !== a.width * a.height || neighbor.heights.length !== b.width * b.height) {
    throw new Error('Invalid terrain detail grid.')
  }
  const expectedEast = tile.origin.easting + (a.width - 1) * a.spacingX
  const expectedSouth = tile.origin.northing - (a.height - 1) * a.spacingZ
  if (a.width !== b.width || a.height !== b.height || a.spacingX !== b.spacingX || a.spacingZ !== b.spacingZ || a.noData !== b.noData ||
      Math.abs(neighbor.origin.easting - (horizontal ? expectedEast : tile.origin.easting)) > 1e-6 ||
      Math.abs(neighbor.origin.northing - (horizontal ? tile.origin.northing : expectedSouth)) > 1e-6) {
    throw new Error('Adjacent regional terrain grids do not align.')
  }
  const count = horizontal ? a.height : a.width
  for (let i = 0; i < count; i++) {
    const first = tile.heights[horizontal ? i * a.width + a.width - 1 : (a.height - 1) * a.width + i]
    const second = neighbor.heights[horizontal ? i * b.width : i]
    if (!Number.isFinite(first) || first !== second) throw new Error('Adjacent regional terrain edges do not match.')
  }
}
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
    const tileMap = new Map(tiles.map((tile) => [`${tile.id.row},${tile.id.column}`, tile]))
    for (const tile of tiles) {
      const east = tileMap.get(`${tile.id.row},${tile.id.column + 1}`)
      const south = tileMap.get(`${tile.id.row + 1},${tile.id.column}`)
      if (east) validateSharedEdge(tile, east, true)
      if (south) validateSharedEdge(tile, south, false)
    }
    for (const tile of tiles) {
      const { row, column } = tile.id
      const has = (dr: number, dc: number) => tileMap.has(`${row + dr},${column + dc}`)
      const neighbors: TileNeighbors = {
        north: has(-1, 0), east: has(0, 1), south: has(1, 0), west: has(0, -1),
        northWest: has(-1, -1), northEast: has(-1, 1), southWest: has(1, -1), southEast: has(1, 1),
      }
      const neighborKey = Object.values(neighbors).map(Number).join('')
      const candidate = compatible ? previous.patches[previous.tiles.indexOf(tile)] : undefined
      const reused = candidate?.neighborKey === neighborKey ? candidate : undefined
      const patch = reused ?? {
        ...(candidate
          ? reblendRegionalPatch(candidate, neighbors, exaggeration)
          : buildTerrainDetail(heights, overview, origin, tile.heights, tile.grid, tile.origin, exaggeration, true, 1, neighbors)),
        neighborKey,
      }
      if (!reused) created.push(patch)
      patches.push(patch)
    }
    stitchRegionalNormals(patches, tiles, previous, created)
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

export function buildTerrainDetail(
  overviewHeights: Float32Array,
  overview: TerrainGrid,
  overviewOrigin: TerrainOrigin,
  detailHeights: Float32Array,
  detail: TerrainGrid,
  detailOrigin: TerrainOrigin,
  exaggeration: number,
  allowMissingDetail = false,
  blendSamples = 2,
  neighbors?: TileNeighbors,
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
  if (!Number.isFinite(exaggeration) || exaggeration <= 0 || !Number.isFinite(blendSamples) || blendSamples <= 0) {
    throw new Error('Invalid terrain detail exaggeration or blend width.')
  }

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
  const blendWidth = Math.max(overview.spacingX, overview.spacingZ) * blendSamples
  const cellsX = maxCol - minCol + 1
  const cellsZ = maxRow - minRow + 1
  const vertexWidth = cellsX * divisionsX + 1
  const maxVertices = vertexWidth * (cellsZ * divisionsZ + 1)
  const positions = new Float32Array(maxVertices * 3)
  const regionalSamples: RegionalSamples | undefined = neighbors ? {
    base: new Float64Array(maxVertices), fine: new Float64Array(maxVertices),
    x: new Float64Array(maxVertices), z: new Float64Array(maxVertices),
    halfX: detailHalfX, halfZ: detailHalfZ, blendWidth,
  } : undefined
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
          const weight = neighbors
            ? regionalWeight(localX, localZ, detailHalfX, detailHalfZ, blendWidth, neighbors)
            : Math.max(0, Math.min(1, Math.min(detailHalfX - Math.abs(localX), detailHalfZ - Math.abs(localZ)) / blendWidth))
          const fine = weight > 0 || neighbors
            ? (neighbors ? sampleRegionalHeight : sampleTerrainHeight)(detailHeights, detail, (localX + detailHalfX) / detail.spacingX, (localZ + detailHalfZ) / detail.spacingZ)
            : null
          if (weight > 0 && fine === null) {
            if (!allowMissingDetail) throw new Error('Detail terrain has missing samples inside the preview extent.')
            missingSamples++
          }
          const elevation = fine === null ? base : base + (fine - base) * weight
          const index = vertexCount++
          if (regionalSamples) {
            regionalSamples.base[index] = base
            regionalSamples.fine[index] = fine ?? NaN
            regionalSamples.x[index] = localX
            regionalSamples.z[index] = localZ
          }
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
  const baseNormals = computeDetailNormals(geometry)
  return { geometry, replacedCells, missingSamples, regionalSamples, baseNormals: neighbors ? baseNormals : undefined }
}
