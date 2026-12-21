import { useGLTF } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Component, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { AnimationMixer, InstancedMesh, Object3D, Vector3 } from 'three'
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
  advanceFayid500Mission,
  createFayid500MissionState,
  FAYID_500_MISSION_REGISTRY,
  getFayid500MissionObjective,
  restartFayid500Mission,
  restoreFayid500MissionCheckpoint,
  selectFayid500Mission,
  showFayid500MissionSelection,
  startSelectedFayid500Mission,
} from './FayidAirport500Mission'
import type { Fayid500MissionId, Fayid500MissionState } from './FayidAirport500Mission'
import { getFayid500InteractionTargets } from './FayidAirport500Interactions'
import { FAYID_500_NPC_PLANS } from './FayidAirport500AI'
import { FayidAirport500Npc } from './FayidAirport500Npc'

export type Fayid500Quality = 'high' | 'medium' | 'low'

const GLB_URL = `${import.meta.env.BASE_URL}assets/fayid500/Fayid_Airport_500_Phase7_Optimized.glb`

const AERIAL_VIEW = new Vector3(420, 420, 520)
const GROUND_VIEW = new Vector3(260, 38, -320)
const CAMERA_TARGET = new Vector3(0, 0, -80)

function RuntimeDust({ quality }: { quality: Fayid500Quality }) {
  const motes = useMemo(
    () => buildFayidDustMotes(FAYID_500_BOUNDS, quality === 'high' ? 48 : quality === 'medium' ? 24 : 12),
    [quality],
  )
  const mesh = useRef<InstancedMesh>(null)
  const instance = useMemo(() => new Object3D(), [])
  useFrame((state) => {
    if (!mesh.current) return
    motes.forEach((mote, index) => {
      instance.position.set(
        mote.x + Math.sin(state.clock.elapsedTime * 0.08 + mote.phase) * 1.2,
        mote.y,
        mote.z + Math.cos(state.clock.elapsedTime * 0.05 + mote.phase) * 0.8,
      )
      instance.scale.setScalar(mote.size)
      instance.updateMatrix()
      mesh.current?.setMatrixAt(index, instance.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  })
  return (
    <group name="FAYID-500-RUNTIME-DUST">
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, motes.length]}
        frustumCulled={false}
      >
        <sphereGeometry args={[1, 5, 4]} />
        <meshBasicMaterial color="#c9b896" transparent opacity={0.28} depthWrite={false} />
      </instancedMesh>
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
  onSelect,
  onChooseMission,
  onDialogueNext,
}: {
  state: Fayid500MissionState
  onStart: () => void
  onRestart: () => void
  onSelect: () => void
  onChooseMission: (missionId: Fayid500MissionId) => void
  onDialogueNext: () => void
}) {
  const phase = state.phase
  if (phase === 'intro') {
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <p style={{ letterSpacing: 3, margin: 0 }}>FAYID AIRPORT 500</p>
          <h1 style={{ margin: '12px 0 6px' }}>مركز العمليات</h1>
          <p>جارٍ تجهيز إحاطة المهام في قاعدة فايِد.</p>
        </div>
      </div>
    )
  }
  if (phase === 'mission-select') {
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <h1 style={{ marginTop: 0 }}>اختيار المهمة</h1>
          <p>تُفتح مهمة فحص الإمداد بعد إكمال مهمة الاستطلاع.</p>
          {Object.values(FAYID_500_MISSION_REGISTRY).map((mission) => {
            const available = mission.prerequisites.every((id) => state.completedMissionIds.includes(id))
            return (
              <section key={mission.id} style={{ borderTop: '1px solid #665b46', paddingTop: 10 }}>
                <h2 style={{ fontSize: 18, margin: '8px 0' }}>{mission.title}</h2>
                <p>{mission.shortDescription}</p>
                <button
                  type="button"
                  disabled={!available}
                  data-mission-id={mission.id}
                  onClick={() => onChooseMission(mission.id)}
                  style={available ? missionButtonStyle : missionButtonDisabledStyle}
                >
                  {available ? 'عرض الإحاطة' : 'مقفلة — أكمل المهمة السابقة'}
                </button>
              </section>
            )
          })}
        </div>
      </div>
    )
  }
  if (phase === 'briefing') {
    const mission = state.missionId ? FAYID_500_MISSION_REGISTRY[state.missionId] : null
    if (!mission) return null
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <h1 style={{ marginTop: 0 }}>مهمة: {mission.title}</h1>
          <p>{mission.briefing}</p>
          <p><strong>المتطلبات:</strong> {mission.prerequisites.length === 0
            ? 'لا توجد متطلبات سابقة.'
            : mission.prerequisites.map((id) => FAYID_500_MISSION_REGISTRY[id].title).join('، ')}</p>
          <button type="button" onClick={onStart} style={missionButtonStyle}>بدء المهمة</button>
          <button type="button" onClick={onSelect} style={missionSecondaryButtonStyle}>العودة لاختيار المهمة</button>
        </div>
      </div>
    )
  }
  if (phase === 'dialogue-hangar') {
    return (
      <div style={{ ...missionOverlayStyle, alignItems: 'flex-end', padding: '20px 20px 100px' }}>
        <div style={{ ...missionCardStyle, maxWidth: 520 }}>
          <strong>ضابط نقطة المراقبة</strong>
          <p>تمت مراجعة نقطة الدخول. ارجع إلى شاشة المهمة لتأكيد اكتمال الاستطلاع.</p>
          <button type="button" onClick={onDialogueNext} style={missionButtonStyle}>متابعة</button>
        </div>
      </div>
    )
  }
  if (phase === 'complete') {
    const mission = state.missionId ? FAYID_500_MISSION_REGISTRY[state.missionId] : null
    return (
      <div style={missionOverlayStyle}>
        <div style={missionCardStyle}>
          <h1 style={{ marginTop: 0 }}>اكتملت المهمة</h1>
          <p>{mission?.completionText}</p>
          <button type="button" onClick={onRestart} style={missionButtonStyle}>إعادة المهمة</button>
          <button type="button" onClick={onSelect} style={missionSecondaryButtonStyle}>اختيار مهمة أخرى</button>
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

const missionSecondaryButtonStyle = {
  ...missionButtonStyle,
  marginInlineStart: 8,
  background: '#171611',
} as const

const missionButtonDisabledStyle = {
  ...missionButtonStyle,
  cursor: 'not-allowed',
  opacity: 0.55,
} as const

export function FayidAirport500Scene() {
  const [quality, setQuality] = useState<Fayid500Quality>('high')
  const [view, setView] = useState<'player' | 'aerial' | 'ground' | 'gate'>('player')
  const [cameraMode, setCameraMode] = useState<Fayid500CameraMode>('third-person')
  const [nearbyId, setNearbyId] = useState<string | null>(null)
  const [guardDialogue, setGuardDialogue] = useState(false)
  const [cinematicActive, setCinematicActive] = useState(true)
  const [missionState, setMissionState] = useState(() => createFayid500MissionState())
  const [worldResetKey, setWorldResetKey] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const interactionTargets = useMemo(
    () => getFayid500InteractionTargets(missionState),
    [missionState],
  )
  const objective = getFayid500MissionObjective(missionState)
  const nearbyLabel = interactionTargets.find((target) => target.id === nearbyId)?.label ?? null
  const handleReady = useCallback(() => setLoading(false), [])
  const handleError = useCallback((message: string) => {
    setLoading(false)
    setError(message)
  }, [])

  useEffect(() => {
    if (missionState.phase !== 'intro') return
    const timer = window.setTimeout(() => {
      setMissionState((current) => current.missionId
        ? { ...current, phase: 'briefing', checkpoint: 'briefing' }
        : showFayid500MissionSelection(current))
      setCinematicActive(true)
    }, 6500)
    return () => window.clearTimeout(timer)
  }, [missionState.phase, missionState.missionId])

  const beginMission = useCallback(() => {
    setGuardDialogue(false)
    setNearbyId(null)
    setView('player')
    setCinematicActive(false)
    setMissionState((current) => startSelectedFayid500Mission(current))
  }, [])

  const chooseMission = useCallback((missionId: Fayid500MissionId) => {
    setGuardDialogue(false)
    setNearbyId(null)
    setWorldResetKey((current) => current + 1)
    setMissionState((current) => selectFayid500Mission(current, missionId))
  }, [])

  const showMissionSelection = useCallback(() => {
    setGuardDialogue(false)
    setNearbyId(null)
    setWorldResetKey((current) => current + 1)
    setMissionState((current) => showFayid500MissionSelection(current))
  }, [])

  const restartMission = useCallback(() => {
    setGuardDialogue(false)
    setNearbyId(null)
    setWorldResetKey((current) => current + 1)
    setCinematicActive(true)
    setMissionState((current) => restartFayid500Mission(current))
  }, [])

  useEffect(() => {
    ;(window as unknown as { __phase11Diagnostics: unknown }).__phase11Diagnostics = {
      quality,
      phase: missionState.phase,
      missionId: missionState.missionId,
      completedMissionIds: missionState.completedMissionIds,
      objective: objective?.id ?? null,
      npcIds: FAYID_500_NPC_PLANS.map(({ id }) => id),
      interactionIds: interactionTargets.map(({ id }) => id),
      playerScale: 1,
    }
  }, [interactionTargets, missionState, objective, quality])

  return (
    <main
      dir="rtl"
      lang="ar"
      data-quality={quality}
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
              aria-pressed={quality === item}
              data-quality-option={item}
              style={{ marginInlineEnd: 4 }}
            >
              {item}
            </button>
          ))}
        </div>
        <div style={{ marginTop: 8 }}>
          العرض:{' '}
          <button
            type="button"
            aria-pressed={view === 'aerial'}
            onClick={() => {
              setView('aerial')
              setCinematicActive(true)
            }}
          >
            جوي
          </button>{' '}
          <button
            type="button"
            aria-pressed={view === 'ground'}
            onClick={() => {
              setView('ground')
              setCinematicActive(true)
            }}
          >
            أرضي
          </button>{' '}
          <button
            type="button"
            aria-pressed={view === 'gate'}
            onClick={() => {
              setView('gate')
              setCinematicActive(true)
            }}
          >
            بوابة
          </button>{' '}
          <button
            type="button"
            aria-pressed={view === 'player'}
            onClick={() => {
              setView('player')
              setCinematicActive(false)
            }}
          >
            لعب
          </button>
        </div>
        {loading && <div role="status">جارٍ تحميل البيئة…</div>}
        {error && <div role="alert">تعذر تحميل GLB: {error}</div>}
      </aside>
      <MissionUi
        state={missionState}
        onStart={beginMission}
        onRestart={restartMission}
        onSelect={showMissionSelection}
        onChooseMission={chooseMission}
        onDialogueNext={() => setMissionState((current) => advanceFayid500Mission(
          current,
          { kind: 'confirmation', interactionId: 'HANGAR-DIALOGUE' },
        ))}
      />
      {guardDialogue && (
        <div style={{ ...missionOverlayStyle, alignItems: 'flex-end', padding: '20px 20px 96px' }}>
          <div style={{ ...missionCardStyle, maxWidth: 520 }}>
            <strong>حارس البوابة</strong>
            <p>الطريق الداخلي مفتوح. اتبع المسارات المحددة ولا تقترب من مناطق الخدمة.</p>
            <button type="button" onClick={() => setGuardDialogue(false)} style={missionButtonStyle}>
              متابعة
            </button>
          </div>
        </div>
      )}
      <FayidAirport500Hud
        nearby={nearbyLabel}
        missionComplete={missionState.completed}
        cinematicActive={cinematicActive}
        cameraMode={cameraMode}
        onRestoreCheckpoint={missionState.objectiveIndex > 0 && !missionState.completed
          ? () => {
            setGuardDialogue(false)
            setNearbyId(null)
            setMissionState((current) => restoreFayid500MissionCheckpoint(current))
          }
          : undefined}
        objective={objective?.kind === 'interaction'
          ? `اضغط E للتفاعل: ${objective.label}`
          : objective?.label ?? undefined}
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
            <LoadedEnvironment
              quality={quality}
              view={view === 'ground' ? 'ground' : 'aerial'}
              playable
              onReady={handleReady}
            />
            <FayidAirport500Player
              key={`player-${worldResetKey}`}
              quality={quality}
              cameraMode={cameraMode}
              onCameraModeChange={setCameraMode}
              interactionTargets={interactionTargets}
              onNearbyChange={setNearbyId}
              onInteraction={(id) => {
                if (id === 'GUARD-01') {
                  setGuardDialogue((current) => !current)
                  return
                }
                if (id) {
                  setMissionState((current) => advanceFayid500Mission(
                    current,
                    { kind: 'interaction', interactionId: id },
                  ))
                }
              }}
              onPositionChange={(x, z) => setMissionState((current) => advanceFayid500Mission(
                current,
                { kind: 'location', position: [x, z] },
              ))}
              cinematicActive={cinematicActive}
              onCinematicChange={(active) => {
                if (view === 'player') setCinematicActive(active)
              }}
              cinematicCamera={view === 'aerial'
                ? { position: [420, 420, 520], target: [0, 0, -80] }
                : view === 'ground'
                  ? { position: [-50, 18, -38], target: [20, 1, -115] }
                  : view === 'gate'
                    ? { position: [-145, 34, 128], target: [-78, 1, 202] }
                    : missionState.phase === 'intro' ||
                      missionState.phase === 'mission-select' ||
                      missionState.phase === 'briefing'
                      ? { position: [420, 420, 520], target: [0, 0, -80] }
                      : missionState.phase === 'dialogue-hangar'
                        ? { position: [70, 8, -105], target: [55, 4, -125] }
                        : null}
            />
            {missionState.missionId === 'initial-recon' && <MissionOfficer />}
            {FAYID_500_NPC_PLANS.map((plan) => (
              <FayidAirport500Npc
                key={`${plan.id}-${worldResetKey}`}
                plan={plan}
                conversation={plan.id === 'FAYID-500-GATE-GUARD' && guardDialogue}
              />
            ))}
          </Suspense>
        </Canvas>
      </Fayid500ErrorBoundary>
    </main>
  )
}
