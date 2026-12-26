import * as THREE from 'three'
import { loadEnvironmentIndex } from './engine/dataset.jsx'
import { MaterialLibrary } from './engine/materials.jsx'
import { AssetLibrary } from './engine/assets.jsx'
import { Atmosphere } from './engine/sky.jsx'
import { CameraRig } from './engine/cameras.jsx'
import { QUALITY, createMasterWorld } from './engine/masterWorld.jsx'
import { MaterialSample } from './engine/materialSample.jsx'
import { Cutaway } from './engine/cutaway.jsx'
import { checkRegion, extractRegion, normaliseBounds } from './engine/extraction.jsx'
import { buildRegionScene, createRegionWorld, exportRegionGlb } from './engine/extractionGlb.jsx'

function encodeBase64(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize))
  }
  return globalThis.btoa(binary)
}

function encodeFloat32LE(values) {
  const bytes = new Uint8Array(values.length * 4)
  const view = new DataView(bytes.buffer)
  values.forEach((value, index) => view.setFloat32(index * 4, value, true))
  return encodeBase64(bytes)
}

export const FAMILIES = [
  { id: 'desert', label: 'الصحراء — Desert' },
  { id: 'agricultural', label: 'الزراعية والطينية — Agricultural' },
  { id: 'coastal', label: 'الساحلية والبحرية — Coastal & Marine' },
  { id: 'modern-city', label: 'المدينة الحديثة — Modern City' },
  { id: 'historic-city', label: 'المدينة الساحلية التاريخية — Historic Coastal City' },
]

export const TEST_SCENES = [
  { id: 'full', label: 'البيئة الكاملة — Full Environment' },
  { id: 'terrain', label: 'التضاريس منفردة — Isolated Terrain' },
  { id: 'soil', label: 'التربة منفردة — Isolated Soil' },
  { id: 'geology', label: 'الجيولوجيا منفردة — Isolated Geology' },
  { id: 'vegetation', label: 'النباتات — Vegetation' },
  { id: 'water', label: 'الماء — Water' },
  { id: 'underwater', label: 'تحت الماء — Underwater' },
  { id: 'materials', label: 'عينات الخامات — Material Samples' },
  { id: 'cutaway', label: 'مقطع عرضي — Cutaway' },
  { id: 'assets', label: 'فحص الأصول — Asset Inspection' },
]

const STAGE_WORLD = {
  id: 'stage', isStage: true,
  manifest: { extentMeters: 600, spacingMeters: 1, seaLevel: null, height: { min: 0, max: 0 } },
  roadIndex: null,
  groundHeight: () => 0,
  waterSurface: () => null,
  collision: { move: (from, dx, dz) => ({ x: from.x + dx, z: from.z + dz, blocked: null, hits: 0 }) },
}

/** Environment Lab application: renderer, world lifecycle and inspection tools. */
export class EnvironmentLab {
  constructor({ viewport, onStatus, onWorld, onFrame }) {
    this.viewport = viewport
    this.onStatus = onStatus
    this.onWorld = onWorld
    this.onFrame = onFrame
    this.options = { base: import.meta.env.BASE_URL, origin: window.location.origin }
    this.quality = QUALITY.medium
    this.qualityId = 'medium'
    this.world = null
    this.masterWorld = null
    this.regionWorld = null
    this.stage = null
    this.sceneId = 'full'
    this.loadToken = 0
    this.disposed = false
    this.debug = { mode: 'none', wireframe: false, chunks: false, bounds: false, colliders: false }
    this.frameStats = { fps: 0, frames: 0, start: 0, ms: 0 }
    this.region = { outline: null, last: null }
  }

  status(message, isError = false) { this.onStatus(message, isError) }

