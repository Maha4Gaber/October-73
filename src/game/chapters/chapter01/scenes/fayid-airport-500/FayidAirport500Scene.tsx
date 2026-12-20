import { useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimationMixer, Mesh, Vector3 } from 'three'
import { FAYID_500_BOUNDS } from '../../../../../world/fayid/Fayid500Plan'
import { buildFayidDustMotes } from '../../../../../world/fayid/FayidAtmosphere'
import { FAYID_RENDERER_SETTINGS } from '../../../../../world/fayid/FayidRenderSettings'
import {
  FayidAirport500Hud,
  FayidAirport500Player,
} from './FayidAirport500Player'
import type { Fayid500CameraMode } from './FayidAirport500Player'
import { CharacterModel } from '../../../../characters/CharacterModel'
import {
  completeFayid500AdminInteraction,
  completeFayid500HangarInteraction,
  createFayid500MissionState,
  startFayid500Mission,
  startFayid500MissionBriefing,
} from './FayidAirport500Mission'
import type { Fayid500MissionState } from './FayidAirport500Mission'

export type Fayid500Quality = 'high' | 'medium' | 'low'

const GLB_URL = `${import.meta.env.BASE_URL}assets/fayid500/Fayid_Airport_500_Phase7_Optimized.glb`

const AERIAL_VIEW = new Vector3(420, 420, 520)
const GROUND_VIEW = new Vector3(260, 38, -320)
const CAMERA_TARGET = new Vector3(0, 0, -80)

function RuntimeDust({ quality }: { quality: Fayid500Quality }) {
  const motes = useMemo(() => buildFayidDustMotes(FAYID_500_BOUNDS, quality === 'high' ? 48 : quality === 'medium' ? 24 : 12), [quality])
  const refs = useRef<Map<number, Mesh>>(new Map())
  useFrame((state) => {
    motes.forEach((mote, index) => {
      const mesh = refs.current.get(index)
      if (!mesh) return
      mesh.position.set(
        mote.x + Math.sin(state.clock.elapsedTime * 0.08 + mote.phase) * 1.2,
        mote.y,
        mote.z + Math.cos(state.clock.elapsedTime * 0.05 + mote.phase) * 0.8,
      )
    })
  })
  return (
    <group name="FAYID-500-RUNTIME-DUST">
      {motes.map((mote, index) => (
        <mesh
          key={index}
          ref={(node) => {
            if (node) refs.current.set(index, node)
          }}
          position={[mote.x, mote.y, mote.z]}
        >
          <sphereGeometry args={[mote.size, 5, 4]} />
          <meshBasicMaterial color="#c9b896" transparent opacity={0.28} depthWrite={false} />
        </mesh>
      ))}
    </group>
  )
}

function LoadedEnvironment({
  quality,
  view,
  playable = false,
  onReady,
}: {
  quality: Fayid500Quality
  view: 'aerial' | 'ground'
  playable?: boolean
  onReady: () => void
}) {
  const { camera } = useThree()
  const gltf = useGLTF(GLB_URL)
  const mixer = useMemo(() => new AnimationMixer(gltf.scene), [gltf.scene])

  useEffect(() => {
    if (playable) {
      onReady()
      const clips = quality === 'low'
        ? []
        : gltf.animations.filter((clip) => clip.name.startsWith('PH6_Wind_'))
      clips.forEach((clip) => mixer.clipAction(clip).play())
      return () => {
        mixer.stopAllAction()
        mixer.uncacheRoot(gltf.scene)
      }
    }
    camera.position.copy(AERIAL_VIEW)
    camera.lookAt(CAMERA_TARGET)
    camera.updateProjectionMatrix()

    const clips = quality === 'low'
      ? []
      : gltf.animations.filter((clip) => clip.name.startsWith('PH6_Wind_'))

    clips.forEach((clip) => mixer.clipAction(clip).play())
    ;(window as unknown as { __phase8Diagnostics: unknown }).__phase8Diagnostics = {
      loadedAnimationCount: gltf.animations.filter((clip) => clip.name.startsWith('PH6_Wind_')).length,
      activeAnimationCount: clips.length,
      quality,
      glbUrl: GLB_URL,
    }
    onReady()

    return () => {
      mixer.stopAllAction()
      mixer.uncacheRoot(gltf.scene)
    }
  }, [camera, gltf.animations, gltf.scene, mixer, onReady, playable, quality])

  useFrame((_state, delta) => {
    mixer.update(delta)
    if (playable) return
    const target = view === 'aerial' ? AERIAL_VIEW : GROUND_VIEW
    const blending = 1 - Math.pow(0.001, delta)
    camera.position.lerp(target, blending * 0.55)
    camera.lookAt(CAMERA_TARGET)
  })

  return (
    <>
      <primitive object={gltf.scene} />
      {quality !== 'low' && <RuntimeDust quality={quality} />}
    </>
  )
}

