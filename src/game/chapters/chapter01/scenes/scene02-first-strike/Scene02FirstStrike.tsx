import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { MathUtils } from 'three'
import type { Group, PointLight } from 'three'
import {
  FirstPersonController,
  OperationsRoom,
  RoomLighting,
} from '../scene01-fayid-operations/Scene01Operations'
import {
  FayidNpcAssetsProvider,
  FayidNpcCharacter,
} from '../../../../../world/fayid/FayidNpcPopulation'
import {
  EMITTER_PRESETS,
  ParticleEmitter,
} from '../../../../../world/effects/ParticleEffects'
import type { Scene02Audio } from './scene02FirstStrikeAudio'
import {
  createScene02State,
  getScene02Interaction,
  hasReachedInjuredSoldierSafePosition,
  hasReachedScene02Exterior,
  hasReachedScene02Radio,
  hasReachedScene02Regroup,
  isScene02SafeCorridorPosition,
  moveScene02Position,
  reduceScene02State,
} from './scene02FirstStrikeState'
import type {
  Scene02DialogueLine,
  Scene02Speaker,
} from './scene02FirstStrikeDialogue'
import { SCENE02_FIRST_STRIKE_DIALOGUE } from './scene02FirstStrikeDialogue'
import type { Scene02InteractableId, Scene02State } from './scene02FirstStrikeState'

export const CH01_SC02_COMPLETE_EVENT = 'october73:scene-transition'
export const CH01_SC03_TRANSITION_TARGET = 'CH01_SC03_NO_CLEAR_ORDERS'

const SCENE02_START = [0, -8.15] as const
const DUST_POSITION = [0.68, 0.1, -5.42] as const
const EXTERIOR_SMOKE_POSITION = [-3.6, 0, -14.1] as const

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
}

function objectiveText(objective: Scene02State['objective']) {
  switch (objective) {
    case 'move-away-windows':
      return 'ابتعد عن فتحة الممر واتجه إلى الجزء المحمي.'
    case 'help-injured':
      return 'ساعد الجندي المصاب ثم اسنده إلى موضع آمن.'
    case 'check-communications':
      return 'اتجه إلى منطقة الاتصالات واستمع لما يحاول العاملون معرفته.'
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

function ExitDoor({ open }: { open: boolean }) {
  return (
    <group position={[-0.97, 0, -8.94]} rotation={[0, open ? -Math.PI / 2 : 0, 0]}>
      <mesh position={[0.94, 1.27, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.88, 2.54, 0.09]} />
        <meshStandardMaterial color="#76583a" roughness={0.9} />
      </mesh>
      <mesh position={[1.68, 1.28, 0.06]}>
        <sphereGeometry args={[0.045, 8, 6]} />
        <meshStandardMaterial color="#b39766" metalness={0.35} roughness={0.65} />
      </mesh>
    </group>
  )
}

function RadioStation() {
  return (
    <group position={[3.55, 0, -1.15]}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.55, 0.14, 0.9]} />
        <meshStandardMaterial color="#654a32" roughness={0.9} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.35, 0]} castShadow>
          <boxGeometry args={[0.12, 0.7, 0.72]} />
          <meshStandardMaterial color="#74563a" roughness={0.92} />
        </mesh>
      ))}
      <mesh position={[-0.14, 0.86, -0.02]} rotation={[0.05, 0.08, 0]}>
        <boxGeometry args={[0.4, 0.24, 0.28]} />
        <meshStandardMaterial color="#45483e" roughness={0.88} />
      </mesh>
      <mesh position={[0.12, 1.03, -0.02]}>
        <cylinderGeometry args={[0.012, 0.012, 0.34, 6]} />
        <meshStandardMaterial color="#3e443b" roughness={0.8} />
      </mesh>
      <mesh position={[0.34, 0.86, 0.05]}>
        <boxGeometry args={[0.2, 0.035, 0.25]} />
        <meshStandardMaterial color="#d2c49b" roughness={0.98} />
      </mesh>
    </group>
  )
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

