/**
 * Map extraction: cut a rectangular region out of a Master Environment as a
 * self-contained data package.
 *
 * Coordinates and scale are preserved: one unit is one metre, the region's
 * local origin is its minimum X/Z corner and `originInMaster` records where
 * that corner sits in the source environment.
 */
import { clipRoad } from './roadGeometry.jsx'
import { clipWaterGeometry, createWaterGeometry } from './waterGeometry.jsx'

export const EXTRACTION_VERSION = '1.2.0'
export const MAX_REGION_NODES = 1025

export function normaliseBounds(manifest, bounds, stride = 1) {
  const half = manifest.extentMeters / 2
  const step = manifest.spacingMeters * stride
  const values = [bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ]
  if (values.some((value) => !Number.isFinite(value))) throw new Error('حدود المنطقة يجب أن تكون أرقامًا.')
  if (!Number.isInteger(stride) || stride < 1 || (stride & (stride - 1)) !== 0 || stride >= (1 << manifest.levels)) {
    throw new Error('معامل تخفيض الدقة يجب أن يكون قوة للعدد 2 ضمن مستويات البيئة.')
  }
  const snap = (value) => Math.round((value + half) / step) * step - half
  const result = { minX: snap(bounds.minX), maxX: snap(bounds.maxX), minZ: snap(bounds.minZ), maxZ: snap(bounds.maxZ) }
  if (result.minX < -half || result.maxX > half || result.minZ < -half || result.maxZ > half) {
    throw new Error('المنطقة خارج حدود البيئة الرئيسية.')
  }
  const nx = Math.round((result.maxX - result.minX) / step) + 1
  const nz = Math.round((result.maxZ - result.minZ) / step) + 1
  if (nx < 9 || nz < 9) throw new Error('المنطقة أصغر من ثماني خلايا في أحد الاتجاهين.')
  if (nx > MAX_REGION_NODES || nz > MAX_REGION_NODES) {
    throw new Error(`المنطقة أكبر من ${MAX_REGION_NODES - 1} خلية؛ كبّري معامل تخفيض الدقة أو صغّري المنطقة.`)
  }
  return { ...result, nx, nz, step, stride, level: Math.log2(stride) }
}

function rasterSampler(manifest, raster, channels) {
  const size = manifest.rasters.size
  const half = manifest.extentMeters / 2
  const scale = (size - 1) / manifest.extentMeters
  return (x, z, out, offset) => {
    const fx = Math.max(0, Math.min(size - 1, (x + half) * scale))
    const fz = Math.max(0, Math.min(size - 1, (z + half) * scale))
    const ix = Math.min(size - 2, Math.floor(fx))
    const iz = Math.min(size - 2, Math.floor(fz))
    const u = fx - ix
    const v = fz - iz
    const a = (iz * size + ix) * 4
    const b = a + 4
    const c = a + size * 4
    const d = c + 4
    for (let k = 0; k < channels; k += 1) {
      const top = raster[a + k] + (raster[b + k] - raster[a + k]) * u
      const bottom = raster[c + k] + (raster[d + k] - raster[c + k]) * u
      out[offset + k] = Math.round(top + (bottom - top) * v)
    }
  }
}

/**
 * @param source { manifest, store, rasters:{splatA,splatB,fields}, instanceData, roadsData, features, micro }
 * The store must already hold the needed level over the bounds (ensureArea).
 */
