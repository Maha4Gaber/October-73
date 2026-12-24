import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { scenes, sceneCategories, scenesInCategory, loadSceneData } from './catalog.jsx'
import { createDiagnosticWorld } from './world.jsx'
import { nextUnderwaterState } from './water.jsx'
import { createTerrainLodWorld } from './terrainLodWorld.jsx'
import { createTerrainGridWorld } from './terrainGridWorld.jsx'
import { createTerrainTransitionWorld } from './terrainTransitionWorld.jsx'
import { createTerrainAdaptiveWorld } from './terrainAdaptiveWorld.jsx'
import { loadFixtureWorld } from './fixture.jsx'
import { loadVerifiedGltf } from './assetLoader.jsx'
import { createRockWorld } from './rockWorld.jsx'
import { createSandWorld, loadProceduralSandTextures, loadProceduralSoilTextures } from './sandWorld.jsx'
import { createDuneHeight } from './dunes.jsx'
import { createDesertMasterHeight } from './desertMasterDiagnostic.jsx'
import { createSoilBlendWorld } from './soilBlendWorld.jsx'
import { createPalmWorld } from './palmWorld.jsx'
import { createShrubWorld } from './shrubWorld.jsx'
import './style.css'

function element(id) {
  const result = document.getElementById(id)
  if (!result) throw new Error(`Missing viewer element: ${id}`)
  return result
}

const evidenceStatusLabels = {
  VERIFIED: 'موثق',
  INTERPRETED: 'تفسير',
  UNVERIFIED: 'غير موثق',
}

