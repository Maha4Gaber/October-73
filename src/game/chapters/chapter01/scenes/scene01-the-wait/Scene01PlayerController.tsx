import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { FAYID_WALK_BOUNDS } from '../../../../../world/fayid/FayidMasterplan'
import {
  FAYID_PLAYER_RADIUS,
  getFayidInteriorFocus,
  getFayidInteriorFloorHeight,
  getFayidInteriorPassageAccessId,
  isFayidPositionBlocked,
  type FayidAccessibleBuildingId,
} from '../../../../../world/fayid/FayidNavigation'
import {
  SCENE01_POSITIONS,
  SCENE01_ROUTE_TRANSFORM,
} from './Scene01Config'
import { isScene01PositionBlocked, SCENE01_PLAYER_RADIUS } from './Scene01Navigation'

export type Scene01PlayerMode = 'seated' | 'entering' | 'exiting' | 'walking'
export type Scene01VehicleSoundEvent = 'door-open' | 'seat-enter' | 'seat-exit' | 'door-close'

type VehicleTransition = {
  from: Vector3
  to: Vector3
  fromRotation: Quaternion
  toRotation: Quaternion
  elapsed: number
  mode: 'entering' | 'exiting'
}

const WALK_SPEED = 2.8
const SPRINT_SPEED = 5.2
const WALK_FOOTSTEP_INTERVAL = 0.46
const SPRINT_FOOTSTEP_INTERVAL = 0.38
const MOVEMENT_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  'ShiftLeft', 'ShiftRight',
])

export function getScene01MovementInput(pressed: ReadonlySet<string>) {
  return {
    forward: Number(pressed.has('KeyW') || pressed.has('ArrowUp')) -
      Number(pressed.has('KeyS') || pressed.has('ArrowDown')),
    strafe: Number(pressed.has('KeyD') || pressed.has('ArrowRight')) -
      Number(pressed.has('KeyA') || pressed.has('ArrowLeft')),
  }
}

export function getScene01MovementSpeed(pressed: ReadonlySet<string>) {
  const { forward, strafe } = getScene01MovementInput(pressed)
  if (forward === 0 && strafe === 0) return 0
  return pressed.has('ShiftLeft') || pressed.has('ShiftRight')
    ? SPRINT_SPEED
    : WALK_SPEED
}

export function clampScene01PlayerPosition(x: number, z: number): readonly [number, number] {
  const boundedX = MathUtils.clamp(
    x,
    FAYID_WALK_BOUNDS.minX + SCENE01_PLAYER_RADIUS,
    FAYID_WALK_BOUNDS.maxX - SCENE01_PLAYER_RADIUS,
  )
  const boundedZ = MathUtils.clamp(
    z,
    FAYID_WALK_BOUNDS.minZ + SCENE01_PLAYER_RADIUS,
    FAYID_WALK_BOUNDS.maxZ - SCENE01_PLAYER_RADIUS,
  )
  return [boundedX, boundedZ]
}

