import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { MathUtils, PerspectiveCamera, Vector3 } from 'three'
import type { Group, PointLight } from 'three'
import {
  FirstPersonController,
  OperationsRoom,
} from '../scene01-fayid-operations/Scene01Operations'
import {
  CH01_ADMIN_NORTH_DOOR_ID,
  CH01_ADMIN_NORTH_DOOR_POSITION,
  CH01_AIRFIELD_FOCUS,
  CH01_COMMS_RADIO_POSITION,
  CH01_OPERATIONS_BUILDING_ORIGIN,
  CH01_REGROUP_POSITION,
  CH01_SCENE02_START,
  CH01_WORLD_SCALE,
  fromChapter01WorldPoint,
  getChapter01DistanceMeters,
  resolveChapter01WorldMovement,
  toChapter01WorldHeight,
  toChapter01WorldPoint,
} from '../../chapter01FayidSpace'
import { Chapter01FayidEnvironment } from '../../../../../world/fayid/Chapter01FayidEnvironment'
import { FAYID_RENDERER_SETTINGS } from '../../../../../world/fayid/FayidRenderSettings'
import { FayidAircraftModel } from '../../../../../world/fayid/FayidAircraftModel'
import {
  FayidNpcAssetsProvider,
  FayidNpcCharacter,
} from '../../../../../world/fayid/FayidNpcPopulation'
import { ALTERNATIVE_NAVIGATION_LAYOUT } from '../../../../../world/fayid/FayidAlternativeNavigation'
import { getFayidInteriorFocus } from '../../../../../world/fayid/FayidNavigation'
import {
  EMITTER_PRESETS,
  ParticleEmitter,
} from '../../../../../world/effects/ParticleEffects'
import type { EmitterPreset } from '../../../../../world/effects/ParticleEffects'
import type { Scene02Audio } from './scene02FirstStrikeAudio'
import { getScene02AircraftFlightState } from './scene02AircraftMotion'
import {
  createScene02State,
  getScene02Interaction,
  hasExitedOperationsBuilding,
  hasLookedTowardSky,
  hasReturnedToOperations,
  hasReachedInjuredSoldierSafePosition,
  hasReachedScene02Exterior,
  hasReachedScene02Radio,
  hasReachedScene02Regroup,
  getScene02NavigationTarget,
  moveScene02Position,
  reduceScene02State,
} from './scene02FirstStrikeState'
import {
  SCENE02_SURVIVAL_CONFIG,
  getScene02NextHealth,
  Scene02HazardSystem,
} from './scene02Survival'
import type {
  Scene02DialogueLine,
  Scene02Speaker,
} from './scene02FirstStrikeDialogue'
import { SCENE02_FIRST_STRIKE_DIALOGUE } from './scene02FirstStrikeDialogue'
import type {
  Scene02InteractableId,
  Scene02NavigationTarget,
  Scene02State,
} from './scene02FirstStrikeState'

export const CH01_SC02_COMPLETE_EVENT = 'october73:scene-transition'
export const CH01_SC03_TRANSITION_TARGET = 'CH01_SC03_NO_CLEAR_ORDERS'

const SCENE02_START = CH01_SCENE02_START
const OPERATIONS_ORIGIN = CH01_OPERATIONS_BUILDING_ORIGIN
const SCENE02_WORLD_START = toChapter01WorldPoint(...SCENE02_START)
const SCENE02_WORLD_START_HEIGHT = toChapter01WorldHeight(OPERATIONS_ORIGIN[1] + 1.65)
const DUST_POSITION = [0.68, 0.1, -5.42] as const
const AIRFIELD_IMPACT_POSITION = [
  CH01_AIRFIELD_FOCUS[0],
  0.24,
  CH01_AIRFIELD_FOCUS[1],
] as const
const AIRCRAFT_FLIGHT_START = [115, 78, 82] as const
const AIRCRAFT_FLIGHT_END = [-270, 56, -170] as const
const OPEN_COMMS_DOORS = new Set(['COMMS-01-WEST'])
const AIRFIELD_SMOKE_SOURCES: readonly {
  position: readonly [number, number, number]
  preset: EmitterPreset
  seed: number
}[] = [
  {
    position: AIRFIELD_IMPACT_POSITION,
    preset: {
      ...EMITTER_PRESETS.blackSmoke,
      count: 72,
      lifetime: 20,
      rise: 3.2,
      spread: 4.5,
      size: [2, 24],
      opacity: 0.5,
    },
    seed: 17,
  },
  {
    position: [-250, 0.18, -225],
    preset: {
      ...EMITTER_PRESETS.smoke,
      count: 56,
      lifetime: 16,
      rise: 2.6,
      spread: 3.1,
      size: [1.4, 18],
      opacity: 0.4,
    },
    seed: 29,
  },
  {
    position: [-305, 0.2, -110],
    preset: {
      ...EMITTER_PRESETS.smoke,
      count: 56,
      lifetime: 14,
      rise: 3,
      spread: 3.8,
      size: [1.4, 20],
      opacity: 0.38,
    },
    seed: 41,
  },
]

type Scene02WaypointStatus = Scene02NavigationTarget & {
  angle: number
  distance: number
}

