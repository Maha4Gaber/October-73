import { Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import {
  BufferGeometry,
  Float32BufferAttribute,
  Uint32BufferAttribute,
  Vector3,
} from 'three'
import type { FayidFacility, FayidPoint, FayidRoute } from './FayidMasterplan'
import { FayidAdminBuilding } from './FayidAdminBuilding'
import { FayidBarracksBuilding } from './FayidBarracksBuilding'
import { FayidClinicBuilding } from './FayidClinicBuilding'
import { FayidCommsBuilding } from './FayidCommsBuilding'
import { FayidControlBuilding } from './FayidControlBuilding'
import { FayidHangarBuilding } from './FayidHangarBuilding'
import { FayidMessBuilding } from './FayidMessBuilding'
import { FayidStoreBuilding } from './FayidStoreBuilding'
import { FayidWorkshopBuilding } from './FayidWorkshopBuilding'
import {
  FAYID_COORDINATE_SYSTEM,
  FAYID_FACILITIES,
  FAYID_GATE_OPENING,
  FAYID_PERIMETER_BOUNDS,
  FAYID_PLANNING_BOUNDS,
  FAYID_ROUTES,
  FAYID_TAXIWAY_POINTS,
  FAYID_ZONES,
} from './FayidMasterplan'
import { isFayidPositionBlocked } from './FayidNavigation'

export type FayidWorldOrigin = readonly [x: number, y: number, z: number]

const defaultOrigin: FayidWorldOrigin = [0, 0, 0]

function buildStripGeometry(points: readonly FayidPoint[], width: number, y: number): BufferGeometry {
  if (points.length < 2 || !Number.isFinite(width) || width <= 0) {
    throw new Error('Invalid Fayid route geometry.')
  }
  const halfWidth = width / 2
  const left: FayidPoint[] = []
  const right: FayidPoint[] = []

  for (let index = 0; index < points.length; index++) {
    const previous = points[Math.max(0, index - 1)]
    const current = points[index]
    const next = points[Math.min(points.length - 1, index + 1)]
    const previousLength = Math.hypot(current[0] - previous[0], current[1] - previous[1])
    const nextLength = Math.hypot(next[0] - current[0], next[1] - current[1])
    if (index > 0 && previousLength === 0 || index < points.length - 1 && nextLength === 0) {
      throw new Error('Fayid routes cannot contain duplicate points.')
    }

    const previousNormal: FayidPoint = index === 0
      ? [0, 0]
      : [-(current[1] - previous[1]) / previousLength, (current[0] - previous[0]) / previousLength]
    const nextNormal: FayidPoint = index === points.length - 1
      ? [0, 0]
      : [-(next[1] - current[1]) / nextLength, (next[0] - current[0]) / nextLength]
    const isEndpoint = index === 0 || index === points.length - 1
    const sumX = isEndpoint ? (index === 0 ? nextNormal[0] : previousNormal[0]) : previousNormal[0] + nextNormal[0]
    const sumZ = isEndpoint ? (index === 0 ? nextNormal[1] : previousNormal[1]) : previousNormal[1] + nextNormal[1]
    const sumLength = Math.hypot(sumX, sumZ) || 1
    const miterX = sumX / sumLength
    const miterZ = sumZ / sumLength
    const denominator = isEndpoint
      ? 1
      : Math.max(0.35, Math.abs(miterX * nextNormal[0] + miterZ * nextNormal[1]))
    const miterLength = isEndpoint ? halfWidth : Math.min(halfWidth / denominator, halfWidth * 2.5)
    left.push([current[0] + miterX * miterLength, current[1] + miterZ * miterLength])
    right.push([current[0] - miterX * miterLength, current[1] - miterZ * miterLength])
  }

  const positions = new Float32Array(points.length * 6)
  const indices = new Uint32Array((points.length - 1) * 6)
  for (let index = 0; index < points.length; index++) {
    const offset = index * 6
    positions.set([left[index][0], y, left[index][1], right[index][0], y, right[index][1]], offset)
    if (index < points.length - 1) {
      const vertex = index * 2
      const indexOffset = index * 6
      indices.set([vertex, vertex + 2, vertex + 1, vertex + 1, vertex + 2, vertex + 3], indexOffset)
    }
  }

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setIndex(new Uint32BufferAttribute(indices, 1))
  geometry.computeVertexNormals()
  return geometry
}

function SurfaceStrip({ points, width, y, color }: {
  points: readonly FayidPoint[]
  width: number
  y: number
  color: string
}) {
  const geometry = useMemo(() => buildStripGeometry(points, width, y), [points, width, y])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh geometry={geometry} receiveShadow={false} castShadow={false}>
      <meshStandardMaterial color={color} roughness={1} />
    </mesh>
  )
}

