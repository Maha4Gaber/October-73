import { FAMILIES, TEST_SCENES } from '../app.jsx'
import { CAMERA_MODES } from '../engine/cameras.jsx'
import { WEATHER_PRESETS } from '../engine/sky.jsx'
import { QUALITY } from '../engine/masterWorld.jsx'
import { instanceGroup } from '../engine/instances.jsx'
import { button, checkbox, clear, h, numberField, section, select, slider, table } from './dom.jsx'

const LAYER_LABELS = [
  ['terrain', 'التضاريس — Terrain'], ['geology', 'الجيولوجيا — Geology'], ['soil', 'التربة — Soil'],
  ['details', 'تفاصيل السطح — Surface Details'], ['rocks', 'الصخور — Rocks'], ['grass', 'العشب — Grass'],
  ['vegetation', 'النباتات — Vegetation'], ['trees', 'الأشجار — Trees'], ['water', 'الماء — Water'],
  ['underwater', 'تحت الماء — Underwater'], ['roads', 'الطرق — Roads'], ['buildings', 'المباني — Buildings'],
  ['kits', 'الحزم المبنية — Built Kits'], ['atmosphere', 'الأجواء — Atmosphere'],
]

const DEBUG_MODES = [
  ['none', 'عرض الخامات العادي'], ['lod', 'مستويات LOD'], ['elevation', 'الارتفاع — Elevation'],
  ['slope', 'الميل — Slope'], ['layers', 'خريطة أنواع التربة والطبقات'], ['moisture', 'الرطوبة'],
  ['vegetation', 'كثافة النبات — Vegetation Density'], ['geology', 'الطبقات الجيولوجية'],
  ['collision', 'التصادم وقابلية السير — Collision'],
]

const EVIDENCE = { VERIFIED: 'موثق', INTERPRETED: 'تفسير غير موثق جغرافيًا', UNVERIFIED: 'غير موثق' }
const KM = (meters) => `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} كم`