export function extractRegion(source, requested, { stride = 1, name = 'region', includeInstances = true } = {}) {
  const { manifest, store } = source
  const bounds = normaliseBounds(manifest, requested, stride)
  const { nx, nz, step, level } = bounds
  const half = manifest.extentMeters / 2
  const heights = new Float32Array(nx * nz)
  const cx0 = Math.round((bounds.minX + half) / step)
  const cz0 = Math.round((bounds.minZ + half) / step)
  let min = Infinity
  let max = -Infinity
  for (let row = 0; row < nz; row += 1) {
    for (let col = 0; col < nx; col += 1) {
      const height = store.nodeHeight(level, cx0 + col, cz0 + row)
      if (Number.isNaN(height)) throw new Error('بلاطات الارتفاع المطلوبة للمنطقة غير محمّلة بالكامل.')
      heights[row * nx + col] = height
      if (height < min) min = height
      if (height > max) max = height
    }
  }
  const splat = new Uint8Array(nx * nz * 8)
  const fields = new Uint8Array(nx * nz * 4)
  const sampleA = rasterSampler(manifest, source.rasters.splatA, 4)
  const sampleB = rasterSampler(manifest, source.rasters.splatB, 4)
  const sampleF = rasterSampler(manifest, source.rasters.fields, 4)
  for (let row = 0; row < nz; row += 1) {
    for (let col = 0; col < nx; col += 1) {
      const x = bounds.minX + col * step
      const z = bounds.minZ + row * step
      const index = row * nx + col
      sampleA(x, z, splat, index * 8)
      sampleB(x, z, splat, index * 8 + 4)
      sampleF(x, z, fields, index * 4)
    }
  }
  const info = manifest.instances
  const instances = []
  const counts = {}
  if (includeInstances && source.instanceData) {
    const data = source.instanceData
    const side = info.cellsPerSide
    const clamp = (value) => Math.max(0, Math.min(side - 1, value))
    for (let cz = clamp(Math.floor((bounds.minZ + half) / info.cellMeters));
      cz <= clamp(Math.floor((bounds.maxZ + half) / info.cellMeters)); cz += 1) {
      for (let cx = clamp(Math.floor((bounds.minX + half) / info.cellMeters));
        cx <= clamp(Math.floor((bounds.maxX + half) / info.cellMeters)); cx += 1) {
        const [offset, count] = info.cells[cz * side + cx]
        for (let i = offset; i < offset + count; i += 1) {
          const x = data[i * 6]
          const z = data[i * 6 + 2]
          if (x < bounds.minX || x > bounds.maxX || z < bounds.minZ || z > bounds.maxZ) continue
          const type = info.types[data[i * 6 + 5]]
          instances.push({ asset: type.asset, category: type.category, x: x - bounds.minX, y: data[i * 6 + 1],
            z: z - bounds.minZ, rotation: data[i * 6 + 3], scale: data[i * 6 + 4],
            collision: type.collide, sink: type.sink, alignToSlope: type.alignToSlope })
          counts[type.asset] = (counts[type.asset] ?? 0) + 1
        }
      }
    }
  }
  const shift = (point) => [point[0] - bounds.minX, point[1], point[2] - bounds.minZ]
  const roads = []
  for (const road of source.roadsData?.roads ?? []) {
    for (const piece of clipRoad(road, bounds)) roads.push({ ...piece, points: piece.points.map(shift) })
  }
  const decals = []
  for (const decal of source.roadsData?.decals ?? []) {
    let current = []
    for (const point of decal.points) {
      if (point[0] >= bounds.minX && point[0] <= bounds.maxX && point[1] >= bounds.minZ && point[1] <= bounds.maxZ) {
        current.push([point[0] - bounds.minX, point[1] - bounds.minZ])
      } else {
        if (current.length > 3) decals.push({ ...decal, points: current })
        current = []
      }
    }
    if (current.length > 3) decals.push({ ...decal, points: current })
  }
  const features = source.features ?? {}
  const inside = (x, z) => x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ
  const kitSites = (features.kitSites ?? []).filter((site) => inside(site.x, site.z))
    .map((site) => ({ ...site, x: site.x - bounds.minX, z: site.z - bounds.minZ,
      pad: site.pad.map(([x, z]) => [x - bounds.minX, z - bounds.minZ]) }))
  const water = []
  for (const body of features.water ?? []) {
    const geometry = createWaterGeometry(body)
    if (!geometry) throw new Error(`تعذر إنشاء هندسة المسطح المائي ${body.id ?? body.name ?? ''}.`)
    const surfacePositions = clipWaterGeometry(geometry, bounds)
    geometry.dispose()
    if (!surfacePositions.length) continue
    water.push({ ...body,
      ...(body.points ? { points: body.points.map(shift) } : {}),
      ...(body.polygon ? { polygon: body.polygon.map(([x, z]) => [x - bounds.minX, z - bounds.minZ]) } : {}),
      surfacePositions })
  }
  const metadata = {
    schemaVersion: 1,
    kind: 'october73-environment-region',
    toolVersion: EXTRACTION_VERSION,
    name,
    source: { id: manifest.id, version: manifest.version, kind: manifest.kind, evidence: manifest.evidence },
    units: 'metre',
    axes: manifest.axes,
    boundsInMaster: { minX: bounds.minX, maxX: bounds.maxX, minZ: bounds.minZ, maxZ: bounds.maxZ },
    originInMaster: { x: bounds.minX, y: 0, z: bounds.minZ },
    sizeMeters: [bounds.maxX - bounds.minX, bounds.maxZ - bounds.minZ],
    spacingMeters: step,
    grid: [nx, nz],
    heightRange: [min, max],
    seaLevel: manifest.seaLevel,
    layers: manifest.layers,
    counts: { instances: instances.length, roads: roads.length, decals: decals.length, kitSites: kitSites.length,
      waterBodies: water.length, byAsset: counts },
    createdAt: new Date().toISOString(),
  }
  const region = { metadata, bounds, heights, splat, fields, instances, roads, decals, kitSites, water,
    geology: features.geology ?? null, soils: features.soils ?? [] }
  let microCount = 0
  if (includeInstances && (features.micro ?? []).length) {
    if (!source.micro) throw new Error('التفاصيل الدقيقة غير متاحة لتصدير المنطقة.')
    const micro = source.micro.extract(bounds, regionSampler(region))
    for (const item of micro) {
      instances.push(item)
      counts[item.asset] = (counts[item.asset] ?? 0) + 1
    }
    microCount = micro.length
  }
  metadata.counts.instances = instances.length
  metadata.counts.microInstances = microCount
  return region
}

