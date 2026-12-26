import * as THREE from 'three'
import { buildRibbon, chainage } from './roadGeometry.jsx'
import { writeInstanceMatrix } from './instances.jsx'
import { regionSampler } from './extraction.jsx'

const SRGB_TO_LINEAR = new Float32Array(256)
for (let i = 0; i < 256; i += 1) {
  const c = i / 255
  SRGB_TO_LINEAR[i] = c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}
const linearToByte = (value) => {
  const c = Math.max(0, Math.min(1, value))
  return Math.round((c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055) * 255)
}

/**
 * Bake the blended procedural layers of a region into base colour, normal
 * and occlusion-roughness-metal maps (pure; `layerPixels[i]` holds decoded
 * RGBA arrays { size, basecolor, normal, hrm } or null).
 */
export function bakeRegionMaps(region, layerPixels, resolution) {
  const [nx, nz] = region.metadata.grid
  const [width, depth] = region.metadata.sizeMeters
  const origin = region.metadata.originInMaster
  const color = new Uint8ClampedArray(resolution * resolution * 4)
  const normal = new Uint8ClampedArray(resolution * resolution * 4)
  const orm = new Uint8ClampedArray(resolution * resolution * 4)
  const weights = new Float32Array(8)
  for (let py = 0; py < resolution; py += 1) {
    const lz = (py + 0.5) / resolution * depth
    const gz = Math.min(nz - 1.001, lz / depth * (nz - 1))
    const iz = Math.floor(gz)
    const fv = gz - iz
    for (let px = 0; px < resolution; px += 1) {
      const lx = (px + 0.5) / resolution * width
      const gx = Math.min(nx - 1.001, lx / width * (nx - 1))
      const ix = Math.floor(gx)
      const fu = gx - ix
      const a = (iz * nx + ix) * 8
      const b = a + 8
      const c = a + nx * 8
      const d = c + 8
      for (let k = 0; k < 8; k += 1) {
        const top = region.splat[a + k] + (region.splat[b + k] - region.splat[a + k]) * fu
        const bottom = region.splat[c + k] + (region.splat[d + k] - region.splat[c + k]) * fu
        weights[k] = (top + (bottom - top) * fv) / 255
      }
      const wx = origin.x + lx
      const wz = origin.z + lz
      let blendMax = 0
      const samples = []
      for (let k = 0; k < 8; k += 1) {
        const layer = layerPixels[k]
        if (!layer || weights[k] < 0.02) continue
        const tile = region.metadata.layers[k].tileMeters
        const u = ((wx / tile) % 1 + 1) % 1
        const v = ((wz / tile) % 1 + 1) % 1
        const index = (Math.min(layer.size - 1, Math.floor(v * layer.size)) * layer.size
          + Math.min(layer.size - 1, Math.floor(u * layer.size))) * 4
        const height = layer.hrm[index] / 255
        const blend = weights[k] + height * 0.7
        if (blend > blendMax) blendMax = blend
        samples.push(k, index, blend)
      }
      let r = 0
      let g = 0
      let bl = 0
      let nxs = 0
      let nys = 0
      let rough = 0
      let total = 0
      for (let s = 0; s < samples.length; s += 3) {
        const layer = layerPixels[samples[s]]
        const index = samples[s + 1]
        const w = Math.max(samples[s + 2] - (blendMax - 0.22), 0)
        if (w <= 0) continue
        total += w
        r += w * SRGB_TO_LINEAR[layer.basecolor[index]]
        g += w * SRGB_TO_LINEAR[layer.basecolor[index + 1]]
        bl += w * SRGB_TO_LINEAR[layer.basecolor[index + 2]]
        nxs += w * (layer.normal[index] / 255 * 2 - 1)
        nys += w * (layer.normal[index + 1] / 255 * 2 - 1)
        rough += w * layer.hrm[index + 1] / 255
      }
      const out = (py * resolution + px) * 4
      if (total <= 0) {
        color[out] = color[out + 1] = color[out + 2] = 128
        normal[out] = normal[out + 1] = 128
        normal[out + 2] = 255
        orm[out + 1] = 230
      } else {
        color[out] = linearToByte(r / total)
        color[out + 1] = linearToByte(g / total)
        color[out + 2] = linearToByte(bl / total)
        const x = nxs / total
        const y = nys / total
        const z = Math.sqrt(Math.max(0.05, 1 - x * x - y * y))
        normal[out] = Math.round((x * 0.5 + 0.5) * 255)
        normal[out + 1] = Math.round((y * 0.5 + 0.5) * 255)
        normal[out + 2] = Math.round((z * 0.5 + 0.5) * 255)
        orm[out + 1] = Math.round(rough / total * 255)
      }
      color[out + 3] = normal[out + 3] = orm[out + 3] = 255
      orm[out] = 255
      orm[out + 2] = 0
    }
  }
  return { color, normal, orm, resolution }
}