/** Build the Environment Lab side panel and bind every control to the app. */
export function buildPanel(app, root, hud) {
  const state = { world: null, layerControls: {}, inspector: { a: null, b: null }, asset: null }
  const submenus = h('div', { class: 'submenus' })

  // ---- main menu: environment only ----------------------------------------
  const families = FAMILIES.map((family) => {
    const count = app.datasetsOf(family.id).length
    return { value: family.id, label: count ? family.label : `${family.label} — لم تُبنَ بعد`, disabled: !count }
  })
  const firstFamily = families.find((family) => !family.disabled)
  const environment = select('البيئة الرئيسية', families, firstFamily ? firstFamily.value : '', (value) => {
    populateVariants(value)
    void loadDataset(variants.value)
  })
  root.append(environment.element)
  const info = h('p', { class: 'hint', id: 'environment-info' })
  root.append(info, submenus)

  const loadDataset = async (id) => {
    if (!id) return
    environment.control.disabled = true
    try {
      await app.loadDataset(id)
    } finally {
      environment.control.disabled = false
    }
  }

  // ---- submenu: variants ---------------------------------------------------
  const variantsSection = section('التشكيلات — Variants', { open: true })
  const variants = select('البيئة الرئيسية أو أحد تشكيلاتها', [], '', (value) => { void loadDataset(value) })
  variantsSection.body.append(variants.element)
  const populateVariants = (family) => {
    const items = app.datasetsOf(family).map((entry) => ({
      value: entry.id,
      label: `${entry.kind === 'master' ? 'Master' : 'Variant'} · ${entry.title.ar} (${KM(entry.extentMeters)}) · ${entry.id}`,
    }))
    variants.setOptions(items, items[0] ? items[0].value : '')
  }
  submenus.append(variantsSection.element)

  // ---- submenu: terrain materials -----------------------------------------
  const materialsSection = section('خامات التضاريس — Terrain Materials')
  const materialList = h('div', { class: 'list' })
  materialsSection.body.append(h('p', { class: 'hint',
    text: 'كل الخامات مصنوعة بعقد Shader Nodes في Blender ثم مخبوزة. اختاري طبقة لعرضها منفردة أو لفحصها.' }), materialList)
  submenus.append(materialsSection.element)

  // ---- submenu: soil types -------------------------------------------------
  const soilSection = section('أنواع التربة — Soil Types')
  const soilTable = h('div')
  const soilProbe = h('p', { class: 'hint' })
  soilSection.body.append(soilTable, soilProbe)
  submenus.append(soilSection.element)

  // ---- submenus: rocks, vegetation ----------------------------------------
  const rocksSection = section('الصخور — Rocks')
  const rocksBody = h('div')
  rocksSection.body.append(rocksBody)
  submenus.append(rocksSection.element)
  const vegetationSection = section('النباتات — Vegetation')
  const vegetationBody = h('div')
  vegetationSection.body.append(vegetationBody)
  submenus.append(vegetationSection.element)

  // ---- submenu: surface details -------------------------------------------
  const detailsSection = section('تفاصيل السطح — Surface Details')
  const detailsInfo = h('p', { class: 'hint' })
  const microDensity = slider('كثافة التفاصيل الدقيقة', { min: 0, max: 2, step: 0.05, value: 1 }, (value) => {
    if (state.world && state.world.micro) state.world.micro.setDensity(value)
  })
  const blendStrength = slider('حدة مزج الخامات بالارتفاع', { min: 0, max: 1.5, step: 0.05, value: 0.7 }, (value) => {
    if (state.world) state.world.surface.setBlend(value)
  })
  const normalStrength = slider('قوة التفاصيل السطحية (Normal)', { min: 0, max: 2, step: 0.05, value: 1 }, (value) => {
    if (state.world) state.world.surface.setNormalScale(value)
  })
  const strataStrength = slider('ظهور الطبقات الصخرية', { min: 0, max: 1, step: 0.05, value: 0.55 }, (value) => {
    if (state.world) state.world.surface.setStrata(value)
  })
  detailsSection.body.append(detailsInfo, microDensity.element, blendStrength.element, normalStrength.element,
    strataStrength.element)
  submenus.append(detailsSection.element)

  // ---- submenu: roads --------------------------------------------------------
  const roadsSection = section('الطرق — Roads')
  const roadSelect = select('الطريق', [], '', () => showRoadInfo())
  const roadInfo = h('p', { class: 'hint' })
  const roadReport = h('div')
  const showRoadInfo = () => {
    const world = state.world
    const road = world ? world.roadsData.roads[Number(roadSelect.value)] : null
    roadInfo.textContent = road
      ? `${road.class} · سطح ${road.surface} · عرض ${road.width} م + كتف ${road.shoulder} م · طول ${KM(road.lengthMeters)} · `
        + `أقصى ميل ${(road.maxGrade * 100).toFixed(1)}٪ · احتكاك ${road.friction}`
      : 'لا توجد طرق.'
    clear(roadReport)
  }
  roadsSection.body.append(roadSelect.element, roadInfo,
    button('الانتقال إلى الطريق', async () => {
      const road = state.world.roadsData.roads[Number(roadSelect.value)]
      if (!road) return
      const point = road.points[Math.floor(road.points.length / 2)]
      app.rig.stopDrive()
      await app.goto(point[0], point[2], { mode: 'orbit', distance: 160, pitch: -0.45 })
    }),
    button('جولة قيادة على الطريق', async () => {
      const index = Number(roadSelect.value)
      const road = state.world.roadsData.roads[index]
      if (!road) return
      await app.goto(road.points[2][0], road.points[2][2])
      app.rig.startDrive(index, road.class === 'track' ? 9 : 16)
      camera.value = 'third'
    }),
    button('إيقاف الجولة', () => app.rig.stopDrive(), { secondary: true }),
    button('اختبار مركبة على كامل الطريق', async () => {
      const world = state.world
      const index = Number(roadSelect.value)
      const road = world.roadsData.roads[index]
      if (!road) return
      clear(roadReport).append(h('p', { class: 'hint', text: 'جارٍ تحميل بلاطات الطريق واختبار التلامس…' }))
      const before = world.store.maxTiles
      world.store.maxTiles = Math.max(before, 300)
      try {
        const size = world.manifest.tileCells * world.manifest.spacingMeters
        const wanted = new Set()
        for (const point of road.points) {
          wanted.add(`${Math.floor((point[0] + world.store.half) / size)},${Math.floor((point[2] + world.store.half) / size)}`)
        }
        await Promise.all([...wanted].map((key) => {
          const [tx, tz] = key.split(',').map(Number)
          return world.store.request(0, Math.max(0, tx), Math.max(0, tz), -2)
        }))
        const report = world.collision.driveRoad(index)
        clear(roadReport).append(table(['القياس', 'النتيجة'], [
          ['الحالة', report.ok ? 'ناجح — لا اختراق للتضاريس فوق سطح الطريق' : 'فشل'],
          ['العينات', report.samples], ['أقصى ميل طولي', `${(report.maxGrade * 100).toFixed(1)}٪`],
          ['أقصى ميل جسم المركبة', `${report.maxPitchDeg.toFixed(1)}°`],
          ['أقصى ميل جانبي', `${report.maxRollDeg.toFixed(1)}°`],
          ['أعلى تضاريس فوق السطح', `${report.maxTerrainAboveDeck.toFixed(3)} م`],
          ['أدنى احتكاك', report.minFriction], ['عجلات خارج الطريق', report.offRoadWheels],
        ]))
      } catch (error) {
        clear(roadReport).append(h('p', { class: 'hint error', text: `تعذر الاختبار: ${error.message}` }))
      } finally {
        world.store.maxTiles = before
      }
    }, { secondary: true }), roadReport)
  submenus.append(roadsSection.element)

  // ---- submenu: weather and atmosphere ------------------------------------
  const weatherSection = section('الطقس والأجواء — Weather & Atmosphere')
  const weather = select('حالة الطقس', Object.entries(WEATHER_PRESETS).map(([value, preset]) =>
    ({ value, label: preset.label })), 'clear', (value) => {
    app.atmosphere.setPreset(value)
    windSpeed.value = app.atmosphere.wind.speed
  })
  const timeOfDay = slider('وقت اليوم', { min: 5, max: 19, step: 0.25, value: 13.5,
    format: (v) => `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, '0')}` },
  (value) => app.atmosphere.setTimeOfDay(value))
  const windSpeed = slider('سرعة الرياح (م/ث)', { min: 0, max: 25, step: 0.5, value: 4, format: (v) => v.toFixed(1) },
    (value) => app.atmosphere.setWind(value, undefined))
  const windDirection = slider('اتجاه الرياح (°)', { min: 0, max: 360, step: 5, value: 300, format: (v) => v.toFixed(0) },
    (value) => app.atmosphere.setWind(undefined, value))
  const fogScale = slider('كثافة الضباب والغبار الجوي', { min: 0, max: 4, step: 0.1, value: 1 },
    (value) => { app.atmosphere.fogScale = value })
  const dustScale = slider('كمية الغبار المتطاير', { min: 0, max: 3, step: 0.1, value: 1 },
    (value) => { app.atmosphere.dustScale = value })
  const turbidity = slider('عكارة الماء', { min: 0, max: 1, step: 0.05, value: 0.35 },
    (value) => { if (state.world) state.world.water.setTurbidity(value) })
  weatherSection.body.append(weather.element, timeOfDay.element, windSpeed.element, windDirection.element,
    fogScale.element, dustScale.element, turbidity.element)
  submenus.append(weatherSection.element)

  // ---- submenu: test scenes --------------------------------------------------
  const scenesSection = section('مشاهد الاختبار — Test Scenes')
  const scene = select('المشهد', TEST_SCENES.map((item) => ({ value: item.id, label: item.label })), 'full',
    async (value) => {
      const ok = await app.setScene(value, { layerControls: state.layerControls })
      if (!ok) scene.value = app.sceneId
      debugMode.value = app.debug.mode
      camera.value = app.rig.mode
      cameraHelp.textContent = CAMERA_MODES[app.rig.mode]
      if (value === 'assets' && assetSelect.value) void showAsset()
    })
  scenesSection.body.append(scene.element,
    h('p', { class: 'hint' }, 'عينات LOD والعزل والخامات التشخيصية السابقة محفوظة في ',
      h('a', { href: './legacy.html', text: 'صفحة العينات التشخيصية' }), '.'))
  submenus.append(scenesSection.element)

  // ---- cameras ---------------------------------------------------------------
  const cameraSection = section('الكاميرات والتنقل', { open: true })
  const cameraHelp = h('p', { class: 'hint', text: CAMERA_MODES.orbit })
  const camera = select('طريقة العرض', [
    { value: 'orbit', label: 'كاميرا حرة — Free Orbit' }, { value: 'first', label: 'منظور أول — First Person' },
    { value: 'third', label: 'منظور ثالث — Third Person' }, { value: 'top', label: 'من أعلى — Top Down' },
  ], 'orbit', (value) => {
    app.rig.stopDrive()
    app.rig.setMode(value)
    cameraHelp.textContent = CAMERA_MODES[value]
  })
  const bookmark = select('الانتقال إلى منطقة', [], '', async (value) => {
    const zone = state.world.features.zones.find((item) => item.id === value)
    if (zone) await app.goto(zone.x, zone.z, { distance: Math.min(1400, zone.radius * 0.9) })
  })
  cameraSection.body.append(camera.element, cameraHelp, bookmark.element,
    button('العودة إلى نقطة البداية', async () => {
      const spawn = state.world.features.features.spawn
      app.rig.stopDrive()
      await app.goto(spawn.x, spawn.z, { distance: 500, pitch: -0.42 })
    }, { secondary: true }))
  root.append(cameraSection.element)

  // ---- layers ----------------------------------------------------------------
  const layerSection = section('الطبقات — Layers')
  for (const [name, label] of LAYER_LABELS) {
    const control = checkbox(label, true, (checked) => {
      if (name === 'atmosphere') app.atmosphere.setVisible(checked)
      if (state.world) state.world.setLayer(name, checked)
    })
    state.layerControls[name] = control
    layerSection.body.append(control.element)
  }
  root.append(layerSection.element)

  // ---- material inspector ----------------------------------------------------
  const inspector = section('فاحص الخامات — Material Inspector')
  const materialOptions = () => app.materials.list().filter((entry) => entry.category !== 'vegetation')
    .map((entry) => ({ value: entry.id, label: `${entry.id} · ${entry.category} · ${entry.tileMeters} م` }))
  // Long option lists are filled only while their section is open, to keep the page light.
  const lazy = (details, control, options) => {
    const fill = () => {
      const current = control.value
      const items = options()
      control.setOptions(details.open ? items : items.filter((item) => item.value === current), current)
    }
    details.addEventListener('toggle', fill)
    return fill
  }
  const materialA = select('الخامة A', [{ value: 'sand_fine', label: 'sand_fine' }], 'sand_fine', () => { void refreshSample() })
  const materialB = select('الخامة B للمقارنة والمزج', [{ value: 'rock_bedrock', label: 'rock_bedrock' }], 'rock_bedrock',
    () => { void refreshSample() })
  const fillA = lazy(inspector.element, materialA, materialOptions)
  const fillB = lazy(inspector.element, materialB, materialOptions)
  const setMaterial = (control, fill, id) => {
    control.setOptions([{ value: id, label: id }], id)
    fill()
  }
  const inspectorInfo = h('p', { class: 'hint' })
  const refreshSample = async () => {
    const entry = app.materials.entry(materialA.value)
    inspectorInfo.textContent = `${entry.id}: بلاطة ${entry.tileMeters} م، بروز ${entry.reliefMeters} م، دقة `
      + `${entry.resolution} بكسل، ${entry.generator.nodeCount} عقدة Shader في Blender ${entry.generator.blenderVersion}.`
    if (app.stage === 'materials') await app.sample.show(materialA.value, materialB.value)
    const layer = state.world ? state.world.manifest.layers.findIndex((item) => item.material === materialA.value) : -1
    isolate.control.disabled = layer < 0
    if (layer < 0 && isolate.checked) {
      isolate.checked = false
      state.world.surface.setIsolatedLayer(-1)
    } else if (isolate.checked) {
      state.world.surface.setIsolatedLayer(layer)
    }
  }
  const isolate = checkbox('عرض الخامة A منفردة على تضاريس البيئة', false, (checked) => {
    const layer = state.world.manifest.layers.findIndex((item) => item.material === materialA.value)
    state.world.surface.setIsolatedLayer(checked && layer >= 0 ? layer : -1)
  })
  const sampleSet = (values) => {
    app.sample.set(values)
    if (!state.world) return
    const surface = state.world.surface
    const layer = state.world.manifest.layers.findIndex((item) => item.material === materialA.value)
    if (values.wet !== undefined) surface.setMoistureScale(1 + values.wet * 3)
    if (values.tiling !== undefined) surface.setTilingScale(values.tiling)
    if (values.normal !== undefined) surface.setNormalScale(values.normal)
    if (values.blend !== undefined) surface.setHeightBlend(values.blend * 2)
    if (values.roughness !== undefined && layer >= 0) surface.setLayer(layer, { roughness: values.roughness })
  }
  const wet = slider('جاف ← → رطب (Dry/Wet)', { min: 0, max: 1, step: 0.02, value: 0 }, (v) => sampleSet({ wet: v }))
  const rough = slider('الخشونة (Roughness)', { min: 0.2, max: 1.6, step: 0.02, value: 1 }, (v) => sampleSet({ roughness: v }))
  const normal = slider('قوة Normal', { min: 0, max: 2.5, step: 0.05, value: 1 }, (v) => sampleSet({ normal: v }))
  const tiling = slider('التكرار (Tiling)', { min: 0.25, max: 4, step: 0.05, value: 1 }, (v) => sampleSet({ tiling: v }))
  const blend = slider('المزج بين A وB (Blending)', { min: 0, max: 1, step: 0.02, value: 0.5 }, (v) => sampleSet({ blend: v }))
  const displacement = slider('الإزاحة (Displacement)', { min: 0, max: 3, step: 0.05, value: 1 },
    (v) => sampleSet({ displacement: v }))
  inspector.body.append(materialA.element, materialB.element, inspectorInfo, isolate.element,
    button('فتح مشهد عينة الخامة', async () => {
      scene.value = 'materials'
      await app.setScene('materials', { layerControls: state.layerControls })
      await app.sample.show(materialA.value, materialB.value)
      camera.value = 'orbit'
    }),
    h('div', { class: 'row' },
      button('معاينة قريبة', () => { app.rig.distance = 4.5; app.rig.pitch = -0.6 }, { secondary: true }),
      button('معاينة بعيدة', () => { app.rig.distance = 95; app.rig.pitch = -0.35 }, { secondary: true })),
    wet.element, rough.element, normal.element, tiling.element, blend.element, displacement.element)
  root.append(inspector.element)

  // ---- asset inspection ------------------------------------------------------
  const assetSection = section('فحص الأصول — Asset Inspection')
  const assetOptions = app.assets ? app.assets.list().map((entry) =>
    ({ value: entry.id, label: `${entry.id} · ${entry.category}` })) : []
  const assetInfo = h('div')
  const showAsset = async () => {
    if (!app.assets || !assetSelect.value) return
    const result = await app.inspectAsset(assetSelect.value, Number(assetLod.value))
    const entry = result.entry
    clear(assetInfo).append(table(['الخاصية', 'القيمة'], [
      ['الأبعاد (م)', entry.size.join(' × ')], ['LOD المعروض', `${result.lod} — ${result.triangles} مثلث`],
      ['مثلثات LODs', entry.lods.map((lod) => lod.triangles).join(' / ')],
      ['الخامات', result.materials.join('، ')], ['التصادم', entry.collide ?? 'لا يوجد'],
      ['الإصدار', entry.version], ['البصمة', `${entry.sha256.slice(0, 16)}…`],
    ]))
  }
  const assetSelect = select('الأصل', assetOptions.slice(0, 1), assetOptions[0] ? assetOptions[0].value : '', () => { void showAsset() })
  lazy(assetSection.element, assetSelect, () => assetOptions)
  const assetLod = select('مستوى التفاصيل', [0, 1, 2].map((lod) => ({ value: String(lod), label: `LOD${lod}` })), '0',
    () => { void showAsset() })
  assetSection.body.append(app.assets ? h('div', {}, assetSelect.element, assetLod.element,
    button('فتح مشهد فحص الأصل', async () => {
      scene.value = 'assets'
      await app.setScene('assets', { layerControls: state.layerControls })
      await showAsset()
    }), assetInfo) : h('p', { class: 'hint', text: 'كتالوج الأصول غير متاح.' }))
  root.append(assetSection.element)

  // ---- debug panel -----------------------------------------------------------
  const debugSection = section('لوحة الفحص — Debug Panel')
  const debugMode = select('وضع التلوين', DEBUG_MODES.map(([value, label]) => ({ value, label })), 'none',
    (value) => app.setDebug({ mode: value }))
  const perf = h('pre', { class: 'stats' })
  const loading = h('pre', { class: 'stats' })
  debugSection.body.append(debugMode.element,
    checkbox('خطوط الهندسة — Wireframe', false, (v) => app.setDebug({ wireframe: v })).element,
    checkbox('حدود القطع — Chunk Boundaries', false, (v) => app.setDebug({ chunks: v })).element,
    checkbox('حدود العالم ومواقع الحزم — Bounds', false, (v) => {
      app.setDebug({ bounds: v })
      if (app.assetGroup) app.assetGroup.userData.box.visible = v
    }).element,
    checkbox('مجسمات التصادم — Collision', false, (v) => app.setDebug({ colliders: v })).element,
    checkbox('ظلال الشمس (أثقل على المعالج الرسومي)', false, (v) => app.setShadows(v)).element,
    select('جودة العرض', Object.entries(QUALITY).map(([value, q]) => ({ value, label: q.label })), app.qualityId,
      (value) => app.setQuality(value)).element,
    h('p', { class: 'label', text: 'التحميل — Loading' }), loading,
    h('p', { class: 'label', text: 'الأداء — Performance' }), perf)
  root.append(debugSection.element)

  // ---- map extraction --------------------------------------------------------
  const extraction = section('استخراج الخرائط — Map Extraction')
  const fields = { minX: numberField('بداية X', -256), maxX: numberField('نهاية X', 256),
    minZ: numberField('بداية Z', -256), maxZ: numberField('نهاية Z', 256) }
  const regionSize = numberField('حجم المنطقة حول نقطة التركيز (م)', 512)
  const stride = select('دقة الشبكة', [{ value: '1', label: 'كاملة (مسافة البيئة الأصلية)' },
    { value: '2', label: 'نصف الدقة' }, { value: '4', label: 'ربع الدقة' }], '1', () => {})
  const regionName = h('input', { type: 'text', value: 'region-01', id: 'region-name' })
  const withInstances = checkbox('تضمين الصخور والنباتات والمباني', true, () => {})
  const result = h('div')
  const readBounds = () => ({ minX: fields.minX.value, maxX: fields.maxX.value, minZ: fields.minZ.value, maxZ: fields.maxZ.value })
  const links = h('div', { class: 'links' })
  let urls = []
  const revoke = () => { urls.forEach((url) => URL.revokeObjectURL(url)); urls = []; clear(links) }
  const fileInput = h('input', { type: 'file', accept: '.glb', onChange: async (event) => {
    const file = event.target.files[0]
    if (!file) return
    try {
      const world = await app.openRegionFile(await file.arrayBuffer())
      clear(result).append(h('p', { class: 'hint', text: `فُتحت المنطقة ${world.metadata.name}: `
        + `${world.metadata.sizeMeters.join('×')} م من ${world.metadata.source.id}، أصلها في البيئة الرئيسية `
        + `(${world.metadata.originInMaster.x}، ${world.metadata.originInMaster.z}).` }))
      backButton.hidden = false
    } catch (error) {
      clear(result).append(h('p', { class: 'hint error', text: error.message }))
    }
    event.target.value = ''
  } })
  const backButton = button('العودة إلى البيئة الرئيسية', () => {
    app.closeRegionPreview()
    backButton.hidden = true
  }, { secondary: true })
  backButton.hidden = true
  extraction.body.append(
    h('p', { class: 'hint', text: 'تُستخرج التضاريس وطبقات الخامات والطرق والصخور والنباتات والمباني ضمن الحدود، '
      + 'مع الحفاظ على المقياس (وحدة = متر) وتسجيل موضع المنطقة داخل البيئة الرئيسية. '
      + 'تُصدّر التفاصيل الدقيقة بكثافتها الكاملة دون تأثير إعدادات العرض؛ للمناطق الكبيرة صغّري الحدود إذا ظهر حد التصدير.' }),
    h('div', { class: 'grid2' }, fields.minX.element, fields.maxX.element, fields.minZ.element, fields.maxZ.element),
    regionSize.element,
    button('ضبط الحدود حول نقطة التركيز', () => {
      const half = Math.max(16, regionSize.value / 2)
      const limit = state.world.manifest.extentMeters / 2
      const focus = app.lastFocus ?? { x: 0, z: 0 }
      const cx = Math.max(-limit + half, Math.min(limit - half, focus.x))
      const cz = Math.max(-limit + half, Math.min(limit - half, focus.z))
      fields.minX.value = Math.round(cx - half); fields.maxX.value = Math.round(cx + half)
      fields.minZ.value = Math.round(cz - half); fields.maxZ.value = Math.round(cz + half)
    }, { secondary: true }),
    stride.element, h('div', { class: 'field' }, h('label', { for: 'region-name', text: 'اسم المنطقة' }), regionName),
    withInstances.element,
    button('إظهار حدود المنطقة على التضاريس', () => {
      try {
        const snapped = app.showRegionOutline(readBounds(), Number(stride.value))
        clear(result).append(h('p', { class: 'hint', text: `الحدود بعد المحاذاة للشبكة: X ${snapped.minX}..${snapped.maxX}، `
          + `Z ${snapped.minZ}..${snapped.maxZ} — ${snapped.nx}×${snapped.nz} نقطة بمسافة ${snapped.step} م.` }))
      } catch (error) {
        clear(result).append(h('p', { class: 'hint error', text: error.message }))
      }
    }, { secondary: true }),
    button('استخراج المنطقة وتصدير GLB والتحقق', async (event) => {
      const trigger = event.currentTarget
      trigger.disabled = true
      revoke()
      clear(result).append(h('p', { class: 'hint', text: 'جارٍ تحميل البلاطات واقتطاع البيانات وخبز الخامات والتصدير وإعادة الاستيراد…' }))
      try {
        const name = regionName.value.trim().replace(/[^a-zA-Z0-9_-]/g, '-') || 'region'
        const output = await app.extract(readBounds(), { stride: Number(stride.value), name,
          includeInstances: withInstances.checked })
        const meta = output.region.metadata
        const glb = URL.createObjectURL(new globalThis.Blob([output.buffer], { type: 'model/gltf-binary' }))
        const json = URL.createObjectURL(new globalThis.Blob([JSON.stringify(output.sidecar)], { type: 'application/json' }))
        urls.push(glb, json)
        links.append(h('a', { href: glb, download: `${name}.glb`, text: `حفظ ${name}.glb (${(output.buffer.byteLength / 1048576).toFixed(1)} MB)` }),
          h('a', { href: json, download: `${name}.region.json`, text: `حفظ ${name}.region.json` }))
        clear(result).append(
          h('p', { class: output.ok ? 'hint ok' : 'hint error', text: output.ok
            ? `نجح الاستخراج وإعادة الاستيراد: ${meta.sizeMeters.join('×')} م، ${meta.grid.join('×')} نقطة، `
              + `${meta.counts.instances} عنصرًا (منها ${meta.counts.microInstances} تفاصيل دقيقة)، ${meta.counts.roads} مقطع طريق.`
            : 'فشل أحد فحوص المنطقة؛ راجعي الجدول.' }),
          table(['الفحص', 'النتيجة'], output.checks.map((check) =>
            [check.name, `${check.ok ? '✓' : '✗'} ${check.detail}`])), links,
          button('معاينة المنطقة المستخرجة', () => {
            app.previewRegion(output.scene, output.region.metadata)
            backButton.hidden = false
          }))
      } catch (error) {
        console.error('Region extraction failed:', error)
        clear(result).append(h('p', { class: 'hint error', text: `تعذر الاستخراج: ${error.message}` }))
      } finally {
        trigger.disabled = false
      }
    }),
    h('div', { class: 'field' }, h('label', { text: 'إعادة فتح منطقة GLB محفوظة' }), fileInput), backButton, result,
    h('p', { class: 'hint', text: 'يحفظ المتصفح الملفات في مجلد التنزيلات؛ انقليها إلى environment/exports/regions. '
      + 'أداة استخراج Blender المؤتمتة غير متاحة بعد.' }))
  root.append(extraction.element)

  // ---- world binding ---------------------------------------------------------
  const onWorld = (world) => {
    state.world = world
    const manifest = world.manifest
    const entry = app.index.find((item) => item.id === manifest.id)
    environment.value = entry.family
    if (![...variants.control.options].some((option) => option.value === manifest.id)) populateVariants(entry.family)
    variants.value = manifest.id
    info.textContent = `${manifest.title.en} — ${KM(manifest.extentMeters)} × ${KM(manifest.extentMeters)}، `
      + `مسافة الشبكة ${manifest.spacingMeters} م، ${manifest.instances.count.toLocaleString('en')} عنصرًا، `
      + `طرق ${KM(manifest.roads.totalLengthMeters)}. الأدلة: ${EVIDENCE[manifest.evidence] ?? manifest.evidence}.`
    for (const [name, control] of Object.entries(state.layerControls)) control.checked = world.layers[name]
    app.atmosphere.setVisible(true)

    clear(materialList)
    manifest.layers.forEach((layer) => {
      const item = app.materials.entry(layer.material)
      const swatch = h('span', { class: 'swatch',
        style: `background: rgb(${item.meanColor.map((c) => Math.round(c * 255)).join(',')})` })
      materialList.append(h('button', { type: 'button', class: 'list-item', onClick: () => {
        setMaterial(materialA, fillA, layer.material)
        isolate.checked = true
        void refreshSample()
        inspector.element.open = true
      } }, swatch, h('span', { text: `${layer.index + 1}. ${layer.material} — ${layer.role}` })))
    })
    setMaterial(materialA, fillA, manifest.layers[0].material)
    setMaterial(materialB, fillB, (manifest.layers[6] ?? manifest.layers[1] ?? manifest.layers[0]).material)
    isolate.checked = false
    void refreshSample()

    clear(soilTable).append(table(['الطبقة', 'نوع التربة', 'الجر', 'الغوص سم', 'التحمل'],
      (world.features.soils ?? []).map((soil) => [soil.layer + 1, soil.id, soil.traction, soil.sinkageCm, soil.bearing])))

    const types = manifest.instances.types
    const listTypes = (groups) => types.filter((type) => groups.includes(instanceGroup(type)))
      .map((type) => [type.asset, manifest.instances.countsByAsset[type.asset] ?? 0, type.collide ?? '—'])
    const micro = (world.features.micro ?? [])
    clear(rocksBody).append(table(['الأصل', 'العدد', 'التصادم'], listTypes(['rocks'])),
      h('p', { class: 'hint', text: `تفاصيل دقيقة تُولّد حول الكاميرا: ${micro.filter((rule) => rule.group === 'details')
        .map((rule) => rule.asset).join('، ') || 'لا يوجد'}.` }))
    clear(vegetationBody).append(table(['الأصل', 'العدد', 'التصادم'], listTypes(['vegetation', 'trees'])),
      h('p', { class: 'hint', text: `عشب ومحاصيل ونباتات صغيرة حول الكاميرا: ${micro.filter((rule) => rule.group !== 'details')
        .map((rule) => rule.asset).join('، ') || 'لا يوجد'}. الأسماء تسميات إنتاجية عامة وليست تحديدًا نباتيًا موثقًا.` }))
    detailsInfo.textContent = `آثار عجلات مسقطة على السطح: ${(world.roadsData.decals ?? []).length} مسارًا. `
      + `قواعد التفاصيل الدقيقة: ${micro.length}.`

    roadSelect.setOptions(world.roadsData.roads.map((road, index) => ({ value: String(index),
      label: `${road.name} (${KM(road.lengthMeters)})` })), '0')
    showRoadInfo()
    bookmark.setOptions([{ value: '', label: '— اختاري منطقة —' }, ...(world.features.zones ?? []).map((zone) =>
      ({ value: zone.id, label: `${zone.id} · ${zone.type}` }))], '')
    scene.setOptions(TEST_SCENES.map((item) => {
      const reason = app.sceneAvailability(item.id)
      return { value: item.id, label: reason ? `${item.label} — غير متاح` : item.label, disabled: Boolean(reason), title: reason }
    }), 'full')
    debugMode.value = app.debug.mode
    camera.value = app.rig.mode
    cameraHelp.textContent = CAMERA_MODES[app.rig.mode]
    windSpeed.value = app.atmosphere.wind.speed
    windDirection.value = app.atmosphere.wind.direction
    const limit = manifest.extentMeters / 2
    for (const field of Object.values(fields)) { field.control.min = -limit; field.control.max = limit }
    clear(result)
    revoke()
    backButton.hidden = true
  }

  // ---- per-second readouts ---------------------------------------------------
  const onFrame = (snapshot) => {
    const world = state.world
    const lines = [`${snapshot.fps} إطار/ث · CPU ${snapshot.cpuMs.toFixed(1)} ms/إطار`,
      `${snapshot.calls} رسم · ${snapshot.triangles.toLocaleString('en')} مثلث`,
      `${snapshot.geometries} هندسة · ${snapshot.textures} خامة GPU`
        + (snapshot.heapMb ? ` · ذاكرة JS ${snapshot.heapMb.toFixed(0)} MB` : '')]
    if (snapshot.world) {
      const w = snapshot.world
      lines.push(`تضاريس: ${w.terrain.nodes} عقدة LOD · ${w.terrain.triangles.toLocaleString('en')} مثلث`)
      if (w.instances) lines.push(`عناصر: ${w.instances.instances} · ${w.instances.triangles.toLocaleString('en')} مثلث · ${w.instances.drawCalls} رسم`)
      if (w.micro) lines.push(`تفاصيل دقيقة: ${w.micro.instances} · ${w.micro.triangles.toLocaleString('en')} مثلث`)
      lines.push(`طرق: ${w.roads.visible}/${w.roads.chunks} مقطعًا · آثار ${w.roads.decals}`)
      loading.textContent = [`بلاطات مقيمة: ${w.tiles.resident} · قيد التحميل: ${w.tiles.pending}`,
        `حُمّلت ${w.tiles.loaded} · أُخليت ${w.tiles.evicted} · فشلت ${w.tiles.failed}`,
        `عقد مؤقتة بدقة أدنى: ${w.terrain.provisional}`].join('\n')
    }
    perf.textContent = lines.join('\n')
    if (!world || app.world !== world) {
      hud.textContent = app.world && app.world.isRegion
        ? `منطقة مستخرجة · ${snapshot.fps} إطار/ث` : `${snapshot.fps} إطار/ث`
      return
    }
    const focus = snapshot.focus
    const surface = world.collision.surface(focus.x, focus.z)
    const slope = world.store.surface(focus.x, focus.z)
    const parts = [`X ${focus.x.toFixed(0)} · Z ${focus.z.toFixed(0)} · ارتفاع ${focus.y.toFixed(1)} م`,
      slope ? `ميل ${(slope.slopeRadians * 180 / Math.PI).toFixed(0)}°` : '',
      surface ? `${surface.kind === 'road' ? 'طريق' : surface.kind === 'bridge' ? 'جسر' : surface.kind === 'water' ? 'ماء' : 'أرض'}: ${surface.surface}` : '',
      surface ? `جر ${surface.friction}` : '',
      snapshot.underwater ? `تحت الماء ${snapshot.underwater.depth.toFixed(1)} م` : '',
      snapshot.blocked === 'slope' ? 'منحدر غير قابل للسير' : snapshot.blocked === 'edge' ? 'حد العالم' : '',
      `${snapshot.fps} إطار/ث`]
    hud.textContent = parts.filter(Boolean).join(' · ')
    if (surface && surface.kind !== 'road') {
      const layer = world.collision.layerAt(focus.x, focus.z)
      soilProbe.textContent = layer && layer.soil
        ? `تحت نقطة التركيز: ${layer.soil.id} (طبقة ${layer.layer + 1}، وزن ${(layer.weight * 100).toFixed(0)}٪)، `
          + `جر ${layer.soil.traction}، غوص ${layer.soil.sinkageCm} سم، غبار ${layer.soil.dust ?? '—'}.`
        : ''
    } else if (surface) {
      soilProbe.textContent = `تحت نقطة التركيز طريق ${surface.road}: سطح ${surface.surface}، احتكاك ${surface.friction}.`
    }
  }

  if (firstFamily) populateVariants(firstFamily.value)
  return { onWorld, onFrame, firstDataset: () => variants.value, state }
}
