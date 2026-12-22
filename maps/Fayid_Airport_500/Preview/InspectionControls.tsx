import { OrbitControls, OrthographicCamera, PerspectiveCamera } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef } from 'react'
import type { ComponentRef, MutableRefObject } from 'react'
import { Box3, Euler, MathUtils, Mesh, MOUSE, OrthographicCamera as ThreeOrthographicCamera, Raycaster, TOUCH, Vector3 } from 'three'
import type { Object3D } from 'three'

export type Mode = 'top' | 'player'
export type Destination = { name: string; x: number; z: number; zoom: number }
export type Navigation = { destination: Destination; serial: number }
export type Directions = { forward: boolean; backward: boolean; left: boolean; right: boolean }

const EYE_HEIGHT = 1.7
const DOWN = new Vector3(0, -1, 0)

function TopControls({ navigation }: { navigation: Navigation }) {
  const { camera } = useThree()
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  useEffect(() => {
    if (!(camera instanceof ThreeOrthographicCamera) || !controls.current) return
    const { x, z } = navigation.destination
    camera.position.set(x, 600, z + 0.01)
    controls.current.target.set(x, 0, z)
    controls.current.update()
  }, [camera, navigation])
  return <OrbitControls ref={controls} makeDefault enableRotate={false} screenSpacePanning
    minZoom={0.4} maxZoom={30} mouseButtons={{ LEFT: MOUSE.PAN, MIDDLE: MOUSE.DOLLY, RIGHT: MOUSE.PAN }}
    touches={{ ONE: TOUCH.PAN, TWO: TOUCH.DOLLY_PAN }} />
}