export function regionTerrainGeometry(region) {
  const [nx, nz] = region.metadata.grid
  const step = region.metadata.spacingMeters
  const positions = new Float32Array(nx * nz * 3)
  const uvs = new Float32Array(nx * nz * 2)
  for (let row = 0; row < nz; row += 1) {
    for (let col = 0; col < nx; col += 1) {
      const index = row * nx + col
      positions[index * 3] = col * step
      positions[index * 3 + 1] = region.heights[index]
      positions[index * 3 + 2] = row * step
      uvs[index * 2] = col / (nx - 1)
      uvs[index * 2 + 1] = row / (nz - 1)
    }
  }
  const indices = new Uint32Array((nx - 1) * (nz - 1) * 6)
  let cursor = 0
  for (let row = 0; row < nz - 1; row += 1) {
    for (let col = 0; col < nx - 1; col += 1) {
      const a = row * nx + col
      const b = a + nx
      indices[cursor++] = a
      indices[cursor++] = b
      indices[cursor++] = a + 1
      indices[cursor++] = b
      indices[cursor++] = b + 1
      indices[cursor++] = a + 1
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(new THREE.BufferAttribute(indices, 1))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}

function canvasTexture(pixels, resolution, srgb) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = resolution
  canvas.getContext('2d').putImageData(new globalThis.ImageData(pixels, resolution, resolution), 0, 0)
  const texture = new THREE.CanvasTexture(canvas)
  texture.flipY = false
  texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.wrapS = texture.wrapT = THREE.ClampToEdgeWrapping
  return texture
}

/** Assemble the exportable scene graph of a region. */
export async function buildRegionScene(region, { materials, assets, resolution, includeInstances = true }) {
  if (includeInstances && region.instances.length) {
    if (!assets) throw new Error('مكتبة أصول المنطقة غير متاحة للتصدير.')
    for (const assetId of new Set(region.instances.map((item) => item.asset))) {
      if (!assets.has(assetId)) throw new Error(`أصل المنطقة غير متاح للتصدير: ${assetId}.`)
    }
  }
  const disposables = []
  const root = new THREE.Group()
  root.name = `ENV_region_${region.metadata.name}`
  root.userData = { ...region.metadata, roads: region.roads.map((road) => ({ id: road.id, surface: road.surface,
    width: road.width, sourceRoad: road.sourceRoad, lengthPoints: road.points.length })),
  kitSites: region.kitSites, geology: region.geology, soils: region.soils }
  const size = resolution ?? (Math.max(...region.metadata.sizeMeters) <= 512 ? 1024 : 2048)
  const layerPixels = []
  for (let i = 0; i < 8; i += 1) {
    const layer = region.metadata.layers[i]
    if (!layer) { layerPixels.push(null); continue }
    layerPixels.push({
      size: 256,
      basecolor: new Uint8Array(await materials.pixels(layer.material, 'basecolor.png', 256)),
      normal: new Uint8Array(await materials.pixels(layer.material, 'normal.png', 256)),
      hrm: new Uint8Array(await materials.pixels(layer.material, 'hrm.png', 256)),
    })
  }
  const maps = bakeRegionMaps(region, layerPixels, size)
  const terrainMaterial = new THREE.MeshStandardMaterial({
    map: canvasTexture(maps.color, size, true), normalMap: canvasTexture(maps.normal, size, false),
    roughnessMap: canvasTexture(maps.orm, size, false), metalnessMap: null, roughness: 1, metalness: 0,
  })
  terrainMaterial.metalnessMap = terrainMaterial.roughnessMap
  terrainMaterial.normalScale.set(1, -1)
  terrainMaterial.name = 'ENV_region_terrain_baked'
  const terrain = new THREE.Mesh(regionTerrainGeometry(region), terrainMaterial)
  terrain.name = 'terrain'
  terrain.userData = { role: 'terrain', grid: region.metadata.grid, spacingMeters: region.metadata.spacingMeters,
    bakedMapResolution: size }
  root.add(terrain)
  disposables.push(terrain.geometry, terrainMaterial, terrainMaterial.map, terrainMaterial.normalMap,
    terrainMaterial.roughnessMap)

  if (region.roads.length) {
    const roads = new THREE.Group()
    roads.name = 'roads'
    for (const road of region.roads) {
      const entry = materials.entry(road.material)
      const data = buildRibbon(road, 0, road.points.length - 1, entry.tileMeters, chainage(road.points))
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
      geometry.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2))
      geometry.setIndex(data.indices)
      geometry.computeVertexNormals()
      const mesh = new THREE.Mesh(geometry, await materials.standard(road.material))
      mesh.name = `road_${road.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`
      mesh.userData = { role: 'road', id: road.id, surface: road.surface, width: road.width,
        shoulder: road.shoulder, friction: road.friction }
      roads.add(mesh)
      disposables.push(geometry)
    }
    root.add(roads)
  }

  if (includeInstances && region.instances.length) {
    const group = new THREE.Group()
    group.name = 'instances'
    const byAsset = new Map()
    for (const item of region.instances) {
      if (!byAsset.has(item.asset)) byAsset.set(item.asset, [])
      byAsset.get(item.asset).push(item)
    }
    for (const [assetId, items] of byAsset) {
      const asset = await assets.load(assetId)
      const parts = asset.lods[Math.min(1, asset.lods.length - 1)]
      parts.forEach((part, partIndex) => {
        const mesh = new THREE.InstancedMesh(part.geometry, part.material, items.length)
        items.forEach((item, index) => {
          writeInstanceMatrix(mesh.instanceMatrix.array, index * 16, item.x, item.y, item.z, item.rotation, item.scale)
        })
        mesh.instanceMatrix.needsUpdate = true
        mesh.name = `${assetId}_${partIndex}`
        mesh.userData = { role: 'instances', asset: assetId, count: items.length }
        group.add(mesh)
      })
    }
    root.add(group)
  }

  for (const body of region.water) {
    if (!Array.isArray(body.surfacePositions) || !body.surfacePositions.length ||
      body.surfacePositions.length % 9 !== 0 || body.surfacePositions.some((value) => !Number.isFinite(value))) {
      throw new Error(`هندسة المسطح المائي المستخرج غير صالحة: ${body.id ?? body.name ?? ''}.`)
    }
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(body.surfacePositions, 3))
    geometry.computeVertexNormals()
    const material = new THREE.MeshStandardMaterial({ color: body.shallow ?? '#6f8f6a', transparent: true,
      opacity: 0.72, roughness: 0.12, metalness: 0, side: THREE.DoubleSide })
    material.name = 'ENV_region_inland_water'
    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = `water_${body.id ?? body.name ?? 'inland'}`
    mesh.userData = { role: 'inlandWater', id: body.id ?? body.name ?? '' }
    root.add(mesh)
    disposables.push(geometry, material)
  }

  if (region.metadata.seaLevel !== null && region.metadata.heightRange[0] < region.metadata.seaLevel) {
    const [width, depth] = region.metadata.sizeMeters
    const geometry = new THREE.PlaneGeometry(width, depth)
    geometry.rotateX(-Math.PI / 2)
    geometry.translate(width / 2, region.metadata.seaLevel, depth / 2)
    const material = new THREE.MeshStandardMaterial({ color: '#2f7f8f', transparent: true, opacity: 0.72,
      roughness: 0.12, metalness: 0 })
    material.name = 'ENV_region_water'
    const water = new THREE.Mesh(geometry, material)
    water.name = 'water'
    water.userData = { role: 'water', level: region.metadata.seaLevel }
    root.add(water)
    disposables.push(geometry, material)
  }
  return { root, dispose: () => disposables.forEach((item) => item.dispose()) }
}

