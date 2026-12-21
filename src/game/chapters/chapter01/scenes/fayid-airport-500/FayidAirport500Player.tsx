/* eslint-disable react-hooks/immutability */
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Group, MathUtils, Vector3 } from 'three'
import { CharacterModel } from '../../../../characters/CharacterModel'
import { FAYID_500_FACILITIES, FAYID_500_BOUNDS } from '../../../../../world/fayid/Fayid500Plan'
import type { Fayid500InteractionTarget } from './FayidAirport500Interactions'

export type Fayid500CameraMode = 'first-person' | 'third-person'

type PlayerProps = {
  quality: 'high' | 'medium' | 'low'
  cameraMode: Fayid500CameraMode
  onCameraModeChange: (mode: Fayid500CameraMode) => void
  onInteraction: (nearbyId: string | null) => void
  onNearbyChange: (nearbyId: string | null) => void
  interactionTargets: readonly Fayid500InteractionTarget[]
  cinematicActive: boolean
  onCinematicChange: (active: boolean) => void
  onPositionChange?: (x: number, z: number) => void
  cinematicCamera?: { position: [number, number, number]; target: [number, number, number] } | null
}

const SPAWN = new Vector3(-100, 0, 170)
const EYE_HEIGHT = 1.72
const CONTROLLED_BUILDINGS = FAYID_500_FACILITIES.filter(({ id }) =>
  id !== 'RUNWAY-01' && id !== 'TAXI-01' && id !== 'APRON-01')

export function isFayid500BuildingCollision(x: number, z: number, radius = 0.42): boolean {
  return CONTROLLED_BUILDINGS.some(({ center, footprint }) =>
    Math.abs(x - center[0]) <= footprint[0] / 2 + radius &&
    Math.abs(z - center[1]) <= footprint[1] / 2 + radius)
}

export function resolveFayid500PlayerPosition(
  currentX: number,
  currentZ: number,
  deltaX: number,
  deltaZ: number,
): readonly [number, number] {
  let nextX = currentX + deltaX
  let nextZ = currentZ + deltaZ
  nextX = MathUtils.clamp(nextX, FAYID_500_BOUNDS.minX + 1, FAYID_500_BOUNDS.maxX - 1)
  nextZ = MathUtils.clamp(nextZ, FAYID_500_BOUNDS.minZ + 1, FAYID_500_BOUNDS.maxZ - 1)

  if (!isFayid500BuildingCollision(nextX, currentZ)) currentX = nextX
  if (!isFayid500BuildingCollision(currentX, nextZ)) currentZ = nextZ

  // North perimeter fence, with the -100 m gate as the only opening.
  if (currentZ > 218.9 && !(currentX >= -112.5 && currentX <= -87.5)) {
    currentZ = 218.9
  }
  return [currentX, currentZ]
}

function MissionAndInteractionHud({
  nearby,
  missionComplete,
  cinematicActive,
  cameraMode,
  objective,
  onRestoreCheckpoint,
}: {
  nearby: string | null
  missionComplete: boolean
  cinematicActive: boolean
  cameraMode: Fayid500CameraMode
  objective?: string
  onRestoreCheckpoint?: () => void
}) {
  return (
    <aside
      lang="ar"
      dir="rtl"
      style={{
        position: 'absolute',
        left: 12,
        bottom: 12,
        zIndex: 5,
        maxWidth: 380,
        color: '#f4ecd9',
        background: '#171611d9',
        padding: '9px 12px',
        font: '13px Tahoma, Arial, sans-serif',
      }}
    >
      <div>الوضع: {cameraMode === 'first-person' ? 'منظور الشخص الأول' : 'منظور الشخص الثالث'} — V للتبديل</div>
      {cinematicActive
        ? <div>جولة عرض: السيطرة مؤقتًا متوقفة</div>
        : missionComplete
          ? <div>اكتملت المهمة الحالية.</div>
          : <div>{objective ?? 'الهدف: توجّه إلى مبنى الإدارة في (0, 90)'}</div>}
      {nearby && <div>اضغط E للتفاعل: {nearby}</div>}
      <div>WASD للحركة — Shift للجري — Esc لتحرير المؤشر</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 44px)', gap: 4, marginTop: 8 }}>
        <button type="button" aria-label="move forward" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW' }))}>W</button>
        <button type="button" aria-label="move left" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA' }))}>A</button>
        <button type="button" aria-label="move backward" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyS' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyS' }))}>S</button>
        <button type="button" aria-label="move right" onPointerDown={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD' }))} onPointerUp={() => window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyD' }))}>D</button>
      </div>
      {onRestoreCheckpoint && !missionComplete && (
        <button type="button" onClick={onRestoreCheckpoint} style={{ marginTop: 8 }}>
          استعادة نقطة التقدم
        </button>
      )}
    </aside>
  )
}

export function FayidAirport500Hud(props: Parameters<typeof MissionAndInteractionHud>[0]) {
  return <MissionAndInteractionHud {...props} />
}