export function Scene01PlayerController({
  onModeChange,
  onInteriorFocusChange,
  canExit,
  canEnter,
  canInteract,
  canMove,
  openDoorIds,
  groundHeightAt,
  onPointerLockChange,
  onPointerLockError,
  onInteract,
  onVehicleEntered,
  onVehicleSound,
  onFootstep,
}: {
  onModeChange: (mode: Scene01PlayerMode) => void
  onInteriorFocusChange?: (buildingId: FayidAccessibleBuildingId | null) => void
  canExit: boolean
  canEnter: boolean
  canInteract: boolean
  canMove: boolean
  openDoorIds: ReadonlySet<string>
  groundHeightAt: (x: number, z: number) => number
  onPointerLockChange: (locked: boolean) => void
  onPointerLockError: (message: string) => void
  onInteract: (position: Vector3) => void
  onVehicleEntered: () => void
  onVehicleSound: (event: Scene01VehicleSoundEvent) => void
  onFootstep: () => void
}) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const position = useRef(new Vector3())
  const mode = useRef<Scene01PlayerMode>('seated')
  const keys = useRef(new Set<string>())
  const vehicleTransition = useRef<VehicleTransition | null>(null)
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const movement = useRef(new Vector3())
  const footstepElapsed = useRef(0)
  const up = useRef(new Vector3(0, 1, 0))
  const activeInterior = useRef<FayidAccessibleBuildingId | null>(null)

  const updateInteriorFocus = useCallback((x: number, z: number) => {
    const nextInterior = getFayidInteriorFocus(x, z)
    if (activeInterior.current !== nextInterior) {
      activeInterior.current = nextInterior
      onInteriorFocusChange?.(nextInterior)
    }
    return nextInterior
  }, [onInteriorFocusChange])

  const beginExit = useCallback(() => {
    if (mode.current !== 'seated') return
    const [x, y, z] = SCENE01_POSITIONS.playerExit
    vehicleTransition.current = {
      from: camera.position.clone(),
      to: new Vector3(x, groundHeightAt(x, z) + y, z),
      fromRotation: camera.quaternion.clone(),
      toRotation: camera.quaternion.clone(),
      elapsed: 0,
      mode: 'exiting',
    }
    mode.current = 'exiting'
    onVehicleSound('door-open')
    onModeChange('exiting')
  }, [camera, groundHeightAt, onModeChange, onVehicleSound])

  const beginEnter = useCallback(() => {
    if (mode.current !== 'walking' || !canEnter) return
    const [x, y, z] = SCENE01_POSITIONS.playerStart
    vehicleTransition.current = {
      from: camera.position.clone(),
      to: new Vector3(x, groundHeightAt(x, z) + y, z),
      fromRotation: camera.quaternion.clone(),
      toRotation: new Quaternion().setFromEuler(new Euler(
        0,
        Math.PI + SCENE01_ROUTE_TRANSFORM.rotationY,
        0,
        'YXZ',
      )),
      elapsed: 0,
      mode: 'entering',
    }
    mode.current = 'entering'
    onVehicleSound('door-open')
    onModeChange('entering')
  }, [camera, canEnter, groundHeightAt, onModeChange, onVehicleSound])

  useLayoutEffect(() => {
    camera.rotation.reorder('YXZ')
    const [x, y, z] = SCENE01_POSITIONS.playerStart
    position.current.set(x, groundHeightAt(x, z) + y, z)
    camera.position.copy(position.current)
    camera.rotation.set(0, Math.PI + SCENE01_ROUTE_TRANSFORM.rotationY, 0)
    updateInteriorFocus(x, z)
    onModeChange('seated')
  }, [camera, groundHeightAt, onModeChange, updateInteriorFocus])

  useEffect(() => {
    const pressedKeys = keys.current
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'Escape' && document.pointerLockElement === canvas) {
        event.preventDefault()
        pressedKeys.clear()
        document.exitPointerLock()
        return
      }
      if (event.code === 'KeyE' && !event.repeat) {
        event.preventDefault()
        if (mode.current === 'seated' && canExit) beginExit()
        else if (mode.current === 'walking' && canEnter) beginEnter()
        else if (mode.current === 'walking' && canInteract) onInteract(position.current.clone())
        return
      }
      if (mode.current === 'walking' && canMove && MOVEMENT_KEYS.has(event.code)) {
        event.preventDefault()
        pressedKeys.add(event.code)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => pressedKeys.delete(event.code)
    const clearKeys = () => pressedKeys.clear()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)
    return () => {
      pressedKeys.clear()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [beginEnter, beginExit, canExit, canEnter, canInteract, canMove, onInteract, canvas])

  useEffect(() => {
    const reportLockError = (reason: unknown) => {
      const message = reason instanceof Error ? reason.message : String(reason)
      onPointerLockError(`تعذر تفعيل الماوس: ${message}`)
    }
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || !canMove || document.pointerLockElement === canvas) return
      try {
        const request = canvas.requestPointerLock()
        if (request instanceof Promise) {
          void request.catch(reportLockError)
        }
      } catch (reason) {
        reportLockError(reason)
      }
    }
    const onPointerMove = (event: PointerEvent) => {
      if (document.pointerLockElement !== canvas || !canMove) return
      camera.rotation.y -= event.movementX * 0.0025
      camera.rotation.x = MathUtils.clamp(camera.rotation.x - event.movementY * 0.0025, -1.35, 1.35)
    }
    const handlePointerLockChange = () => {
      const locked = document.pointerLockElement === canvas
      onPointerLockChange(locked)
      if (!locked) keys.current.clear()
    }
    const onPointerLockErrorEvent = () => {
      onPointerLockError('المتصفح رفض التحكم بالماوس. اضغط داخل المشهد وحاول مرة أخرى.')
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('pointermove', onPointerMove)
    document.addEventListener('pointerlockchange', handlePointerLockChange)
    document.addEventListener('pointerlockerror', onPointerLockErrorEvent)
    if (!canMove && document.pointerLockElement === canvas) document.exitPointerLock()
    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerlockchange', handlePointerLockChange)
      document.removeEventListener('pointerlockerror', onPointerLockErrorEvent)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    }
  }, [camera, canvas, canMove, onPointerLockChange, onPointerLockError])

  useFrame((_, delta) => {
    if (
      (mode.current === 'entering' || mode.current === 'exiting') &&
      vehicleTransition.current
    ) {
      const transition = vehicleTransition.current
      transition.elapsed += Math.min(delta, 0.05)
      const progress = Math.min(transition.elapsed / 0.8, 1)
      const eased = progress * progress * (3 - 2 * progress)
      camera.position.lerpVectors(transition.from, transition.to, eased)
      camera.quaternion.slerpQuaternions(transition.fromRotation, transition.toRotation, eased)

      if (progress === 1) {
        position.current.copy(transition.to)
        vehicleTransition.current = null
        if (transition.mode === 'entering') {
          mode.current = 'seated'
          updateInteriorFocus(position.current.x, position.current.z)
          onVehicleSound('seat-enter')
          onVehicleSound('door-close')
          onModeChange('seated')
          onVehicleEntered()
        } else {
          mode.current = 'walking'
          updateInteriorFocus(position.current.x, position.current.z)
          onVehicleSound('seat-exit')
          onVehicleSound('door-close')
          onModeChange('walking')
        }
      }
      return
    }

    if (mode.current !== 'walking' || !canMove || keys.current.size === 0) {
      footstepElapsed.current = 0
      return
    }

    const pressed = keys.current
    const { forward: forwardInput, strafe: strafeInput } = getScene01MovementInput(pressed)
    const movementSpeed = getScene01MovementSpeed(pressed)
    const isSprinting = movementSpeed > WALK_SPEED
    const direction = movement.current
    direction.set(0, 0, 0)

    if (forwardInput !== 0 || strafeInput !== 0) {
      forward.current.set(0, 0, -1).applyAxisAngle(up.current, camera.rotation.y)
      right.current.set(1, 0, 0).applyAxisAngle(up.current, camera.rotation.y)
      direction
        .addScaledVector(forward.current, forwardInput)
        .addScaledVector(right.current, strafeInput)
        .normalize()
    }

    const step = movementSpeed * Math.min(delta, 0.05)
    const [nextX, nextZ] = clampScene01PlayerPosition(
      position.current.x + direction.x * step,
      position.current.z + direction.z * step,
    )

    const previousX = position.current.x
    const previousZ = position.current.z
    const nextXInterior = getFayidInteriorPassageAccessId(nextX, position.current.z, openDoorIds)
    if (
      !isScene01PositionBlocked(nextX, position.current.z) &&
      !isFayidPositionBlocked(nextX, position.current.z, FAYID_PLAYER_RADIUS, nextXInterior, openDoorIds)
    ) position.current.x = nextX
    const nextZInterior = getFayidInteriorPassageAccessId(position.current.x, nextZ, openDoorIds)
    if (
      !isScene01PositionBlocked(position.current.x, nextZ) &&
      !isFayidPositionBlocked(position.current.x, nextZ, FAYID_PLAYER_RADIUS, nextZInterior, openDoorIds)
    ) position.current.z = nextZ
    updateInteriorFocus(position.current.x, position.current.z)
    const interiorFloorY = getFayidInteriorFloorHeight(
      position.current.x,
      position.current.z,
      groundHeightAt,
    )
    const groundLevel = interiorFloorY ?? groundHeightAt(position.current.x, position.current.z)
    position.current.y = groundLevel + 1.65
    camera.position.copy(position.current)
    if (Math.hypot(position.current.x - previousX, position.current.z - previousZ) > 0.0001) {
      footstepElapsed.current += Math.min(delta, 0.05)
      const footstepInterval = isSprinting ? SPRINT_FOOTSTEP_INTERVAL : WALK_FOOTSTEP_INTERVAL
      if (footstepElapsed.current >= footstepInterval) {
        footstepElapsed.current -= footstepInterval
        onFootstep()
      }
    } else {
      footstepElapsed.current = 0
    }
  })

  return null
}