function summarise(scene) {
  const summary = { meshes: 0, instancedMeshes: 0, instances: 0, triangles: 0, roads: 0, terrain: null, metadata: null,
    water: false, inlandWater: 0, placementsByAsset: {} }
  const placements = new Map()
  scene.traverse((object) => {
    if (object.userData && object.userData.kind === 'october73-environment-region') summary.metadata = object.userData
    if (!object.isMesh) return
    summary.meshes += 1
    const geometry = object.geometry
    const triangles = (geometry.index ? geometry.index.count : geometry.getAttribute('position').count) / 3
    if (object.isInstancedMesh) {
      summary.instancedMeshes += 1
      const { asset, count } = object.userData
      if (asset && Number.isInteger(count) && count >= 0) placements.set(asset, Math.max(placements.get(asset) ?? 0, count))
      summary.triangles += triangles * object.count
    } else {
      summary.triangles += triangles
    }
    if (object.userData.role === 'road') summary.roads += 1
    if (object.userData.role === 'water') summary.water = true
    if (object.userData.role === 'inlandWater') summary.inlandWater += 1
    if (object.userData.role === 'terrain') {
      geometry.computeBoundingBox()
      summary.terrain = { vertices: geometry.getAttribute('position').count, box: geometry.boundingBox.clone(),
        hasUv: Boolean(geometry.getAttribute('uv')), hasMap: Boolean(object.material.map),
        hasNormalMap: Boolean(object.material.normalMap) }
    }
  })
  summary.placementsByAsset = Object.fromEntries([...placements].sort(([a], [b]) => a.localeCompare(b)))
  summary.instances = Object.values(summary.placementsByAsset).reduce((total, count) => total + count, 0)
  return summary
}