function ExteriorArea({ showSmoke }: { showSmoke: boolean }) {
  return (
    <group>
      <mesh position={[0, -0.12, -14.3]} receiveShadow>
        <boxGeometry args={[17, 0.18, 10.2]} />
        <meshStandardMaterial color="#9d8a6c" roughness={1} />
      </mesh>
      <mesh position={[-4.8, 0.32, -16.8]} castShadow>
        <boxGeometry args={[1.5, 0.62, 1.05]} />
        <meshStandardMaterial color="#77705f" roughness={1} />
      </mesh>
      <mesh position={[-4.8, 0.66, -16.8]}>
        <boxGeometry args={[1.46, 0.06, 1.01]} />
        <meshStandardMaterial color="#665d4d" roughness={0.98} />
      </mesh>
      {showSmoke && (
        <ParticleEmitter
          position={EXTERIOR_SMOKE_POSITION}
          preset={EMITTER_PRESETS.smoke}
          seed={17}
        />
      )}
    </group>
  )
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
    const actorGroup = helper.current
    if (actorGroup) {
      const helperZ = state.injuredSoldierSafe ? -7.15 : state.assistingSoldier ? -6.45 : -3.25
      actorGroup.position.z = MathUtils.damp(actorGroup.position.z, helperZ, 1.2, delta)
    }
    const injuredGroup = injured.current
    if (injuredGroup) {
      const injuredX = state.assistingSoldier ? MathUtils.clamp(camera.position.x, -0.55, 0.55) : 0
      const injuredZ = state.assistingSoldier
        ? Math.max(-7.25, camera.position.z + 0.95)
        : state.injuredSoldierSafe
          ? -7.15
          : -6.25
      injuredGroup.position.x = MathUtils.damp(injuredGroup.position.x, injuredX, 1.5, delta)
      injuredGroup.position.z = MathUtils.damp(injuredGroup.position.z, injuredZ, 1.5, delta)
    }
  })
  return (
    <FayidNpcAssetsProvider>
      <FayidNpcCharacter
        id="CH01-SC02-DUTY-OFFICER"
        role="officer"
        position={[-2.2, 0, -2.45]}
        facing={0}
        variation={1}
        motion={speaker === 'officer' ? 'talk' : state.impactTriggered ? 'turn' : 'work'}
      />
      <FayidNpcCharacter
        id="CH01-SC02-RADIO-OPERATOR"
        role="radio-operator"
        position={[3.55, 0, -1.45]}
        facing={Math.PI}
        variation={2}
        motion={speaker === 'radio-operator' ? 'talk' : 'radio'}
        carry="radio"
      />
      <group ref={injured} position={[0, 0, -6.25]}>
        <FayidNpcCharacter
          id="CH01-SC02-INJURED-SOLDIER"
          role="soldier"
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
          position={[0, 0, 0]}
          facing={Math.PI}
          variation={3}
          motion={state.assistingSoldier ? 'walk' : speaker === 'soldier' ? 'talk' : 'turn'}
        />
      </group>
      <FayidNpcCharacter
        id="CH01-SC02-REGROUP-OFFICER"
        role="officer"
        position={[2.35, 0, -15.2]}
        facing={Math.PI}
        variation={0}
        motion={speaker === 'officer' ? 'talk' : 'turn'}
      />
      <FayidNpcCharacter
        id="CH01-SC02-REGROUP-SOLDIER"
        role="soldier"
        position={[3.15, 0, -15.8]}
        facing={Math.PI}
        variation={5}
        motion={speaker === 'soldier' || speaker === 'salah' ? 'talk' : 'idle'}
      />
      <FayidNpcCharacter
        id="CH01-SC02-REGROUP-SOLDIER-2"
        role="soldier"
        position={[1.48, 0, -15.95]}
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
}: {
  state: Scene02State
  speaker: Scene02Speaker | null
  activeTarget: Scene02InteractableId | null
}) {
  const targetPosition = activeTarget === 'injured-soldier'
    ? [0, 1, -6.25] as const
    : activeTarget === 'radio'
      ? [3.55, 1.1, -1.15] as const
      : activeTarget === 'exit-door'
        ? [0, 1.2, -8.7] as const
        : null
  return (
    <>
      <RoomLighting />
      <OperationsRoom activeTarget={null} />
      <EmergencyLighting damaged={state.secondaryImpactTriggered} />
      {targetPosition && (
        <pointLight
          position={targetPosition}
          color="#fff1d2"
          intensity={0.16}
          distance={2.2}
          decay={2}
        />
      )}
      <CorridorDamage damaged={state.secondaryImpactTriggered} />
      <ExitDoor open={state.exitDoorOpen} />
      <RadioStation />
      <ExteriorArea showSmoke={state.secondaryImpactTriggered} />
      {state.secondaryImpactTriggered && (
        <ParticleEmitter
          position={DUST_POSITION}
          preset={EMITTER_PRESETS.dustTrail}
          seed={42}
        />
      )}
      <Scene02Actors state={state} speaker={speaker} />
    </>
  )
}