class Fayid500ErrorBoundary extends Component<
  { children: ReactNode; onError: (message: string) => void },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: Error) {
    this.props.onError(error.message)
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

function MissionOfficer() {
  return (
    <group position={[0, 0, 99]} rotation={[0, Math.PI, 0]}>
      <Suspense fallback={
        <mesh position={[0, 0.9, 0]}>
          <capsuleGeometry args={[0.32, 1.05, 6, 10]} />
          <meshStandardMaterial color="#7c8064" roughness={0.9} />
        </mesh>
      }>
        <CharacterModel actorId="FAYID-500-MISSION-OFFICER" category="officer" action="idle" />
      </Suspense>
    </group>
  )
}

function MissionUi({
  state,
  onStart,
  onRestart,
  onDialogueNext,
}: {
  state: Fayid500MissionState
  onStart: () => void
  onRestart: () => void
  onDialogueNext: () => void
}) {
  const phase = state.phase
  if (phase === 'intro') {
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <p style={{ letterSpacing: 3, margin: 0 }}>FAYID AIRPORT 500</p>
          <h1 style={{ margin: '12px 0 6px' }}>مهمة الاستطلاع الأولية</h1>
          <p>لقاء إداري قصير داخل قاعدة فايِد — سينمائي افتتاحي</p>
        </div>
      </div>
    )
  }
  if (phase === 'briefing') {
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <h1 style={{ marginTop: 0 }}>مهمة: الوصول للمبنى الإداري</h1>
          <p>يلتقي اللاعب بضابط المهمة قبل الانتقال إلى نقطة مراقبة الهنجار.</p>
          <p><strong>الهدف الأساسي:</strong> تواصل مع ضابط المطار عند مبنى الإدارة.</p>
          <p><strong>الهدف الاختياري:</strong> استكشف الطريقين الجانبيين للمبنى دون مغادرة البيئة.</p>
          <button type="button" onClick={onStart} style={missionButtonStyle}>بدء المهمة</button>
        </div>
      </div>
    )
  }
  if (phase === 'dialogue-hangar') {
    return (
      <div style={{ ...missionOverlayStyle, alignItems: 'flex-end', paddingBottom: 100 }}>
        <div style={{ ...missionCardStyle, maxWidth: 520 }}>
          <strong>ضابط نقطة المراقبة</strong>
          <p>تمت مراجعة نقطة الدخول. ارجع إلى شاشة المهمة لتأكيد اكتمال الاستطلاع.</p>
          <button type="button" onClick={onDialogueNext} style={missionButtonStyle}>متابعة</button>
        </div>
      </div>
    )
  }
  if (phase === 'complete') {
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <h1 style={{ marginTop: 0 }}>اكتملت المهمة</h1>
          <p>تم الوصول إلى مبنى الإدارة ونقطة المراقبة الهنجار.</p>
          <button type="button" onClick={onRestart} style={missionButtonStyle}>إعادة المهمة</button>
        </div>
      </div>
    )
  }
  return null
}

const missionOverlayStyle = {
  position: 'absolute',
  inset: 0,
  zIndex: 8,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  background: 'rgba(12, 14, 12, 0.42)',
  padding: 20,
} as const

const missionCardStyle = {
  maxWidth: 620,
  width: '100%',
  boxSizing: 'border-box',
  background: 'rgba(20, 19, 15, 0.94)',
  border: '1px solid rgba(205, 178, 126, 0.7)',
  color: '#f4ecd9',
  padding: 22,
  textAlign: 'center',
  font: '15px Tahoma, Arial, sans-serif',
} as const

const missionButtonStyle = {
  marginTop: 8,
  border: '1px solid #a98f5f',
  background: '#2a281f',
  color: '#f4ecd9',
  padding: '9px 16px',
  cursor: 'pointer',
  font: '14px Tahoma, Arial, sans-serif',
} as const

