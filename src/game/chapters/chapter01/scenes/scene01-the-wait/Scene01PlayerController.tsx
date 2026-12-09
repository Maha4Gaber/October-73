import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { Euler, MathUtils, Quaternion, Vector3 } from 'three'
import { FAYID_WALK_BOUNDS } from '../../../../../world/fayid/FayidMasterplan'
import { isFayidPositionBlocked } from '../../../../../world/fayid/FayidNavigation'
import { SCENE01_POSITIONS, SCENE01_ROUTE_TRANSFORM } from './Scene01Config'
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

const WALK_SPEED = 2.4
const MAX_WALK_DISTANCE = 30
const SCENE01_VEHICLE_POSITION = SCENE01_ROUTE_TRANSFORM.origin
const MOVEMENT_KEYS = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD',
  'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
])

export function getScene01MovementInput(pressed: ReadonlySet<string>) {
  return {
    forward: Number(pressed.has('KeyW') || pressed.has('ArrowUp')) -
      Number(pressed.has('KeyS') || pressed.has('ArrowDown')),
    strafe: Number(pressed.has('KeyD') || pressed.has('ArrowRight')) -
      Number(pressed.has('KeyA') || pressed.has('ArrowLeft')),
  }
}

export function Scene01PlayerController({
  onModeChange,
  canExit,
  canEnter,
  canInteract,
  canMove,
  groundHeightAt,
  onInteract,
  onVehicleEntered,
  onVehicleSound,
  onFootstep,
}: {
  onModeChange: (mode: Scene01PlayerMode) => void
  canExit: boolean
  canEnter: boolean
  canInteract: boolean
  canMove: boolean
  groundHeightAt: (x: number, z: number) => number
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
    onModeChange('seated')
  }, [camera, groundHeightAt, onModeChange])

  useEffect(() => {
    const pressedKeys = keys.current
    const onKeyDown = (event: KeyboardEvent) => {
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
  }, [beginEnter, beginExit, canExit, canEnter, canInteract, canMove, onInteract])

  useEffect(() => {
    let dragging = false
    let previousX = 0
    let previousY = 0

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return
      dragging = true
      previousX = event.clientX
      previousY = event.clientY
      canvas.setPointerCapture(event.pointerId)
    }
    const onPointerMove = (event: PointerEvent) => {
      if (!dragging) return
      const deltaX = event.clientX - previousX
      const deltaY = event.clientY - previousY
      previousX = event.clientX
      previousY = event.clientY
      camera.rotation.y -= deltaX * 0.0025
      camera.rotation.x = MathUtils.clamp(camera.rotation.x - deltaY * 0.0025, -1.35, 1.35)
    }
    const onPointerUp = (event: PointerEvent) => {
      dragging = false
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    }

    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    return () => {
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    }
  }, [camera, canvas])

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
          onVehicleSound('seat-enter')
          onVehicleSound('door-close')
          onModeChange('seated')
          onVehicleEntered()
        } else {
          mode.current = 'walking'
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

    const step = WALK_SPEED * Math.min(delta, 0.05)
    const nextX = MathUtils.clamp(
      position.current.x + direction.x * step,
      FAYID_WALK_BOUNDS.minX + SCENE01_PLAYER_RADIUS,
      FAYID_WALK_BOUNDS.maxX - SCENE01_PLAYER_RADIUS,
    )
    const nextZ = MathUtils.clamp(
      position.current.z + direction.z * step,
      FAYID_WALK_BOUNDS.minZ + SCENE01_PLAYER_RADIUS,
      FAYID_WALK_BOUNDS.maxZ - SCENE01_PLAYER_RADIUS,
    )
    const [vehicleX, , vehicleZ] = SCENE01_VEHICLE_POSITION
    const offsetX = nextX - vehicleX
    const offsetZ = nextZ - vehicleZ
    const distance = Math.hypot(offsetX, offsetZ)
    const scale = distance > MAX_WALK_DISTANCE ? MAX_WALK_DISTANCE / distance : 1
    const limitedX = vehicleX + offsetX * scale
    const limitedZ = vehicleZ + offsetZ * scale

    const previousX = position.current.x
    const previousZ = position.current.z
    if (
      !isScene01PositionBlocked(limitedX, position.current.z) &&
      !isFayidPositionBlocked(limitedX, position.current.z)
    ) position.current.x = limitedX
    if (
      !isScene01PositionBlocked(position.current.x, limitedZ) &&
      !isFayidPositionBlocked(position.current.x, limitedZ)
    ) position.current.z = limitedZ
    position.current.y = groundHeightAt(position.current.x, position.current.z) + 1.65
    camera.position.copy(position.current)
    if (Math.hypot(position.current.x - previousX, position.current.z - previousZ) > 0.0001) {
      footstepElapsed.current += Math.min(delta, 0.05)
      if (footstepElapsed.current >= 0.52) {
        footstepElapsed.current -= 0.52
        onFootstep()
      }
    } else {
      footstepElapsed.current = 0
    }
  })

  return null
}
