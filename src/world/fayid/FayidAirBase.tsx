import { Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MeshStandardMaterial, Vector3 } from 'three'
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
import { FayidNpcPopulation } from './FayidNpcPopulation'
import type { FayidNpcPerformanceMetrics } from './FayidNpcPopulation'
import { FayidDustMotes } from './FayidAtmosphere'
import {
  buildFayidConcreteJointGeometry,
  buildFayidConcreteWearGeometry,
  buildFayidPlanarSurfaceGeometry,
  buildFayidRouteSurfaceGeometry,
  createFayidSurfaceMaterials,
  FAYID_SURFACE_STYLES,
  type FayidSurfaceKind,
} from './FayidSurfaceMaterials'

export type FayidWorldOrigin = readonly [x: number, y: number, z: number]

const defaultOrigin: FayidWorldOrigin = [0, 0, 0]
const taxiwayRoute: FayidRoute = {
  id: 'TAXI-01',
  name: 'Taxiway',
  category: 'taxiway',
  width: 18,
  points: FAYID_TAXIWAY_POINTS,
}

type FayidSurfaceMaterials = ReturnType<typeof createFayidSurfaceMaterials>
type FayidSurfaceDetails = {
  joints: MeshStandardMaterial
  wear: MeshStandardMaterial
}

function SurfacePad({ name, center, size, y, kind, materials, details, seed, spacing = 6, joints = false, wear = false }: {
  name: string
  center: FayidPoint
  size: readonly [width: number, depth: number]
  y: number
  kind: FayidSurfaceKind
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
  seed: number
  spacing?: number
  joints?: boolean
  wear?: boolean
}) {
  const [centerX, centerZ] = center
  const [width, depth] = size
  const geometry = useMemo(
    () => buildFayidPlanarSurfaceGeometry(width, depth, [centerX, centerZ], kind, spacing),
    [centerX, centerZ, kind, width, depth, spacing],
  )
  const jointGeometry = useMemo(
    () => joints ? buildFayidConcreteJointGeometry(width, depth, seed) : null,
    [joints, seed, width, depth],
  )
  const wearGeometry = useMemo(
    () => wear ? buildFayidConcreteWearGeometry(width, depth, seed) : null,
    [wear, seed, width, depth],
  )
  useEffect(() => () => {
    geometry.dispose()
    jointGeometry?.dispose()
    wearGeometry?.dispose()
  }, [geometry, jointGeometry, wearGeometry])

  return (
    <group name={name} position={[center[0], y, center[1]]}>
      <mesh name={`${name}-BASE`} geometry={geometry} material={materials[kind]} receiveShadow={false} castShadow={false} />
      {jointGeometry && (
        <mesh
          name={`${name}-JOINTS`}
          geometry={jointGeometry}
          material={details.joints}
          position={[0, 0.008, 0]}
          receiveShadow={false}
          castShadow={false}
        />
      )}
      {wearGeometry && (
        <mesh
          name={`${name}-WEAR`}
          geometry={wearGeometry}
          material={details.wear}
          position={[0, 0.012, 0]}
          receiveShadow={false}
          castShadow={false}
        />
      )}
    </group>
  )
}

function RouteSurface({ route, materials }: { route: FayidRoute; materials: FayidSurfaceMaterials }) {
  const kind: FayidSurfaceKind = route.category === 'taxiway'
    ? 'taxiway'
    : route.category === 'vehicle-road'
      ? 'vehicle-road'
      : 'compacted-earth'
  const y = route.category === 'taxiway' ? 0.12 : 0.14
  const geometry = useMemo(
    () => buildFayidRouteSurfaceGeometry(route.points, route.width, y, kind),
    [kind, route, y],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh
      name={`${route.id}-SURFACE`}
      geometry={geometry}
      material={materials[kind]}
      receiveShadow={false}
      castShadow={false}
    />
  )
}

