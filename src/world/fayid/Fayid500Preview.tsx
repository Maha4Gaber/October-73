import { Html, OrbitControls } from '@react-three/drei'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import { RepeatWrapping, SRGBColorSpace, TextureLoader } from 'three'
import { FayidAlternativeWorld, FayidAlternativeWorldBoundary } from './FayidAlternativePreview'
import { FayidDaylight, FayidDustMotes } from './FayidAtmosphere'
import { FAYID_RENDERER_SETTINGS } from './FayidRenderSettings'
import { FAYID_500_BOUNDS, FAYID_500_WORLD_LAYOUT } from './Fayid500Plan'
import { FAYID_500_DRESSING } from './Fayid500DressingPlan'
import { buildFayidPlanarSurfaceGeometry } from './FayidSurfaceMaterials'
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'

export const FAYID_500_TERRAIN_HEIGHT_AT: FayidSurfaceHeightAt = (x, z) => {
  const edge = Math.max(Math.abs(x), Math.abs(z))
  const linear = Math.max(0, Math.min(1, (edge - 190) / 60))
  const blend = linear * linear * (3 - 2 * linear)
  const waves = Math.sin(x / 37 + z / 53) * 0.5 + Math.sin(z / 21) * 0.25
  return blend * Math.max(0.35, 1.4 + waves * 2.4)
}

function Fayid500Terrain() {
  const source = useLoader(TextureLoader, `${import.meta.env.BASE_URL}assets/textures/scene01/sand_01_diff_2k.jpg`)
  const texture = useMemo(() => {
    const copy = source.clone()
    copy.colorSpace = SRGBColorSpace
    copy.wrapS = RepeatWrapping
    copy.wrapT = RepeatWrapping
    copy.repeat.set(18, 18)
    copy.needsUpdate = true
    return copy
  }, [source])
  const geometry = useMemo(() => buildFayidPlanarSurfaceGeometry(
    500, 500, [0, 0], 'loose-sand', 10, FAYID_500_TERRAIN_HEIGHT_AT,
  ), [])
  useEffect(() => () => {
    texture.dispose()
    geometry.dispose()
  }, [geometry, texture])
  return (
    <mesh geometry={geometry} position={[0, -0.15, 0]} receiveShadow name="FAYID-500-DESERT-TERRAIN">
      <meshStandardMaterial map={texture} roughness={1} />
    </mesh>
  )
}

function Scene({ onError, onReady }: { onError: (message: string) => void; onReady: () => void }) {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    camera.position.set(0, 380, 520)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
  }, [camera])
  return (
    <>
      <FayidDaylight fogNear={180} fogFar={750} shadowBounds={300} />
      <ambientLight intensity={0.85} />
      <Fayid500Terrain />
      <FayidDustMotes bounds={FAYID_500_BOUNDS} count={36} />
      <FayidAlternativeWorld
        layout={FAYID_500_WORLD_LAYOUT}
        dressing={FAYID_500_DRESSING}
        groundHeightAt={FAYID_500_TERRAIN_HEIGHT_AT}
        onError={onError}
        onReady={onReady}
        showLabels
        showWallTextures={false}
        windEnabled
      />
      <Html position={[0, 22, -225]} center distanceFactor={75}>
        <span style={{ background: '#fff9e9dd', padding: '4px 8px', font: 'bold 12px Arial' }}>
          500 m × 500 m · RUNWAY 440 m
        </span>
      </Html>
      <OrbitControls makeDefault target={[0, 0, 0]} minDistance={65} maxDistance={900} maxPolarAngle={Math.PI / 2.05} />
    </>
  )
}

export function Fayid500Preview() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const handleReady = useCallback(() => setLoading(false), [])
  return (
    <main style={{ width: '100%', height: '100dvh', position: 'relative', background: '#c4b393' }}>
      <aside dir="rtl" lang="ar" style={{
        position: 'absolute', top: 10, right: 10, zIndex: 2, maxWidth: 360,
        padding: 12, background: '#fff9ebed', color: '#241f18', font: '14px/1.5 system-ui',
      }}>
        <strong>تحويل فايِد — أساس البيئة 500 × 500 م</strong>
        <p style={{ margin: '5px 0' }}>
          معاينة مستقلة بالمتر؛ المدرج 440 م تصميم تخيلي. حرّك الفأرة للدوران واستخدم العجلة للتقريب.
          لم يُستبدل مشهد اللعب أو مقياسه القديم.
        </p>
        <p style={{ margin: '5px 0 0' }}>
          <a href="?">العودة إلى مشهد اللعب</a> ·
          <a href="#fayid-alternative"> المعاينة القديمة</a>
        </p>
        {error && <p role="alert">تعذر تحميل عنصر: {error}</p>}
      </aside>
      {loading && <p dir="rtl" style={{ position: 'absolute', top: '45%', left: '40%', zIndex: 2, background: '#fff9e9', padding: 10 }}>جارٍ تحميل البيئة…</p>}
      <Canvas
        shadows
        gl={FAYID_RENDERER_SETTINGS}
        dpr={[1, 1.5]}
        camera={{ position: [0, 380, 520], fov: 42, near: 0.5, far: 1400 }}
        style={{ display: 'block', touchAction: 'none' }}
      >
        <Suspense fallback={null}>
          <FayidAlternativeWorldBoundary onError={setError}>
            <Scene onError={setError} onReady={handleReady} />
          </FayidAlternativeWorldBoundary>
        </Suspense>
      </Canvas>
    </main>
  )
}

