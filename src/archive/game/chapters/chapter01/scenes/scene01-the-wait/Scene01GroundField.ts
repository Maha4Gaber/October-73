import { Float32BufferAttribute, BufferGeometry, Uint32BufferAttribute } from 'three'
import { computeTerrainNormals } from '../../../../../../world/terrain'
import { FAYID_FACILITIES, FAYID_ROUTES } from '../../../../../../world/fayid/FayidMasterplan'
import type { FayidFacility, FayidRoute } from '../../../../../../world/fayid/FayidMasterplan'
import { WIND_DIRECTION } from '../../../../../../world/wind'
import { scene01GroundHeightAt } from './Scene01Terrain'
import type { Scene01TerrainData } from './Scene01Terrain'

export type Scene01GroundField = {
  heightAt: (x: number, z: number) => number
  detailAt: (x: number, z: number) => number
  developedMaskAt: (x: number, z: number) => number
  halfExtent: readonly [x: number, z: number]
}

const MASK_BOUNDS = { minX: -740, maxX: 700, minZ: -540, maxZ: 540 }
const MASK_CELL = 5
const MASK_NEAR = 6
const MASK_FAR = 48
const CORE_BOUNDS = { minX: -720, maxX: 680, minZ: -520, maxZ: 520 }
const CORE_STEP = 8

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function hash(ix: number, iz: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iz, 668265263) ^ 0x5bd1e995
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

function valueNoise(x: number, z: number): number {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const fx = x - ix
  const fz = z - iz
  const sx = fx * fx * (3 - 2 * fx)
  const sz = fz * fz * (3 - 2 * fz)
  const a = hash(ix, iz)
  const b = hash(ix + 1, iz)
  const c = hash(ix, iz + 1)
  const d = hash(ix + 1, iz + 1)
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz
}

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
  return p1 + 0.5 * t * (p2 - p0 + t * (2 * p0 - 5 * p1 + 4 * p2 - p3 + t * (3 * (p1 - p2) + p3 - p0)))
}

function distanceToSegment(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax
  const dz = bz - az
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lengthSquared))
  return Math.hypot(px - (ax + dx * t), pz - (az + dz * t))
}

type GroundLayout = { facilities: readonly FayidFacility[]; routes: readonly FayidRoute[] }

function distanceToDevelopedArea(x: number, z: number, layout: GroundLayout): number {
  let best = Infinity
  for (const facility of layout.facilities) {
    const dx = Math.max(Math.abs(x - facility.center[0]) - facility.footprint[0] / 2, 0)
    const dz = Math.max(Math.abs(z - facility.center[1]) - facility.footprint[1] / 2, 0)
    best = Math.min(best, Math.hypot(dx, dz))
  }
  for (const route of layout.routes) {
    for (let index = 1; index < route.points.length; index += 1) {
      const [ax, az] = route.points[index - 1]
      const [bx, bz] = route.points[index]
      best = Math.min(best, distanceToSegment(x, z, ax, az, bx, bz) - route.width / 2)
    }
  }
  return best
}

const maskColumns = Math.floor((MASK_BOUNDS.maxX - MASK_BOUNDS.minX) / MASK_CELL) + 1
const maskRows = Math.floor((MASK_BOUNDS.maxZ - MASK_BOUNDS.minZ) / MASK_CELL) + 1

function buildDevelopedMask(layout: GroundLayout): Float32Array {
  const mask = new Float32Array(maskColumns * maskRows)
  for (let row = 0; row < maskRows; row += 1) {
    for (let column = 0; column < maskColumns; column += 1) {
      const distance = distanceToDevelopedArea(
        MASK_BOUNDS.minX + column * MASK_CELL,
        MASK_BOUNDS.minZ + row * MASK_CELL,
        layout,
      )
      mask[row * maskColumns + column] = smoothstep(MASK_NEAR, MASK_FAR, distance)
    }
  }
  return mask
}

function sampleMask(mask: Float32Array, x: number, z: number): number {
  const column = (x - MASK_BOUNDS.minX) / MASK_CELL
  const row = (z - MASK_BOUNDS.minZ) / MASK_CELL
  if (column < 0 || row < 0 || column > maskColumns - 1 || row > maskRows - 1) return 1
  const c = Math.min(Math.floor(column), maskColumns - 2)
  const r = Math.min(Math.floor(row), maskRows - 2)
  const fx = column - c
  const fz = row - r
  const a = mask[r * maskColumns + c]
  const b = mask[r * maskColumns + c + 1]
  const d = mask[(r + 1) * maskColumns + c]
  const e = mask[(r + 1) * maskColumns + c + 1]
  return a + (b - a) * fx + (d - a) * fz + (a - b - d + e) * fx * fz
}

let defaultMask: Float32Array | undefined

// 0 inside or beside runways, roads and buildings (kept as authored), 1 in open desert.
export function sampleDevelopedMask(x: number, z: number): number {
  defaultMask ??= buildDevelopedMask({ facilities: FAYID_FACILITIES, routes: FAYID_ROUTES })
  return sampleMask(defaultMask, x, z)
}

// Wind-aligned dune and ripple relief in metres, long enough to survive the 8 m mesh spacing.
export function sampleDesertDetail(x: number, z: number): number {
  const [windX, windZ] = WIND_DIRECTION
  const along = x * windX + z * windZ
  const across = -x * windZ + z * windX
  const dunes = (valueNoise(along / 70, across / 210) - 0.5) * 2.2
  const waves = (valueNoise(along / 28 + 11.3, across / 85 + 4.1) - 0.5) * 0.7
  const roughness = (valueNoise(x / 24 + 31.7, z / 24 + 9.9) - 0.5) * 0.22
  return dunes + waves + roughness
}