export function FayidAirport500Player({
  cameraMode,
  onCameraModeChange,
  onInteraction,
  onNearbyChange,
  interactionTargets,
  cinematicActive,
  onCinematicChange,
  onPositionChange,
  cinematicCamera,
}: PlayerProps) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const player = useRef(SPAWN.clone())
  const yaw = useRef(0)
  const playerYaw = useRef(0)
  const characterGroup = useRef<Group>(null)
  const keys = useRef(new Set<string>())
  const previousNearby = useRef<string | null>(null)
  const [movingAction, setMovingAction] = useState<'idle' | 'walk' | 'run'>('idle')
  const [nearby, setNearby] = useState<string | null>(null)
  const forward = useMemo(() => new Vector3(), [])
  const right = useMemo(() => new Vector3(), [])
  const movement = useMemo(() => new Vector3(), [])

  useEffect(() => {
    camera.rotation.order = 'YXZ'
    camera.rotation.set(0, 0, 0)
    const onMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return
      yaw.current -= event.movementX * 0.0022
      const nextPitch = MathUtils.clamp(
        camera.rotation.x - event.movementY * 0.0022,
        -Math.PI / 2 + 0.03,
        Math.PI / 2 - 0.03,
      )
      camera.rotation.set(nextPitch, yaw.current, 0)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      keys.current.add(event.code)
      if (event.code === 'KeyV' && !event.repeat) {
        onCameraModeChange(cameraMode === 'first-person' ? 'third-person' : 'first-person')
      }
      if (event.code === 'KeyC' && !event.repeat) {
        onCinematicChange(!cinematicActive)
      }
      if (event.code === 'KeyE' && !event.repeat) onInteraction(nearby)
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight'].includes(event.code)) {
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.code)
    const onCanvasClick = () => {
      if (document.pointerLockElement !== canvas) {
        const request = canvas.requestPointerLock()
        if (request instanceof Promise) void request
      }
    }
    const onBlur = () => keys.current.clear()

    canvas.addEventListener('click', onCanvasClick)
    document.addEventListener('mousemove', onMouseMove)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      canvas.removeEventListener('click', onCanvasClick)
      document.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [camera, cameraMode, canvas, cinematicActive, nearby, onCameraModeChange, onCinematicChange, onInteraction])

  useFrame((_state, delta) => {
    if (!cinematicActive) {
      const running = keys.current.has('ShiftLeft') || keys.current.has('ShiftRight')
      const speed = running ? 7.5 : 3.2
      forward.set(-Math.sin(yaw.current), 0, -Math.cos(yaw.current))
      right.set(Math.cos(yaw.current), 0, -Math.sin(yaw.current))
      movement.set(0, 0, 0)
      const forwardInput =
        Number(keys.current.has('KeyW') || keys.current.has('ArrowUp')) -
        Number(keys.current.has('KeyS') || keys.current.has('ArrowDown'))
      const sideInput =
        Number(keys.current.has('KeyD') || keys.current.has('ArrowRight')) -
        Number(keys.current.has('KeyA') || keys.current.has('ArrowLeft'))
      if (forwardInput || sideInput) {
        movement.addScaledVector(forward, forwardInput)
        movement.addScaledVector(right, sideInput)
        movement.normalize().multiplyScalar(speed * Math.min(delta, 0.05))
        const [nextX, nextZ] = resolveFayid500PlayerPosition(
          player.current.x,
          player.current.z,
          movement.x,
          movement.z,
        )
        player.current.x = nextX
        player.current.z = nextZ
        setMovingAction(running ? 'run' : 'walk')
      } else {
        setMovingAction('idle')
      }

      if (forwardInput || sideInput) {
        const desiredYaw = Math.atan2(movement.x, movement.z)
        playerYaw.current = MathUtils.damp(
          playerYaw.current,
          desiredYaw,
          12,
          Math.min(delta, 0.05),
        )
      }
    } else {
      setMovingAction('idle')
    }

    player.current.y = 0
    const nearest = interactionTargets
      .map((target) => ({
        id: target.id,
        distance: Math.hypot(
          player.current.x - target.position[0],
          player.current.z - target.position[1],
        ),
        radius: target.radius,
      }))
      .filter((target) => target.distance <= target.radius)
      .sort((a, b) => a.distance - b.distance)[0]
    const nextNearby = nearest?.id ?? null
    setNearby((current) => current === nextNearby ? current : nextNearby)
    if (previousNearby.current !== nextNearby) {
      previousNearby.current = nextNearby
      onNearbyChange(nextNearby)
    }

    onPositionChange?.(player.current.x, player.current.z)

    ;(window as unknown as { __phase9PlayerDiagnostics: unknown }).__phase9PlayerDiagnostics = {
      position: [player.current.x, player.current.y, player.current.z],
      yaw: yaw.current,
      cameraMode,
      cinematicActive,
      nearby,
    }

    if (cinematicCamera) {
      const shot = cinematicCamera
      const shotPosition = new Vector3(...shot.position)
      camera.position.lerp(shotPosition, 1 - Math.pow(0.001, delta))
      camera.lookAt(...shot.target)
    } else if (cameraMode === 'first-person') {
      camera.position.set(player.current.x, EYE_HEIGHT, player.current.z)
      camera.rotation.set(camera.rotation.x, yaw.current, 0)
      camera.rotation.order = 'YXZ'
    } else {
      const eye = new Vector3(
        player.current.x - Math.sin(yaw.current) * 5.5,
        3.2,
        player.current.z - Math.cos(yaw.current) * 5.5,
      )
      camera.position.lerp(eye, 1 - Math.pow(0.001, delta))
      camera.lookAt(player.current.x, 1.25, player.current.z)
    }

    if (characterGroup.current) {
      characterGroup.current.position.set(player.current.x, 0, player.current.z)
      characterGroup.current.rotation.y = playerYaw.current
    }
  })

  const characterAction = movingAction === 'idle' ? null : movingAction
  return (
    <group ref={characterGroup}>
      <Suspense fallback={
        <mesh position={[0, 0.9, 0]} castShadow>
          <capsuleGeometry args={[0.35, 1.1, 6, 10]} />
          <meshStandardMaterial color="#6d7258" roughness={0.9} />
        </mesh>
      }>
        <CharacterModel
          actorId="FAYID-500-PLAYER"
          category="soldier"
          action={characterAction}
        />
      </Suspense>
    </group>
  )
}