const ui: Record<string, CSSProperties> = {
  root: {
    background: '#171612',
    color: '#f1eadb',
    direction: 'rtl',
    fontFamily: 'Tahoma, Arial, sans-serif',
    height: '100dvh',
    overflow: 'hidden',
    position: 'relative',
    width: '100vw',
  },
  canvas: { height: '100%', inset: 0, position: 'absolute', width: '100%' },
  location: {
    background: 'rgba(24, 22, 18, 0.72)',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    left: 18,
    padding: '9px 12px',
    position: 'absolute',
    top: 18,
    zIndex: 1,
  },
  date: { color: '#d8c49b', fontSize: 12, letterSpacing: 1.5 },
  objective: {
    background: 'rgba(24, 22, 18, 0.82)',
    borderRight: '2px solid #b9a170',
    maxWidth: 340,
    padding: '11px 14px',
    position: 'absolute',
    right: 18,
    top: 18,
    zIndex: 1,
  },
  objectiveTitle: { color: '#d8c49b', fontSize: 12, margin: '0 0 5px' },
  objectiveText: { fontSize: 16, lineHeight: 1.5, margin: 0 },
  navigation: {
    alignItems: 'center',
    background: 'rgba(24, 22, 18, 0.78)',
    color: '#f1eadb',
    display: 'flex',
    gap: 9,
    left: '50%',
    padding: '9px 13px',
    pointerEvents: 'none',
    position: 'absolute',
    top: 18,
    transform: 'translateX(-50%)',
    zIndex: 2,
  },
  navigationArrow: { color: '#e5c27b', display: 'inline-block', fontSize: 23, lineHeight: 1 },
  navigationText: { fontSize: 13, whiteSpace: 'nowrap' },
  prompt: {
    background: 'rgba(24, 22, 18, 0.88)',
    bottom: 92,
    color: '#f1eadb',
    left: '50%',
    padding: '10px 16px',
    position: 'absolute',
    transform: 'translateX(-50%)',
    zIndex: 2,
  },
  hint: {
    background: 'rgba(24, 22, 18, 0.75)',
    bottom: 22,
    color: '#f1eadb',
    left: 18,
    padding: '9px 12px',
    position: 'absolute',
    zIndex: 1,
  },
  error: {
    background: '#492820',
    bottom: 18,
    color: '#fff2df',
    left: 18,
    maxWidth: 520,
    padding: '10px 14px',
    position: 'absolute',
    zIndex: 3,
  },
  subtitles: {
    background: 'rgba(18, 17, 15, 0.88)',
    bottom: 22,
    left: '50%',
    maxWidth: 'min(760px, calc(100vw - 36px))',
    padding: '16px 22px',
    position: 'absolute',
    textAlign: 'center',
    transform: 'translateX(-50%)',
    width: 'max-content',
    zIndex: 2,
  },
  subtitleLabel: { color: '#d8c49b', display: 'block', fontSize: 12, marginBottom: 8 },
  subtitleText: { fontSize: 'clamp(18px, 2.1vw, 25px)', lineHeight: 1.65, margin: 0 },
  health: {
    background: 'rgba(24, 22, 18, 0.82)',
    bottom: 76,
    color: '#f1eadb',
    left: 18,
    padding: '9px 12px',
    position: 'absolute',
    width: 184,
    zIndex: 2,
  },
  healthTrack: {
    background: 'rgba(10, 10, 9, 0.75)',
    height: 8,
    marginTop: 6,
    overflow: 'hidden',
    width: '100%',
  },
  death: {
    alignItems: 'center',
    background: 'rgba(13, 12, 10, 0.86)',
    display: 'flex',
    flexDirection: 'column',
    inset: 0,
    justifyContent: 'center',
    position: 'absolute',
    textAlign: 'center',
    zIndex: 6,
  },
}

function objectiveText(objective: Scene02State['objective']) {
  switch (objective) {
    case 'exit-operations':
      return 'اخرج من مبنى العمليات واتجه إلى الساحة الخارجية.'
    case 'listen-for-aircraft':
      return 'تحرك في الساحة واستمع إلى صوت الطائرات.'
    case 'look-at-aircraft':
      return 'تابع حركة الأفراد وانظر إلى السماء.'
    case 'return-to-building':
      return 'ارجع إلى مبنى العمليات وساعد الموجودين بالداخل.'
    case 'help-injured':
      return 'ساعد الجندي المصاب ثم اسنده إلى موضع آمن.'
    case 'check-communications':
      return 'اتجه إلى مبنى الاتصالات وتحدث إلى عامل الاتصالات.'
    case 'use-radio':
      return 'استمع إلى العامل ثم استخدم جهاز اللاسلكي.'
    case 'exit-building':
      return 'افتح باب الممر واتجه إلى نقطة التجمع الخارجية.'
    case 'regroup':
      return 'اجتمع مع الأفراد خارج المبنى.'
    case 'complete':
      return 'انتهى المشهد.'
  }
}

function speakerLabel(speaker: Scene02Speaker) {
  switch (speaker) {
    case 'officer':
      return 'ضابط — حوار تمثيلي'
    case 'soldier':
      return 'جندي — حوار تمثيلي'
    case 'injured-soldier':
      return 'جندي مصاب — حوار تمثيلي'
    case 'radio-operator':
      return 'عامل الاتصالات — حوار تمثيلي'
    case 'salah':
      return 'صلاح الدين — حوار تمثيلي'
  }
}

function CorridorDamage({ damaged }: { damaged: boolean }) {
  if (!damaged) return null
  return (
    <group>
      <mesh position={[0.69, 0.12, -5.43]} rotation={[0.1, 0.18, 0.22]} castShadow>
        <boxGeometry args={[0.74, 0.24, 0.68]} />
        <meshStandardMaterial color="#85745c" roughness={1} />
      </mesh>
      <mesh position={[0.44, 0.18, -5.1]} rotation={[0.12, -0.25, 0.1]} castShadow>
        <boxGeometry args={[0.52, 0.32, 0.28]} />
        <meshStandardMaterial color="#a09175" roughness={1} />
      </mesh>
      <mesh position={[0.77, 2.83, -5.4]} rotation={[0, 0, -0.16]} castShadow>
        <boxGeometry args={[0.95, 0.12, 0.48]} />
        <meshStandardMaterial color="#716654" roughness={1} />
      </mesh>
      <mesh position={[-1.4, 0.08, -1.9]} rotation={[0, 0.1, 0.28]} castShadow>
        <boxGeometry args={[0.33, 0.07, 0.52]} />
        <meshStandardMaterial color="#e2d7bd" roughness={1} />
      </mesh>
    </group>
  )
}