export function createScene01GroundField(terrain: Scene01TerrainData, layout?: GroundLayout): Scene01GroundField {
  const { grid } = terrain
  const mask = layout ? buildDevelopedMask(layout) : null
  const developedMaskAt = mask ? (x: number, z: number) => sampleMask(mask, x, z) : sampleDevelopedMask
  const halfX = (grid.width - 1) * grid.spacingX / 2
  const halfZ = (grid.height - 1) * grid.spacingZ / 2
  const noData = grid.noData
  const last = grid.width - 1

  const smoothElevationAt = (x: number, z: number): number => {
    const cx = Math.min(halfX, Math.max(-halfX, x))
    const cz = Math.min(halfZ, Math.max(-halfZ, z))
    const column = cx / grid.spacingX + last / 2
    const row = cz / grid.spacingZ + (grid.height - 1) / 2
    const c = Math.min(Math.floor(column), grid.width - 2)
    const r = Math.min(Math.floor(row), grid.height - 2)
    const fx = column - c
    const fz = row - r
    const rows: number[] = []
    for (let dr = -1; dr <= 2; dr += 1) {
      const rr = Math.min(grid.height - 1, Math.max(0, r + dr))
      const samples: number[] = []
      for (let dc = -1; dc <= 2; dc += 1) {
        const cc = Math.min(grid.width - 1, Math.max(0, c + dc))
        const value = terrain.heights[rr * grid.width + cc]
        if (value === noData) return scene01GroundHeightAt(terrain, cx, cz)
        samples.push(value)
      }
      rows.push(catmullRom(samples[0], samples[1], samples[2], samples[3], fx))
    }
    return catmullRom(rows[0], rows[1], rows[2], rows[3], fz)
  }

  return {
    heightAt: (x, z) => smoothElevationAt(x, z) + sampleDesertDetail(x, z) * developedMaskAt(x, z),
    detailAt: sampleDesertDetail,
    developedMaskAt,
    halfExtent: [halfX, halfZ],
  }
}

function buildAxis(coreMin: number, coreMax: number, half: number): number[] {
  const positions: number[] = []
  for (let value = coreMin; value <= coreMax + 1e-6; value += CORE_STEP) positions.push(value)
  let step = CORE_STEP
  let right = coreMax
  while (right < half - 1) {
    step *= 1.3
    right = Math.min(half, right + step)
    positions.push(right)
  }
  let left = coreMin
  step = CORE_STEP
  const leading: number[] = []
  while (left > -half + 1) {
    step *= 1.3
    left = Math.max(-half, left - step)
    leading.unshift(left)
  }
  return [...leading, ...positions]
}

export function buildScene01GroundGeometry(field: Scene01GroundField): BufferGeometry {
  const [halfX, halfZ] = field.halfExtent
  const xs = buildAxis(CORE_BOUNDS.minX, CORE_BOUNDS.maxX, halfX)
  const zs = buildAxis(CORE_BOUNDS.minZ, CORE_BOUNDS.maxZ, halfZ)
  const width = xs.length
  const height = zs.length
  const positions = new Float32Array(width * height * 3)
  const uvs = new Float32Array(width * height * 2)
  const colors = new Float32Array(width * height * 3)

  for (let row = 0; row < height; row += 1) {
    for (let column = 0; column < width; column += 1) {
      const index = row * width + column
      const x = xs[column]
      const z = zs[row]
      let y: number
      try {
        y = field.heightAt(x, z)
      } catch {
        y = 0
      }
      positions[index * 3] = x
      positions[index * 3 + 1] = y
      positions[index * 3 + 2] = z
      uvs[index * 2] = (x + halfX) / (2 * halfX)
      uvs[index * 2 + 1] = 1 - (z + halfZ) / (2 * halfZ)

      // Large-scale tint: pale wind-blown sand on crests, darker packed ground in hollows and developed areas.
      const detail = field.detailAt(x, z)
      const mask = field.developedMaskAt(x, z)
      const patch = valueNoise(x / 190 + 5.2, z / 190 + 17.9)
      const warm = 0.9 + patch * 0.22 + Math.max(-0.12, Math.min(0.14, detail * 0.09)) * mask
      const packed = 1 - mask
      colors[index * 3] = warm * (1 - packed * 0.12)
      colors[index * 3 + 1] = warm * (0.96 - packed * 0.13 - patch * 0.04)
      colors[index * 3 + 2] = warm * (0.86 - packed * 0.12 - patch * 0.08)
    }
  }

  const indices = new Uint32Array((width - 1) * (height - 1) * 6)
  let offset = 0
  for (let row = 0; row < height - 1; row += 1) {
    for (let column = 0; column < width - 1; column += 1) {
      const nw = row * width + column
      const ne = nw + 1
      const sw = nw + width
      const se = sw + 1
      indices[offset++] = nw
      indices[offset++] = sw
      indices[offset++] = ne
      indices[offset++] = ne
      indices[offset++] = sw
      indices[offset++] = se
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(new Uint32BufferAttribute(indices, 1))
  computeTerrainNormals(geometry)
  return geometry
}