function FlatSurface({ facility, color }: { facility: FayidFacility; color?: string }) {
  return (
    <mesh
      name={facility.id}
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

function FacilityBlock({ facility, showCommsInterior, showAdminInterior, showWorkshopInterior, showHangarInterior, surfaceMaterials, surfaceDetails }: {
  facility: FayidFacility
  showCommsInterior: boolean
  showAdminInterior: boolean
  showWorkshopInterior: boolean
  showHangarInterior: boolean
  surfaceMaterials: FayidSurfaceMaterials
  surfaceDetails: FayidSurfaceDetails
}) {
  if (facility.id === 'RUNWAY-01' || facility.id === 'APRON-01' || facility.id === 'VEHICLE-01') {
    const kind: FayidSurfaceKind = facility.id === 'RUNWAY-01'
      ? 'runway'
      : facility.id === 'APRON-01'
        ? 'apron'
        : 'compacted-earth'
    return (
      <>
        <FlatSurface facility={facility} color={FAYID_SURFACE_STYLES[kind].color} />
        <SurfacePad
          name={`${facility.id}-SURFACE`}
          center={facility.center}
          size={facility.footprint}
          y={facility.height + 0.006}
          kind={kind}
          materials={surfaceMaterials}
          details={surfaceDetails}
          seed={facility.id.length * 43}
          spacing={facility.id === 'RUNWAY-01' ? 8 : 5}
          joints={facility.id === 'APRON-01'}
          wear={facility.id === 'APRON-01'}
        />
      </>
    )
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

function RunwayShoulders({ materials, details }: {
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
}) {
  const shoulders = [
    { id: 'RUNWAY-01-GRAVEL-NORTH', center: [-250, -129.5] as const, size: [750, 4] as const },
    { id: 'RUNWAY-01-GRAVEL-SOUTH-WEST', center: [-342.5, -70.5] as const, size: [565, 4] as const },
    { id: 'RUNWAY-01-GRAVEL-SOUTH-EAST', center: [42.5, -70.5] as const, size: [165, 4] as const },
  ]
  return (
    <group name="RUNWAY-01-GRAVEL-SHOULDERS">
      {shoulders.map((shoulder, index) => (
        <SurfacePad
          key={shoulder.id}
          name={shoulder.id}
          center={shoulder.center}
          size={shoulder.size}
          y={0.006}
          kind="gravel"
          materials={materials}
          details={details}
          seed={700 + index * 31}
          spacing={7}
        />
      ))}
    </group>
  )
}

function FoundationSurfaces({ materials, details }: {
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
}) {
  return (
    <group name="FAYID-BUILDING-FOUNDATION-SURFACES">
      {FAYID_FACILITIES
        .filter((facility) => facility.category === 'building' || facility.id === 'GUARD-01')
        .map((facility) => (
          <SurfacePad
            key={facility.id}
            name={`${facility.id}-FOUNDATION-SURFACE`}
            center={facility.center}
            size={[facility.footprint[0] + 0.8, facility.footprint[1] + 0.8]}
            y={0.045}
            kind="foundation"
            materials={materials}
            details={details}
            seed={facility.id.length * 67}
            spacing={3}
          />
        ))}
    </group>
  )
}

function ServiceSurfacePads({ materials, details }: {
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
}) {
  const pads: {
    id: string
    center: FayidPoint
    size: readonly [width: number, depth: number]
    y: number
    kind: FayidSurfaceKind
    joints: boolean
    wear: boolean
  }[] = [
    {
      id: 'HANGAR-01-AIRCRAFT-APRON-CONNECTOR-SURFACE',
      center: [321.25, -80],
      size: [22.5, 34],
      y: 0.126,
      kind: 'maintenance',
      joints: true,
      wear: true,
    },
    {
      id: 'WORKSHOP-01-SERVICE-APRON-SURFACE',
      center: [420, -26],
      size: [8, 6],
      y: 0.156,
      kind: 'maintenance',
      joints: true,
      wear: true,
    },
    {
      id: 'STORE-01-LOADING-PAD-SURFACE',
      center: [200, 116.95],
      size: [4.8, 3.9],
      y: 0.156,
      kind: 'maintenance',
      joints: true,
      wear: false,
    },
    {
      id: 'MESS-01-ENTRY-COURTYARD-SURFACE',
      center: [-231.5, 270],
      size: [5, 4.8],
      y: 0.156,
      kind: 'courtyard',
      joints: true,
      wear: false,
    },
  ]
  return (
    <group name="FAYID-SERVICE-AND-MAINTENANCE-SURFACES">
      {pads.map((pad, index) => (
        <SurfacePad
          key={pad.id}
          {...pad}
          name={pad.id}
          materials={materials}
          details={details}
          seed={900 + index * 47}
          spacing={2.5}
        />
      ))}
    </group>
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
  showPlanningHelpers = true,
  onNpcMetricsChange,
}: {
  origin?: FayidWorldOrigin
  showCommsInterior?: boolean
  showAdminInterior?: boolean
  showWorkshopInterior?: boolean
  showHangarInterior?: boolean
  showPlanningHelpers?: boolean
  onNpcMetricsChange?: (metrics: FayidNpcPerformanceMetrics) => void
}) {
  const surfaceMaterials = useMemo(() => createFayidSurfaceMaterials(), [])
  const surfaceDetails = useMemo<FayidSurfaceDetails>(() => ({
    joints: new MeshStandardMaterial({ color: '#656660', roughness: 1 }),
    wear: new MeshStandardMaterial({
      color: '#4e4e49',
      roughness: 1,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    }),
  }), [])
  useEffect(() => () => {
    Object.values(surfaceMaterials).forEach((material) => material.dispose())
    surfaceDetails.joints.dispose()
    surfaceDetails.wear.dispose()
  }, [surfaceDetails, surfaceMaterials])

  const envelope = [
    [-600, 0.16, -450],
    [600, 0.16, -450],
    [600, 0.16, 450],
    [-600, 0.16, 450],
    [-600, 0.16, -450],
  ] as [number, number, number][]

  return (
    <>
    <group name="FAYID_AIR_BASE_GREYBOX" position={origin}>
      <FayidDustMotes />
      <mesh
        name="GROUND-PLANE-01"
        position={[-25, -0.08, 0]}
        receiveShadow={false}
      >
        <boxGeometry args={[1250, 0.16, 920]} />
        <meshStandardMaterial color={FAYID_SURFACE_STYLES['loose-sand'].color} roughness={1} />
      </mesh>
      <SurfacePad
        name="GROUND-PLANE-LOOSE-SAND"
        center={[-25, 0]}
        size={[1250, 920]}
        y={0.004}
        kind="loose-sand"
        materials={surfaceMaterials}
        details={surfaceDetails}
        seed={1}
        spacing={8}
      />
      <RunwayShoulders materials={surfaceMaterials} details={surfaceDetails} />
      {showPlanningHelpers && FAYID_ZONES.map((zone) => <ZoneOutline key={zone.id} zone={zone} />)}
      {showPlanningHelpers && <Line points={envelope} color="#e5d6b3" lineWidth={1} />}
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
          color: FAYID_SURFACE_STYLES['compacted-earth'].color,
          collidable: false,
        }}
        color={FAYID_SURFACE_STYLES['compacted-earth'].color}
      />
      <SurfacePad
        name="PERSONNEL-ZONE-COMPACTED-EARTH"
        center={[-270, 230]}
        size={[180, 170]}
        y={0.029}
        kind="compacted-earth"
        materials={surfaceMaterials}
        details={surfaceDetails}
        seed={211}
        spacing={8}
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
          color: FAYID_SURFACE_STYLES.courtyard.color,
          collidable: false,
        }}
        color={FAYID_SURFACE_STYLES.courtyard.color}
      />
      <SurfacePad
        name="ADMIN-PLAZA-COURTYARD"
        center={[30, 130]}
        size={[100, 55]}
        y={0.039}
        kind="courtyard"
        materials={surfaceMaterials}
        details={surfaceDetails}
        seed={307}
        spacing={5}
        joints
      />
      <FoundationSurfaces materials={surfaceMaterials} details={surfaceDetails} />
      {FAYID_ROUTES.filter((route) => route.category !== 'taxiway')
        .map((route) => <RouteSurface key={route.id} route={route} materials={surfaceMaterials} />)}
      <RouteSurface route={taxiwayRoute} materials={surfaceMaterials} />
      <ServiceSurfacePads materials={surfaceMaterials} details={surfaceDetails} />
      {FAYID_FACILITIES.map((facility) => (
        <FacilityBlock
          key={facility.id}
          facility={facility}
          showCommsInterior={showCommsInterior}
          showAdminInterior={showAdminInterior}
          showWorkshopInterior={showWorkshopInterior}
          showHangarInterior={showHangarInterior}
          surfaceMaterials={surfaceMaterials}
          surfaceDetails={surfaceDetails}
        />
      ))}
      {showPlanningHelpers && (
        <>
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
        </>
      )}
    </group>
    <FayidNpcPopulation origin={origin} onMetricsChange={onNpcMetricsChange} />
    </>
  )
}

