import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  MeshStandardMaterial,
  PlaneGeometry,
  Uint32BufferAttribute,
} from 'three'
import type { FayidPoint } from './FayidMasterplan'

export const FAYID_SAND_TEXTURE_TILE_METRES = 1.5

export const FAYID_SURFACE_KINDS = [
  'runway',
  'taxiway',
  'apron',
  'vehicle-road',
  'compacted-earth',
  'loose-sand',
  'gravel',
  'foundation',
  'courtyard',
  'maintenance',
] as const

export type FayidSurfaceKind = (typeof FAYID_SURFACE_KINDS)[number]
export type FayidSurfaceHeightAt = (x: number, z: number) => number

export function getFayidSandTextureRepeat(width: number, depth: number): readonly [number, number] {
  if (![width, depth].every(Number.isFinite) || width <= 0 || depth <= 0) {
    throw new Error('Invalid Fayid sand texture surface dimensions.')
  }
  return [
    width / FAYID_SAND_TEXTURE_TILE_METRES,
    depth / FAYID_SAND_TEXTURE_TILE_METRES,
  ]
}

function sampleSurfaceHeight(heightAt: FayidSurfaceHeightAt, x: number, z: number): number {
  const height = heightAt(x, z)
  if (!Number.isFinite(height)) throw new Error('Invalid Fayid surface height sample.')
  return height
}

type SurfaceStyle = {
  color: string
  roughness: number
  variation: number
}

export const FAYID_SURFACE_STYLES: Record<FayidSurfaceKind, SurfaceStyle> = {
  runway: { color: '#555b5d', roughness: 0.94, variation: 0.1 },
  taxiway: { color: '#686e6e', roughness: 0.92, variation: 0.085 },
  apron: { color: '#99958a', roughness: 0.96, variation: 0.075 },
  'vehicle-road': { color: '#777064', roughness: 0.98, variation: 0.11 },
  'compacted-earth': { color: '#97866a', roughness: 0.99, variation: 0.12 },
  'loose-sand': { color: '#b7a17b', roughness: 1, variation: 0.9 },
  gravel: { color: '#8a8577', roughness: 0.99, variation: 0.12 },
  foundation: { color: '#898579', roughness: 0.97, variation: 0.055 },
  courtyard: { color: '#aaa28f', roughness: 0.97, variation: 0.065 },
  maintenance: { color: '#8e8b81', roughness: 0.96, variation: 0.08 },
}

export function createFayidSurfaceMaterials(): Record<FayidSurfaceKind, MeshStandardMaterial> {
  return {
    runway: createMaterial('runway'),
    taxiway: createMaterial('taxiway'),
    apron: createMaterial('apron'),
    'vehicle-road': createMaterial('vehicle-road'),
    'compacted-earth': createMaterial('compacted-earth'),
    'loose-sand': createMaterial('loose-sand'),
    gravel: createMaterial('gravel'),
    foundation: createMaterial('foundation'),
    courtyard: createMaterial('courtyard'),
    maintenance: createMaterial('maintenance'),
  }
}