/** Integrity checks on an extracted region; every item must be ok. */
export function checkRegion(region) {
  const { metadata, heights, splat, instances, roads } = region
  const [nx, nz] = metadata.grid
  const [width, depth] = metadata.sizeMeters
  const checks = []
  const add = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail })
  add('grid matches size and spacing',
    Math.abs((nx - 1) * metadata.spacingMeters - width) < 1e-6 && Math.abs((nz - 1) * metadata.spacingMeters - depth) < 1e-6)
  add('height array length', heights.length === nx * nz, `${heights.length}`)
  let finite = true
  let min = Infinity
  let max = -Infinity
  for (const value of heights) {
    if (!Number.isFinite(value)) finite = false
    if (value < min) min = value
    if (value > max) max = value
  }
  add('heights finite', finite)
  add('height range recorded', Math.abs(min - metadata.heightRange[0]) < 1e-4 && Math.abs(max - metadata.heightRange[1]) < 1e-4)
  let badWeights = 0
  for (let i = 0; i < nx * nz; i += 1) {
    let sum = 0
    for (let k = 0; k < 8; k += 1) sum += splat[i * 8 + k]
    if (sum < 235 || sum > 275) badWeights += 1
  }
  add('layer weights normalised', badWeights === 0, `${badWeights} nodes outside tolerance`)
  add('origin equals minimum corner',
    metadata.originInMaster.x === metadata.boundsInMaster.minX && metadata.originInMaster.z === metadata.boundsInMaster.minZ)
  add('instances inside region', instances.every((item) => item.x >= 0 && item.x <= width && item.z >= 0 && item.z <= depth),
    `${instances.length}`)
  add('instance count recorded', instances.length === metadata.counts.instances)
  add('roads inside region', roads.every((road) => road.points.every((point) =>
    point[0] >= -1e-6 && point[0] <= width + 1e-6 && point[2] >= -1e-6 && point[2] <= depth + 1e-6)), `${roads.length}`)
  add('road count recorded', roads.length === metadata.counts.roads)
  return checks
}

/** Height sampler over a region grid (bilinear), in local region coordinates. */
export function regionSampler(region) {
  const [nx, nz] = region.metadata.grid
  const step = region.metadata.spacingMeters
  const heights = region.heights
  return (x, z) => {
    const fx = x / step
    const fz = z / step
    if (!(fx >= 0 && fz >= 0 && fx <= nx - 1 && fz <= nz - 1)) return null
    const ix = Math.min(nx - 2, Math.floor(fx))
    const iz = Math.min(nz - 2, Math.floor(fz))
    const u = fx - ix
    const v = fz - iz
    const a = heights[iz * nx + ix]
    const d = heights[iz * nx + ix + 1]
    const b = heights[(iz + 1) * nx + ix]
    const c = heights[(iz + 1) * nx + ix + 1]
    return u + v <= 1 ? a + u * (d - a) + v * (b - a) : c + (1 - u) * (b - c) + (1 - v) * (d - c)
  }
}
