import * as THREE from 'three'
import { openDataset } from './dataset.jsx'
import { TileStore } from './tileStore.jsx'
import { Terrain } from './terrain.jsx'
import { createTerrainMaterial } from './terrainMaterial.jsx'
import { RoadIndex } from './roadGeometry.jsx'
import { RoadSystem } from './roads.jsx'
import { WaterSystem } from './water.jsx'
import { InstanceSystem } from './instances.jsx'
import { MicroScatter } from './microScatter.jsx'
import { CollisionWorld } from './collision.jsx'
import { windUniforms } from './assets.jsx'

export const QUALITY = {
  low: { label: 'منخفضة', splitFactor: 1.2, layerResolution: 256, rangeScale: 0.6, microDensity: 0.5, pixelRatio: 0.75,
    detail: [60, 260, 400, 1100] },
  medium: { label: 'متوسطة', splitFactor: 1.6, layerResolution: 512, rangeScale: 1.0, microDensity: 1.0, pixelRatio: 1.0,
    detail: [90, 420, 500, 1400] },
  high: { label: 'عالية', splitFactor: 2.2, layerResolution: 1024, rangeScale: 1.4, microDensity: 1.3, pixelRatio: 1.5,
    detail: [140, 700, 700, 2000] },
}

export const PALETTES = {
  sinai: { sand: '#ffffff', rock: '#ffffff' },
  negev: { sand: '#f6f0de', rock: '#efe6cf' },
  hamada: { sand: '#d8cfc2', rock: '#b9b0a6' },
  erg: { sand: '#ffe2b0', rock: '#f2d2ae' },
  canyon: { sand: '#f3c9a2', rock: '#e8a988' },
  mixed: { sand: '#fbf1dc', rock: '#f4e6d2' },
}

function wireBox(hx, hy, hz) {
  const x = hx, y = hy, z = hz
  const c = [[-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], [-x, y, -z], [x, y, -z], [x, y, z], [-x, y, z]]
  const edges = [0, 1, 1, 2, 2, 3, 3, 0, 4, 5, 5, 6, 6, 7, 7, 4, 0, 4, 1, 5, 2, 6, 3, 7]
  return edges.map((index) => c[index])
}

/**
 * A loaded Master Environment or variant: streamed terrain, materials,
 * roads, water, instances, micro detail and collision behind one interface.
 */