function RouteSurface({ route }: { route: FayidRoute }) {
  const color = route.category === 'taxiway'
    ? '#747a7c'
    : route.category === 'vehicle-road'
      ? '#77736a'
      : '#aaa18e'
  return (
    <SurfaceStrip
      points={route.points}
      width={route.width}
      y={route.category === 'taxiway' ? 0.11 : 0.14}
      color={color}
    />
  )
}

function FlatSurface({ facility, color }: { facility: FayidFacility; color?: string }) {
  return (
    <mesh
      position={[facility.center[0], facility.height / 2, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      receiveShadow={false}
      castShadow={false}
    >
      <boxGeometry args={[facility.footprint[0], facility.height, facility.footprint[1]]} />
      <meshStandardMaterial color={color ?? facility.color} roughness={1} />
    </mesh>
  )
}

function FacilityBlock({ facility, showCommsInterior, showAdminInterior, showWorkshopInterior, showHangarInterior }: {
  facility: FayidFacility
  showCommsInterior: boolean
  showAdminInterior: boolean
  showWorkshopInterior: boolean
  showHangarInterior: boolean
}) {
  if (facility.id === 'RUNWAY-01' || facility.id === 'APRON-01' || facility.id === 'VEHICLE-01') {
    return <FlatSurface facility={facility} />
  }

  if (facility.id === 'ADMIN-01') {
    return <FayidAdminBuilding facility={facility} showInterior={showAdminInterior} />
  }

  if (facility.id === 'BARRACK-01') {
    return <FayidBarracksBuilding facility={facility} />
  }

  if (facility.id === 'COMMS-01') {
    return <FayidCommsBuilding facility={facility} showInterior={showCommsInterior} />
  }

  if (facility.id === 'CONTROL-01') {
    return <FayidControlBuilding facility={facility} />
  }

  if (facility.id === 'HANGAR-01') {
    return <FayidHangarBuilding facility={facility} showInterior={showHangarInterior} />
  }

  if (facility.id === 'WORKSHOP-01') {
    return <FayidWorkshopBuilding facility={facility} showInterior={showWorkshopInterior} />
  }

  if (facility.id === 'STORE-01') {
    return <FayidStoreBuilding facility={facility} />
  }

  if (facility.id === 'CLINIC-01') {
    return <FayidClinicBuilding facility={facility} />
  }

  if (facility.id === 'MESS-01') {
    return <FayidMessBuilding facility={facility} />
  }

  if (facility.id === 'GATE-01') {
    const [centerX, centerZ] = facility.center
    const postWidth = 1.5
    const openingHalf = FAYID_GATE_OPENING.width / 2
    return (
      <group name={facility.id}>
        {[-openingHalf, openingHalf].map((offset) => (
          <mesh key={offset} position={[centerX + offset, facility.height / 2, centerZ]} castShadow={false}>
            <boxGeometry args={[postWidth, facility.height, facility.footprint[1]]} />
            <meshStandardMaterial color={facility.color} roughness={1} />
          </mesh>
        ))}
        <mesh position={[centerX, facility.height - 0.25, centerZ]} castShadow={false}>
          <boxGeometry args={[facility.footprint[0], 0.5, facility.footprint[1]]} />
          <meshStandardMaterial color={facility.color} roughness={1} />
        </mesh>
      </group>
    )
  }

  return (
    <mesh
      name={facility.id}
      position={[facility.center[0], facility.height / 2, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      castShadow={false}
      receiveShadow={false}
    >
      <boxGeometry args={[facility.footprint[0], facility.height, facility.footprint[1]]} />
      <meshStandardMaterial color={facility.color} roughness={1} />
    </mesh>
  )
}

function ZoneOutline({ zone }: { zone: (typeof FAYID_ZONES)[number] }) {
  const { minX, maxX, minZ, maxZ } = zone.bounds
  const points: [number, number, number][] = [
    [minX, 0.18, minZ],
    [maxX, 0.18, minZ],
    [maxX, 0.18, maxZ],
    [minX, 0.18, maxZ],
    [minX, 0.18, minZ],
  ]
  return <Line points={points} color={zone.color} lineWidth={1} />
}

function Perimeter() {
  const { minX, maxX, minZ, maxZ } = FAYID_PERIMETER_BOUNDS
  const gateStart = FAYID_GATE_OPENING.centerX - FAYID_GATE_OPENING.width / 2
  const gateEnd = FAYID_GATE_OPENING.centerX + FAYID_GATE_OPENING.width / 2
  const segments: { id: string; start: FayidPoint; end: FayidPoint }[] = [
    { id: 'PERIMETER-NORTH-01', start: [minX, minZ], end: [maxX, minZ] },
    { id: 'PERIMETER-EAST-01', start: [maxX, minZ], end: [maxX, maxZ] },
    { id: 'PERIMETER-SOUTH-WEST-01', start: [minX, maxZ], end: [gateStart, maxZ] },
    { id: 'PERIMETER-SOUTH-EAST-01', start: [gateEnd, maxZ], end: [maxX, maxZ] },
    { id: 'PERIMETER-WEST-01', start: [minX, maxZ], end: [minX, minZ] },
  ]
  return (
    <group name="PERIMETER-01">
      {segments.map(({ id, start, end }) => {
        const dx = end[0] - start[0]
        const dz = end[1] - start[1]
        const length = Math.hypot(dx, dz)
        const angle = Math.atan2(dx, dz)
        return (
          <mesh
            key={id}
            name={id}
            position={[(start[0] + end[0]) / 2, 1.25, (start[1] + end[1]) / 2]}
            rotation={[0, angle, 0]}
            castShadow={false}
          >
            <boxGeometry args={[0.35, 2.5, length]} />
            <meshStandardMaterial color="#777a76" roughness={1} />
          </mesh>
        )
      })}
    </group>
  )
}

export function FayidAirBase({
  origin = defaultOrigin,
  showCommsInterior = false,
  showAdminInterior = false,
  showWorkshopInterior = false,
  showHangarInterior = false,
}: {
  origin?: FayidWorldOrigin
  showCommsInterior?: boolean
  showAdminInterior?: boolean
  showWorkshopInterior?: boolean
  showHangarInterior?: boolean
}) {
  const envelope = [
    [-600, 0.16, -450],
    [600, 0.16, -450],
    [600, 0.16, 450],
    [-600, 0.16, 450],
    [-600, 0.16, -450],
  ] as [number, number, number][]

  return (
    <group name="FAYID_AIR_BASE_GREYBOX" position={origin}>
      <mesh
        name="GROUND-PLANE-01"
        position={[-25, -0.08, 0]}
        receiveShadow={false}
      >
        <boxGeometry args={[1250, 0.16, 920]} />
        <meshStandardMaterial color="#9b927e" roughness={1} />
      </mesh>
      {FAYID_ZONES.map((zone) => <ZoneOutline key={zone.id} zone={zone} />)}
      <Line points={envelope} color="#e5d6b3" lineWidth={1} />
      <Perimeter />
      <FlatSurface
        facility={{
          id: 'PERSONNEL-ZONE-01',
          name: 'Personnel zone',
          category: 'service',
          center: [-270, 230],
          footprint: [180, 170],
          height: 0.025,
          rotation: 0,
          color: '#aaa18e',
          collidable: false,
        }}
        color="#a8a08c"
      />
      <FlatSurface
        facility={{
          id: 'ADMIN-PLAZA-01',
          name: 'Administration gathering area',
          category: 'service',
          center: [30, 130],
          footprint: [100, 55],
          height: 0.035,
          rotation: 0,
          color: '#b3a78e',
          collidable: false,
        }}
        color="#b3a78e"
      />
      {FAYID_ROUTES.filter((route) => route.category !== 'taxiway')
        .map((route) => <RouteSurface key={route.id} route={route} />)}
      <SurfaceStrip points={FAYID_TAXIWAY_POINTS} width={18} y={0.12} color="#747a7c" />
      {FAYID_FACILITIES.map((facility) => (
        <FacilityBlock
          key={facility.id}
          facility={facility}
          showCommsInterior={showCommsInterior}
          showAdminInterior={showAdminInterior}
          showWorkshopInterior={showWorkshopInterior}
          showHangarInterior={showHangarInterior}
        />
      ))}
      <group name="PLANNING-ORIENTATION-01" position={[0, 0.1, 0]}>
        <axesHelper args={[80]} />
      </group>
      <mesh
        name="NORTH-ARROW-01"
        position={[560, 0.35, -405]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <coneGeometry args={[4, 14, 4]} />
        <meshStandardMaterial color="#e8e0ca" roughness={1} />
      </mesh>
    </group>
  )
}

export function FayidWalkController({ origin = defaultOrigin }: { origin?: FayidWorldOrigin }) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const position = useRef(new Vector3())
  const keys = useRef(new Set<string>())
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const direction = useRef(new Vector3())
  const up = useMemo(() => new Vector3(0, 1, 0), [])
  const movementKeys = useMemo(() => new Set([
    'KeyW', 'KeyA', 'KeyS', 'KeyD',
    'ArrowUp', 'ArrowLeft', 'ArrowDown', 'ArrowRight',
  ]), [])

  useEffect(() => {
    const previousTabIndex = canvas.getAttribute('tabindex')
    const pressedKeys = keys.current
    const [originX, originY, originZ] = origin
    position.current.set(originX - 5, originY + 1.65, originZ + 130)
    camera.rotation.reorder('YXZ')
    camera.position.copy(position.current)
    camera.lookAt(originX + 30, originY + 1.65, originZ + 90)
    canvas.setAttribute('tabindex', '0')

    let dragging = false
    let previousX = 0
    let previousY = 0
    const focus = () => canvas.focus()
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
      camera.rotation.set(
        Math.max(-1.35, Math.min(1.35, camera.rotation.x - deltaY * 0.0025)),
        camera.rotation.y - deltaX * 0.0025,
        0,
        'YXZ',
      )
    }
    const onPointerUp = (event: PointerEvent) => {
      dragging = false
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId)
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (document.activeElement !== canvas || !movementKeys.has(event.code)) return
      event.preventDefault()
      pressedKeys.add(event.code)
    }
    const onKeyUp = (event: KeyboardEvent) => pressedKeys.delete(event.code)
    const clearKeys = () => pressedKeys.clear()

    canvas.addEventListener('pointerdown', focus)
    canvas.addEventListener('pointerdown', onPointerDown)
    canvas.addEventListener('pointermove', onPointerMove)
    canvas.addEventListener('pointerup', onPointerUp)
    canvas.addEventListener('pointercancel', onPointerUp)
    canvas.addEventListener('blur', clearKeys)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', clearKeys)

    return () => {
      pressedKeys.clear()
      canvas.removeEventListener('pointerdown', focus)
      canvas.removeEventListener('pointerdown', onPointerDown)
      canvas.removeEventListener('pointermove', onPointerMove)
      canvas.removeEventListener('pointerup', onPointerUp)
      canvas.removeEventListener('pointercancel', onPointerUp)
      canvas.removeEventListener('blur', clearKeys)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', clearKeys)
      if (previousTabIndex === null) canvas.removeAttribute('tabindex')
      else canvas.setAttribute('tabindex', previousTabIndex)
      camera.position.set(originX + 850, originY + 900, originZ + 1100)
      camera.lookAt(originX, originY, originZ)
    }
  }, [camera, canvas, movementKeys, origin])

  useFrame((_, delta) => {
    if (keys.current.size === 0) return
    const pressed = keys.current
    const inputForward = Number(pressed.has('KeyW') || pressed.has('ArrowUp')) -
      Number(pressed.has('KeyS') || pressed.has('ArrowDown'))
    const inputStrafe = Number(pressed.has('KeyD') || pressed.has('ArrowRight')) -
      Number(pressed.has('KeyA') || pressed.has('ArrowLeft'))
    direction.current.set(0, 0, 0)
    forward.current.set(0, 0, -1).applyAxisAngle(up, camera.rotation.y)
    right.current.set(1, 0, 0).applyAxisAngle(up, camera.rotation.y)
    direction.current
      .addScaledVector(forward.current, inputForward)
      .addScaledVector(right.current, inputStrafe)
    if (direction.current.lengthSq() === 0) return
    direction.current.normalize()

    const step = 2.4 * Math.min(delta, 0.05)
    const [originX, originY, originZ] = origin
    const nextX = position.current.x + direction.current.x * step
    const nextZ = position.current.z + direction.current.z * step
    const localX = nextX - originX
    const localZ = nextZ - originZ
    if (!isFayidPositionBlocked(localX, position.current.z - originZ)) position.current.x = nextX
    if (!isFayidPositionBlocked(position.current.x - originX, localZ)) position.current.z = nextZ
    position.current.y = originY + 1.65
    camera.position.copy(position.current)
  })

  return null
}

export { FAYID_COORDINATE_SYSTEM, FAYID_PLANNING_BOUNDS }