function createMaterial(kind: FayidSurfaceKind): MeshStandardMaterial {
  const { roughness } = FAYID_SURFACE_STYLES[kind]
  return new MeshStandardMaterial({
    color: kind === 'loose-sand' ? FAYID_SURFACE_STYLES[kind].color : '#ffffff',
    roughness,
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
}

function latticeValue(x: number, z: number, seed: number): number {
  let value = Math.imul(x ^ seed, 374761393) ^ Math.imul(z + seed, 668265263)
  value = Math.imul(value ^ (value >>> 13), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

function valueNoise(x: number, z: number, seed: number): number {
  const x0 = Math.floor(x)
  const z0 = Math.floor(z)
  const fx = x - x0
  const fz = z - z0
  const sx = fx * fx * (3 - 2 * fx)
  const sz = fz * fz * (3 - 2 * fz)
  const north = latticeValue(x0, z0, seed) * (1 - sx) + latticeValue(x0 + 1, z0, seed) * sx
  const south = latticeValue(x0, z0 + 1, seed) * (1 - sx) + latticeValue(x0 + 1, z0 + 1, seed) * sx
  return north * (1 - sz) + south * sz
}

function surfaceColor(kind: FayidSurfaceKind, x: number, z: number, wear = 0): Color {
  const style = FAYID_SURFACE_STYLES[kind]
  const broad = valueNoise(x / 39, z / 39, 17)
  const medium = valueNoise(x / 11, z / 11, 61)
  const fine = valueNoise(x / 3.2, z / 3.2, 113)
  const tone = broad * 0.58 + medium * 0.3 + fine * 0.12
  const variation = 1 + (tone - 0.5) * style.variation
  const color = kind === 'loose-sand' ? new Color('#ffffff') : new Color(style.color)
  return color.multiplyScalar(variation * (1 - Math.min(0.16, wear)))
}

export function sampleFayidSurfaceColor(
  kind: FayidSurfaceKind,
  x: number,
  z: number,
  wear = 0,
): readonly [red: number, green: number, blue: number] {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(wear) || wear < 0) {
    throw new Error('Invalid Fayid surface sample.')
  }
  const color = surfaceColor(kind, x, z, wear)
  return [color.r, color.g, color.b]
}

export function buildFayidPlanarSurfaceGeometry(
  width: number,
  depth: number,
  center: FayidPoint,
  kind: FayidSurfaceKind,
  spacing = 6,
  heightAt?: FayidSurfaceHeightAt,
): PlaneGeometry {
  if (![width, depth, ...center, spacing].every(Number.isFinite) || width <= 0 || depth <= 0 || spacing <= 0) {
    throw new Error('Invalid Fayid planar surface geometry.')
  }
  const geometry = new PlaneGeometry(
    width,
    depth,
    Math.ceil(width / spacing),
    Math.ceil(depth / spacing),
  )
  geometry.rotateX(-Math.PI / 2)
  const positions = geometry.getAttribute('position')
  const colors = new Float32Array(positions.count * 3)
  for (let index = 0; index < positions.count; index++) {
    const x = center[0] + positions.getX(index)
    const z = center[1] + positions.getZ(index)
    const color = surfaceColor(
      kind,
      x,
      z,
    )
    if (heightAt) positions.setY(index, sampleSurfaceHeight(heightAt, x, z))
    colors[index * 3] = color.r
    colors[index * 3 + 1] = color.g
    colors[index * 3 + 2] = color.b
  }
  positions.needsUpdate = true
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  return geometry
}

function buildRibbonGeometry(
  paths: readonly (readonly FayidPoint[])[],
  width: number,
  y: number,
  heightAt?: FayidSurfaceHeightAt,
  origin: FayidPoint = [0, 0],
): BufferGeometry {
  const positions: number[] = []
  const indices: number[] = []
  let vertexOffset = 0
  const surfaceY = (x: number, z: number) => y + (heightAt
    ? sampleSurfaceHeight(heightAt, origin[0] + x, origin[1] + z)
    : 0)
  for (const path of paths) {
    for (let index = 1; index < path.length; index++) {
      const start = path[index - 1]
      const end = path[index]
      const dx = end[0] - start[0]
      const dz = end[1] - start[1]
      const length = Math.hypot(dx, dz)
      if (length === 0) continue
      const nx = -dz / length * width / 2
      const nz = dx / length * width / 2
      positions.push(
        start[0] + nx, surfaceY(start[0] + nx, start[1] + nz), start[1] + nz,
        start[0] - nx, surfaceY(start[0] - nx, start[1] - nz), start[1] - nz,
        end[0] + nx, surfaceY(end[0] + nx, end[1] + nz), end[1] + nz,
        end[0] - nx, surfaceY(end[0] - nx, end[1] - nz), end[1] - nz,
      )
      indices.push(
        vertexOffset, vertexOffset + 2, vertexOffset + 1,
        vertexOffset + 1, vertexOffset + 2, vertexOffset + 3,
      )
      vertexOffset += 4
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()
  return geometry
}

function seeded(seed: number, index: number, channel: number): number {
  return latticeValue(index, channel, seed)
}

export function buildFayidConcreteJointGeometry(
  width: number,
  depth: number,
  seed: number,
  heightAt?: FayidSurfaceHeightAt,
  center: FayidPoint = [0, 0],
): BufferGeometry {
  if (![width, depth, seed].every(Number.isFinite) || width <= 0 || depth <= 0) {
    throw new Error('Invalid Fayid concrete joint geometry.')
  }
  const paths: FayidPoint[][] = []
  let x = -width / 2 + 5 + seeded(seed, 0, 0) * 2
  let column = 0
  while (x < width / 2 - 3) {
    const path: FayidPoint[] = []
    for (let z = -depth / 2; z <= depth / 2; z += 8) {
      const offset = (seeded(seed, column, Math.floor(z / 8) + 1) - 0.5) * 0.18
      path.push([x + offset, Math.min(depth / 2, z)])
    }
    if (path.length > 1) paths.push(path)
    x += 6.5 + seeded(seed, column + 1, 7) * 4
    column++
  }

  let z = -depth / 2 + 5 + seeded(seed, 0, 9) * 2
  let row = 0
  while (z < depth / 2 - 3) {
    let startX = -width / 2
    let segment = 0
    while (startX < width / 2) {
      const gap = 0.18 + seeded(seed, row + segment, 13) * 0.42
      const endX = Math.min(width / 2, startX + 7 + seeded(seed, row + segment, 17) * 6)
      const offset = (seeded(seed, row, segment + 21) - 0.5) * 0.16
      if (endX > startX + gap) paths.push([[startX + gap, z + offset], [endX, z - offset]])
      startX = endX
      segment++
    }
    z += 6.5 + seeded(seed, row + 1, 25) * 4
    row++
  }
  return buildRibbonGeometry(paths, 0.035, 0, heightAt, center)
}

export function buildFayidConcreteWearGeometry(
  width: number,
  depth: number,
  seed: number,
  heightAt?: FayidSurfaceHeightAt,
  center: FayidPoint = [0, 0],
): BufferGeometry {
  if (![width, depth, seed].every(Number.isFinite) || width <= 0 || depth <= 0) {
    throw new Error('Invalid Fayid concrete wear geometry.')
  }
  const paths: FayidPoint[][] = []
  for (let crack = 0; crack < 4; crack++) {
    const startX = (seeded(seed, crack, 31) - 0.5) * width * 0.76
    const startZ = (seeded(seed, crack, 37) - 0.5) * depth * 0.7
    const length = 0.8 + seeded(seed, crack, 41) * 1.8
    const direction = seeded(seed, crack, 43) * Math.PI
    const segments = 3
    const path: FayidPoint[] = []
    for (let segment = 0; segment <= segments; segment++) {
      const progress = segment / segments
      const jitter = segment === 0 || segment === segments
        ? 0
        : (seeded(seed, crack + segment, 47) - 0.5) * 0.22
      path.push([
        Math.max(-width / 2, Math.min(width / 2, startX + Math.cos(direction) * progress * length + jitter)),
        Math.max(-depth / 2, Math.min(depth / 2, startZ + Math.sin(direction) * progress * length - jitter)),
      ])
    }
    paths.push(path)
  }
  return buildRibbonGeometry(paths, 0.018, 0, heightAt, center)
}

export function buildFayidRouteSurfaceGeometry(
  points: readonly FayidPoint[],
  width: number,
  y: number,
  kind: FayidSurfaceKind,
  heightAt?: FayidSurfaceHeightAt,
  transitionYAt?: (progress: number) => number,
): BufferGeometry {
  if (points.length < 2 || !Number.isFinite(width) || width <= 0 || !Number.isFinite(y)) {
    throw new Error('Invalid Fayid route surface geometry.')
  }
  const totalLength = points.slice(1).reduce((total, end, index) =>
    total + Math.hypot(end[0] - points[index][0], end[1] - points[index][1]), 0)
  const samples: { point: FayidPoint; progress: number }[] = []
  let distanceAlongRoute = 0
  for (let segment = 0; segment < points.length - 1; segment++) {
    const start = points[segment]
    const end = points[segment + 1]
    const length = Math.hypot(end[0] - start[0], end[1] - start[1])
    if (length === 0) throw new Error('Fayid routes cannot contain duplicate points.')
    const steps = Math.ceil(length / 4)
    for (let step = 0; step < steps; step++) {
      const progress = step / steps
      samples.push({
        point: [
          start[0] + (end[0] - start[0]) * progress,
          start[1] + (end[1] - start[1]) * progress,
        ],
        progress: (distanceAlongRoute + length * progress) / totalLength,
      })
    }
    distanceAlongRoute += length
  }
  samples.push({ point: points[points.length - 1], progress: 1 })

  const acrossSegments = Math.max(12, Math.min(40, Math.ceil(width / 0.25)))
  const positions = new Float32Array(samples.length * (acrossSegments + 1) * 3)
  const colors = new Float32Array(positions.length)
  const indices = new Uint32Array((samples.length - 1) * acrossSegments * 6)
  const baseColor = new Color()
  let vertex = 0
  for (let station = 0; station < samples.length; station++) {
    const previous = samples[Math.max(0, station - 1)].point
    const currentSample = samples[station]
    const current = currentSample.point
    const next = samples[Math.min(samples.length - 1, station + 1)].point
    const beforeLength = Math.hypot(current[0] - previous[0], current[1] - previous[1])
    const afterLength = Math.hypot(next[0] - current[0], next[1] - current[1])
    const beforeNormal: FayidPoint = station === 0
      ? [-(next[1] - current[1]) / afterLength, (next[0] - current[0]) / afterLength]
      : [-(current[1] - previous[1]) / beforeLength, (current[0] - previous[0]) / beforeLength]
    const afterNormal: FayidPoint = station === samples.length - 1
      ? beforeNormal
      : [-(next[1] - current[1]) / afterLength, (next[0] - current[0]) / afterLength]
    const sumX = beforeNormal[0] + afterNormal[0]
    const sumZ = beforeNormal[1] + afterNormal[1]
    const sumLength = Math.hypot(sumX, sumZ) || 1
    const miterX = sumX / sumLength
    const miterZ = sumZ / sumLength
    const denominator = station === 0 || station === samples.length - 1
      ? 1
      : Math.max(0.35, Math.abs(miterX * afterNormal[0] + miterZ * afterNormal[1]))
    const miterLength = Math.min(width / 2 / denominator, width * 1.25)
    for (let across = 0; across <= acrossSegments; across++) {
      const t = across / acrossSegments
      const lateral = (0.5 - t) * 2 * miterLength
      const x = current[0] + miterX * lateral
      const z = current[1] + miterZ * lateral
      positions[vertex * 3] = x
      const terrainHeight = heightAt ? sampleSurfaceHeight(heightAt, x, z) : 0
      const transitionHeight = transitionYAt?.(currentSample.progress) ?? 0
      if (!Number.isFinite(transitionHeight)) throw new Error('Invalid Fayid route transition height.')
      positions[vertex * 3 + 1] = y + terrainHeight + transitionHeight
      positions[vertex * 3 + 2] = z
      const trackOffset = kind === 'vehicle-road' ? Math.min(0.9, width * 0.22) : 0
      const trackDistance = Math.abs(Math.abs((t - 0.5) * width) - trackOffset)
      const tireWear = kind === 'vehicle-road'
        ? Math.exp(-(trackDistance * trackDistance) / (2 * 0.24 * 0.24)) * 0.08
        : 0
      baseColor.copy(surfaceColor(kind, x, z, tireWear))
      colors[vertex * 3] = baseColor.r
      colors[vertex * 3 + 1] = baseColor.g
      colors[vertex * 3 + 2] = baseColor.b
      vertex++
    }
  }

  let indexOffset = 0
  const rowLength = acrossSegments + 1
  for (let station = 0; station < samples.length - 1; station++) {
    for (let across = 0; across < acrossSegments; across++) {
      const current = station * rowLength + across
      const next = current + rowLength
      indices.set([
        current, next, current + 1,
        current + 1, next, next + 1,
      ], indexOffset)
      indexOffset += 6
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(new Uint32BufferAttribute(indices, 1))
  geometry.computeVertexNormals()
  return geometry
}
