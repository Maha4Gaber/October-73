import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, Vector3 } from 'three'

type Movement = { forward: number; strafe: number; vertical: number }
type FlyBounds = { width: number; depth: number; maxHeight: number }

export function keepOrbitTargetInBounds(target: Vector3, position: Vector3, bounds: FlyBounds) {
  const x = MathUtils.clamp(target.x, -bounds.width / 2, bounds.width / 2)
  const y = MathUtils.clamp(target.y, -100, bounds.maxHeight)
  const z = MathUtils.clamp(target.z, -bounds.depth / 2, bounds.depth / 2)
  position.set(position.x + x - target.x, position.y + y - target.y, position.z + z - target.z)
  target.set(x, y, z)
}

export function moveDebugCamera(
  position: Vector3, yaw: number, movement: Movement, distance: number, bounds: FlyBounds,
) {
  const length = Math.hypot(movement.strafe, movement.forward)
  if (length > 0) {
    const x = movement.strafe / length
    const z = -movement.forward / length
    position.x += (x * Math.cos(yaw) + z * Math.sin(yaw)) * distance
    position.z += (-x * Math.sin(yaw) + z * Math.cos(yaw)) * distance
  }
  position.y += movement.vertical * distance
  position.x = MathUtils.clamp(position.x, -bounds.width / 2, bounds.width / 2)
  position.z = MathUtils.clamp(position.z, -bounds.depth / 2, bounds.depth / 2)
  position.y = MathUtils.clamp(position.y, -100, bounds.maxHeight)
}

const flyKeys = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

export function DebugFlyCamera({ width, depth, full }: { width: number; depth: number; full: boolean }) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const keys = useRef(new Set<string>())

  useEffect(() => {
    camera.position.set(0, full ? 60000 : 1500, depth * 0.25)
    camera.rotation.reorder('YXZ')
    camera.lookAt(0, 0, -depth * 0.2)
    const previousTabIndex = canvas.getAttribute('tabindex')
    canvas.setAttribute('tabindex', '0')
    const focus = () => canvas.focus()
    const clear = () => keys.current.clear()
    const down = (event: KeyboardEvent) => {
      if (document.activeElement !== canvas || !flyKeys.has(event.code)) return
      event.preventDefault()
      keys.current.add(event.code)
    }
    const up = (event: KeyboardEvent) => { keys.current.delete(event.code) }
    canvas.addEventListener('pointerdown', focus)
    canvas.addEventListener('blur', clear)
    window.addEventListener('blur', clear)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      clear()
      canvas.removeEventListener('pointerdown', focus)
      canvas.removeEventListener('blur', clear)
      window.removeEventListener('blur', clear)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      if (previousTabIndex === null) canvas.removeAttribute('tabindex')
      else canvas.setAttribute('tabindex', previousTabIndex)
    }
  }, [camera, canvas, width, depth, full])

  useFrame((_, delta) => {
    const pressed = keys.current
    if (pressed.size === 0) return
    const seconds = Math.min(delta, 0.1)
    const value = (positive: string, negative: string) => Number(pressed.has(positive)) - Number(pressed.has(negative))
    camera.rotation.set(
      MathUtils.clamp(camera.rotation.x + value('ArrowUp', 'ArrowDown') * seconds, -1.4, 1.4),
      camera.rotation.y + value('ArrowLeft', 'ArrowRight') * seconds,
      0,
      'YXZ',
    )
    moveDebugCamera(camera.position, camera.rotation.y, {
      forward: value('KeyW', 'KeyS'),
      strafe: value('KeyD', 'KeyA'),
      vertical: value('KeyE', 'KeyQ'),
    }, seconds * (full ? 25000 : 1200), { width, depth, maxHeight: depth * 1.5 })
  })

  return null
}