function AttackingAircraft({ active, delay }: { active: boolean; delay: number }) {
  const group = useRef<Group>(null)
  const elapsed = useRef(0)
  const start = useMemo(
    () => new Vector3(
      AIRCRAFT_FLIGHT_START[0] + delay * 10,
      AIRCRAFT_FLIGHT_START[1],
      AIRCRAFT_FLIGHT_START[2] + delay * 9,
    ),
    [delay],
  )
  const end = useMemo(
    () => new Vector3(
      AIRCRAFT_FLIGHT_END[0] + delay * 11,
      AIRCRAFT_FLIGHT_END[1],
      AIRCRAFT_FLIGHT_END[2] + delay * 8,
    ),
    [delay],
  )
  useFrame((_, delta) => {
    if (!active || !group.current) return
    elapsed.current += delta
    const flight = getScene02AircraftFlightState(elapsed.current, delay)
    group.current.visible = flight.visible
    if (!flight.visible) return
    group.current.position.lerpVectors(start, end, flight.progress)
    group.current.rotation.y = Math.atan2(end.x - start.x, end.z - start.z)
  })
  return (
    <group ref={group} position={start} visible={active}>
      <FayidAircraftModel
        position={[0, 0, 0]}
        dimensions={[10.8, 5.6, 22]}
      />
    </group>
  )
}

function CinematicCameraSequence({
  onImpact,
  onComplete,
}: {
  onImpact: () => void
  onComplete: () => void
}) {
  const camera = useThree((three) => three.camera)
  const cameraRef = useRef(camera)
  const elapsed = useRef(0)
  const original = useRef({ x: 0, y: 0, z: 0, fov: 72 })
  const impactSent = useRef(false)
  const completed = useRef(false)
  const impactCallback = useRef(onImpact)
  const completeCallback = useRef(onComplete)
  useEffect(() => {
    impactCallback.current = onImpact
    completeCallback.current = onComplete
  }, [onComplete, onImpact])
  useEffect(() => {
    cameraRef.current = camera
    const activeCamera = cameraRef.current
    elapsed.current = 0
    impactSent.current = false
    completed.current = false
    original.current = {
      x: activeCamera.rotation.x,
      y: activeCamera.rotation.y,
      z: activeCamera.rotation.z,
      fov: activeCamera instanceof PerspectiveCamera ? activeCamera.fov : 72,
    }
    return () => {
      activeCamera.rotation.set(
        original.current.x,
        original.current.y,
        original.current.z,
        'YXZ',
      )
      if (activeCamera instanceof PerspectiveCamera) {
        activeCamera.fov = original.current.fov
        activeCamera.updateProjectionMatrix()
      }
    }
  }, [camera])

  useFrame((_, delta) => {
    const activeCamera = cameraRef.current
    elapsed.current += delta
    const time = elapsed.current
    const start = original.current
    const targetYaw = Math.atan2(
      -(toChapter01WorldPoint(...CH01_AIRFIELD_FOCUS)[0] - activeCamera.position.x),
      -(toChapter01WorldPoint(...CH01_AIRFIELD_FOCUS)[1] - activeCamera.position.z),
    )
    const yawDelta = Math.atan2(Math.sin(targetYaw - start.y), Math.cos(targetYaw - start.y))
    let turn: number
    let pitch: number
    let zoom: number
    if (time < 1.2) {
      turn = MathUtils.smoothstep(time, 0, 1.2)
      pitch = MathUtils.lerp(start.x, 0.32, turn)
      zoom = turn
    } else if (time < 3.35) {
      turn = 1
      pitch = MathUtils.lerp(0.32, 0.16, MathUtils.smoothstep(time, 1.2, 3.35))
      zoom = 1
    } else if (time < 4.35) {
      turn = 1
      pitch = MathUtils.lerp(0.16, -0.02, MathUtils.smoothstep(time, 3.35, 4.35))
      zoom = 1
    } else if (time < 6.2) {
      const restore = MathUtils.smoothstep(time, 4.35, 6.2)
      turn = 1 - restore
      pitch = MathUtils.lerp(-0.04, start.x, restore)
      zoom = 1 - restore
    } else {
      activeCamera.rotation.set(start.x, start.y, start.z, 'YXZ')
      if (activeCamera instanceof PerspectiveCamera) {
        activeCamera.fov = start.fov
        activeCamera.updateProjectionMatrix()
      }
      if (!completed.current) {
        completed.current = true
        completeCallback.current()
      }
      return
    }

    const tracking = time >= 1.2 && time <= 4.35
      ? Math.sin((time - 1.2) * 1.4) * 0.035
      : 0
    const yaw = start.y + yawDelta * turn + tracking
    activeCamera.rotation.set(pitch, yaw, start.z * (1 - turn), 'YXZ')
    if (activeCamera instanceof PerspectiveCamera) {
      activeCamera.fov = MathUtils.lerp(start.fov, 52, zoom)
      activeCamera.updateProjectionMatrix()
    }
    if (time >= 3.35 && !impactSent.current) {
      impactSent.current = true
      impactCallback.current()
    }
  })
  return null
}

function EmergencyLighting({ damaged }: { damaged: boolean }) {
  const light = useRef<PointLight>(null)
  useFrame(({ clock }) => {
    const activeLight = light.current
    if (!activeLight) return
    activeLight.intensity = damaged
      ? 0.32 + (Math.sin(clock.elapsedTime * 16) > 0.55 ? 0.55 : 0.04)
      : 0.8
  })
  return (
    <pointLight
      ref={light}
      position={[0, 2.72, -4.5]}
      color="#f0c77e"
      distance={8}
      decay={2}
      intensity={0.8}
    />
  )
}