export function FayidWalkController({
  origin = defaultOrigin,
  onFootstep,
}: {
  origin?: FayidWorldOrigin
  onFootstep?: () => void
}) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const position = useRef(new Vector3())
  const keys = useRef(new Set<string>())
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const direction = useRef(new Vector3())
  const footstepElapsed = useRef(0)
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
    if (keys.current.size === 0) {
      footstepElapsed.current = 0
      return
    }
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
    if (direction.current.lengthSq() === 0) {
      footstepElapsed.current = 0
      return
    }
    direction.current.normalize()

    const step = 2.4 * Math.min(delta, 0.05)
    const [originX, originY, originZ] = origin
    const previousX = position.current.x
    const previousZ = position.current.z
    const nextX = position.current.x + direction.current.x * step
    const nextZ = position.current.z + direction.current.z * step
    const localX = nextX - originX
    const localZ = nextZ - originZ
    if (!isFayidPositionBlocked(localX, position.current.z - originZ)) position.current.x = nextX
    if (!isFayidPositionBlocked(position.current.x - originX, localZ)) position.current.z = nextZ
    const distanceMoved = Math.hypot(position.current.x - previousX, position.current.z - previousZ)
    if (distanceMoved <= 0.0001) return
    position.current.y = originY + 1.65
    camera.position.copy(position.current)
    footstepElapsed.current += Math.min(delta, 0.05)
    if (footstepElapsed.current >= 0.52) {
      footstepElapsed.current -= 0.52
      onFootstep?.()
    }
  })

  return null
}

export { FAYID_COORDINATE_SYSTEM, FAYID_PLANNING_BOUNDS }
