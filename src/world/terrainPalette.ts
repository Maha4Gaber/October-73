import { BufferAttribute, Color, Float32BufferAttribute, type BufferGeometry } from 'three'
import type { TerrainOrigin } from './terrainLines'

const drySoil = new Color('#aa936f')
const sand = new Color('#c3ae87')
const scrub = new Color('#8e8d68')
const exposedGround = new Color('#81745f')

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

function latticeValue(x: number, z: number): number {
  let value = Math.imul(Math.floor(x), 374761393) + Math.imul(Math.floor(z), 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

function valueNoise(x: number, z: number): number {
  const x0 = Math.floor(x)
  const z0 = Math.floor(z)
  const fx = x - x0
  const fz = z - z0
  const sx = fx * fx * (3 - 2 * fx)
  const sz = fz * fz * (3 - 2 * fz)
  const north = latticeValue(x0, z0) * (1 - sx) + latticeValue(x0 + 1, z0) * sx
  const south = latticeValue(x0, z0 + 1) * (1 - sx) + latticeValue(x0 + 1, z0 + 1) * sx
  return north * (1 - sz) + south * sz
}

export function buildTerrainVertexColors(
  geometry: BufferGeometry,
  origin: TerrainOrigin,
  exaggeration: number,
): Float32Array {
  const positions = geometry.getAttribute('position')
  const normals = geometry.getAttribute('normal')
  if (!(positions instanceof BufferAttribute) || !(positions.array instanceof Float32Array) ||
      !(normals instanceof BufferAttribute) || !(normals.array instanceof Float32Array) ||
      normals.count !== positions.count || !Number.isFinite(origin.easting) || !Number.isFinite(origin.northing) ||
      !Number.isFinite(exaggeration) || exaggeration <= 0) {
    throw new Error('Invalid terrain palette inputs.')
  }

  const colors = new Float32Array(positions.count * 3)
  const position = positions.array
  const normal = normals.array
  const output = new Color()
  for (let i = 0; i < positions.count; i++) {
    const east = origin.easting + position[i * 3]
    const north = origin.northing - position[i * 3 + 2]
    const nx = normal[i * 3]
    const ny = normal[i * 3 + 1]
    const nz = normal[i * 3 + 2]
    const slope = Math.atan2(Math.hypot(nx, nz), Math.max(0, ny) * exaggeration) * 180 / Math.PI
    const broadVariation = valueNoise(east / 900, north / 900) * 0.65 + valueNoise(east / 330, north / 330) * 0.35
    const scrubWeight = smoothstep(0.76, 0.91, broadVariation) * (1 - smoothstep(12, 35, slope)) * 0.24
    const sandWeight = (0.12 + broadVariation * 0.26) * (1 - scrubWeight)
    const exposedWeight = smoothstep(18, 38, slope) * 0.36

    output.copy(drySoil)
      .lerp(sand, sandWeight)
      .lerp(scrub, scrubWeight)
      .lerp(exposedGround, exposedWeight)
    colors[i * 3] = output.r
    colors[i * 3 + 1] = output.g
    colors[i * 3 + 2] = output.b
  }
  return colors
}

export function applyTerrainPalette(geometry: BufferGeometry, origin: TerrainOrigin, exaggeration: number): void {
  geometry.setAttribute('color', new Float32BufferAttribute(buildTerrainVertexColors(geometry, origin, exaggeration), 3))
}