function Scene02Actors({
  state,
  speaker,
}: {
  state: Scene02State
  speaker: Scene02Speaker | null
}) {
  const helper = useRef<Group>(null)
  const injured = useRef<Group>(null)
  const camera = useThree((three) => three.camera)
  useFrame((_, delta) => {
    const [logicalCameraX, logicalCameraZ] = fromChapter01WorldPoint(
      camera.position.x,
      camera.position.z,
    )
    const localCameraX = logicalCameraX - OPERATIONS_ORIGIN[0]
    const localCameraZ = logicalCameraZ - OPERATIONS_ORIGIN[2]
    const actorGroup = helper.current
    if (actorGroup) {
      const helperX = state.injuredSoldierSafe ? -2.5 : -0.68
      const helperZ = state.injuredSoldierSafe ? -9.6 : state.assistingSoldier ? -6.45 : -3.25
      actorGroup.position.x = MathUtils.damp(actorGroup.position.x, helperX, 1.2, delta)
      actorGroup.position.z = MathUtils.damp(actorGroup.position.z, helperZ, 1.2, delta)
    }
    const injuredGroup = injured.current
    if (injuredGroup) {
      const injuredX = state.assistingSoldier
        ? MathUtils.clamp(localCameraX, -0.55, 0.55)
        : state.injuredSoldierSafe ? -1.5 : 0
      const injuredZ = state.assistingSoldier
        ? Math.max(-7.25, localCameraZ + 0.95)
        : state.injuredSoldierSafe
          ? -9.6
          : -6.25
      injuredGroup.position.x = MathUtils.damp(injuredGroup.position.x, injuredX, 1.5, delta)
      injuredGroup.position.z = MathUtils.damp(injuredGroup.position.z, injuredZ, 1.5, delta)
    }
  })
  return (
    <FayidNpcAssetsProvider>
      <group position={OPERATIONS_ORIGIN}>
        <FayidNpcCharacter
          id="CH01-SC02-DUTY-OFFICER"
          role="officer"
          visualCategory="officer"
          position={[-2.2, 0, -2.45]}
          facing={0}
          variation={1}
          motion={speaker === 'officer' ? 'talk' : state.impactTriggered ? 'turn' : 'work'}
        />
        <group ref={injured} position={[0, 0, -6.25]}>
          <FayidNpcCharacter
            id="CH01-SC02-INJURED-SOLDIER"
            role="soldier"
            visualCategory="soldier"
            position={[0, 0, 0]}
            facing={Math.PI}
            variation={4}
            motion={speaker === 'injured-soldier' ? 'talk' : 'sit'}
          />
        </group>
        <group ref={helper} position={[-0.68, 0, -3.25]}>
          <FayidNpcCharacter
            id="CH01-SC02-HELPING-SOLDIER"
            role="soldier"
            visualCategory="soldier"
            position={[0, 0, 0]}
            facing={Math.PI}
            variation={3}
            motion={state.assistingSoldier ? 'walk' : speaker === 'soldier' ? 'talk' : 'turn'}
          />
        </group>
      </group>
      <FayidNpcCharacter
        id="CH01-SC02-COMMS-OPERATOR"
        role="radio-operator"
        visualCategory="soldier"
        position={[
          CH01_COMMS_RADIO_POSITION[0] + 1.4,
          0.25,
          CH01_COMMS_RADIO_POSITION[1] + 0.8,
        ]}
        facing={Math.PI / 2}
        variation={2}
        motion={speaker === 'radio-operator' ? 'talk' : 'radio'}
        carry="radio"
      />
      <FayidNpcCharacter
        id="CH01-SC02-OUTSIDE-SOLDIER-1"
        role="soldier"
        visualCategory="soldier"
        position={[
          OPERATIONS_ORIGIN[0] - 2,
          0.04,
          OPERATIONS_ORIGIN[2] - 15.5,
        ]}
        facing={-0.8}
        variation={3}
        motion={speaker === 'soldier' ? 'talk' : 'turn'}
        lookUp={state.aircraftHeard && !state.cinematicComplete}
      />
      <FayidNpcCharacter
        id="CH01-SC02-OUTSIDE-SOLDIER-2"
        role="soldier"
        visualCategory="soldier"
        position={[
          OPERATIONS_ORIGIN[0] + 2.4,
          0.04,
          OPERATIONS_ORIGIN[2] - 16.3,
        ]}
        facing={-0.8}
        variation={5}
        motion="turn"
        lookUp={state.aircraftHeard && !state.cinematicComplete}
      />
      <FayidNpcCharacter
        id="CH01-SC02-REGROUP-OFFICER"
        role="officer"
        visualCategory="officer"
        position={[
          CH01_REGROUP_POSITION[0] - 1.4,
          0.04,
          CH01_REGROUP_POSITION[1] - 0.8,
        ]}
        facing={Math.PI}
        variation={0}
        motion={speaker === 'officer' ? 'talk' : 'turn'}
      />
      <FayidNpcCharacter
        id="CH01-SC02-REGROUP-SOLDIER"
        role="soldier"
        visualCategory="soldier"
        position={[
          CH01_REGROUP_POSITION[0] + 1.2,
          0.04,
          CH01_REGROUP_POSITION[1] + 0.6,
        ]}
        facing={Math.PI}
        variation={5}
        motion={speaker === 'soldier' || speaker === 'salah' ? 'talk' : 'idle'}
      />
      <FayidNpcCharacter
        id="CH01-SC02-REGROUP-SOLDIER-2"
        role="soldier"
        visualCategory="soldier"
        position={[
          CH01_REGROUP_POSITION[0] + 2.8,
          0.04,
          CH01_REGROUP_POSITION[1] - 1,
        ]}
        facing={Math.PI / 2}
        variation={2}
        motion="idle"
      />
    </FayidNpcAssetsProvider>
  )
}

