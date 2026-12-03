import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'
import { SCENE01_POSITIONS } from './Scene01Config'
import { isScene01PositionBlocked, SCENE01_PLAYER_RADIUS } from './Scene01Navigation'

export type Scene01PlayerMode = 'seated' | 'exiting' | 'walking'

const WALK_SPEED = 2.4
const MAX_WALK_DISTANCE = 30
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
  canInteract,
  canMove,
  groundHeightAt,
  onInteract,
}: {
  onModeChange: (mode: Scene01PlayerMode) => void
  canExit: boolean
  canInteract: boolean
  canMove: boolean
  groundHeightAt: (x: number, z: number) => number
  onInteract: (position: Vector3) => void
}) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const position = useRef(new Vector3())
  const mode = useRef<Scene01PlayerMode>('seated')
  const keys = useRef(new Set<string>())
  const exitTransition = useRef<{ start: Vector3; target: Vector3; elapsed: number } | null>(null)
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const movement = useRef(new Vector3())
  const up = useRef(new Vector3(0, 1, 0))

  const beginExit = useCallback(() => {
    if (mode.current !== 'seated') return
    const [x, y, z] = SCENE01_POSITIONS.playerExit
    exitTransition.current = {
      start: camera.position.clone(),
      target: new Vector3(x, groundHeightAt(x, z) + y, z),
      elapsed: 0,
    }
    mode.current = 'exiting'
    onModeChange('exiting')
  }, [camera, groundHeightAt, onModeChange])

  useLayoutEffect(() => {
    camera.rotation.order = 'YXZ'
    const [x, y, z] = SCENE01_POSITIONS.playerStart
    position.current.set(x, groundHeightAt(x, z) + y, z)
    camera.position.copy(position.current)
    camera.rotation.set(0, Math.PI, 0)
    onModeChange('seated')
  }, [camera, groundHeightAt, onModeChange])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code === 'KeyE' && !event.repeat) {
        event.preventDefault()
        if (mode.current === 'seated' && canExit) beginExit()
        else if (mode.current === 'walking' && canInteract) onInteract(position.current.clone())
        return
      }
      if (mode.current === 'walking' && canMove && MOVEMENT_KEYS.has(event.code)) {
        event.preventDefault()
        keys.current.add(event.code)
      }
    }
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.code)
    const clearKeys = () => keys.current.clear()

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)
    return () => {
      keys.current.clear()
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
    }
  }, [beginExit, canExit, canInteract, canMove, onInteract])

  useEffect(() => {
    let dragging = false
    let previousX = 0
    let previousY = 0
    const previousTouchAction = canvas.style.touchAction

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

    canvas.style.touchAction = 'none'
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    return () => {
      canvas.style.touchAction = previousTouchAction
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
    }
  }, [camera, canvas])

  useFrame((_, delta) => {
    if (mode.current === 'exiting' && exitTransition.current) {
      const transition = exitTransition.current
      transition.elapsed += Math.min(delta, 0.05)
      const progress = Math.min(transition.elapsed / 0.8, 1)
      const eased = progress * progress * (3 - 2 * progress)
      camera.position.lerpVectors(transition.start, transition.target, eased)

      if (progress === 1) {
        position.current.copy(transition.target)
        exitTransition.current = null
        mode.current = 'walking'
        onModeChange('walking')
      }
      return
    }

    if (mode.current !== 'walking' || !canMove || keys.current.size === 0) return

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
      -60 + SCENE01_PLAYER_RADIUS,
      60 - SCENE01_PLAYER_RADIUS,
    )
    const nextZ = MathUtils.clamp(
      position.current.z + direction.z * step,
      -45 + SCENE01_PLAYER_RADIUS,
      45 - SCENE01_PLAYER_RADIUS,
    )
    const distance = Math.hypot(nextX, nextZ)
    const scale = distance > MAX_WALK_DISTANCE ? MAX_WALK_DISTANCE / distance : 1
    const limitedX = nextX * scale
    const limitedZ = nextZ * scale

    if (!isScene01PositionBlocked(limitedX, position.current.z)) position.current.x = limitedX
    if (!isScene01PositionBlocked(position.current.x, limitedZ)) position.current.z = limitedZ
    position.current.y = groundHeightAt(position.current.x, position.current.z) + 1.65
    camera.position.copy(position.current)
  })

  return null
}
