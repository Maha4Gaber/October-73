import * as THREE from 'three'

const KIT_PREFIX = /^(apt|mil|prt|ind|res|inf)_/

/** Viewer layer that an instance type belongs to. */
export function instanceGroup(type) {
  if (KIT_PREFIX.test(type.asset)) return 'kits'
  if (type.category === 'rock') return 'rocks'
  if (type.category === 'tree') return 'trees'
  if (type.category === 'shrub') return 'vegetation'
  return 'buildings'
}

const GROUP_RADIUS = { rocks: 1100, vegetation: 520, trees: 1700, buildings: 5200, kits: 7000 }

const MODERN_MATERIALS = {
  glass_window: 'modern_window_daylight_v4',
  facade_plaster_bay: 'modern_plaster_bay_v4',
  facade_concrete_bay: 'modern_concrete_bay_v4',
  facade_stone_bay: 'modern_stone_bay_v4',
}

export function modernMaterialId(datasetId, assetId, materialId) {
  if (!['modern-urban-master-v4', 'modern-urban-master-v5'].includes(datasetId) ||
      !/^(bld_|res_villa_)/.test(assetId)) return materialId
  if (datasetId === 'modern-urban-master-v5') {
    const walls = {
      facade_plaster: 'modern_plaster_wall_v5',
      facade_concrete: 'modern_concrete_wall_v5',
      facade_stone: 'modern_stone_wall_v5',
    }
    if (walls[materialId]) return walls[materialId]
  }
  return MODERN_MATERIALS[materialId] ?? materialId
}

export function lodDistances(size, bias = 1) {
  const reach = Math.max(size[0], size[1], size[2])
  const near = Math.max(28, reach * 9) * bias
  return [near, near * 4.2]
}

export function selectLod(distance, distances) {
  return distance < distances[0] ? 0 : distance < distances[1] ? 1 : 2
}

/** Write a Y-rotation + uniform scale + translation matrix (column major). */
export function writeInstanceMatrix(target, offset, x, y, z, rotation, scale) {
  const c = Math.cos(rotation) * scale
  const s = Math.sin(rotation) * scale
  target[offset] = c; target[offset + 1] = 0; target[offset + 2] = -s; target[offset + 3] = 0
  target[offset + 4] = 0; target[offset + 5] = scale; target[offset + 6] = 0; target[offset + 7] = 0
  target[offset + 8] = s; target[offset + 9] = 0; target[offset + 10] = c; target[offset + 11] = 0
  target[offset + 12] = x; target[offset + 13] = y; target[offset + 14] = z; target[offset + 15] = 1
}

/** Indices of streaming cells within a radius of a point. */
export function cellsInRange(info, half, x, z, radius) {
  const side = info.cellsPerSide
  const clamp = (value) => Math.max(0, Math.min(side - 1, value))
  const cells = []
  for (let cz = clamp(Math.floor((z - radius + half) / info.cellMeters));
    cz <= clamp(Math.floor((z + radius + half) / info.cellMeters)); cz += 1) {
    for (let cx = clamp(Math.floor((x - radius + half) / info.cellMeters));
      cx <= clamp(Math.floor((x + radius + half) / info.cellMeters)); cx += 1) {
      cells.push(cz * side + cx)
    }
  }
  return cells
}

/** Distance-culled, LOD-switched instancing of rocks, plants, buildings and kit modules. */
export class InstanceSystem {
  constructor({ manifest, data, assets }) {
    this.manifest = manifest
    this.info = manifest.instances
    this.data = data
    this.assets = assets
    this.half = manifest.extentMeters / 2
    this.group = new THREE.Group()
    this.group.name = 'ENV_instances'
    this.types = []
    this.visibleGroups = { rocks: true, vegetation: true, trees: true, buildings: true, kits: true }
    this.lodBias = 1
    this.rangeScale = 1
    this.last = new THREE.Vector3(Infinity, 0, Infinity)
    this.dirty = true
    this.missing = []
    this.stats = { instances: 0, triangles: 0, drawCalls: 0, byGroup: {} }
    this.showColliders = false
    this.colliderMesh = null
  }