function Scene02World({
  state,
  speaker,
  activeTarget,
  activeInteriorId,
  onEnvironmentError,
  onHazardWarning,
  onHazardExplosion,
  onPlayerDamage,
  incapacitated,
}: {
  state: Scene02State
  speaker: Scene02Speaker | null
  activeTarget: Scene02InteractableId | null
  activeInteriorId: 'ADMIN-01' | 'COMMS-01' | null
  onEnvironmentError: (message: string) => void
  onHazardWarning: () => void
  onHazardExplosion: () => void
  onPlayerDamage: (damage: number) => void
  incapacitated: boolean
}) {
  const openDoorIds = useMemo(() => {
    const doors = new Set(OPEN_COMMS_DOORS)
    if (state.operationsDoorOpen) doors.add(CH01_ADMIN_NORTH_DOOR_ID)
    return doors
  }, [state.operationsDoorOpen])
  const targetPosition = activeTarget === 'injured-soldier'
    ? [OPERATIONS_ORIGIN[0], 1.2, OPERATIONS_ORIGIN[2] - 6.25] as const
    : activeTarget === 'radio'
      ? [CH01_COMMS_RADIO_POSITION[0], 1.3, CH01_COMMS_RADIO_POSITION[1]] as const
      : activeTarget === 'operations-door' || activeTarget === 'exit-door'
        ? [CH01_ADMIN_NORTH_DOOR_POSITION[0], 1.35, CH01_ADMIN_NORTH_DOOR_POSITION[1]] as const
        : null
  return (
    <group scale={CH01_WORLD_SCALE}>
      <Chapter01FayidEnvironment
        activeInteriorId={activeInteriorId === 'COMMS-01' ? activeInteriorId : null}
        openDoorIds={openDoorIds}
        onError={onEnvironmentError}
      />
      <group position={OPERATIONS_ORIGIN}>
        <OperationsRoom activeTarget={null} />
        <EmergencyLighting damaged={state.secondaryImpactTriggered} />
        <CorridorDamage damaged={state.secondaryImpactTriggered} />
        {state.secondaryImpactTriggered && (
          <ParticleEmitter
            position={DUST_POSITION}
            preset={EMITTER_PRESETS.dustTrail}
            seed={42}
          />
        )}
      </group>
      <Suspense fallback={null}>
        <AttackingAircraft active={state.cinematicStarted} delay={0} />
        <AttackingAircraft active={state.cinematicStarted} delay={0.75} />
      </Suspense>
      {state.airfieldImpactTriggered && (
        <>
          <ParticleEmitter
            position={AIRFIELD_IMPACT_POSITION}
            preset={EMITTER_PRESETS.dustTrail}
            seed={17}
          />
          {AIRFIELD_SMOKE_SOURCES.map(({ position, preset, seed }) => (
            <ParticleEmitter
              key={seed}
              position={position}
              preset={preset}
              seed={seed}
            />
          ))}
        </>
      )}
      <Scene02HazardSystem
        enabled={
          !incapacitated &&
          activeInteriorId === null &&
          (state.phase === 'communications' || state.phase === 'return-to-operations')
        }
        operationsDoorOpen={state.operationsDoorOpen}
        onWarning={onHazardWarning}
        onExplosion={onHazardExplosion}
        onPlayerDamage={onPlayerDamage}
      />
      {targetPosition && (
        <pointLight
          position={targetPosition}
          color="#fff1d2"
          intensity={0.16}
          distance={2.2}
          decay={2}
        />
      )}
      <Scene02Actors state={state} speaker={speaker} />
    </group>
  )
}

function Scene02InteractionProbe({
  state,
  dialogueActive,
  onPrompt,
  onTarget,
  onWaypointUpdate,
  onLookAtAircraft,
  onBuildingExited,
  onReturnedToBuilding,
  onInjuredSoldierSecured,
  onCommunicationsReached,
  onReturnedToOperations,
  onOperationsDoorClosed,
  onExteriorReached,
  onRegrouped,
  onInteriorFocusChange,
}: {
  state: Scene02State
  dialogueActive: boolean
  onPrompt: (prompt: string | null) => void
  onTarget: (target: Scene02InteractableId | null) => void
  onWaypointUpdate: (target: Scene02WaypointStatus | null) => void
  onLookAtAircraft: () => void
  onBuildingExited: () => void
  onReturnedToBuilding: () => void
  onInjuredSoldierSecured: () => void
  onCommunicationsReached: () => void
  onReturnedToOperations: () => void
  onOperationsDoorClosed: () => void
  onExteriorReached: () => void
  onRegrouped: () => void
  onInteriorFocusChange: (interiorId: 'ADMIN-01' | 'COMMS-01' | null) => void
}) {
  const camera = useThree((three) => three.camera)
  const elapsed = useRef(0)
  const currentPrompt = useRef<string | null>(null)
  const currentTarget = useRef<Scene02InteractableId | null>(null)
  const lastInteriorFocus = useRef<'ADMIN-01' | 'COMMS-01' | null>(null)
  const lastWaypoint = useRef<Scene02WaypointStatus | null>(null)
  const triggered = useRef({
    buildingExited: false,
    cinematicStarted: false,
    returnedToBuilding: false,
    injuredSoldier: false,
    communications: false,
    returnedToOperations: false,
    operationsDoorClosed: false,
    exterior: false,
    regrouped: false,
  })

  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.12) return
    elapsed.current = 0
    const [x, z] = fromChapter01WorldPoint(camera.position.x, camera.position.z)
    const activeBuilding = getFayidInteriorFocus(
      x,
      z,
      ALTERNATIVE_NAVIGATION_LAYOUT,
    )
    const interiorFocus = activeBuilding === 'ADMIN-01' || activeBuilding === 'COMMS-01'
      ? activeBuilding
      : null
    if (interiorFocus !== lastInteriorFocus.current) {
      lastInteriorFocus.current = interiorFocus
      onInteriorFocusChange(interiorFocus)
    }

    const destination = getScene02NavigationTarget(state.objective, activeBuilding !== null)
    if (!destination) {
      if (lastWaypoint.current) {
        lastWaypoint.current = null
        onWaypointUpdate(null)
      }
    } else {
      const direction = camera.getWorldDirection(new Vector3())
      const cameraHeading = Math.atan2(-direction.x, -direction.z)
      const destinationHeading = Math.atan2(
        destination.position[0] - x,
        -(destination.position[1] - z),
      )
      const angle = Math.atan2(
        Math.sin(destinationHeading - cameraHeading),
        Math.cos(destinationHeading - cameraHeading),
      )
      const distance = getChapter01DistanceMeters(
        x,
        z,
        destination.position[0],
        destination.position[1],
      )
      const previous = lastWaypoint.current
      if (
        !previous ||
        previous.label !== destination.label ||
        Math.abs(previous.angle - angle) > 0.045 ||
        Math.abs(previous.distance - distance) > 1
      ) {
        const next = { ...destination, angle, distance }
        lastWaypoint.current = next
        onWaypointUpdate(next)
      }
    }

    if (!dialogueActive) {
      if (!triggered.current.buildingExited && state.phase === 'leave-building' &&
        hasExitedOperationsBuilding(x, z)) {
        triggered.current.buildingExited = true
        onBuildingExited()
      } else if (
        !triggered.current.cinematicStarted &&
        state.phase === 'aircraft-approach' &&
        state.aircraftHeard &&
        hasLookedTowardSky(camera.rotation.x)
      ) {
        triggered.current.cinematicStarted = true
        onLookAtAircraft()
      } else if (!triggered.current.returnedToBuilding && state.phase === 'return-to-building' &&
        state.operationsDoorOpen && hasReturnedToOperations(x, z)) {
        triggered.current.returnedToBuilding = true
        onReturnedToBuilding()
      } else if (!triggered.current.injuredSoldier && state.assistingSoldier &&
        hasReachedInjuredSoldierSafePosition(x, z)) {
        triggered.current.injuredSoldier = true
        onInjuredSoldierSecured()
      } else if (!triggered.current.communications && state.phase === 'communications' &&
        hasReachedScene02Radio(x, z)) {
        triggered.current.communications = true
        onCommunicationsReached()
      } else if (!triggered.current.returnedToOperations &&
        state.phase === 'return-to-operations' && state.operationsDoorOpen &&
        hasReturnedToOperations(x, z)) {
        triggered.current.returnedToOperations = true
        onReturnedToOperations()
      } else if (!triggered.current.operationsDoorClosed && state.phase === 'exit-building' &&
        state.returnedToOperations && state.operationsDoorOpen &&
        hasReturnedToOperations(x, z) && z >= SCENE02_START[1] + 2.4) {
        triggered.current.operationsDoorClosed = true
        onOperationsDoorClosed()
      } else if (!triggered.current.exterior && state.phase === 'exit-building' &&
        hasReachedScene02Exterior(x, z)) {
        triggered.current.exterior = true
        onExteriorReached()
      } else if (!triggered.current.regrouped && state.phase === 'regroup' &&
        hasReachedScene02Regroup(x, z)) {
        triggered.current.regrouped = true
        onRegrouped()
      }
    }

    const interaction = dialogueActive || state.assistingSoldier
      ? null
      : getScene02Interaction(x, z, state)
    const prompt = state.assistingSoldier
      ? 'اسند الجندي إلى الموضع الآمن'
      : interaction
        ? `E — ${interaction.prompt}`
        : null
    const target = interaction?.id ?? null
    if (prompt !== currentPrompt.current) {
      currentPrompt.current = prompt
      onPrompt(prompt)
    }
    if (target !== currentTarget.current) {
      currentTarget.current = target
      onTarget(target)
    }
  })

  return null
}

