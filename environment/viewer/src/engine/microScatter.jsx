import * as THREE from 'three'
import { writeInstanceMatrix } from './instances.jsx'

export const MAX_EXTRACTED_MICRO_INSTANCES = 50000
export const MAX_EXTRACTION_MICRO_CANDIDATES = 1000000

function hash32(a, b, c) {
  let h = Math.imul(a, 0x9E3779B1) ^ Math.imul(b, 0x85EBCA77) ^ Math.imul(c, 0xC2B2AE3D)
  h ^= h >>> 15
  h = Math.imul(h, 0x2C1B3C6D)
  h ^= h >>> 12
  h = Math.imul(h, 0x297A2D39)
  h ^= h >>> 15
  return h >>> 0
}

function mulberry(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6D2B79F5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Deterministic placements of one micro-detail rule inside one grid cell.
 * `weightAt(x, z)` returns the local density in instances per square metre.
 * Returns a flat array [x, z, rotation, scale, ...].
 */
export function placeMicroCell(rule, ruleIndex, cellX, cellZ, weightAt) {
  const cell = rule.cellMeters
  const random = mulberry(hash32(cellX, cellZ, ruleIndex + 1))
  const candidates = Math.max(1, Math.round(rule.maxDensity * cell * cell))
  const result = []
  for (let i = 0; i < candidates; i += 1) {
    const x = (cellX + random()) * cell
    const z = (cellZ + random()) * cell
    const pick = random()
    const rotation = random() * Math.PI * 2
    const scale = rule.scale[0] + (rule.scale[1] - rule.scale[0]) * random()
    if (pick * rule.maxDensity < weightAt(x, z)) result.push(x, z, rotation, scale)
  }
  return result
}

/**
 * Runtime surface micro detail (grass, crops, weeds, pebbles, seagrass)
 * generated around the camera from the terrain layer weights.
 */
export class MicroScatter {
  constructor({ manifest, rules, assets, store, splat, fields }) {
    this.manifest = manifest
    this.rules = rules ?? []
    this.assets = assets
    this.store = store
    this.splat = splat
    this.fields = fields
    this.half = manifest.extentMeters / 2
    this.group = new THREE.Group()
    this.group.name = 'ENV_micro_detail'
    this.records = []
    this.visible = { grass: true, vegetation: true, details: true }
    this.density = 1
    this.last = { x: Infinity, z: Infinity }
    this.dirty = true
    this.stats = { instances: 0, triangles: 0 }
  }

  async prepare() {
    for (const rule of this.rules) {
      if (!this.assets.has(rule.asset)) continue
      const asset = await this.assets.load(rule.asset)
      this.records.push({ rule, asset, buckets: [] })
    }
    return this
  }

  layerWeight(rule, x, z, densityScale = this.density) {
    const size = this.manifest.rasters.size
    const u = Math.max(0, Math.min(size - 1, Math.round((x + this.half) / this.manifest.extentMeters * (size - 1))))
    const v = Math.max(0, Math.min(size - 1, Math.round((z + this.half) / this.manifest.extentMeters * (size - 1))))
    const offset = (v * size + u) * 4
    let density = 0
    for (const [layer, value] of rule.layerDensity) {
      const weight = (layer < 4 ? this.splat.a[offset + layer] : this.splat.b[offset + layer - 4]) / 255
      density += weight * value
    }
    if (rule.field === 'vegetation') density *= this.fields[offset + 3] / 255
    if (rule.field === 'moisture') density *= this.fields[offset] / 255
    return density * densityScale
  }

  extract(bounds, sampleHeight) {
    if (this.records.length !== this.rules.length) {
      throw new Error('بعض أصول التفاصيل الدقيقة غير متاحة؛ لا يمكن تصدير المنطقة كاملة.')
    }
    let candidates = 0
    for (const { rule } of this.records) {
      const cell = rule.cellMeters
      if (!(Number.isFinite(cell) && cell > 0 && Number.isFinite(rule.maxDensity) && rule.maxDensity >= 0
        && Number.isFinite(rule.sink) && Array.isArray(rule.scale) && rule.scale.length === 2
        && rule.scale.every((scale) => Number.isFinite(scale) && scale > 0) && rule.scale[0] <= rule.scale[1]
        && Array.isArray(rule.layerDensity) && rule.layerDensity.every(([layer, weight]) =>
          Number.isInteger(layer) && layer >= 0 && layer < 8 && Number.isFinite(weight) && weight >= 0))) {
        throw new Error(`قاعدة التفاصيل الدقيقة غير صالحة: ${rule.asset}.`)
      }
      const columns = Math.ceil(bounds.maxX / cell) - Math.floor(bounds.minX / cell)
      const rows = Math.ceil(bounds.maxZ / cell) - Math.floor(bounds.minZ / cell)
      candidates += columns * rows * Math.max(1, Math.round(rule.maxDensity * cell * cell))
      if (candidates > MAX_EXTRACTION_MICRO_CANDIDATES) {
        throw new Error(`المنطقة كبيرة لتصدير التفاصيل الدقيقة (الحد ${MAX_EXTRACTION_MICRO_CANDIDATES} محاولة)؛ صغّري المنطقة.`)
      }
    }
    const instances = []
    this.records.forEach(({ rule }, ruleIndex) => {
      const cell = rule.cellMeters
      for (let gz = Math.floor(bounds.minZ / cell); gz < Math.ceil(bounds.maxZ / cell); gz += 1) {
        for (let gx = Math.floor(bounds.minX / cell); gx < Math.ceil(bounds.maxX / cell); gx += 1) {
          const placed = placeMicroCell(rule, ruleIndex, gx, gz, (x, z) => this.layerWeight(rule, x, z, 1))
          for (let i = 0; i < placed.length; i += 4) {
            const x = placed[i]
            const z = placed[i + 1]
            if (x < bounds.minX || x >= bounds.maxX || z < bounds.minZ || z >= bounds.maxZ) continue
            const y = sampleHeight(x - bounds.minX, z - bounds.minZ)
            if (!Number.isFinite(y)) throw new Error('تعذر حساب ارتفاع التفاصيل الدقيقة على تضاريس المنطقة.')
            if (rule.underwater !== undefined && this.manifest.seaLevel !== null) {
              const submerged = y < this.manifest.seaLevel - 0.3
              if (submerged !== rule.underwater) continue
            }
            if (instances.length >= MAX_EXTRACTED_MICRO_INSTANCES) {
              throw new Error(`تجاوزت التفاصيل الدقيقة حد ${MAX_EXTRACTED_MICRO_INSTANCES} عنصر؛ صغّري المنطقة.`)
            }
            instances.push({ asset: rule.asset, category: rule.group, x: x - bounds.minX,
              y: y - rule.sink * placed[i + 3], z: z - bounds.minZ, rotation: placed[i + 2],
              scale: placed[i + 3], collision: false, sink: rule.sink, alignToSlope: false, micro: true })
          }
        }
      }
    })
    return instances
  }

  setGroupVisible(group, visible) {
    this.visible[group] = visible
    this.dirty = true
  }

  setDensity(value) {
    this.density = value
    this.dirty = true
  }

  bucket(record, lod, needed) {
    let bucket = record.buckets[lod]
    if (bucket && bucket.capacity >= needed) return bucket
    if (bucket) bucket.meshes.forEach((mesh) => { this.group.remove(mesh); mesh.dispose() })
    const capacity = Math.max(64, Math.ceil(needed * 1.4))
    const matrices = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 16), 16)
    matrices.setUsage(THREE.DynamicDrawUsage)
    const parts = record.asset.lods[lod]
    const meshes = parts.map((part) => {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, capacity)
      mesh.instanceMatrix = matrices
      mesh.frustumCulled = false
      mesh.receiveShadow = true
      this.group.add(mesh)
      return mesh
    })
    const triangles = parts.reduce((sum, part) =>
      sum + (part.geometry.index ? part.geometry.index.count : part.geometry.getAttribute('position').count) / 3, 0)
    bucket = { capacity, matrices, meshes, triangles }
    record.buckets[lod] = bucket
    return bucket
  }

  update(camera) {
    const cx = camera.position.x
    const cz = camera.position.z
    if (!this.dirty && Math.hypot(cx - this.last.x, cz - this.last.z) < 4) return this.stats
    this.last = { x: cx, z: cz }
    this.dirty = false
    const stats = { instances: 0, triangles: 0 }
    const altitude = camera.position.y - (this.store.sample(cx, cz) ?? camera.position.y)
    this.records.forEach((record, ruleIndex) => {
      const rule = record.rule
      const lists = [[], []]
      if (this.visible[rule.group] && altitude < rule.radius * 2.5) {
        const cell = rule.cellMeters
        const reach = rule.radius
        for (let gz = Math.floor((cz - reach) / cell); gz <= Math.floor((cz + reach) / cell); gz += 1) {
          for (let gx = Math.floor((cx - reach) / cell); gx <= Math.floor((cx + reach) / cell); gx += 1) {
            const placed = placeMicroCell(rule, ruleIndex, gx, gz, (x, z) => this.layerWeight(rule, x, z))
            for (let i = 0; i < placed.length; i += 4) {
              const x = placed[i]
              const z = placed[i + 1]
              const distance = Math.hypot(x - cx, z - cz)
              if (distance > reach || Math.abs(x) > this.half || Math.abs(z) > this.half) continue
              const y = this.store.sample(x, z)
              if (y === null) continue
              if (rule.underwater !== undefined && this.manifest.seaLevel !== null) {
                const submerged = y < this.manifest.seaLevel - 0.3
                if (submerged !== rule.underwater) continue
              }
              const fade = 1 - THREE.MathUtils.smoothstep(distance, reach * 0.75, reach)
              lists[distance < reach * 0.45 ? 0 : 1].push(x, y - rule.sink * placed[i + 3], z, placed[i + 2],
                placed[i + 3] * (0.35 + 0.65 * fade))
            }
          }
        }
      }
      for (let lod = 0; lod < 2; lod += 1) {
        const count = lists[lod].length / 5
        if (count > 0) {
          const bucket = this.bucket(record, lod, count)
          for (let i = 0; i < count; i += 1) {
            writeInstanceMatrix(bucket.matrices.array, i * 16, lists[lod][i * 5], lists[lod][i * 5 + 1],
              lists[lod][i * 5 + 2], lists[lod][i * 5 + 3], lists[lod][i * 5 + 4])
          }
          bucket.matrices.needsUpdate = true
          stats.instances += count
          stats.triangles += count * bucket.triangles
        }
        const bucket = record.buckets[lod]
        if (bucket) bucket.meshes.forEach((mesh) => { mesh.count = count; mesh.visible = count > 0 })
      }
    })
    this.stats = stats
    return stats
  }

  dispose() {
    for (const record of this.records) {
      for (const bucket of record.buckets) {
        if (bucket) bucket.meshes.forEach((mesh) => { this.group.remove(mesh); mesh.dispose() })
      }
    }
    this.records = []
  }
}