  async prepare(onProgress) {
    let done = 0
    if (['modern-urban-master-v4', 'modern-urban-master-v5'].includes(this.manifest.id)) {
      await this.assets.materials.loadModernUrbanMaterials(this.manifest.id.endsWith('-v5') ? 'v5' : 'v4')
    }
    await Promise.all(this.info.types.map(async (type) => {
      const record = { type, group: instanceGroup(type), asset: null, buckets: [] }
      this.types[type.index] = record
      if (!this.assets.has(type.asset)) {
        this.missing.push(type.asset)
      } else {
        record.asset = await this.assets.load(type.asset)
        if (['modern-urban-master-v4', 'modern-urban-master-v5'].includes(this.manifest.id) &&
            /^(bld_|res_villa_)/.test(type.asset)) {
          const asset = record.asset
          const lods = await Promise.all(asset.lods.map((parts) => Promise.all(parts.map(async (part) => {
            const materialId = modernMaterialId(this.manifest.id, type.asset, part.materialId)
            return materialId === part.materialId
              ? part
              : { ...part, material: await this.assets.material(materialId, asset.entry) }
          }))))
          record.asset = { ...asset, lods }
        }
        record.distances = lodDistances(record.asset.entry.size, type.lodBias ?? 1)
        record.radius = GROUP_RADIUS[record.group] * (record.asset.entry.size[2] > 12 ? 1.6 : 1)
      }
      done += 1
      if (onProgress) onProgress(done, this.info.types.length)
    }))
    this.maxRadius = Math.max(0, ...this.types.filter((record) => record.asset).map((record) => record.radius))
    return this
  }

  bucket(record, lod, needed) {
    let bucket = record.buckets[lod]
    if (bucket && bucket.capacity >= needed) return bucket
    if (bucket) {
      for (const mesh of bucket.meshes) {
        this.group.remove(mesh)
        mesh.dispose()
      }
    }
    const capacity = Math.max(16, Math.ceil(needed * 1.5))
    const matrices = new THREE.InstancedBufferAttribute(new Float32Array(capacity * 16), 16)
    matrices.setUsage(THREE.DynamicDrawUsage)
    const meshes = record.asset.lods[lod].map((part) => {
      const mesh = new THREE.InstancedMesh(part.geometry, part.material, capacity)
      mesh.instanceMatrix = matrices
      mesh.frustumCulled = false
      mesh.castShadow = record.group !== 'vegetation'
      mesh.receiveShadow = true
      mesh.userData.asset = record.type.asset
      this.group.add(mesh)
      return mesh
    })
    const tinted = record.group === 'buildings' || record.group === 'kits'
    const colors = tinted ? new THREE.InstancedBufferAttribute(new Float32Array(capacity * 3), 3) : null
    if (colors) {
      colors.setUsage(THREE.DynamicDrawUsage)
      for (const mesh of meshes) mesh.instanceColor = colors
    }
    const triangles = record.asset.lods[lod].reduce((sum, part) =>
      sum + (part.geometry.index ? part.geometry.index.count : part.geometry.getAttribute('position').count) / 3, 0)
    bucket = { capacity, matrices, meshes, triangles, colors, count: 0 }
    record.buckets[lod] = bucket
    return bucket
  }

  setGroupVisible(group, visible) {
    if (this.visibleGroups[group] !== visible) {
      this.visibleGroups[group] = visible
      this.dirty = true
    }
  }

  setQuality({ lodBias, rangeScale }) {
    if (lodBias !== undefined) this.lodBias = lodBias
    if (rangeScale !== undefined) this.rangeScale = rangeScale
    this.dirty = true
  }

