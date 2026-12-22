import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, OrbitControls, useGLTF } from '@react-three/drei'
import { Suspense, useEffect, useState } from 'react'
import { AnimationMixer, Box3, Mesh, Vector3 } from 'three'

const query = new URLSearchParams(window.location.search)
const CURRENT_MAP_GLB_URL = '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.glb'
const GLB_URL = query.has('maps-current')
  ? CURRENT_MAP_GLB_URL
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

function EnvironmentModel({ onReady }: { onReady: (ms: number) => void }) {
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
    return () => mixer.stopAllAction()
  }, [gltf, mixer, onReady])
  useFrame((_, delta) => mixer.update(delta))
  return <primitive object={gltf.scene} />
}

function Scene() {
  const profile = new URLSearchParams(window.location.search).get('profile') ?? 'high'
  const shadows = profile !== 'low'
  const dpr = profile === 'low' ? 0.75 : profile === 'medium' ? 1 : [1, 1.5]
  const [readyAt, setReadyAt] = useState<number | null>(null)
  return (
    <>
      <Canvas
        shadows={shadows}
        dpr={dpr as number | [number, number]}
        camera={{ position: [420, 420, 520], fov: 42, near: 5, far: 1400 }}
        gl={{ antialias: profile !== 'low' }}
      >
        <color attach="background" args={['#b6aa8b']} />
        <hemisphereLight args={['#b9c8dc', '#6d5d43', 0.5]} />
        <directionalLight position={[180, 420, -180]} intensity={2.5} castShadow={shadows} />
        <Suspense fallback={null}>
          <EnvironmentModel onReady={(ms) => setReadyAt(ms)} />
        </Suspense>
        <StatsOverlay readyAt={readyAt} />
        <OrbitControls makeDefault target={[0, 0, -80]} minDistance={30} maxDistance={900} />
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
