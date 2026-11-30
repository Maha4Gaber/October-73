import { BufferAttribute, BufferGeometry, Float32BufferAttribute, Uint32BufferAttribute } from 'three'

export const terrainGridSize = 257
export const terrainSpacingMetres = 57.246382419094786

export type TerrainGrid = {
  width: number
  height: number
  spacingX: number
  spacingZ: number
  noData?: number
}

export function computeTerrainNormals(geometry: BufferGeometry): Float32Array {
  const positions = geometry.getAttribute('position')
  const indices = geometry.getIndex()
  if (!(positions instanceof BufferAttribute) || !(positions.array instanceof Float32Array) ||
      !indices || !(indices.array instanceof Uint32Array)) {
    throw new Error('Invalid terrain geometry for normals.')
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

export function sampleTerrainHeight(heights: Float32Array, grid: TerrainGrid, column: number, row: number): number | null {
  const { width, height, noData } = grid
  if (!Number.isFinite(column) || !Number.isFinite(row) || column < 0 || column > width - 1 || row < 0 || row > height - 1) return null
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

export function decodeHeights(buffer: ArrayBuffer, width: number, height = width): Float32Array {
  const expectedBytes = width * height * 4
  if (!Number.isInteger(width) || width < 2 || !Number.isInteger(height) || height < 2 || buffer.byteLength !== expectedBytes) {
    throw new Error('Invalid terrain heightmap dimensions or byte length.')
  }

  const view = new DataView(buffer)
  const heights = new Float32Array(width * height)
  for (let i = 0; i < heights.length; i++) {
    const height = view.getFloat32(i * 4, true)
    if (!Number.isFinite(height)) throw new Error(`Invalid elevation at sample ${i}.`)
    heights[i] = height
  }
  return heights
}

export function buildTerrainGeometry(
  heights: Float32Array,
  grid: TerrainGrid,
  exaggeration: number,
  replacedCells?: ReadonlySet<number>,
): BufferGeometry {
  const { width, height, spacingX, spacingZ, noData } = grid
  if (
    !Number.isInteger(width) || width < 2 || !Number.isInteger(height) || height < 2 ||
    heights.length !== width * height ||
    !Number.isFinite(spacingX) || spacingX <= 0 || !Number.isFinite(spacingZ) || spacingZ <= 0 ||
    (noData !== undefined && !Number.isFinite(noData)) ||
    !Number.isFinite(exaggeration) || exaggeration <= 0
  ) {
    throw new Error('Invalid terrain geometry parameters.')
  }

  const positions = new Float32Array(width * height * 3)
  const uvs = new Float32Array(width * height * 2)
  const indices = new Uint32Array((width - 1) * (height - 1) * 6)
  const halfX = (width - 1) * spacingX / 2
  const halfZ = (height - 1) * spacingZ / 2
  for (let row = 0; row < height; row++) {
    for (let col = 0; col < width; col++) {
      const sample = row * width + col
      if (!Number.isFinite(heights[sample])) throw new Error(`Invalid elevation at sample ${sample}.`)
      positions[sample * 3] = col * spacingX - halfX
      positions[sample * 3 + 1] = heights[sample] === noData ? 0 : heights[sample] * exaggeration
      positions[sample * 3 + 2] = row * spacingZ - halfZ
      uvs[sample * 2] = col / (width - 1)
      uvs[sample * 2 + 1] = 1 - row / (height - 1)
      if (!Number.isFinite(positions[sample * 3]) || !Number.isFinite(positions[sample * 3 + 1]) || !Number.isFinite(positions[sample * 3 + 2])) {
        throw new Error(`Terrain position is out of range at sample ${sample}.`)
      }
    }
  }
  let offset = 0
  for (let row = 0; row < height - 1; row++) {
    for (let col = 0; col < width - 1; col++) {
      if (replacedCells?.has(row * (width - 1) + col)) continue
      const nw = row * width + col
      const ne = nw + 1
      const sw = nw + width
      const se = sw + 1
      if (heights[nw] !== noData && heights[sw] !== noData && heights[ne] !== noData) {
        indices[offset++] = nw
        indices[offset++] = sw
        indices[offset++] = ne
      }
      if (heights[ne] !== noData && heights[sw] !== noData && heights[se] !== noData) {
        indices[offset++] = ne
        indices[offset++] = sw
        indices[offset++] = se
      }
    }
  }
  if (offset === 0) throw new Error('The terrain heightmap has no valid triangles.')
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setIndex(new Uint32BufferAttribute(indices.subarray(0, offset), 1))
  computeTerrainNormals(geometry)
  return geometry
}