export function Scene02FirstStrike({
  audio,
  audioError,
  onAudioErrorChange,
  onComplete,
  onRestart,
}: {
  audio: Scene02Audio
  audioError: string | null
  onAudioErrorChange: (error: string | null) => void
  onComplete: () => void
  onRestart: () => void
}) {
  const [state, setState] = useState(createScene02State)
  const [health, setHealth] = useState<number>(SCENE02_SURVIVAL_CONFIG.initialHealth)
  const [incapacitated, setIncapacitated] = useState(false)
  const [damageFlashToken, setDamageFlashToken] = useState(0)
  const [cameraShakeToken, setCameraShakeToken] = useState(0)
  const [cameraDipToken, setCameraDipToken] = useState(0)
  const [dialogue, setDialogue] = useState<readonly Scene02DialogueLine[] | null>(null)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [dialogueAllowsMovement, setDialogueAllowsMovement] = useState(false)
  const [prompt, setPrompt] = useState<string | null>(null)
  const [activeTarget, setActiveTarget] = useState<Scene02InteractableId | null>(null)
  const [activeInteriorId, setActiveInteriorId] = useState<'ADMIN-01' | 'COMMS-01' | null>(null)
  const [waypoint, setWaypoint] = useState<Scene02WaypointStatus | null>(null)
  const [environmentError, setEnvironmentError] = useState<string | null>(null)
  const [pointerLocked, setPointerLocked] = useState(false)
  const [pointerError, setPointerError] = useState<string | null>(null)
  const dialogueBusy = useRef(false)
  const dialogueCompletion = useRef<(() => void) | null>(null)
  const healthRef = useRef<number>(SCENE02_SURVIVAL_CONFIG.initialHealth)
  const incapacitatedRef = useRef(false)
  const currentLine = dialogue?.[dialogueIndex] ?? null
  const dispatch = useCallback((event: Parameters<typeof reduceScene02State>[1]) => {
    setState((current) => reduceScene02State(current, event))
  }, [])
  const applyPlayerDamage = useCallback((damage: number) => {
    if (!Number.isFinite(damage) || damage <= 0) {
      throw new Error('Scene 02 received invalid player damage.')
    }
    if (incapacitatedRef.current) return
    const nextHealth = getScene02NextHealth(healthRef.current, damage)
    healthRef.current = nextHealth
    setHealth(nextHealth)
    setDamageFlashToken((token) => token + 1)
    audio.playPlayerDamage()
    if (nextHealth === 0) {
      incapacitatedRef.current = true
      setIncapacitated(true)
    }
  }, [audio])
  const playDangerWarning = useCallback(() => audio.playDangerWarning(), [audio])
  const onHazardExplosion = useCallback(() => {
    audio.playSecondaryImpact()
    setCameraShakeToken((token) => token + 1)
  }, [audio])

  useEffect(() => {
    if (!incapacitated) return
    audio.stopAircraftApproach()
    const timeout = window.setTimeout(onRestart, 2200)
    return () => window.clearTimeout(timeout)
  }, [audio, incapacitated, onRestart])

  const startDialogue = useCallback((
    lines: readonly Scene02DialogueLine[],
    onComplete?: () => void,
    allowMovement = false,
  ) => {
    if (dialogueBusy.current || lines.length === 0) return
    dialogueBusy.current = true
    dialogueCompletion.current = onComplete ?? null
    setDialogueIndex(0)
    setDialogueAllowsMovement(allowMovement)
    setDialogue(lines)
  }, [])

  useEffect(() => {
    audio.playRoomAmbience()
  }, [audio])

  useEffect(() => {
    if (!state.buildingExited) return
    audio.playAircraftApproach()
    return () => audio.stopAircraftApproach()
  }, [audio, state.buildingExited])

  useEffect(() => {
    if (!state.buildingExited || state.aircraftHeard) return
    const timeout = window.setTimeout(() => dispatch({ type: 'aircraft-heard' }), 1700)
    return () => window.clearTimeout(timeout)
  }, [dispatch, state.aircraftHeard, state.buildingExited])

  useEffect(() => {
    if (!state.aircraftHeard) return
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.aircraftApproach, undefined, true)
  }, [startDialogue, state.aircraftHeard])

  useEffect(() => {
    if (!dialogue || !currentLine) return
    const timeout = window.setTimeout(() => {
      if (dialogueIndex < dialogue.length - 1) {
        setDialogueIndex((index) => index + 1)
        return
      }
      const onComplete = dialogueCompletion.current
      dialogueCompletion.current = null
      dialogueBusy.current = false
      setDialogue(null)
      setDialogueIndex(0)
      setDialogueAllowsMovement(false)
      onComplete?.()
    }, currentLine.durationMs)
    return () => window.clearTimeout(timeout)
  }, [currentLine, dialogue, dialogueIndex])

  const activateAudio = useCallback(async () => {
    try {
      await audio.activate()
      audio.playRoomAmbience()
      onAudioErrorChange(null)
    } catch (reason) {
      const message = reason instanceof Error ? reason.message : String(reason)
      onAudioErrorChange(`تعذر تشغيل الصوت: ${message}`)
    }
  }, [audio, onAudioErrorChange])

  const interact = useCallback((x: number, z: number) => {
    if (dialogueBusy.current) return
    const [logicalX, logicalZ] = fromChapter01WorldPoint(x, z)
    const interaction = getScene02Interaction(logicalX, logicalZ, state)
    if (!interaction) return
    if (interaction.id === 'injured-soldier') {
      dispatch({ type: 'assist-started' })
      setCameraDipToken((token) => token + 1)
      startDialogue(
        SCENE02_FIRST_STRIKE_DIALOGUE.helpInjured.slice(0, 2),
        undefined,
        true,
      )
      return
    }
    if (interaction.id === 'radio') {
      dispatch({ type: 'radio-inspected' })
      audio.playRadioStatic()
      startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.radioOptional)
      return
    }
    dispatch({
      type: interaction.id === 'operations-door'
        ? 'operations-door-opened'
        : 'exit-door-opened',
    })
  }, [audio, dispatch, startDialogue, state])

  const onBuildingExited = useCallback(() => {
    dispatch({ type: 'building-exited' })
  }, [dispatch])
  const onLookAtAircraft = useCallback(() => {
    dispatch({ type: 'cinematic-started' })
    if (document.pointerLockElement) document.exitPointerLock()
  }, [dispatch])
  const onReturnedToBuilding = useCallback(() => {
    dispatch({ type: 'returned-to-building' })
  }, [dispatch])
  const onInjuredSoldierSecured = useCallback(() => {
    dispatch({ type: 'injured-soldier-secured' })
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.helpInjured.slice(2))
  }, [dispatch, startDialogue])
  const onCommunicationsReached = useCallback(() => {
    dispatch({ type: 'communications-reached' })
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.communications)
  }, [dispatch, startDialogue])
  const onReturnedToOperations = useCallback(() => {
    dispatch({ type: 'returned-to-operations' })
  }, [dispatch])
  const onOperationsDoorClosed = useCallback(() => {
    dispatch({ type: 'operations-door-closed' })
  }, [dispatch])
  const onExteriorReached = useCallback(() => {
    dispatch({ type: 'exterior-reached' })
  }, [dispatch])
  const onRegrouped = useCallback(() => {
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.regroup, () => {
      dispatch({ type: 'regrouped' })
      window.dispatchEvent(new CustomEvent(CH01_SC02_COMPLETE_EVENT, {
        detail: { from: 'CH01_SC02_FIRST_STRIKE', to: CH01_SC03_TRANSITION_TARGET },
      }))
      onComplete()
    })
  }, [dispatch, onComplete, startDialogue])

  const onCinematicImpact = useCallback(() => {
    dispatch({ type: 'airfield-impact' })
    dispatch({ type: 'first-impact' })
    setCameraShakeToken((token) => token + 1)
    audio.playFirstImpact()
  }, [audio, dispatch])
  const onCinematicComplete = useCallback(() => {
    dispatch({ type: 'cinematic-completed' })
    audio.stopAircraftApproach()
    audio.playSecondaryImpact()
    audio.playDistantShouts()
    dispatch({ type: 'secondary-impact' })
    setCameraShakeToken((token) => token + 1)
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.attackReaction, undefined, true)
  }, [audio, dispatch, startDialogue])

  const resolvePosition = useCallback((
    worldX: number,
    worldZ: number,
    worldDeltaX: number,
    worldDeltaZ: number,
  ) => resolveChapter01WorldMovement(
    worldX,
    worldZ,
    worldDeltaX,
    worldDeltaZ,
    (x, z, deltaX, deltaZ) => moveScene02Position(
      x,
      z,
      deltaX,
      deltaZ,
      { operationsDoorOpen: state.operationsDoorOpen },
    ),
  ), [
    state.operationsDoorOpen,
  ])
  const onPointerLock = useCallback((locked: boolean) => {
    setPointerLocked(locked)
    if (locked) setPointerError(null)
  }, [])
  const onPointerLockError = useCallback((message: string) => setPointerError(message), [])
  const onPrompt = useCallback((next: string | null) => setPrompt(next), [])
  const onTarget = useCallback((next: Scene02InteractableId | null) => setActiveTarget(next), [])
  const onInteriorFocusChange = useCallback((next: 'ADMIN-01' | 'COMMS-01' | null) => {
    setActiveInteriorId(next)
  }, [])
  const onWaypointUpdate = useCallback((next: Scene02WaypointStatus | null) => {
    setWaypoint(next)
  }, [])
  const onEnvironmentError = useCallback((message: string) => {
    setEnvironmentError(message)
  }, [])
  const eyeHeightResolver = useCallback((x: number, z: number) => {
    const [logicalX, logicalZ] = fromChapter01WorldPoint(x, z)
    const interiorId = getFayidInteriorFocus(logicalX, logicalZ, ALTERNATIVE_NAVIGATION_LAYOUT)
    if (interiorId === 'ADMIN-01') {
      return toChapter01WorldHeight(OPERATIONS_ORIGIN[1] + 1.65)
    }
    if (interiorId === 'COMMS-01') return toChapter01WorldHeight(0.25 + 1.65)
    return toChapter01WorldHeight(1.65)
  }, [])
  const canMove = !incapacitated &&
    state.phase !== 'complete' &&
    state.phase !== 'cinematic' &&
    !(state.phase === 'aircraft-approach' && state.aircraftHeard) &&
    (!dialogue || dialogueAllowsMovement)

  return (
    <main lang="ar" dir="rtl" style={ui.root}>
      <Canvas
        shadows
        camera={{
          fov: 72,
          near: 0.05,
          far: 5000,
          position: [
            SCENE02_WORLD_START[0],
            SCENE02_WORLD_START_HEIGHT,
            SCENE02_WORLD_START[1],
          ],
        }}
        dpr={[1, 1.5]}
        style={{ ...ui.canvas, pointerEvents: state.phase === 'complete' ? 'none' : 'auto' }}
        gl={{ antialias: true, alpha: false, ...FAYID_RENDERER_SETTINGS }}
      >
        <Scene02World
          state={state}
          speaker={currentLine?.speaker ?? null}
          activeTarget={activeTarget}
          activeInteriorId={activeInteriorId}
          onEnvironmentError={onEnvironmentError}
          onHazardWarning={playDangerWarning}
          onHazardExplosion={onHazardExplosion}
          onPlayerDamage={applyPlayerDamage}
          incapacitated={incapacitated}
        />
        {state.phase === 'cinematic' && (
          <CinematicCameraSequence
            onImpact={onCinematicImpact}
            onComplete={onCinematicComplete}
          />
        )}
        <FirstPersonController
          onInteract={interact}
          onPointerLock={onPointerLock}
          onPointerLockError={onPointerLockError}
          activateAudio={activateAudio}
          canMove={canMove}
          canLook={state.phase !== 'cinematic'}
          initialPosition={SCENE02_WORLD_START}
          positionResolver={resolvePosition}
          eyeHeightResolver={eyeHeightResolver}
          movementScale={state.assistingSoldier ? 0.62 : 1}
          cameraShakeToken={cameraShakeToken}
          cameraDipToken={cameraDipToken}
        />
        <Scene02InteractionProbe
          state={state}
          dialogueActive={dialogue !== null || incapacitated}
          onPrompt={onPrompt}
          onTarget={onTarget}
          onWaypointUpdate={onWaypointUpdate}
          onLookAtAircraft={onLookAtAircraft}
          onBuildingExited={onBuildingExited}
          onReturnedToBuilding={onReturnedToBuilding}
          onInjuredSoldierSecured={onInjuredSoldierSecured}
          onCommunicationsReached={onCommunicationsReached}
          onReturnedToOperations={onReturnedToOperations}
          onOperationsDoorClosed={onOperationsDoorClosed}
          onExteriorReached={onExteriorReached}
          onRegrouped={onRegrouped}
          onInteriorFocusChange={onInteriorFocusChange}
        />
      </Canvas>

      <div style={ui.location} aria-label="الموقع والتاريخ">
        <span>FAYID AIR BASE</span>
        <span dir="ltr" style={ui.date}>5 JUNE 1967</span>
      </div>
      {state.objective !== 'complete' && (
        <section style={ui.objective} aria-live="polite">
          <p style={ui.objectiveTitle}>الهدف الحالي</p>
          <p style={ui.objectiveText}>{objectiveText(state.objective)}</p>
        </section>
      )}
      {waypoint && state.phase !== 'complete' && (
        <div
          style={ui.navigation}
          role="status"
          aria-label={`اتجاه ${waypoint.label}`}
        >
          <span
            aria-hidden="true"
            style={{
              ...ui.navigationArrow,
              transform: `rotate(${waypoint.angle * 180 / Math.PI}deg)`,
            }}
          >
            ↑
          </span>
          <span style={ui.navigationText}>
            {waypoint.label} · {Math.round(waypoint.distance)} م
          </span>
        </div>
      )}
      {!incapacitated && (
        <section style={ui.health} aria-label={`صحة صلاح: ${health} من ${SCENE02_SURVIVAL_CONFIG.initialHealth}`}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span>صحة صلاح</span>
            <strong>{health}%</strong>
          </div>
          <div
            style={ui.healthTrack}
            role="progressbar"
            aria-label="الصحة"
            aria-valuemin={0}
            aria-valuemax={SCENE02_SURVIVAL_CONFIG.initialHealth}
            aria-valuenow={health}
          >
            <div
              style={{
                background: health <= 30 ? '#bd5142' : '#9d9b69',
                height: '100%',
                transition: 'width 180ms ease-out, background-color 180ms ease-out',
                width: `${health}%`,
              }}
            />
          </div>
        </section>
      )}
      {!dialogue && prompt && state.phase !== 'complete' && (
        <div style={ui.prompt}>{prompt}</div>
      )}
      {!pointerLocked && !dialogue && state.phase !== 'cinematic' && state.phase !== 'complete' && (
        <div style={ui.hint}>انقر داخل المشهد لتحريك النظر — الحركة: W A S D — التفاعل: E</div>
      )}
      {currentLine && (
        <section style={ui.subtitles} aria-live="assertive" aria-atomic="true">
          <span style={ui.subtitleLabel}>{speakerLabel(currentLine.speaker)}</span>
          <p style={ui.subtitleText}>{currentLine.arabic}</p>
        </section>
      )}
      {(pointerError || audioError || environmentError) && (
        <div style={ui.error} role="status">
          {pointerError ?? audioError ?? environmentError}
        </div>
      )}
      {damageFlashToken > 0 && !incapacitated && (
        <>
          <style>{'@keyframes scene02DamageFlash { from { opacity: .3; } to { opacity: 0; } }'}</style>
          <div
            key={damageFlashToken}
            aria-hidden="true"
            style={{
              animation: 'scene02DamageFlash 520ms ease-out forwards',
              background: 'radial-gradient(ellipse, transparent 38%, rgba(161, 35, 25, .48) 100%)',
              inset: 0,
              pointerEvents: 'none',
              position: 'absolute',
              zIndex: 4,
            }}
          />
        </>
      )}
      {incapacitated && (
        <section style={ui.death} role="alert" aria-live="assertive">
          <h1>صلاح فقد القدرة على المتابعة</h1>
          <p>سيُعاد بدء المشهد الثاني من بدايته.</p>
        </section>
      )}
    </main>
  )
}