  update(camera) {
    const position = camera.position
    if (!this.dirty && Math.hypot(position.x - this.last.x, position.z - this.last.z) < 10 &&
        Math.abs(position.y - this.last.y) < 15) return this.stats
    this.last.copy(position)
    this.dirty = false
    const data = this.data
    const counts = this.types.map(() => [0, 0, 0])
    const chosen = []
    const reach = this.maxRadius * this.rangeScale
    const cells = cellsInRange(this.info, this.half, position.x, position.z, reach)
    for (const cell of cells) {
      const [offset, count] = this.info.cells[cell]
      for (let i = offset; i < offset + count; i += 1) {
        const base = i * 6
        const record = this.types[data[base + 5]]
        if (!record || !record.asset || !this.visibleGroups[record.group]) continue
        const distance = Math.hypot(data[base] - position.x, data[base + 1] - position.y, data[base + 2] - position.z)
        if (distance > record.radius * this.rangeScale) continue
        const lod = selectLod(distance / (this.lodBias * data[base + 4]), record.distances)
        counts[record.type.index][lod] += 1
        chosen.push(i, lod)
      }
    }
    const cursors = this.types.map(() => [0, 0, 0])
    this.types.forEach((record, index) => {
      if (!record || !record.asset) return
      for (let lod = 0; lod < 3; lod += 1) {
        if (counts[index][lod] > 0) this.bucket(record, lod, counts[index][lod])
      }
    })
    for (let n = 0; n < chosen.length; n += 2) {
      const base = chosen[n] * 6
      const lod = chosen[n + 1]
      const typeIndex = data[base + 5]
      const bucket = this.types[typeIndex].buckets[lod]
      writeInstanceMatrix(bucket.matrices.array, cursors[typeIndex][lod] * 16,
        data[base], data[base + 1], data[base + 2], data[base + 3], data[base + 4])
      if (bucket.colors) {
        // Stable per-instance tint: neighbouring buildings differ in tone and apparent age.
        const seed = Math.sin(chosen[n] * 12.9898) * 43758.5453
        const tone = 0.8 + 0.26 * (seed - Math.floor(seed))
        const warm = 0.96 + 0.08 * ((seed * 7.13) - Math.floor(seed * 7.13))
        const at = cursors[typeIndex][lod] * 3
        bucket.colors.array[at] = tone * warm
        bucket.colors.array[at + 1] = tone
        bucket.colors.array[at + 2] = tone * (2 - warm)
      }
      cursors[typeIndex][lod] += 1
    }
    const stats = { instances: 0, triangles: 0, drawCalls: 0, byGroup: {} }
    this.types.forEach((record, index) => {
      if (!record) return
      for (let lod = 0; lod < 3; lod += 1) {
        const bucket = record.buckets[lod]
        if (!bucket) continue
        const count = counts[index][lod]
        bucket.count = count
        for (const mesh of bucket.meshes) {
          mesh.count = count
          mesh.visible = count > 0
        }
        if (count > 0) {
          bucket.matrices.needsUpdate = true
          if (bucket.colors) bucket.colors.needsUpdate = true
          stats.instances += count
          stats.triangles += count * bucket.triangles
          stats.drawCalls += bucket.meshes.length
          stats.byGroup[record.group] = (stats.byGroup[record.group] ?? 0) + count
        }
      }
    })
    this.stats = stats
    return stats
  }

  /** Instances inside a rectangle (used by the extraction tools). */
  inBounds(bounds) {
    const result = []
    const data = this.data
    for (let i = 0; i < this.info.count; i += 1) {
      const x = data[i * 6]
      const z = data[i * 6 + 2]
      if (x >= bounds.minX && x <= bounds.maxX && z >= bounds.minZ && z <= bounds.maxZ) result.push(i)
    }
    return result
  }

  dispose() {
    for (const record of this.types) {
      if (!record) continue
      for (const bucket of record.buckets) {
        if (!bucket) continue
        for (const mesh of bucket.meshes) {
          this.group.remove(mesh)
          mesh.dispose()
        }
      }
    }
    this.types = []
  }
}