/** Export a region scene to GLB, re-import it and compare against the source. */
export async function exportRegionGlb(region, root) {
  const [{ GLTFExporter }, { GLTFLoader }] = await Promise.all([
    import('three/examples/jsm/exporters/GLTFExporter.js'), import('three/examples/jsm/loaders/GLTFLoader.js')])
  const buffer = await new GLTFExporter().parseAsync(root, { binary: true })
  if (!(buffer instanceof ArrayBuffer) || !buffer.byteLength) throw new Error('لم يُنتج المصدّر ملف GLB صالحًا.')
  const gltf = await new GLTFLoader().parseAsync(buffer, '')
  const before = summarise(root)
  const after = summarise(gltf.scene)
  const [nx, nz] = region.metadata.grid
  const [width, depth] = region.metadata.sizeMeters
  const checks = []
  const add = (name, ok, detail = '') => checks.push({ name, ok: Boolean(ok), detail: String(detail) })
  add('GLB metadata preserved', after.metadata &&
    JSON.stringify(after.metadata.boundsInMaster) === JSON.stringify(region.metadata.boundsInMaster) &&
    JSON.stringify(after.metadata.originInMaster) === JSON.stringify(region.metadata.originInMaster) &&
    after.metadata.spacingMeters === region.metadata.spacingMeters && after.metadata.source.id === region.metadata.source.id)
  add('terrain vertex count', after.terrain && after.terrain.vertices === nx * nz, after.terrain?.vertices)
  add('terrain extent in metres', after.terrain &&
    Math.abs(after.terrain.box.max.x - after.terrain.box.min.x - width) < 1e-3 &&
    Math.abs(after.terrain.box.max.z - after.terrain.box.min.z - depth) < 1e-3)
  add('terrain height range', after.terrain &&
    Math.abs(after.terrain.box.min.y - region.metadata.heightRange[0]) < 1e-3 &&
    Math.abs(after.terrain.box.max.y - region.metadata.heightRange[1]) < 1e-3)
  add('terrain maps present', after.terrain && after.terrain.hasUv && after.terrain.hasMap && after.terrain.hasNormalMap)
  add('road meshes', after.roads === before.roads && after.roads === region.roads.length, after.roads)
  add('instance count', after.instances === before.instances, `${after.instances}/${before.instances}`)
  const expectedPlacements = Object.fromEntries([...region.instances.reduce((counts, item) => {
    counts.set(item.asset, (counts.get(item.asset) ?? 0) + 1)
    return counts
  }, new Map())].sort(([a], [b]) => a.localeCompare(b)))
  add('instance placements by asset', JSON.stringify(after.placementsByAsset) === JSON.stringify(expectedPlacements),
    `${after.instances}/${region.instances.length}`)
  const expectedMatrices = new Map()
  for (const item of region.instances) {
    if (!expectedMatrices.has(item.asset)) expectedMatrices.set(item.asset, [])
    const matrix = new Float32Array(16)
    writeInstanceMatrix(matrix, 0, item.x, item.y, item.z, item.rotation, item.scale)
    expectedMatrices.get(item.asset).push(matrix)
  }
  let transformsMatch = true
  const matrix = new THREE.Matrix4()
  gltf.scene.updateMatrixWorld(true)
  gltf.scene.traverse((object) => {
    if (!object.isInstancedMesh || object.userData.role !== 'instances') return
    const expected = expectedMatrices.get(object.userData.asset)
    if (!expected || object.count !== expected.length) { transformsMatch = false; return }
    for (let i = 0; i < object.count; i += 1) {
      object.getMatrixAt(i, matrix)
      matrix.premultiply(object.matrixWorld)
      if (matrix.elements.some((value, j) =>
        !Number.isFinite(value) || !Number.isFinite(expected[i][j]) || Math.abs(value - expected[i][j]) > 1e-4)) {
        transformsMatch = false
        break
      }
    }
  })
  add('instance transforms', transformsMatch && after.instances === region.instances.length,
    `${after.instances}/${region.instances.length}`)
  add('mesh count', after.meshes === before.meshes, `${after.meshes}/${before.meshes}`)
  add('water presence', after.water === before.water)
  const unmatchedWater = []
  gltf.scene.traverse((object) => {
    if (object.isMesh && object.userData.role === 'inlandWater') unmatchedWater.push(object)
  })
  const waterMatches = region.water.every((body) => {
    const index = unmatchedWater.findIndex((mesh) => {
      const positions = mesh.geometry.getAttribute('position')
      if (mesh.userData.id !== (body.id ?? body.name ?? '') || !positions ||
        positions.count * 3 !== body.surfacePositions.length ||
        mesh.position.lengthSq() > 1e-10 || mesh.quaternion.angleTo(new THREE.Quaternion()) > 1e-5 ||
        mesh.scale.distanceToSquared(new THREE.Vector3(1, 1, 1)) > 1e-10) return false
      return body.surfacePositions.every((value, i) => positions.array[i] === Math.fround(value))
    })
    if (index < 0) return false
    unmatchedWater.splice(index, 1)
    return true
  })
  add('inland water geometry', waterMatches && unmatchedWater.length === 0,
    `${after.inlandWater}/${region.water.length}`)
  return { buffer, checks, ok: checks.every((check) => check.ok), summary: after, scene: gltf.scene }
}