function Scene02InteractionProbe({
  state,
  dialogueActive,
  onPrompt,
  onTarget,
  onSafePositionReached,
  onInjuredSoldierSecured,
  onCommunicationsReached,
  onExteriorReached,
  onRegrouped,
}: {
  state: Scene02State
  dialogueActive: boolean
  onPrompt: (prompt: string | null) => void
  onTarget: (target: Scene02InteractableId | null) => void
  onSafePositionReached: () => void
  onInjuredSoldierSecured: () => void
  onCommunicationsReached: () => void
  onExteriorReached: () => void
  onRegrouped: () => void
}) {
  const camera = useThree((three) => three.camera)
  const elapsed = useRef(0)
  const currentPrompt = useRef<string | null>(null)
  const currentTarget = useRef<Scene02InteractableId | null>(null)
  const triggered = useRef({
    safePosition: false,
    injuredSoldier: false,
    communications: false,
    exterior: false,
    regrouped: false,
  })

  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.12) return
    elapsed.current = 0
    if (!dialogueActive) {
      if (!triggered.current.safePosition && state.impactTriggered &&
        state.phase === 'react-to-strike' &&
        isScene02SafeCorridorPosition(camera.position.x, camera.position.z)) {
        triggered.current.safePosition = true
        onSafePositionReached()
      } else if (!triggered.current.injuredSoldier && state.assistingSoldier &&
        hasReachedInjuredSoldierSafePosition(camera.position.z)) {
        triggered.current.injuredSoldier = true
        onInjuredSoldierSecured()
      } else if (!triggered.current.communications && state.phase === 'communications' &&
        hasReachedScene02Radio(camera.position.x, camera.position.z)) {
        triggered.current.communications = true
        onCommunicationsReached()
      } else if (!triggered.current.exterior && state.phase === 'exit-building' &&
        hasReachedScene02Exterior(camera.position.x, camera.position.z)) {
        triggered.current.exterior = true
        onExteriorReached()
      } else if (!triggered.current.regrouped && state.phase === 'regroup' &&
        hasReachedScene02Regroup(camera.position.x, camera.position.z)) {
        triggered.current.regrouped = true
        onRegrouped()
      }
    }

    const interaction = dialogueActive || state.assistingSoldier
      ? null
      : getScene02Interaction(camera.position.x, camera.position.z, state)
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
}: {
  audio: Scene02Audio
  audioError: string | null
  onAudioErrorChange: (error: string | null) => void
  onComplete: () => void
}) {
  const [state, setState] = useState(createScene02State)
  const [cameraShakeToken, setCameraShakeToken] = useState(0)
  const [cameraDipToken, setCameraDipToken] = useState(0)
  const [dialogue, setDialogue] = useState<readonly Scene02DialogueLine[] | null>(null)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [dialogueAllowsMovement, setDialogueAllowsMovement] = useState(false)
  const [prompt, setPrompt] = useState<string | null>(null)
  const [activeTarget, setActiveTarget] = useState<Scene02InteractableId | null>(null)
  const [pointerLocked, setPointerLocked] = useState(false)
  const [pointerError, setPointerError] = useState<string | null>(null)
  const dialogueBusy = useRef(false)
  const dialogueCompletion = useRef<(() => void) | null>(null)
  const currentLine = dialogue?.[dialogueIndex] ?? null
  const dispatch = useCallback((event: Parameters<typeof reduceScene02State>[1]) => {
    setState((current) => reduceScene02State(current, event))
  }, [])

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
    const timeout = window.setTimeout(() => {
      dispatch({ type: 'first-impact' })
      setCameraShakeToken((token) => token + 1)
      audio.playFirstImpact()
      startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.firstImpact, undefined, true)
    }, 850)
    return () => window.clearTimeout(timeout)
  }, [audio, dispatch, startDialogue])

  useEffect(() => {
    if (!state.impactTriggered || state.secondaryImpactTriggered) return
    const timeout = window.setTimeout(() => {
      dispatch({ type: 'secondary-impact' })
      setCameraShakeToken((token) => token + 1)
      audio.playSecondaryImpact()
    }, 3600)
    return () => window.clearTimeout(timeout)
  }, [audio, dispatch, state.impactTriggered, state.secondaryImpactTriggered])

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

  useEffect(() => () => audio.dispose(), [audio])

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
    const interaction = getScene02Interaction(x, z, state)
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
    dispatch({ type: 'exit-door-opened' })
  }, [audio, dispatch, startDialogue, state])

  const onSafePositionReached = useCallback(() => {
    dispatch({ type: 'safe-position-reached' })
  }, [dispatch])
  const onInjuredSoldierSecured = useCallback(() => {
    dispatch({ type: 'injured-soldier-secured' })
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.helpInjured.slice(2))
  }, [dispatch, startDialogue])
  const onCommunicationsReached = useCallback(() => {
    dispatch({ type: 'communications-reached' })
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.communications)
  }, [dispatch, startDialogue])
  const onExteriorReached = useCallback(() => {
    dispatch({ type: 'exterior-reached' })
  }, [dispatch])
  const onRegrouped = useCallback(() => {
    startDialogue(SCENE02_FIRST_STRIKE_DIALOGUE.regroup, () => {
      dispatch({ type: 'regrouped' })
      window.dispatchEvent(new CustomEvent(CH01_SC02_COMPLETE_EVENT, {
        detail: { from: 'CH01_SC02_FIRST_STRIKE', to: CH01_SC03_TRANSITION_TARGET },
      }))
      audio.dispose()
      onComplete()
    })
  }, [audio, dispatch, onComplete, startDialogue])

  const resolvePosition = useCallback((
    x: number,
    z: number,
    deltaX: number,
    deltaZ: number,
  ) => moveScene02Position(x, z, deltaX, deltaZ, { exitDoorOpen: state.exitDoorOpen }), [
    state.exitDoorOpen,
  ])
  const onPointerLock = useCallback((locked: boolean) => {
    setPointerLocked(locked)
    if (locked) setPointerError(null)
  }, [])
  const onPointerLockError = useCallback((message: string) => setPointerError(message), [])
  const onPrompt = useCallback((next: string | null) => setPrompt(next), [])
  const onTarget = useCallback((next: Scene02InteractableId | null) => setActiveTarget(next), [])
  const canMove = state.phase !== 'complete' && (!dialogue || dialogueAllowsMovement)

  return (
    <main lang="ar" dir="rtl" style={ui.root}>
      <Canvas
        shadows
        camera={{ fov: 72, near: 0.05, far: 60, position: [SCENE02_START[0], 1.65, SCENE02_START[1]] }}
        dpr={[1, 1.5]}
        style={{ ...ui.canvas, pointerEvents: state.phase === 'complete' ? 'none' : 'auto' }}
        gl={{ antialias: true, alpha: false }}
      >
        <Scene02World
          state={state}
          speaker={currentLine?.speaker ?? null}
          activeTarget={activeTarget}
        />
        <FirstPersonController
          onInteract={interact}
          onPointerLock={onPointerLock}
          onPointerLockError={onPointerLockError}
          activateAudio={activateAudio}
          canMove={canMove}
          initialPosition={SCENE02_START}
          positionResolver={resolvePosition}
          movementScale={state.assistingSoldier ? 0.62 : 1}
          cameraShakeToken={cameraShakeToken}
          cameraDipToken={cameraDipToken}
        />
        <Scene02InteractionProbe
          state={state}
          dialogueActive={dialogue !== null}
          onPrompt={onPrompt}
          onTarget={onTarget}
          onSafePositionReached={onSafePositionReached}
          onInjuredSoldierSecured={onInjuredSoldierSecured}
          onCommunicationsReached={onCommunicationsReached}
          onExteriorReached={onExteriorReached}
          onRegrouped={onRegrouped}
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
      {!dialogue && prompt && state.phase !== 'complete' && (
        <div style={ui.prompt}>{prompt}</div>
      )}
      {!pointerLocked && !dialogue && state.phase !== 'complete' && (
        <div style={ui.hint}>انقر داخل المشهد لتحريك النظر — الحركة: W A S D — التفاعل: E</div>
      )}
      {currentLine && (
        <section style={ui.subtitles} aria-live="assertive" aria-atomic="true">
          <span style={ui.subtitleLabel}>{speakerLabel(currentLine.speaker)}</span>
          <p style={ui.subtitleText}>{currentLine.arabic}</p>
        </section>
      )}
      {(pointerError || audioError) && (
        <div style={ui.error} role="status">{pointerError ?? audioError}</div>
      )}
    </main>
  )
}