export async function createMasterWorld({ id, options, materials, assets, quality = QUALITY.medium, onProgress }) {
  const progress = (message) => { if (onProgress) onProgress(message) }
  progress('تحميل بيان البيئة والتحقق منه…')
  const dataset = await openDataset(id, options)
  const manifest = dataset.manifest
  const [splatA, splatB, normal, fields, instanceBuffer, roadsData, featuresFile] = await Promise.all([
    dataset.fetchFile(manifest.rasters.splatA), dataset.fetchFile(manifest.rasters.splatB),
    dataset.fetchFile(manifest.rasters.normal), dataset.fetchFile(manifest.rasters.fields),
    dataset.fetchFile(manifest.instances.file), dataset.fetchJsonFile(manifest.roads.file),
    dataset.fetchJsonFile(manifest.features),
  ])
  const rasters = { splatA: new Uint8Array(splatA), splatB: new Uint8Array(splatB), normal: new Uint8Array(normal),
    fields: new Uint8Array(fields) }
  const features = featuresFile
  const store = new TileStore(manifest, (level, tx, tz) => dataset.fetchFile(`tiles/L${level}/${tx}_${tz}.bin`))
  await store.init()
  progress('تجهيز خامات الطبقات الإجرائية…')
  const layerArrays = await materials.layerArrays(manifest.layers, quality.layerResolution)
  const surface = createTerrainMaterial({ manifest, rasters, layerArrays, layerInfo: layerArrays.info,
    geology: features.geology })
  surface.setDetailRange(...quality.detail)
  const palette = PALETTES[features.features?.palette]
  if (palette) {
    layerArrays.info.forEach((info, index) => {
      if (info) surface.setLayer(index, { tint: new THREE.Color(info.rock ? palette.rock : palette.sand) })
    })
  }
  const terrain = new Terrain({ manifest, store, material: surface.material, splitFactor: quality.splitFactor })
  const group = new THREE.Group()
  group.name = `ENV_world_${id}`
  group.add(terrain.group)

  progress('بناء الطرق…')
  const roadIndex = new RoadIndex(roadsData.roads)
  const roads = new RoadSystem({ roadsData, library: materials, store, junctions: features.features?.junctions ?? [] })
  await roads.build()
  group.add(roads.group, roads.decalGroup)

  const water = new WaterSystem({ manifest, fieldsTexture: surface.textures.fields, bodies: features.water ?? [], store })
  const waterColors = features.features?.waterColors
  if (waterColors && water.sea) {
    water.sea.material.uniforms.uShallow.value.set(waterColors.shallow)
    water.sea.material.uniforms.uDeep.value.set(waterColors.deep)
    water.sea.material.uniforms.uOptics.value.x = waterColors.clarity ?? 0.3
  }
  group.add(water.group)

  const instanceData = new Float32Array(instanceBuffer)
  let instances = null
  let micro = null
  if (assets) {
    progress('تحميل أصول الصخور والنباتات والمباني…')
    instances = new InstanceSystem({ manifest, data: instanceData, assets })
    await instances.prepare()
    instances.setQuality({ rangeScale: quality.rangeScale })
    group.add(instances.group)
    micro = new MicroScatter({ manifest, rules: features.micro ?? [], assets, store,
      splat: { a: rasters.splatA, b: rasters.splatB }, fields: rasters.fields })
    await micro.prepare()
    micro.setDensity(quality.microDensity)
    group.add(micro.group)
  }
  const collision = new CollisionWorld({ store, roadIndex, manifest, instanceData,
    assetSizes: assets ? assets.sizes() : null, splat: { a: rasters.splatA, b: rasters.splatB },
    soils: features.soils ?? [], water })

  const debugGroup = new THREE.Group()
  debugGroup.name = 'ENV_debug'
  group.add(debugGroup)
  const half = manifest.extentMeters / 2
  const boundsHelper = new THREE.Box3Helper(new THREE.Box3(
    new THREE.Vector3(-half, manifest.height.min, -half), new THREE.Vector3(half, manifest.height.max, half)), '#ffd24a')
  boundsHelper.visible = false
  debugGroup.add(boundsHelper)
  const padLines = []
  for (const site of features.kitSites ?? []) {
    const points = site.pad.map(([x, z]) => new THREE.Vector3(x, site.elevation + 0.6, z))
    points.push(points[0].clone())
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: '#ff7a3d' }))
    line.visible = false
    debugGroup.add(line)
    padLines.push(line)
  }
  const colliderLines = new THREE.LineSegments(new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: '#ff3d6e' }))
  colliderLines.visible = false
  colliderLines.frustumCulled = false
  debugGroup.add(colliderLines)

  const layers = { terrain: true, geology: true, soil: true, details: true, rocks: true, grass: true,
    vegetation: true, trees: true, water: true, underwater: true, roads: true, buildings: true, kits: true,
    atmosphere: true }
  let decalTimer = 0
  let decalBusy = false
  let colliderTimer = 0
  let ensureTimer = 0
  let underwaterState = null
  const strata = 0.55
  const world = {
    id, manifest, features, roadsData, dataset, store, terrain, surface, roads, roadIndex, water, instances, micro,
    collision, group, layers, rasters, layerInfo: layerArrays.info, quality,
    get underwater() { return underwaterState },
    groundHeight(x, z) {
      const ground = collision.ground(x, z)
      return ground ? ground.height : null
    },
    waterSurface(x, z) { return layers.water ? water.surfaceAt(x, z) : null },
    setLayer(name, visible) {
      if (!(name in layers)) throw new Error(`طبقة غير معروفة: ${name}`)
      layers[name] = visible
      if (name === 'terrain') terrain.group.visible = visible
      if (name === 'geology') surface.setStrata(visible ? strata : 0)
      if (name === 'soil') surface.uniforms.uInspect.value.x = visible ? -1 : -2
      if (name === 'details') {
        surface.setNormalScale(visible ? 1 : 0)
        roads.setDecalsVisible(visible)
        if (micro) micro.setGroupVisible('details', visible)
      }
      if (name === 'rocks' && instances) instances.setGroupVisible('rocks', visible)
      if (name === 'grass' && micro) micro.setGroupVisible('grass', visible)
      if (name === 'vegetation') {
        if (instances) instances.setGroupVisible('vegetation', visible)
        if (micro) micro.setGroupVisible('vegetation', visible)
      }
      if (name === 'trees' && instances) instances.setGroupVisible('trees', visible)
      if (name === 'water') water.setVisible(visible)
      if (name === 'underwater') surface.setCaustics(visible ? 0.55 : 0)
      if (name === 'roads') roads.setVisible(visible)
      if (name === 'buildings' && instances) instances.setGroupVisible('buildings', visible)
      if (name === 'kits' && instances) instances.setGroupVisible('kits', visible)
    },
    setDebug({ bounds, colliders, lod }) {
      if (bounds !== undefined) {
        boundsHelper.visible = bounds
        padLines.forEach((line) => { line.visible = bounds })
      }
      if (colliders !== undefined) colliderLines.visible = colliders
      if (lod !== undefined) {
        terrain.setNodeRenderHook(lod ? (entry) => {
          surface.setNodeLevel(entry.node.level)
          surface.material.uniformsNeedUpdate = true
        } : null)
      }
    },
    setQuality(next) {
      world.quality = next
      terrain.splitFactor = next.splitFactor
      surface.setDetailRange(...next.detail)
      if (instances) instances.setQuality({ rangeScale: next.rangeScale })
      if (micro) micro.setDensity(next.microDensity)
    },
    update(dt, camera, atmosphere, focus) {
      const eye = { x: camera.position.x, y: camera.position.y, z: camera.position.z,
        ground: store.sample(camera.position.x, camera.position.z) }
      terrain.update(eye)
      surface.setTime(water.time)
      surface.setWetness(atmosphere.wetness)
      const wind = atmosphere.windVector(new THREE.Vector3())
      const speed = wind.length()
      windUniforms.uWind.value.set(speed > 0 ? wind.x / speed : 1, speed > 0 ? wind.z / speed : 0,
        Math.min(2.5, speed / 6), water.time)
      water.setWind(atmosphere.wind.direction, atmosphere.wind.speed)
      roads.update(camera)
      if (instances) instances.update(camera)
      if (micro) micro.update(camera)
      ensureTimer -= dt
      if (ensureTimer <= 0 && focus) {
        ensureTimer = 0.4
        store.ensureArea(0, focus.x - 70, focus.z - 70, focus.x + 70, focus.z + 70, -1).catch(() => {})
      }
      decalTimer -= dt
      if (decalTimer <= 0 && !decalBusy && layers.details) {
        decalTimer = 0.8
        decalBusy = true
        roads.updateDecals(camera).catch(() => {}).finally(() => { decalBusy = false })
      }
      colliderTimer -= dt
      if (colliderLines.visible && colliderTimer <= 0 && focus) {
        colliderTimer = 0.5
        const points = []
        for (const obstacle of collision.obstaclesNear(focus.x, focus.z, 90)) {
          const base = store.sample(obstacle.x, obstacle.z) ?? 0
          const height = Math.max(0.5, obstacle.top - base)
          const cos = Math.cos(obstacle.rotation ?? 0)
          const sin = Math.sin(obstacle.rotation ?? 0)
          const shape = obstacle.kind === 'box' ? wireBox(obstacle.hx, height, obstacle.hz)
            : wireBox(obstacle.radius * 0.707, height, obstacle.radius * 0.707)
          for (const [lx, ly, lz] of shape) {
            points.push(obstacle.x + lx * cos + lz * sin, base + ly, obstacle.z - lx * sin + lz * cos)
          }
        }
        colliderLines.geometry.dispose()
        colliderLines.geometry = new THREE.BufferGeometry()
        colliderLines.geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
      }
      underwaterState = layers.water ? water.update(dt, camera, atmosphere) : null
      if (!layers.underwater) underwaterState = null
      return underwaterState
    },
    stats() {
      return {
        terrain: { ...terrain.stats },
        tiles: { resident: store.tiles.size, pending: store.pending.size, ...store.stats },
        roads: { ...roads.stats },
        instances: instances ? { ...instances.stats } : null,
        micro: micro ? { ...micro.stats } : null,
        missingAssets: instances ? instances.missing : [],
      }
    },
    dispose() {
      terrain.dispose()
      surface.dispose()
      layerArrays.albedo.dispose()
      layerArrays.normal.dispose()
      roads.dispose()
      water.dispose()
      if (instances) instances.dispose()
      if (micro) micro.dispose()
      store.dispose()
      boundsHelper.geometry.dispose()
      padLines.forEach((line) => { line.geometry.dispose(); line.material.dispose() })
      colliderLines.geometry.dispose()
      colliderLines.material.dispose()
    },
  }
  return world
}