function PlayerControls({ model, navigation, speed, directions, onLockChange, onError }: {
  model: Object3D
  navigation: Navigation
  speed: number
  directions: MutableRefObject<Directions>
  onLockChange: (locked: boolean) => void
  onError: (message: string) => void
}) {
  const { camera, gl } = useThree()
  const angles = useRef(new Euler(0, 0, 0, 'YXZ'))
  const keys = useRef(new Set<string>())
  const touch = useRef<{ id: number; x: number; y: number } | null>(null)
  const ray = useMemo(() => new Raycaster(), [])
  const geometry = useMemo(() => {
    const ground: Object3D[] = []
    const obstacles: Box3[] = []
    model.updateMatrixWorld(true)
    model.traverse((object) => {
      if (!(object instanceof Mesh)) return
      if (['TERRAIN_500M_BASE', 'RUNWAY_440M', 'TAXIWAY_18M', 'APRON_140M_70M', 'MAPS_PHASE2_CORRECTED_SERVICE_ROADS'].includes(object.name)) ground.push(object)
      if (object.name.includes('FOUNDATION') && !object.name.includes('VEHICLE')) {
        const box = new Box3().setFromObject(object)
        if (!box.isEmpty()) obstacles.push(box.expandByScalar(0.35))
      }
    })
    return { ground, obstacles }
  }, [model])
  const groundHeight = useCallback((x: number, z: number) => {
    ray.set(new Vector3(x, 100, z), DOWN)
    const hits = ray.intersectObjects(geometry.ground, false)
    return hits.length ? hits[0].point.y : null
  }, [geometry.ground, ray])
  useEffect(() => {
    const { x, z } = navigation.destination
    const startZ = MathUtils.clamp(z + 20, -245, 245)
    const height = groundHeight(x, startZ)
    if (height === null) {
      onError('تعذر تحديد ارتفاع الأرض في هذه النقطة.')
      return
    }
    camera.position.set(x, height + EYE_HEIGHT, startZ)
    angles.current.set(0, 0, 0)
    camera.rotation.copy(angles.current)
    keys.current.clear()
  }, [camera, groundHeight, navigation, onError])
  useEffect(() => {
    const canvas = gl.domElement
    const rotate = (dx: number, dy: number) => {
      angles.current.y -= dx * 0.0025
      angles.current.x = MathUtils.clamp(angles.current.x - dy * 0.0025, -1.45, 1.45)
      camera.rotation.copy(angles.current)
    }
    const lock = () => {
      if (matchMedia('(pointer: coarse)').matches) return
      canvas.requestPointerLock().then(() => onError('')).catch(() => onError('تعذر التقاط الفأرة؛ اسحبي داخل المشهد للنظر واستخدمي W A S D للحركة.'))
    }
    const lockChange = () => {
      const locked = document.pointerLockElement === canvas
      onLockChange(locked)
      if (!locked) keys.current.clear()
    }
    const mouse = (event: MouseEvent) => {
      if (document.pointerLockElement === canvas) rotate(event.movementX, event.movementY)
    }
    const down = (event: KeyboardEvent) => {
      if ((document.pointerLockElement !== canvas && document.activeElement !== canvas) || event.ctrlKey || event.altKey || event.metaKey) return
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(event.code)) {
        event.preventDefault()
        keys.current.add(event.code)
      }
      if (event.code === 'KeyR') {
        event.preventDefault()
        const { x, z } = navigation.destination
        const startZ = MathUtils.clamp(z + 20, -245, 245)
        const height = groundHeight(x, startZ)
        if (height !== null) camera.position.set(x, height + EYE_HEIGHT, startZ)
        angles.current.set(0, 0, 0)
        camera.rotation.copy(angles.current)
      }
    }
    const up = (event: KeyboardEvent) => keys.current.delete(event.code)
    const touchStart = (event: PointerEvent) => {
      if ((event.pointerType !== 'touch' && event.button !== 0) || touch.current) return
      canvas.focus()
      touch.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
      canvas.setPointerCapture(event.pointerId)
    }
    const touchMove = (event: PointerEvent) => {
      if (!touch.current || touch.current.id !== event.pointerId || document.pointerLockElement === canvas) return
      rotate(event.clientX - touch.current.x, event.clientY - touch.current.y)
      touch.current.x = event.clientX
      touch.current.y = event.clientY
    }
    const touchEnd = (event: PointerEvent) => {
      if (touch.current?.id === event.pointerId) touch.current = null
    }
    canvas.setAttribute('tabindex', '0')
    canvas.addEventListener('click', lock)
    canvas.addEventListener('pointerdown', touchStart)
    canvas.addEventListener('pointermove', touchMove)
    canvas.addEventListener('pointerup', touchEnd)
    canvas.addEventListener('pointercancel', touchEnd)
    document.addEventListener('pointerlockchange', lockChange)
    document.addEventListener('mousemove', mouse)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    const clear = () => keys.current.clear()
    window.addEventListener('blur', clear)
    return () => {
      if (document.pointerLockElement === canvas) document.exitPointerLock()
      canvas.removeEventListener('click', lock)
      canvas.removeEventListener('pointerdown', touchStart)
      canvas.removeEventListener('pointermove', touchMove)
      canvas.removeEventListener('pointerup', touchEnd)
      canvas.removeEventListener('pointercancel', touchEnd)
      document.removeEventListener('pointerlockchange', lockChange)
      document.removeEventListener('mousemove', mouse)
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      onLockChange(false)
    }
  }, [camera, gl, navigation, groundHeight, onError, onLockChange])
  useFrame((_, delta) => {
    const forward = Number(keys.current.has('KeyW') || directions.current.forward) - Number(keys.current.has('KeyS') || directions.current.backward)
    const side = Number(keys.current.has('KeyD') || directions.current.right) - Number(keys.current.has('KeyA') || directions.current.left)
    if (!forward && !side) return
    const direction = new Vector3(side, 0, -forward).normalize().applyAxisAngle(new Vector3(0, 1, 0), angles.current.y)
    const distance = speed * Math.min(delta, 0.05)
    const next = camera.position.clone().addScaledVector(direction, distance)
    next.x = MathUtils.clamp(next.x, -249, 249)
    next.z = MathUtils.clamp(next.z, -249, 249)
    if (geometry.obstacles.some((box) => next.x >= box.min.x && next.x <= box.max.x && next.z >= box.min.z && next.z <= box.max.z)) return
    const height = groundHeight(next.x, next.z)
    if (height === null) return
    next.y = height + EYE_HEIGHT
    camera.position.copy(next)
  })
  return null
}

export function InspectionControls({ mode, model, navigation, speed, directions, onLockChange, onError }: {
  mode: Mode
  model: Object3D | null
  navigation: Navigation
  speed: number
  directions: MutableRefObject<Directions>
  onLockChange: (locked: boolean) => void
  onError: (message: string) => void
}) {
  const { size } = useThree()
  return mode === 'top'
    ? <><OrthographicCamera key={navigation.serial} makeDefault position={[0, 600, 0.01]} near={0.1} far={1500} zoom={Math.min(size.width, size.height) / navigation.destination.zoom} /><TopControls navigation={navigation} /></>
    : <><PerspectiveCamera makeDefault fov={65} near={0.1} far={1400} />{model && <PlayerControls model={model} navigation={navigation} speed={speed} directions={directions} onLockChange={onLockChange} onError={onError} />}</>
}