export function FayidAirport500Scene() {
  const [quality, setQuality] = useState<Fayid500Quality>('high')
  const [view, setView] = useState<'aerial' | 'ground'>('aerial')
  const [cameraMode, setCameraMode] = useState<Fayid500CameraMode>('third-person')
  const [nearby, setNearby] = useState<string | null>(null)
  const [missionComplete, setMissionComplete] = useState(false)
  const [cinematicActive, setCinematicActive] = useState(true)
  const [missionState, setMissionState] = useState(() => createFayid500MissionState())
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const handleReady = useCallback(() => setLoading(false), [])
  const handleError = useCallback((message: string) => {
    setLoading(false)
    setError(message)
  }, [])

  useEffect(() => {
    if (missionState.phase !== 'intro') return
    const timer = window.setTimeout(() => {
      setMissionState((current) => ({
        ...current,
        phase: startFayid500MissionBriefing(),
      }))
      setCinematicActive(true)
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [missionState.phase])

  const beginMission = useCallback(() => {
    setCinematicActive(false)
    setMissionState((current) => ({
      ...current,
      phase: startFayid500Mission(),
      checkpoint: 'reach-admin',
      objectiveIndex: 1,
    }))
  }, [])

  const restartMission = useCallback(() => {
    setMissionComplete(false)
    setCinematicActive(true)
    setMissionState({ ...createFayid500MissionState() })
  }, [])

  return (
    <main
      dir="rtl"
      lang="ar"
      style={{ height: '100dvh', width: '100vw', position: 'relative', background: '#b8ad91' }}
    >
      <aside
        style={{
          position: 'absolute',
          right: 12,
          top: 12,
          zIndex: 3,
          maxWidth: 280,
          padding: 10,
          background: '#171611d9',
          color: '#f4ecd9',
          font: '13px Tahoma, Arial, sans-serif',
        }}
      >
        <strong>مطـار فايِد 500</strong>
        <div style={{ marginTop: 8 }}>
          الجودة:{' '}
          {(['high', 'medium', 'low'] as Fayid500Quality[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setQuality(item)}
              style={{ marginInlineEnd: 4 }}
            >
              {item}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 8 }}>
          العرض:{' '}
          <button type="button" onClick={() => setView('aerial')}>جوي</button>{' '}
          <button type="button" onClick={() => setView('ground')}>أرضي</button>
        </div>
        {loading && <div role="status">جارٍ تحميل البيئة…</div>}
        {error && <div role="alert">تعذر تحميل GLB: {error}</div>}
      </aside>
      <MissionUi
        state={missionState}
        onStart={beginMission}
        onRestart={restartMission}
        onDialogueNext={() => {
          setMissionState((current) => completeFayid500HangarInteraction(current))
          setMissionComplete(true)
        }}
      />
      <FayidAirport500Hud
        nearby={nearby}
        missionComplete={missionComplete}
        cinematicActive={cinematicActive}
        cameraMode={cameraMode}
        objective={
          missionState.phase === 'reach-admin'
            ? 'الهدف 1: توجّه إلى مبنى الإدارة'
            : missionState.phase === 'interact-admin'
              ? 'الهدف 1: اضغط E للتحدث مع ضابط الإدارة'
              : missionState.phase === 'reach-hangar'
                ? 'الهدف 2: توجّه إلى نقطة المراقبة عند الهنجار'
                : missionState.phase === 'interact-hangar'
                  ? 'الهدف 2: اضغط E للتحدث عند الهنجار'
                  : missionState.phase === 'dialogue-hangar'
                    ? 'الهدف 2: أكمل الحوار'
                    : undefined
        }
      />
      <Fayid500ErrorBoundary onError={handleError}>
        <Canvas
          shadows={quality !== 'low'}
          dpr={quality === 'low' ? 0.75 : quality === 'medium' ? [1, 1] : [1, 1.5]}
          gl={FAYID_RENDERER_SETTINGS}
          camera={{ position: [420, 420, 520], fov: 42, near: 0.5, far: 1400 }}
        >
          <color attach="background" args={['#b7b09a']} />
          <hemisphereLight args={['#bdc9d8', '#746246', 0.55]} />
          <directionalLight
            position={[180, 420, -180]}
            intensity={2.5}
            color="#ffd8ae"
            castShadow={quality !== 'low'}
          />
          <Suspense fallback={null}>
            <LoadedEnvironment quality={quality} view={view} playable onReady={handleReady} />
            <FayidAirport500Player
              quality={quality}
              cameraMode={cameraMode}
              onCameraModeChange={setCameraMode}
              onInteraction={(id) => {
                setNearby(id)
                setMissionState((current) => {
                  if (current.phase === 'interact-admin' && id === 'مبنى ADMIN-01') {
                    return completeFayid500AdminInteraction(current)
                  }
                  if (current.phase === 'interact-hangar' && id === 'مبنى HANGAR-01') {
                    return { ...current, phase: 'dialogue-hangar' }
                  }
                  return current
                })
              }}
              onMissionComplete={() => {
                setMissionState((current) => current.phase === 'reach-admin'
                  ? { ...current, phase: 'interact-admin', checkpoint: 'interact-admin', objectiveIndex: 1 }
                  : current)
                setMissionComplete(false)
              }}
              onPositionChange={(x, z) => {
                setMissionState((current) => {
                  if (current.phase === 'reach-hangar' &&
                    Math.hypot(x - 55, z - (-125)) < 18) {
                    return { ...current, phase: 'interact-hangar', checkpoint: 'interact-hangar', objectiveIndex: 3 }
                  }
                  return current
                })
              }}
              cinematicActive={cinematicActive}
              onCinematicChange={setCinematicActive}
              cinematicCamera={missionState.phase === 'intro'
                ? { position: [420, 420, 520], target: [0, 0, -80] }
                : missionState.phase === 'dialogue-hangar'
                  ? { position: [70, 8, -105], target: [55, 4, -125] }
                  : null}
            />
            <MissionOfficer />
          </Suspense>
        </Canvas>
      </Fayid500ErrorBoundary>
    </main>
  )
}
