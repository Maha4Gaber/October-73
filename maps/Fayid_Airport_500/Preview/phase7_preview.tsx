import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Suspense, useEffect, useRef, useState } from 'react'
import { AnimationMixer, Box3, Mesh, Vector3 } from 'three'
import type { Object3D } from 'three'
import { InspectionControls } from './InspectionControls'
import type { Destination, Directions, Mode } from './InspectionControls'
import './inspection.css'

const query = new URLSearchParams(window.location.search)
const BASELINE_MAP_GLB_URL = '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.glb'
const PHASE3_V4_GLB_URL = '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb'
const GLB_URL = query.has('maps-current')
  ? query.has('maps-phase2-baseline') ? BASELINE_MAP_GLB_URL : PHASE3_V4_GLB_URL
  : query.has('maps-phase2-work-v4')
  ? '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.glb'
  : query.has('maps-phase2-work')
  ? '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase2_Terrain_Working_v3.glb'
  : query.has('surface-bake2-work')
    ? '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_SurfaceBake2_Working.glb'
  : query.has('surface-bake-work')
  ? '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_SurfaceBake_Working.glb'
  : query.has('with-fuel-work')
    ? '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_WithFuel_Working.glb'
    : query.has('original-buildings-work')
      ? '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_OriginalBuildings_Aligned.glb'
      : '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_Corrected.glb?v=20261221'

function StatsOverlay({ readyAt }: { readyAt: number | null }) {
  const { gl, scene, camera } = useThree()
  const [stats, setStats] = useState({ meshes: 0, triangles: 0, drawCalls: 0, distance: 0 })
  useFrame(() => {
    let meshes = 0
    let triangles = 0
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      meshes += 1
      triangles += object.geometry.index
        ? object.geometry.index.count / 3
        : object.geometry.attributes.position.count / 3
    })
    setStats({
      meshes,
      triangles: Math.round(triangles),
      drawCalls: gl.info.render.calls,
      distance: Math.round(camera.position.length()),
    })
  })
  return (
    <Html position={[0, 0, 0]} fullscreen>
      <aside style={{ position: 'absolute', left: 12, top: 12, zIndex: 2, background: '#171611d9', color: '#f4ecd9', padding: 10, font: '13px monospace' }}>
      <div>Phase 7 isolated preview</div>
      <div>Initial GLB load: {readyAt === null ? 'loading...' : `${readyAt} ms`}</div>
      <div>Meshes: {stats.meshes}</div>
      <div>Triangles: {stats.triangles}</div>
      <div>Draw calls: {stats.drawCalls}</div>
      <div>Camera distance: {stats.distance} m</div>
      <div>Scale: 1 unit = 1 meter</div>
      </aside>
    </Html>
  )
}

function EnvironmentModel({ onReady, onModel }: { onReady: (ms: number) => void; onModel: (model: Object3D) => void }) {
  const gltf = useGLTF(GLB_URL)
  const [mixer] = useState(() => new AnimationMixer(gltf.scene))
  useEffect(() => {
    const startedAt = performance.now()
    gltf.animations.forEach((clip) => mixer.clipAction(clip).play())
    let meshCount = 0
    let triangleCount = 0
    gltf.scene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      meshCount += 1
      triangleCount += object.geometry.index
        ? object.geometry.index.count / 3
        : object.geometry.attributes.position.count / 3
    })
    ;(window as unknown as { __phase7Diagnostics: unknown }).__phase7Diagnostics = {
      animationCount: gltf.animations.length,
      animationNames: gltf.animations.map((clip) => clip.name),
      meshCount,
      triangleCount: Math.round(triangleCount),
    }
    const box = new Box3().setFromObject(gltf.scene)
    const size = box.getSize(new Vector3())
    if (!Number.isFinite(size.x)) throw new Error('Invalid GLB bounds')
    onReady(Math.round(performance.now() - startedAt))
    onModel(gltf.scene)
    return () => { mixer.stopAllAction() }
  }, [gltf, mixer, onReady, onModel])
  useFrame((_, delta) => mixer.update(delta))
  return <primitive object={gltf.scene} />
}

const destinations: Destination[] = [
  { name: 'الخريطة كاملة', x: 0, z: 0, zoom: 550 },
  { name: 'المدرج', x: 0, z: -200, zoom: 180 },
  { name: 'المئزر', x: -55, z: -125, zoom: 160 },
  { name: 'الإدارة', x: 0, z: 90, zoom: 90 },
  { name: 'الحظيرة', x: 55, z: -102, zoom: 120 },
  { name: 'المدخل', x: -100, z: 220, zoom: 100 },
]