  async start() {
    try {
      this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
    } catch (error) {
      console.error('Environment Lab could not initialise WebGL:', error)
      this.status('تعذر تشغيل WebGL. تأكدي من دعم المتصفح وتسريع الرسوميات.', true)
      return false
    }
    const renderer = this.renderer
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 0.95
    renderer.localClippingEnabled = true
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * this.quality.pixelRatio)
    this.viewport.appendChild(renderer.domElement)
    this.scene = new THREE.Scene()
    this.camera = new THREE.PerspectiveCamera(55, 1, 0.3, 60000)
    this.atmosphere = new Atmosphere(this.scene)
    this.rig = new CameraRig(this.camera, renderer.domElement)
    this.scene.add(this.rig.marker)
    this.cutaway = new Cutaway(renderer)
    this.scene.add(this.cutaway.group)
    this.stageGroup = new THREE.Group()
    this.stageGroup.name = 'ENV_stage'
    this.stageGroup.visible = false
    const pad = new THREE.Mesh(new THREE.CircleGeometry(160, 48).rotateX(-Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: '#6f6a60', roughness: 1 }))
    pad.position.y = -0.08
    pad.receiveShadow = true
    this.stageGroup.add(pad)
    this.scene.add(this.stageGroup)
    this.resize = () => {
      const width = this.viewport.clientWidth
      const height = this.viewport.clientHeight
      if (!width || !height) return
      renderer.setSize(width, height, false)
      this.camera.aspect = width / height
      this.camera.updateProjectionMatrix()
    }
    window.addEventListener('resize', this.resize)
    this.resize()

    this.status('تحميل فهارس البيئات والخامات والأصول…')
    this.index = await loadEnvironmentIndex(this.options)
    this.materials = await new MaterialLibrary(this.options).init()
    this.sample = new MaterialSample(this.materials)
    this.stageGroup.add(this.sample.group)
    try {
      this.assets = await new AssetLibrary(this.options, this.materials).init()
    } catch (error) {
      console.warn('Asset catalogue is not available:', error)
      this.assets = null
      this.assetWarning = 'كتالوج الأصول غير متاح؛ تُعرض التضاريس والطرق والماء دون الصخور والنباتات والمباني.'
    }
    this.clock = new THREE.Clock()
    renderer.setAnimationLoop((time) => this.frame(time))
    return true
  }

  datasetsOf(family) { return this.index.filter((entry) => entry.family === family) }

  async loadDataset(id) {
    const token = ++this.loadToken
    this.leaveStage()
    this.closeRegionPreview(false)
    this.status(`جارٍ تحميل البيئة ${id}…`)
    let next
    try {
      next = await createMasterWorld({ id, options: this.options, materials: this.materials, assets: this.assets,
        quality: this.quality, onProgress: (message) => { if (token === this.loadToken) this.status(message) } })
    } catch (error) {
      console.error(`Could not load environment ${id}:`, error)
      if (token === this.loadToken) this.status(`تعذر تحميل البيئة: ${error.message}`, true)
      return null
    }
    if (token !== this.loadToken || this.disposed) {
      next.dispose()
      return null
    }
    this.cutaway.hide()
    this.clearRegionOutline()
    if (this.masterWorld) {
      this.scene.remove(this.masterWorld.group)
      this.masterWorld.dispose()
    }
    this.masterWorld = next
    this.world = next
    this.scene.add(next.group)
    this.rig.attach(next)
    const spawn = next.features.features?.spawn ?? { x: 0, z: 0 }
    await next.store.ensureArea(0, spawn.x - 80, spawn.z - 80, spawn.x + 80, spawn.z + 80).catch(() => {})
    this.rig.setMode('orbit')
    this.rig.teleport(spawn.x, spawn.z, { distance: Math.min(900, next.manifest.extentMeters * 0.2), yaw: 0.7, pitch: -0.42 })
    const atmosphere = next.features.atmosphere ?? {}
    if (atmosphere.windDirectionDeg !== undefined) this.atmosphere.setWind(atmosphere.windSpeed, atmosphere.windDirectionDeg)
    this.applyDebug()
    this.sceneId = 'full'
    const missing = next.stats().missingAssets
    this.status(`${next.manifest.title.ar} — ${next.manifest.extentMeters / 1000}×${next.manifest.extentMeters / 1000} كم، `
      + `إصدار ${next.manifest.version} (${next.manifest.releaseStatus}).`
      + (this.assetWarning ? ` ${this.assetWarning}` : '')
      + (missing.length ? ` أصول غير موجودة في الكتالوج: ${missing.join('، ')}.` : ''), Boolean(missing.length))
    this.onWorld(next)
    return next
  }

  setQuality(id) {
    this.qualityId = id
    this.quality = QUALITY[id]
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * this.quality.pixelRatio)
    this.resize()
    if (this.masterWorld) this.masterWorld.setQuality(this.quality)
  }

  setShadows(enabled) {
    this.renderer.shadowMap.enabled = enabled
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap
    const sun = this.atmosphere.sun
    sun.castShadow = enabled
    if (enabled) {
      sun.shadow.mapSize.set(2048, 2048)
      const camera = sun.shadow.camera
      camera.left = camera.bottom = -140
      camera.right = camera.top = 140
      camera.near = 100
      camera.far = 4000
      camera.updateProjectionMatrix()
      sun.shadow.bias = -0.0006
      sun.shadow.normalBias = 0.6
    }
    this.scene.traverse((object) => { if (object.material) object.material.needsUpdate = true })
  }

  // ---- debug ---------------------------------------------------------------
  setDebug(values) {
    Object.assign(this.debug, values)
    this.applyDebug()
  }

  applyDebug() {
    const world = this.masterWorld
    if (!world) return
    world.surface.setDebugMode(this.debug.mode)
    world.surface.material.wireframe = this.debug.wireframe
    world.surface.setChunkLines(this.debug.chunks)
    world.setDebug({ bounds: this.debug.bounds, colliders: this.debug.colliders || this.debug.mode === 'collision',
      lod: this.debug.mode === 'lod' })
  }

  // ---- test scenes -----------------------------------------------------------
  sceneAvailability(id) {
    const world = this.masterWorld
    if (!world) return 'لا توجد بيئة محمّلة.'
    const hasWater = world.manifest.seaLevel !== null || (world.features.water ?? []).length > 0
    if (id === 'water' && !hasWater) return 'لا توجد مسطحات مائية في هذه البيئة.'
    if (id === 'underwater' && world.manifest.seaLevel === null) return 'لا يوجد بحر في هذه البيئة.'
    if (id === 'assets' && !this.assets) return 'كتالوج الأصول غير متاح.'
    return null
  }

  async setScene(id, { layerControls } = {}) {
    const world = this.masterWorld
    const reason = this.sceneAvailability(id)
    if (reason) { this.status(reason, true); return false }
    this.closeRegionPreview(false)
    this.leaveStage()
    this.cutaway.hide()
    this.sceneId = id
    const all = Object.keys(world.layers)
    const only = (names) => all.forEach((name) => {
      const visible = names.includes(name)
      world.setLayer(name, visible)
      if (name === 'atmosphere') this.atmosphere.setVisible(visible)
      if (layerControls && layerControls[name]) layerControls[name].checked = visible
    })
    this.setDebug({ mode: 'none' })
    if (id === 'full') only(all)
    else if (id === 'terrain') only(['terrain', 'atmosphere'])
    else if (id === 'soil') { only(['terrain', 'soil', 'atmosphere']); this.setDebug({ mode: 'layers' }) }
    else if (id === 'geology') { only(['terrain', 'geology', 'atmosphere']); this.setDebug({ mode: 'geology' }) }
    else if (id === 'vegetation') {
      only(['terrain', 'soil', 'geology', 'details', 'grass', 'vegetation', 'trees', 'atmosphere'])
      const spot = this.findField(3, 0.55) ?? world.features.features.spawn
      await this.goto(spot.x, spot.z, { mode: 'first' })
    } else if (id === 'water') {
      only(all)
      const spot = this.findWater(0.4, 2.5)
      if (spot) await this.goto(spot.x, spot.z, { mode: 'orbit', distance: 90, pitch: -0.22 })
    } else if (id === 'underwater') {
      only(all)
      const spot = this.findWater(6, 14)
      if (spot) {
        await this.goto(spot.x, spot.z, { mode: 'first' })
        this.rig.swimDepth = 3.5
        this.rig.pitch = -0.2
      }
    } else if (id === 'cutaway') {
      only(all.filter((name) => name !== 'water' && name !== 'underwater'))
      const focus = this.rig.focus
      await world.store.ensureArea(0, focus.x - 500, focus.z - 500, focus.x + 500, focus.z + 500).catch(() => {})
      const cut = this.cutaway.show(world, { x: focus.x, z: focus.z })
      this.rig.setMode('orbit')
      this.rig.distance = 420
      this.rig.yaw = Math.atan2(-cut.normal.x, -cut.normal.z)
      this.rig.pitch = -0.2
    } else if (id === 'materials') {
      only(all)
      await this.enterStage('materials')
    } else if (id === 'assets') {
      only(all)
      await this.enterStage('assets')
    }
    return true
  }

  findField(channel, minimum) {
    const world = this.masterWorld
    const size = world.manifest.rasters.size
    const fields = world.rasters.fields
    const half = world.manifest.extentMeters / 2
    const focus = this.rig.focus
    let best = null
    for (let i = 0; i < 6000; i += 1) {
      const u = Math.floor(Math.random() * size)
      const v = Math.floor(Math.random() * size)
      if (fields[(v * size + u) * 4 + channel] / 255 < minimum) continue
      const x = u / (size - 1) * world.manifest.extentMeters - half
      const z = v / (size - 1) * world.manifest.extentMeters - half
      const distance = Math.hypot(x - focus.x, z - focus.z)
      if (!best || distance < best.distance) best = { x, z, distance }
    }
    return best
  }

  findWater(minDepth, maxDepth) {
    const world = this.masterWorld
    const half = world.manifest.extentMeters / 2
    const focus = this.rig.focus
    let best = null
    if (world.manifest.seaLevel !== null) {
      for (let i = 0; i < 8000; i += 1) {
        const x = (Math.random() * 2 - 1) * (half - 60)
        const z = (Math.random() * 2 - 1) * (half - 60)
        const ground = world.store.sample(x, z)
        const depth = world.manifest.seaLevel - ground
        if (depth < minDepth || depth > maxDepth) continue
        const distance = Math.hypot(x - focus.x, z - focus.z)
        if (!best || distance < best.distance) best = { x, z, distance }
      }
    }
    if (!best) {
      const body = (world.features.water ?? [])[0]
      if (body && body.points) best = { x: body.points[Math.floor(body.points.length / 2)][0],
        z: body.points[Math.floor(body.points.length / 2)][2] }
      else if (body && body.polygon) best = { x: body.polygon[0][0], z: body.polygon[0][1] }
    }
    return best
  }

  async goto(x, z, { mode, distance, pitch, yaw } = {}) {
    const world = this.world
    if (world && world.store) {
      await world.store.ensureArea(0, x - 80, z - 80, x + 80, z + 80, -1).catch(() => {})
    }
    if (mode) this.rig.setMode(mode)
    this.rig.teleport(x, z, { distance, pitch, yaw })
  }

  // ---- stages (material samples, asset inspection) ---------------------------
  async enterStage(kind) {
    this.stage = kind
    this.masterWorld.group.visible = false
    this.stageGroup.visible = true
    this.sample.group.visible = kind === 'materials'
    if (this.assetGroup) this.assetGroup.visible = kind === 'assets'
    this.rig.attach(STAGE_WORLD)
    this.world = STAGE_WORLD
    this.rig.setMode('orbit')
    this.rig.focus.set(0, 0, 0)
    this.rig.distance = kind === 'materials' ? 16 : 22
    this.rig.pitch = -0.5
    this.rig.yaw = 0.5
    if (kind === 'materials' && !this.sample.items.length) {
      const layers = this.masterWorld.manifest.layers
      await this.sample.show(layers[0].material, layers[1] ? layers[1].material : layers[0].material)
    }
  }

  leaveStage() {
    if (!this.stage) return
    this.stage = null
    this.stageGroup.visible = false
    if (this.masterWorld) {
      this.masterWorld.group.visible = true
      this.world = this.masterWorld
      this.rig.attach(this.masterWorld)
      const spawn = this.lastFocus ?? this.masterWorld.features.features.spawn
      this.rig.teleport(spawn.x, spawn.z)
    }
  }

  async inspectAsset(id, lod = 0) {
    if (!this.assets) return null
    const asset = await this.assets.load(id)
    if (this.assetGroup) this.stageGroup.remove(this.assetGroup)
    this.assetGroup = new THREE.Group()
    this.assetGroup.name = `ENV_asset_inspection_${id}`
    const parts = asset.lods[Math.min(lod, asset.lods.length - 1)]
    let triangles = 0
    for (const part of parts) {
      const mesh = new THREE.Mesh(part.geometry, part.material)
      mesh.castShadow = true
      this.assetGroup.add(mesh)
      triangles += (part.geometry.index ? part.geometry.index.count : part.geometry.getAttribute('position').count) / 3
    }
    const size = asset.entry.size
    const box = new THREE.Box3Helper(new THREE.Box3(new THREE.Vector3(-size[0] / 2, 0, -size[1] / 2),
      new THREE.Vector3(size[0] / 2, size[2], size[1] / 2)), '#ffd24a')
    box.visible = this.debug.bounds
    this.assetGroup.add(box)
    this.assetGroup.userData.box = box
    this.stageGroup.add(this.assetGroup)
    this.assetGroup.visible = this.stage === 'assets'
    if (this.stage === 'assets') this.rig.distance = Math.max(4, Math.max(...size) * 2.4)
    return { entry: asset.entry, lod, triangles, materials: parts.map((part) => part.materialId) }
  }

  // ---- map extraction --------------------------------------------------------
  clearRegionOutline() {
    if (this.region.outline) {
      this.scene.remove(this.region.outline)
      this.region.outline.geometry.dispose()
      this.region.outline.material.dispose()
      this.region.outline = null
    }
  }

  showRegionOutline(bounds, stride = 1) {
    const world = this.masterWorld
    const snapped = normaliseBounds(world.manifest, bounds, stride)
    this.clearRegionOutline()
    const points = []
    const push = (x, z) => points.push(new THREE.Vector3(x, (world.store.sample(x, z) ?? 0) + 1.2, z))
    const steps = 64
    for (let i = 0; i <= steps; i += 1) push(snapped.minX + (snapped.maxX - snapped.minX) * i / steps, snapped.minZ)
    for (let i = 0; i <= steps; i += 1) push(snapped.maxX, snapped.minZ + (snapped.maxZ - snapped.minZ) * i / steps)
    for (let i = 0; i <= steps; i += 1) push(snapped.maxX - (snapped.maxX - snapped.minX) * i / steps, snapped.maxZ)
    for (let i = 0; i <= steps; i += 1) push(snapped.minX, snapped.maxZ - (snapped.maxZ - snapped.minZ) * i / steps)
    const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),
      new THREE.LineBasicMaterial({ color: '#ff5a2d', depthTest: false }))
    line.renderOrder = 20
    line.frustumCulled = false
    this.region.outline = line
    this.scene.add(line)
    return snapped
  }

  /** Extract, package as GLB, re-import and verify a region of the loaded master. */
  async extract(bounds, { stride = 1, name = 'region', includeInstances = true } = {}) {
    const world = this.masterWorld
    if (!world) throw new Error('لا توجد بيئة محمّلة.')
    const snapped = normaliseBounds(world.manifest, bounds, stride)
    await world.store.ensureArea(snapped.level, snapped.minX, snapped.minZ, snapped.maxX, snapped.maxZ, -2)
    const region = extractRegion({ manifest: world.manifest, store: world.store, rasters: world.rasters,
      instanceData: world.instances ? world.instances.data : null, roadsData: world.roadsData,
      features: world.features, micro: world.micro }, bounds, { stride, name, includeInstances })
    const dataChecks = checkRegion(region)
    const built = await buildRegionScene(region, { materials: this.materials, assets: this.assets, includeInstances })
    let exported
    try {
      exported = await exportRegionGlb(region, built.root)
    } finally {
      built.dispose()
    }
    const sidecar = { metadata: region.metadata,
      terrain: { heights: { encoding: 'float32-le-base64', count: region.heights.length, data: encodeFloat32LE(region.heights) },
        splatWeights: { encoding: 'uint8-base64', channels: 8, count: region.splat.length, data: encodeBase64(region.splat) },
        soilFields: { encoding: 'uint8-base64', channels: 4, count: region.fields.length, data: encodeBase64(region.fields) },
        bakedMaterialMapsInGlb: true },
      roads: region.roads, decals: region.decals, instances: region.instances, kitSites: region.kitSites,
      water: region.water, geology: region.geology, soils: region.soils }
    this.region.last = { region, buffer: exported.buffer, checks: [...dataChecks, ...exported.checks],
      ok: dataChecks.every((check) => check.ok) && exported.ok, scene: exported.scene, sidecar,
      summary: exported.summary }
    return this.region.last
  }

  previewRegion(scene, metadata) {
    this.leaveStage()
    this.closeRegionPreview(false)
    this.cutaway.hide()
    const world = createRegionWorld(scene, metadata)
    this.regionWorld = world
    if (this.masterWorld) this.masterWorld.group.visible = false
    this.clearRegionOutline()
    this.scene.add(world.group)
    this.world = world
    this.rig.attach(world)
    this.rig.setMode('orbit')
    this.rig.teleport(0, 0, { distance: Math.max(...metadata.sizeMeters) * 0.9, pitch: -0.6, yaw: 0.6 })
    return world
  }

  async openRegionFile(buffer) {
    const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
    const gltf = await new GLTFLoader().parseAsync(buffer, '')
    let metadata = null
    gltf.scene.traverse((object) => {
      if (object.userData && object.userData.kind === 'october73-environment-region') metadata = object.userData
    })
    if (!metadata) throw new Error('الملف لا يحتوي metadata منطقة مستخرجة من Environment Library.')
    return this.previewRegion(gltf.scene, metadata)
  }

  closeRegionPreview(restore = true) {
    if (!this.regionWorld) return
    this.scene.remove(this.regionWorld.group)
    this.regionWorld.dispose()
    this.regionWorld = null
    if (this.masterWorld) {
      this.masterWorld.group.visible = true
      this.world = this.masterWorld
      this.rig.attach(this.masterWorld)
      if (restore) {
        const spot = this.lastFocus ?? this.masterWorld.features.features.spawn
        this.rig.teleport(spot.x, spot.z)
      }
    }
  }

  // ---- frame -----------------------------------------------------------------
  frame(time) {
    if (this.disposed) return
    const dt = Math.min(this.clock.getDelta(), 0.1)
    const started = globalThis.performance.now()
    this.rig.update(dt)
    let underwater = null
    if (this.masterWorld && this.world === this.masterWorld) {
      this.lastFocus = { x: this.rig.focus.x, z: this.rig.focus.z }
      underwater = this.masterWorld.update(dt, this.camera, this.atmosphere, this.rig.focus)
    }
    this.atmosphere.update(dt, this.camera, underwater)
    const light = underwater ? underwater.light : 1
    this.atmosphere.sun.intensity = this.atmosphere.preset.sun * this.atmosphere.day * light
    if (this.assetGroup && this.stage === 'assets') this.assetGroup.rotation.y += dt * 0.25
    this.renderer.render(this.scene, this.camera)
    const stats = this.frameStats
    stats.frames += 1
    stats.ms += globalThis.performance.now() - started
    if (!stats.start) stats.start = time
    if (time - stats.start >= 1000) {
      stats.fps = Math.round(stats.frames * 1000 / (time - stats.start))
      stats.cpuMs = stats.ms / stats.frames
      stats.frames = 0
      stats.ms = 0
      stats.start = time
      this.onFrame(this.snapshot())
    }
  }

  snapshot() {
    const info = this.renderer.info
    const memory = globalThis.performance.memory
    return {
      fps: this.frameStats.fps, cpuMs: this.frameStats.cpuMs,
      calls: info.render.calls, triangles: info.render.triangles,
      geometries: info.memory.geometries, textures: info.memory.textures,
      heapMb: memory ? memory.usedJSHeapSize / 1048576 : null,
      world: this.masterWorld ? this.masterWorld.stats() : null,
      underwater: this.masterWorld ? this.masterWorld.underwater : null,
      focus: this.rig.focus, altitude: this.rig.altitude, mode: this.rig.mode, blocked: this.rig.blocked,
    }
  }

  dispose() {
    this.disposed = true
    this.renderer.setAnimationLoop(null)
    window.removeEventListener('resize', this.resize)
    this.rig.dispose()
    this.cutaway.dispose()
    this.clearRegionOutline()
    if (this.regionWorld) this.regionWorld.dispose()
    if (this.masterWorld) this.masterWorld.dispose()
    this.sample.dispose()
    if (this.assets) this.assets.dispose()
    this.materials.dispose()
    this.atmosphere.dispose()
    this.renderer.dispose()
    this.renderer.domElement.remove()
  }
}