function startViewer() {
  const viewport = element('viewport')
  const status = element('status')
  const categorySelect = element('category-select')
  const sceneSelect = element('scene-select')
  const sceneInfo = element('scene-info')
  const fixtureFiles = element('fixture-files')
  const cameraSelect = element('camera-select')
  const cameraHelp = element('camera-help')
  const showTerrain = element('show-terrain')
  const showWire = element('show-wire')
  const showVegetation = element('show-vegetation')
  const showWater = element('show-water')
  const showRoad = element('show-road')
  const showRocks = element('show-rocks')
  const showSoilSection = element('show-soil-section')
  const soilSectionInfo = element('soil-section-info')
  const showElevation = element('show-elevation')
  const roughness = element('roughness')
  const roughnessValue = element('roughness-value')
  const soilBlend = element('soil-blend')
  const soilBlendValue = element('soil-blend-value')
  const soilBlendMask = element('soil-blend-mask')
  const wet = element('wet')
  const stats = element('stats')
  const regionTools = element('region-tools')
  const regionExport = element('region-export')
  const regionDownload = element('region-download')
  const regionStatus = element('region-status')
  const regionInputs = ['region-min-x', 'region-max-x', 'region-min-z', 'region-max-z'].map(element)
  const cleanupListeners = []

  const setStatus = (message, isError = false) => {
    status.textContent = message
    status.classList.toggle('error', isError)
  }
  const listen = (target, type, listener, options) => {
    target.addEventListener(type, listener, options)
    cleanupListeners.push(() => target.removeEventListener(type, listener, options))
  }

  let renderer
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true })
  } catch (error) {
    console.error('Environment Lab could not initialize WebGL:', error)
    setStatus('تعذر تشغيل WebGL. تأكدي من دعم المتصفح وتسريع الرسوميات.', true)
    for (const control of document.querySelectorAll('button, select, input')) control.disabled = true
    return
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
  renderer.outputColorSpace = THREE.SRGBColorSpace
  viewport.appendChild(renderer.domElement)

  const scene = new THREE.Scene()
  const aboveWaterColor = new THREE.Color('#a9b9ae')
  const underwaterColor = new THREE.Color('#467d88')
  const underwaterFog = new THREE.Fog(underwaterColor, 3, 70)
  scene.background = aboveWaterColor
  scene.add(new THREE.HemisphereLight('#e4ede3', '#5b4b37', 2))
  const sun = new THREE.DirectionalLight('#fff0ce', 2.2)
  sun.position.set(24, 42, 18)
  scene.add(sun)

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 20000)
  const controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.minDistance = 2
  controls.maxDistance = 160
  controls.maxPolarAngle = Math.PI * 0.49

  let world = null
  let mode = cameraSelect.value
  let loadController = null
  let disposed = false
  let yaw = 0
  let pitch = -0.15
  let drag = null
  let lastTime = 0
  let statsStart = 0
  let frames = 0
  let underwater = false
  let regionBounds = null
  let regionUrl = null
  let regionGeneration = 0
  const target = new THREE.Vector3()
  const pressed = new Set()
  const lookTarget = new THREE.Vector3()

  const clearRegion = () => {
    regionGeneration += 1
    if (regionUrl) URL.revokeObjectURL(regionUrl)
    regionUrl = null
    regionDownload.removeAttribute('href')
    regionDownload.hidden = true
    regionStatus.textContent = ''
    regionExport.disabled = !regionBounds
  }

  const applySettings = () => {
    roughnessValue.textContent = Number(roughness.value).toFixed(2)
    soilBlendValue.textContent = Number(soilBlend.value).toFixed(2)
    if (!world) return
    world.setTerrainVisible(showTerrain.checked)
    world.setWireVisible(showWire.checked)
    world.setVegetationVisible(showVegetation.checked)
    world.setWaterVisible(showWater.checked)
    world.setRoadVisible(showRoad.checked)
    if (world.setRocksVisible) world.setRocksVisible(showRocks.checked)
    if (world.setSoilSectionVisible) world.setSoilSectionVisible(showSoilSection.checked)
    soilSectionInfo.hidden = !world.soilProfile || !showSoilSection.checked
    soilSectionInfo.textContent = world.soilProfile
      ? `مقطع تشخيصي غير جغرافي: ${world.soilProfile.map((layer) =>
        `${layer.category} (${evidenceStatusLabels[layer.evidence.status]}، ${layer.evidence.source}): ${layer.thickness} م، رطوبة ${Math.round(layer.moisture * 100)}%`).join(' · ')}`
      : ''
    if (world.setSoilBlend) world.setSoilBlend(Number(soilBlend.value))
    if (world.setSoilBlendMask) world.setSoilBlendMask(soilBlendMask.checked)
    world.setAppearance(Number(roughness.value), wet.checked, showElevation.checked)
  }

  const updateWalkingCamera = () => {
    const forwardX = -Math.sin(yaw)
    const forwardZ = -Math.cos(yaw)
    if (mode === 'first') {
      camera.position.set(target.x, target.y + 1.7, target.z)
      camera.rotation.order = 'YXZ'
      camera.rotation.set(pitch, yaw, 0)
    } else if (mode === 'third') {
      camera.position.set(target.x - forwardX * 8, target.y + 4.5 - pitch * 3, target.z - forwardZ * 8)
      camera.lookAt(lookTarget.set(target.x, target.y + 1.2, target.z))
    }
  }

  const resetCamera = () => {
    pressed.clear()
    drag = null
    yaw = 0
    pitch = -0.15
    controls.enabled = mode === 'orbit' || mode === 'top'
    controls.enableRotate = mode === 'orbit'
    controls.mouseButtons.LEFT = mode === 'top' ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE
    controls.touches.ONE = mode === 'top' ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE
    controls.minPolarAngle = 0
    controls.maxPolarAngle = mode === 'top' ? 0.001 : Math.PI * 0.49
    controls.target.copy(target)
    const distance = world && world.viewDistance ? world.viewDistance : 38
    if (mode === 'top') {
      camera.position.set(target.x, target.y + distance, target.z + 0.01)
      controls.update()
    } else if (mode === 'orbit') {
      camera.position.set(target.x + distance * 0.8, target.y + distance * 0.58, target.z + distance * 0.8)
      controls.update()
    } else {
      updateWalkingCamera()
    }
    cameraHelp.textContent = {
      orbit: 'اسحبي بالفأرة للدوران؛ الزر الآخر للتحريك، والعجلة للتقريب.',
      first: 'اسحبي للنظر واستخدمي WASD أو الأسهم للمشي على السطح التجريبي.',
      third: 'اسحبي للنظر واستخدمي WASD أو الأسهم؛ الكاميرا تتبع نقطة بلا شخصية.',
      top: 'حرّكي المشهد بالسحب، واستخدمي العجلة للتقريب.',
    }[mode]
  }

  const resize = () => {
    const width = viewport.clientWidth
    const height = viewport.clientHeight
    if (!width || !height) return
    renderer.setSize(width, height, false)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
  }

  const startingPoint = (candidate) => {
    const position = candidate.initialPosition || { x: 0, z: 0 }
    if (!Number.isFinite(position.x) || !Number.isFinite(position.z)) {
      throw new Error('موضع بداية المشهد غير صالح.')
    }
    const height = candidate.sampleHeight(position.x, position.z)
    if (!Number.isFinite(height)) throw new Error('لم يمكن إيجاد سطح المشهد عند نقطة البداية.')
    return new THREE.Vector3(position.x, height, position.z)
  }

  const installWorld = (nextWorld, description, isFixture) => {
    let start
    try {
      start = startingPoint(nextWorld)
    } catch (error) {
      nextWorld.dispose()
      throw error
    }
    if (world) {
      scene.remove(world.group)
      world.dispose()
    }
    world = nextWorld
    scene.add(world.group)
    target.copy(start)
    const viewDistance = nextWorld.viewDistance || 38
    controls.maxDistance = Math.max(160, viewDistance * 5)
    camera.far = Math.max(500, viewDistance * 8)
    camera.updateProjectionMatrix()
    sceneInfo.textContent = description
    showElevation.disabled = isFixture || nextWorld.supportsElevation === false
    soilBlend.disabled = !nextWorld.setSoilBlend
    soilBlendMask.disabled = !nextWorld.setSoilBlendMask
    showSoilSection.disabled = !nextWorld.setSoilSectionVisible
    if (showElevation.disabled) showElevation.checked = false
    applySettings()
    resetCamera()
  }

  const loadScene = async (id) => {
    const selected = scenes.find((item) => item.id === id)
    if (!selected) {
      setStatus('المشهد المختار غير معروف.', true)
      return
    }
    regionBounds = null
    regionTools.hidden = true
    clearRegion()
    if (loadController) loadController.abort()
    const controller = new AbortController()
    loadController = controller
    setStatus('جارٍ تحميل مشهد الاختبار…')
    try {
      const data = await loadSceneData(selected.path, {
        base: import.meta.env.BASE_URL,
        origin: window.location.origin,
        signal: controller.signal,
      })
      if (controller.signal.aborted || disposed || loadController !== controller) return
      let nextWorld
      if (data.kind === 'rocks') {
        const gltf = await loadVerifiedGltf('assets/rock-07/', {
          base: import.meta.env.BASE_URL, origin: window.location.origin, signal: controller.signal,
        })
        nextWorld = createRockWorld(data, gltf)
      } else if (['sand', 'dunes', 'desert-master', 'palms', 'shrubs'].includes(data.kind)) {
        const textures = await loadProceduralSandTextures({
          base: import.meta.env.BASE_URL, origin: window.location.origin, signal: controller.signal,
        })
        if (data.kind === 'palms' || data.kind === 'shrubs') {
          let gltf
          try {
            gltf = await loadVerifiedGltf(data.kind === 'palms' ? 'assets/date-palm/' : 'assets/wild-rooibos-bush/', {
              base: import.meta.env.BASE_URL, origin: window.location.origin, signal: controller.signal,
            })
          } catch (error) {
            textures.forEach((texture) => texture.dispose())
            throw error
          }
          nextWorld = data.kind === 'palms'
            ? createPalmWorld(data, textures, gltf) : createShrubWorld(data, textures, gltf)
        } else {
          const heightAt = data.kind === 'dunes' ? createDuneHeight(data)
            : data.kind === 'desert-master' ? createDesertMasterHeight(data) : undefined
          nextWorld = createSandWorld(data, textures, heightAt)
        }
      } else if (data.kind === 'soil-blend') {
        const options = { base: import.meta.env.BASE_URL, origin: window.location.origin, signal: controller.signal }
        const sand = await loadProceduralSandTextures(options)
        let dirt
        try {
          dirt = await loadProceduralSoilTextures(options)
        } catch (error) {
          sand.forEach((texture) => texture.dispose())
          throw error
        }
        nextWorld = createSoilBlendWorld(data, sand, dirt)
      } else {
        nextWorld = data.kind === 'lod' ? createTerrainLodWorld(data)
          : data.kind === 'lod-grid' ? createTerrainGridWorld(data)
            : data.kind === 'lod-morph' ? createTerrainTransitionWorld(data)
              : data.kind === 'lod-adaptive' ? createTerrainAdaptiveWorld(data) : createDiagnosticWorld(data)
      }
      if (controller.signal.aborted || disposed || loadController !== controller) {
        nextWorld.dispose()
        return
      }
      installWorld(nextWorld, selected.description, false)
      if (data.kind === 'desert-master') {
        regionBounds = { minX: -data.size, maxX: data.size, minZ: -data.size, maxZ: data.size }
        regionTools.hidden = false
        regionExport.disabled = false
      }
      setStatus('المشهد التجريبي جاهز. لا توجد بيئة إنتاجية محمّلة.')
    } catch (error) {
      if (controller.signal.aborted || disposed) return
      console.error('Environment Lab scene load failed:', error)
      setStatus(`تعذر تحميل المشهد: ${error.message}`, true)
    } finally {
      if (loadController === controller) loadController = null
    }
  }

  const loadFixture = async () => {
    regionBounds = null
    regionTools.hidden = true
    clearRegion()
    if (loadController) loadController.abort()
    const controller = new AbortController()
    loadController = controller
    setStatus('جارٍ فحص بصمة العينة وتحميلها محليًا…')
    try {
      const nextWorld = await loadFixtureWorld(fixtureFiles.files)
      if (controller.signal.aborted || disposed || loadController !== controller) {
        nextWorld.dispose()
        return
      }
      installWorld(nextWorld, 'عينة Blender تشخيصية محلية؛ لا تصادم أو LOD إضافي أو ترخيص توزيع.', true)
      sceneSelect.selectedIndex = -1
      setStatus('تم التحقق من البصمة وتحميل العينة المحلية. ليست بيئة إنتاجية.')
    } catch (error) {
      if (controller.signal.aborted || disposed) return
      console.error('Environment Lab fixture load failed:', error)
      setStatus(`تعذر تحميل العينة: ${error.message}`, true)
    } finally {
      if (loadController === controller) loadController = null
    }
  }

  const updateMovement = (delta) => {
    if (!world || (mode !== 'first' && mode !== 'third')) return
    const forward = Number(pressed.has('w') || pressed.has('arrowup'))
      - Number(pressed.has('s') || pressed.has('arrowdown'))
    const right = Number(pressed.has('d') || pressed.has('arrowright'))
      - Number(pressed.has('a') || pressed.has('arrowleft'))
    if (forward || right) {
      const length = Math.hypot(forward, right)
      const distance = 7 * delta / length
      const x = target.x + (-Math.sin(yaw) * forward + Math.cos(yaw) * right) * distance
      const z = target.z + (-Math.cos(yaw) * forward - Math.sin(yaw) * right) * distance
      const height = world.sampleHeight(x, z)
      if (height !== null) target.set(x, height, z)
    }
    updateWalkingCamera()
  }

  const render = (time) => {
    const delta = lastTime ? Math.min((time - lastTime) / 1000, 0.05) : 0
    lastTime = time
    updateMovement(delta)
    if (controls.enabled) controls.update()
    if (world) world.update(time / 1000, camera.position, mode)
    if (world && world.animatedTerrain && (mode === 'first' || mode === 'third')) {
      const height = world.sampleHeight(target.x, target.z)
      if (height === null) setStatus('سطح الانتقال غير متاح عند موضع الكاميرا.', true)
      else target.y = height
      updateWalkingCamera()
    }
    const surface = world && world.water && world.water.mesh.visible
      ? world.water.surfaceHeight(camera.position.x, camera.position.z) : null
    const nextUnderwater = nextUnderwaterState(underwater, camera.position.y, surface)
    if (nextUnderwater !== underwater) {
      underwater = nextUnderwater
      scene.background = underwater ? underwaterColor : aboveWaterColor
      scene.fog = underwater ? underwaterFog : null
    }
    renderer.render(scene, camera)
    frames += 1
    if (!statsStart) statsStart = time
    if (time - statsStart >= 1000) {
      const fps = Math.round(frames * 1000 / (time - statsStart))
      const lod = world && world.lodLevel ? ` · LOD: ${world.lodLevel}` : ''
      stats.textContent = `${fps} إطار/ث تقريبًا · ${renderer.info.render.calls} رسم · ${renderer.info.render.triangles} مثلث${lod}`
      frames = 0
      statsStart = time
    }
  }

  for (const item of sceneCategories) {
    const option = document.createElement('option')
    option.value = item.id
    option.textContent = item.name
    option.disabled = scenesInCategory(item.id).length === 0
    categorySelect.appendChild(option)
  }
  categorySelect.value = 'tests'
  const selectCategory = () => {
    const available = scenesInCategory(categorySelect.value)
    if (!available.length) {
      setStatus('لا توجد مشاهد متاحة لهذه الفئة بعد.', true)
      return
    }
    sceneSelect.replaceChildren()
    for (const item of available) {
      const option = document.createElement('option')
      option.value = item.id
      option.textContent = item.name
      sceneSelect.appendChild(option)
    }
    void loadScene(sceneSelect.value)
  }
  listen(categorySelect, 'change', selectCategory)
  listen(sceneSelect, 'change', () => { void loadScene(sceneSelect.value) })
  listen(element('load-fixture'), 'click', () => { void loadFixture() })
  regionInputs.forEach((input) => listen(input, 'input', clearRegion))
  for (const input of [roughness, wet]) listen(input, 'input', clearRegion)
  listen(regionExport, 'click', () => {
    void (async () => {
      if (!world || !regionBounds) return
      clearRegion()
      const generation = regionGeneration
      const values = regionInputs.map((input) => input.value.trim() ? Number(input.value) : NaN)
      const bounds = { minX: values[0], maxX: values[1], minZ: values[2], maxZ: values[3] }
      regionExport.disabled = true
      regionStatus.textContent = 'جارٍ قص التضاريس وتصديرها ثم إعادة استيرادها للفحص…'
      let region
      try {
        const [{ extractTerrainRegion }, { exportAndCheckTerrainRegion }] = await Promise.all([
          import('./terrainRegion.jsx'), import('./terrainRegionGlb.jsx'),
        ])
        if (generation !== regionGeneration || disposed) return
        await new Promise((resolve) => window.requestAnimationFrame(resolve))
        if (generation !== regionGeneration || disposed) return
        region = extractTerrainRegion(world.meshes, bounds, regionBounds)
        const buffer = await exportAndCheckTerrainRegion(region)
        if (generation !== regionGeneration || disposed) return
        regionUrl = URL.createObjectURL(new globalThis.Blob([buffer], { type: 'model/gltf-binary' }))
        regionDownload.href = regionUrl
        regionDownload.download = `desert-diagnostic-region-${Date.now()}.glb`
        regionDownload.hidden = false
        regionStatus.textContent = `نجح فحص إعادة الاستيراد: ${region.triangleCount} مثلث. الملف تجريبي ولا يشمل سوى التضاريس والخامة.`
      } catch (error) {
        if (generation !== regionGeneration || disposed) return
        console.error('Environment Lab terrain region export failed:', error)
        regionStatus.textContent = `فشل الاقتطاع أو فحص GLB: ${error.message}`
      } finally {
        if (region) region.dispose()
        if (generation === regionGeneration && !disposed) regionExport.disabled = !regionBounds
      }
    })()
  })
  listen(cameraSelect, 'change', () => {
    if ((mode === 'orbit' || mode === 'top') && world) {
      const height = world.sampleHeight(controls.target.x, controls.target.z)
      if (height !== null) {
        target.set(controls.target.x, height, controls.target.z)
      } else {
        setStatus('هدف الكاميرا خارج سطح الاختبار؛ تُستخدم آخر نقطة صالحة.', true)
      }
    }
    mode = cameraSelect.value
    resetCamera()
  })
  listen(element('reset-camera'), 'click', () => {
    if (world) {
      try {
        target.copy(startingPoint(world))
      } catch (error) {
        console.error('Environment Lab camera reset failed:', error)
        setStatus('تعذر إعادة الكاميرا: نقطة بداية السطح غير متاحة.', true)
        return
      }
    }
    resetCamera()
  })
  for (const control of [showTerrain, showWire, showVegetation, showWater, showRoad, showRocks, showSoilSection, showElevation, roughness, soilBlend, soilBlendMask, wet]) {
    listen(control, 'input', applySettings)
  }
  listen(element('reset-settings'), 'click', () => {
    clearRegion()
    showTerrain.checked = true
    showWire.checked = false
    showVegetation.checked = true
    showWater.checked = true
    showRoad.checked = true
    showRocks.checked = true
    showSoilSection.checked = false
    showElevation.checked = false
    roughness.value = '0.85'
    soilBlend.value = '1'
    soilBlendMask.checked = false
    wet.checked = false
    applySettings()
  })

  listen(window, 'keydown', (event) => {
    if (event.target instanceof HTMLElement && event.target.matches('input, select, button, textarea')) return
    const key = event.key.toLowerCase()
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright'].includes(key)) {
      if (mode === 'first' || mode === 'third') event.preventDefault()
      pressed.add(key)
    }
  })
  listen(window, 'keyup', (event) => { pressed.delete(event.key.toLowerCase()) })
  listen(window, 'blur', () => { pressed.clear(); drag = null })

  listen(renderer.domElement, 'pointerdown', (event) => {
    if ((mode !== 'first' && mode !== 'third') || (event.pointerType === 'mouse' && event.button !== 0)) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY }
    try {
      renderer.domElement.setPointerCapture(event.pointerId)
    } catch (error) {
      drag = null
      console.error('Environment Lab pointer capture failed:', error)
      setStatus('تعذر التقاط السحب بالفأرة. حاولي السحب مرة أخرى.', true)
    }
  })
  listen(renderer.domElement, 'pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return
    yaw -= (event.clientX - drag.x) * 0.004
    pitch = THREE.MathUtils.clamp(pitch - (event.clientY - drag.y) * 0.004, -1.2, 0.9)
    drag.x = event.clientX
    drag.y = event.clientY
  })
  const endDrag = (event) => {
    if (drag && drag.id === event.pointerId) drag = null
  }
  listen(renderer.domElement, 'pointerup', endDrag)
  listen(renderer.domElement, 'pointercancel', endDrag)
  listen(renderer.domElement, 'webglcontextlost', (event) => {
    event.preventDefault()
    setStatus('فُقد سياق الرسوميات. أعيدي تحميل الصفحة للمحاولة مجددًا.', true)
  })
  listen(window, 'resize', resize)
  listen(window, 'beforeunload', () => {
    disposed = true
    clearRegion()
    if (loadController) loadController.abort()
    renderer.setAnimationLoop(null)
    controls.dispose()
    if (world) {
      scene.remove(world.group)
      world.dispose()
    }
    renderer.dispose()
    for (const remove of cleanupListeners) remove()
  }, { once: true })

  resize()
  resetCamera()
  renderer.setAnimationLoop(render)
  selectCategory()
}

startViewer()