/** Minimal world wrapper to walk and inspect an extracted (or reopened) region. */
export function createRegionWorld(scene, metadata) {
  let terrain = null
  const inlandMeshes = []
  scene.traverse((object) => {
    if (object.isMesh && object.userData.role === 'terrain') terrain = object
    if (object.isMesh && object.userData.role === 'inlandWater') inlandMeshes.push(object)
  })
  if (!terrain || !metadata || metadata.kind !== 'october73-environment-region') {
    throw new Error('الملف ليس منطقة مستخرجة من Environment Library.')
  }
  const [nx, nz] = metadata.grid
  const position = terrain.geometry.getAttribute('position')
  if (position.count !== nx * nz) throw new Error('شبكة التضاريس لا تطابق metadata المنطقة.')
  const heights = new Float32Array(nx * nz)
  for (let i = 0; i < heights.length; i += 1) heights[i] = position.getY(i)
  const sample = regionSampler({ metadata, heights })
  const [width, depth] = metadata.sizeMeters
  const extent = Math.max(width, depth)
  const group = new THREE.Group()
  group.name = 'ENV_region_preview'
  scene.position.set(-width / 2, 0, -depth / 2)
  group.add(scene)
  group.updateMatrixWorld(true)
  const triangles = []
  const groupInverse = group.matrixWorld.clone().invert()
  for (const mesh of inlandMeshes) {
    const position = mesh.geometry.getAttribute('position')
    if (!position) throw new Error('هندسة المياه الداخلية في ملف المنطقة غير صالحة.')
    const index = mesh.geometry.getIndex()
    const count = index ? index.count : position.count
    if (count % 3 !== 0) throw new Error('مثلثات المياه الداخلية في ملف المنطقة غير صالحة.')
    const matrix = groupInverse.clone().multiply(mesh.matrixWorld)
    for (let i = 0; i < count; i += 3) {
      const points = [0, 1, 2].map((offset) => {
        const vertex = index ? index.getX(i + offset) : i + offset
        return new THREE.Vector3().fromBufferAttribute(position, vertex).applyMatrix4(matrix)
      })
      const [a, b, c] = points
      const determinant = (b.z - c.z) * (a.x - c.x) + (c.x - b.x) * (a.z - c.z)
      if (Math.abs(determinant) < 1e-10) continue
      triangles.push({ a, b, c, determinant,
        minX: Math.min(a.x, b.x, c.x), maxX: Math.max(a.x, b.x, c.x),
        minZ: Math.min(a.z, b.z, c.z), maxZ: Math.max(a.z, b.z, c.z) })
    }
  }
  const outline = new THREE.Box3Helper(new THREE.Box3(
    new THREE.Vector3(-width / 2, metadata.heightRange[0], -depth / 2),
    new THREE.Vector3(width / 2, metadata.heightRange[1], depth / 2)), '#ffd24a')
  group.add(outline)
  const ground = (x, z) => sample(x + width / 2, z + depth / 2)
  const inside = (x, z) => Math.abs(x) <= width / 2 - 0.5 && Math.abs(z) <= depth / 2 - 0.5
  return {
    id: `region:${metadata.name}`, isRegion: true, metadata, group,
    manifest: { extentMeters: extent, spacingMeters: metadata.spacingMeters, seaLevel: metadata.seaLevel,
      height: { min: metadata.heightRange[0], max: metadata.heightRange[1] } },
    features: { zones: [], features: { spawn: { x: 0, z: 0 } } },
    roadIndex: null,
    layers: {},
    groundHeight: ground,
    waterSurface(x, z) {
      const height = ground(x, z)
      if (height === null) return null
      let level = metadata.seaLevel !== null && height < metadata.seaLevel ? metadata.seaLevel : null
      for (const triangle of triangles) {
        const { a, b, c, determinant, minX, maxX, minZ, maxZ } = triangle
        if (x < minX || x > maxX || z < minZ || z > maxZ) continue
        const u = ((b.z - c.z) * (x - c.x) + (c.x - b.x) * (z - c.z)) / determinant
        const v = ((c.z - a.z) * (x - c.x) + (a.x - c.x) * (z - c.z)) / determinant
        const w = 1 - u - v
        if (u < -1e-7 || v < -1e-7 || w < -1e-7) continue
        const surface = u * a.y + v * b.y + w * c.y
        if (level === null || surface > level) level = surface
      }
      return level
    },
    collision: {
      move(from, dx, dz) {
        const next = { x: from.x + dx, z: from.z + dz, blocked: null, hits: 0 }
        if (!inside(next.x, next.z)) return { x: from.x, z: from.z, blocked: 'edge', hits: 0 }
        const a = ground(from.x, from.z)
        const b = ground(next.x, next.z)
        const run = Math.hypot(dx, dz)
        if (a !== null && b !== null && run > 1e-4 && (b - a) / run > 1.04) {
          return { x: from.x, z: from.z, blocked: 'slope', hits: 0 }
        }
        return next
      },
      surface: () => null,
    },
    toMaster(x, z) {
      return { x: x + width / 2 + metadata.originInMaster.x, z: z + depth / 2 + metadata.originInMaster.z }
    },
    setLayer() {},
    setDebug({ bounds }) { if (bounds !== undefined) outline.visible = bounds },
    setQuality() {},
    update() { return null },
    stats() { return { region: { grid: metadata.grid, sizeMeters: metadata.sizeMeters } } },
    dispose() {
      scene.traverse((object) => {
        if (!object.isMesh) return
        object.geometry.dispose()
        const list = Array.isArray(object.material) ? object.material : [object.material]
        for (const material of list) {
          for (const value of Object.values(material)) if (value && value.isTexture) value.dispose()
          material.dispose()
        }
      })
    },
  }
}