function Scene() {
  const profile = new URLSearchParams(window.location.search).get('profile') ?? 'high'
  const shadows = profile !== 'low'
  const dpr: number | [number, number] = profile === 'low' ? 0.75 : profile === 'medium' ? 1 : [1, 1.5]
  const [readyAt, setReadyAt] = useState<number | null>(null)
  const [model, setModel] = useState<Object3D | null>(null)
  const [mode, setMode] = useState<Mode>('top')
  const [navigation, setNavigation] = useState({ destination: destinations[0], serial: 0 })
  const [speed, setSpeed] = useState(6)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState('')
  const [expanded, setExpanded] = useState(true)
  const directions = useRef<Directions>({ forward: false, backward: false, left: false, right: false })
  const inspection = query.has('maps-current')
  const focus = (destination: Destination) => {
    directions.current = { forward: false, backward: false, left: false, right: false }
    setNavigation((previous) => ({ destination, serial: previous.serial + 1 }))
  }
  const switchMode = (next: Mode) => {
    if (next === mode) return
    directions.current = { forward: false, backward: false, left: false, right: false }
    setMode(next)
    focus(next === 'player' && navigation.destination.name === destinations[0].name ? destinations[3] : navigation.destination)
  }
  const moveButton = (key: keyof Directions, label: string) => (
    <button type="button" aria-label={label}
      onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); directions.current[key] = true }}
      onPointerUp={() => { directions.current[key] = false }}
      onPointerCancel={() => { directions.current[key] = false }}
      onLostPointerCapture={() => { directions.current[key] = false }}>{label}</button>
  )
  return (
    <>
      {inspection && <section className="inspection-toolbar" lang="ar" dir="rtl" aria-label="أدوات فحص الخريطة">
        <button type="button" className="inspection-toggle" onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
          {expanded ? 'إخفاء الأدوات' : 'إظهار أدوات الفحص'}
        </button>
        {expanded && <>
          <strong>{query.has('maps-phase2-baseline') ? 'فحص الخريطة — Phase 2' : 'فحص الخريطة — Phase 3 v4 غير معتمدة'}</strong>
          <div className="inspection-row" dir="ltr">
            <button type="button" aria-pressed={mode === 'top'} onClick={() => switchMode('top')}>TOP VIEW</button>
            <button type="button" aria-pressed={mode === 'player'} onClick={() => switchMode('player')}>PLAYER VIEW</button>
          </div>
          <p>{mode === 'top' ? 'اسحبي للتحريك، واستخدمي العجلة أو إصبعين للتقريب.' : 'اضغطي داخل المشهد للنظر بالفأرة، أو اسحبي إذا تعذر التقاطها. استخدمي W A S D للحركة، وEsc للتحرير، وR للإعادة. على الهاتف اسحبي واستخدمي الأسهم.'}</p>
          <div className="inspection-row">
            <button type="button" onClick={() => focus(navigation.destination)}>إعادة المنظر</button>
            {mode === 'player' && <button type="button" onClick={() => document.exitPointerLock()} disabled={!locked}>تحرير الفأرة</button>}
          </div>
          <label>الموقع
            <select value={navigation.destination.name} onChange={(event) => {
              const destination = destinations.find((item) => item.name === event.target.value)
              if (destination) focus(destination)
            }}>
              {destinations.map((destination) => <option key={destination.name}>{destination.name}</option>)}
            </select>
          </label>
          {mode === 'player' && <label>السرعة: {speed} م/ث
            <input type="range" min="2" max="15" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
          </label>}
          {error && <p role="alert">{error}</p>}
          <small>{readyAt === null ? 'جارٍ تحميل الخريطة…' : `الموقع: ${navigation.destination.name} • الجودة: ${profile}`}</small>
        </>}
      </section>}
      {inspection && mode === 'player' && <div className="inspection-touch" aria-label="أزرار الحركة">
        {moveButton('forward', '↑')}<div>{moveButton('left', '←')}{moveButton('backward', '↓')}{moveButton('right', '→')}</div>
      </div>}
      <Canvas
        shadows={shadows}
        dpr={dpr}
        camera={{ position: [420, 420, 520], fov: 42, near: 5, far: 1400 }}
        gl={{ antialias: profile !== 'low' }}
      >
        <color attach="background" args={['#b6aa8b']} />
        <hemisphereLight args={inspection ? ['#e2e8ef', '#a9aaa2', 2.2] : ['#b9c8dc', '#6d5d43', 0.5]} />
        <directionalLight position={[180, 420, -180]} intensity={inspection ? 3.2 : 2.5} castShadow={shadows} />
        <Suspense fallback={null}>
          <EnvironmentModel onReady={setReadyAt} onModel={setModel} />
        </Suspense>
        {inspection
          ? <InspectionControls mode={mode} model={model} navigation={navigation} speed={speed} directions={directions} onLockChange={setLocked} onError={setError} />
          : <><StatsOverlay readyAt={readyAt} /><OrbitControls makeDefault target={[0, 0, -80]} minDistance={30} maxDistance={900} /></>}
      </Canvas>
    </>
  )
}

function App() {
  return <Scene />
}

const root = document.getElementById('root')
import('react-dom/client').then(({ createRoot }) => {
  if (root) createRoot(root).render(<App />)
})
