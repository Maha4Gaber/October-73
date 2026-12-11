import { Line } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { BoxGeometry, Group, MeshStandardMaterial, Vector3 } from 'three'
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
import { FayidGuardPost, FayidWaterTower } from './FayidSupportBuildings'
import {
  FAYID_COORDINATE_SYSTEM,
  FAYID_ADMIN_PLAZA_SURFACE_SECTIONS,
  FAYID_FACILITIES,
  FAYID_GATE_OPENING,
  FAYID_PERIMETER_BOUNDS,
  FAYID_PLANNING_BOUNDS,
  FAYID_ROUTES,
  FAYID_TAXIWAY_POINTS,
  FAYID_ZONES,
} from './FayidMasterplan'
import {
  FAYID_PLAYER_RADIUS,
  getFayidInteriorFocus,
  getFayidInteriorFloorAt,
  isFayidPositionBlocked,
  type FayidAccessibleBuildingId,
} from './FayidNavigation'
import { FayidNpcPopulation } from './FayidNpcPopulation'
import type { FayidNpcPerformanceMetrics } from './FayidNpcPopulation'
import { FayidDustMotes } from './FayidAtmosphere'
import {
  applyFayidBuildingWallMaps,
  disposeFayidBuildingWallMaps,
  loadFayidBuildingWallMaps,
} from './FayidBuildingWallTextures'
import type { FayidBuildingWallMaps } from './FayidBuildingWallTextures'
import { FayidGroundCover } from './FayidGroundCover'
import {
  disposeScene01GroundMaps,
  loadScene01GroundMaps,
} from '../../game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundMaterial'
import type { Scene01GroundMaps } from '../../game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundMaterial'
import {
  buildFayidConcreteJointGeometry,
  buildFayidConcreteWearGeometry,
  buildFayidPlanarSurfaceGeometry,
  buildFayidRouteSurfaceGeometry,
  createFayidSurfaceMaterials,
  FAYID_SURFACE_STYLES,
  getFayidSandTextureRepeat,
  type FayidSurfaceHeightAt,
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

function facilitySurfaceY(id: string): number {
  const facility = FAYID_FACILITIES.find((candidate) => candidate.id === id)
  if (!facility) throw new Error(`The approved Fayid facility ${id} is unavailable.`)
  return facility.height + 0.006
}

const runwaySurfaceY = facilitySurfaceY('RUNWAY-01')
const apronSurfaceY = facilitySurfaceY('APRON-01')
const FAYID_BASE_GROUND_SIZE = [1250, 920] as const
// Render clearances above GIS, not terrain elevations.
const GIS_SURFACE_CLEARANCE = {
  openGround: 0.008,
  foundation: 0.01,
  runway: 0.01,
  taxiwayStart: 0.012,
  apron: 0.014,
  taxiwayEnd: 0.016,
  service: 0.016,
  road: 0.018,
  pedestrian: 0.02,
} as const

type FayidSurfaceMaterials = ReturnType<typeof createFayidSurfaceMaterials>
type FayidSurfaceDetails = {
  joints: MeshStandardMaterial
  wear: MeshStandardMaterial
}

function SurfacePad({ name, center, size, y, kind, materials, details, seed, spacing = 6, joints = false, wear = false, heightAt, integratedY }: {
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
  heightAt?: FayidSurfaceHeightAt
  integratedY?: number
}) {
  const [centerX, centerZ] = center
  const [width, depth] = size
  const surfaceHeightAt = useMemo(
    () => heightAt && integratedY !== undefined
      ? (x: number, z: number) => heightAt(x, z) + integratedY - y
      : heightAt,
    [heightAt, integratedY, y],
  )
  const geometry = useMemo(
    () => buildFayidPlanarSurfaceGeometry(width, depth, [centerX, centerZ], kind, spacing, surfaceHeightAt),
    [centerX, centerZ, kind, width, depth, spacing, surfaceHeightAt],
  )
  const jointGeometry = useMemo(
    () => joints
      ? buildFayidConcreteJointGeometry(width, depth, seed, surfaceHeightAt, [centerX, centerZ])
      : null,
    [centerX, centerZ, joints, seed, surfaceHeightAt, width, depth],
  )
  const wearGeometry = useMemo(
    () => wear
      ? buildFayidConcreteWearGeometry(width, depth, seed, surfaceHeightAt, [centerX, centerZ])
      : null,
    [centerX, centerZ, wear, seed, surfaceHeightAt, width, depth],
  )
  useEffect(() => () => {
    geometry.dispose()
    jointGeometry?.dispose()
    wearGeometry?.dispose()
  }, [geometry, jointGeometry, wearGeometry])

  return (
    <group name={name} position={[center[0], y, center[1]]}>
      <mesh name={`${name}-BASE`} geometry={geometry} material={materials[kind]} receiveShadow castShadow={false} />
      {jointGeometry && (
        <mesh
          name={`${name}-JOINTS`}
          geometry={jointGeometry}
          material={details.joints}
          position={[0, 0.001, 0]}
          receiveShadow={false}
          castShadow={false}
        />
      )}
      {wearGeometry && (
        <mesh
          name={`${name}-WEAR`}
          geometry={wearGeometry}
          material={details.wear}
          position={[0, 0.002, 0]}
          receiveShadow={false}
          castShadow={false}
        />
      )}
    </group>
  )
}

function RouteSurface({ route, materials, heightAt }: {
  route: FayidRoute
  materials: FayidSurfaceMaterials
  heightAt?: FayidSurfaceHeightAt
}) {
  const kind: FayidSurfaceKind = route.category === 'taxiway'
    ? 'taxiway'
    : route.category === 'vehicle-road'
      ? 'vehicle-road'
      : 'compacted-earth'
  const y = heightAt ? 0 : route.category === 'taxiway' ? runwaySurfaceY : 0.14
  const transitionYAt = useMemo(() => {
    if (heightAt) {
      return route.category === 'taxiway'
        ? (progress: number) => GIS_SURFACE_CLEARANCE.taxiwayStart +
          (GIS_SURFACE_CLEARANCE.taxiwayEnd - GIS_SURFACE_CLEARANCE.taxiwayStart) * progress
        : () => route.category === 'pedestrian-path'
          ? GIS_SURFACE_CLEARANCE.pedestrian
          : GIS_SURFACE_CLEARANCE.road
    }
    return route.category === 'taxiway'
      ? (progress: number) => (apronSurfaceY - runwaySurfaceY) * progress
      : undefined
  }, [heightAt, route.category])
  const geometry = useMemo(
    () => buildFayidRouteSurfaceGeometry(route.points, route.width, y, kind, heightAt, transitionYAt),
    [heightAt, kind, route, transitionYAt, y],
  )
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <mesh
      name={`${route.id}-SURFACE`}
      geometry={geometry}
      material={materials[kind]}
      receiveShadow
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

function FacilityBlock({ facility, showCommsInterior, showAdminInterior, showWorkshopInterior, showHangarInterior, activeInteriorId, openDoorIds, surfaceMaterials, surfaceDetails, showBaseGround, heightAt }: {
  facility: FayidFacility
  showCommsInterior: boolean
  showAdminInterior: boolean
  showWorkshopInterior: boolean
  showHangarInterior: boolean
  activeInteriorId: FayidAccessibleBuildingId | null
  openDoorIds?: ReadonlySet<string>
  surfaceMaterials: FayidSurfaceMaterials
  surfaceDetails: FayidSurfaceDetails
  showBaseGround: boolean
  heightAt?: FayidSurfaceHeightAt
}) {
  if (facility.id === 'RUNWAY-01' || facility.id === 'APRON-01' || facility.id === 'VEHICLE-01') {
    const kind: FayidSurfaceKind = facility.id === 'RUNWAY-01'
      ? 'runway'
      : facility.id === 'APRON-01'
        ? 'apron'
        : 'compacted-earth'
    return (
      <>
        {showBaseGround && <FlatSurface facility={facility} color={FAYID_SURFACE_STYLES[kind].color} />}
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
          heightAt={heightAt}
          integratedY={facility.id === 'RUNWAY-01'
            ? GIS_SURFACE_CLEARANCE.runway
            : facility.id === 'APRON-01'
              ? GIS_SURFACE_CLEARANCE.apron
              : GIS_SURFACE_CLEARANCE.service}
        />
      </>
    )
  }

  if (facility.id === 'ADMIN-01') {
    return (
      <FayidAdminBuilding
        facility={facility}
        showInterior={showAdminInterior || activeInteriorId === 'ADMIN-01'}
        southDoorOpen={openDoorIds?.has('ADMIN-01-SOUTH') ?? false}
        northDoorOpen={openDoorIds?.has('ADMIN-01-NORTH') ?? false}
      />
    )
  }

  if (facility.id === 'BARRACK-01') {
    return <FayidBarracksBuilding facility={facility} />
  }

  if (facility.id === 'COMMS-01') {
    return (
      <FayidCommsBuilding
        facility={facility}
        showInterior={showCommsInterior || activeInteriorId === 'COMMS-01'}
        doorOpen={openDoorIds?.has('COMMS-01-WEST') ?? false}
      />
    )
  }

  if (facility.id === 'CONTROL-01') {
    return <FayidControlBuilding facility={facility} />
  }

  if (facility.id === 'HANGAR-01') {
    return (
      <FayidHangarBuilding
        facility={facility}
        showInterior={showHangarInterior || activeInteriorId === 'HANGAR-01'}
        loadingDoorOpen={openDoorIds?.has('HANGAR-01-LOADING') ?? false}
        personnelDoorOpen={openDoorIds?.has('HANGAR-01-PERSONNEL') ?? false}
      />
    )
  }

  if (facility.id === 'WORKSHOP-01') {
    return (
      <FayidWorkshopBuilding
        facility={facility}
        showInterior={showWorkshopInterior || activeInteriorId === 'WORKSHOP-01'}
        serviceDoorOpen={openDoorIds?.has('WORKSHOP-01-SERVICE') ?? false}
        personnelDoorOpen={openDoorIds?.has('WORKSHOP-01-PERSONNEL') ?? false}
      />
    )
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

  if (facility.id === 'WATER-01') {
    return <FayidWaterTower facility={facility} />
  }

  if (facility.id === 'GUARD-01') {
    return <FayidGuardPost facility={facility} />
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

function RunwayShoulders({ materials, details, heightAt }: {
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
  heightAt?: FayidSurfaceHeightAt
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
          heightAt={heightAt}
          integratedY={GIS_SURFACE_CLEARANCE.runway}
        />
      ))}
    </group>
  )
}

function FoundationSurfaces({ materials, details, heightAt }: {
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
  heightAt?: FayidSurfaceHeightAt
}) {
  return (
    <group name="FAYID-BUILDING-FOUNDATION-SURFACES">
      {FAYID_FACILITIES
        .filter((facility) =>
          facility.category === 'building' ||
          facility.id === 'GUARD-01' ||
          facility.id === 'WATER-01',
        )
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
            heightAt={heightAt}
            integratedY={GIS_SURFACE_CLEARANCE.foundation}
          />
        ))}
    </group>
  )
}

function ServiceSurfacePads({ materials, details, heightAt }: {
  materials: FayidSurfaceMaterials
  details: FayidSurfaceDetails
  heightAt?: FayidSurfaceHeightAt
}) {
  const pads: {
    id: string
    center: FayidPoint
    size: readonly [width: number, depth: number]
    y: number
    kind: FayidSurfaceKind
    joints: boolean
    wear: boolean
    integratedY: number
  }[] = [
    {
      id: 'HANGAR-01-AIRCRAFT-APRON-CONNECTOR-SURFACE',
      center: [321.25, -80],
      size: [22.5, 34],
      y: 0.126,
      kind: 'maintenance',
      joints: true,
      wear: true,
      integratedY: GIS_SURFACE_CLEARANCE.apron,
    },
    {
      id: 'WORKSHOP-01-SERVICE-APRON-SURFACE',
      center: [420, -26],
      size: [8, 6],
      y: 0.156,
      kind: 'maintenance',
      joints: true,
      wear: true,
      integratedY: GIS_SURFACE_CLEARANCE.service,
    },
    {
      id: 'STORE-01-LOADING-PAD-SURFACE',
      center: [200, 116.95],
      size: [4.8, 3.9],
      y: 0.156,
      kind: 'maintenance',
      joints: true,
      wear: false,
      integratedY: GIS_SURFACE_CLEARANCE.service,
    },
    {
      id: 'MESS-01-ENTRY-COURTYARD-SURFACE',
      center: [-231.5, 270],
      size: [5, 4.8],
      y: 0.156,
      kind: 'courtyard',
      joints: true,
      wear: false,
      integratedY: GIS_SURFACE_CLEARANCE.service,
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
          heightAt={heightAt}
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

function PerimeterSegment({
  id,
  start,
  end,
  heightAt,
  originY,
}: {
  id: string
  start: FayidPoint
  end: FayidPoint
  heightAt?: FayidSurfaceHeightAt
  originY: number
}) {
  const [startX, startZ] = start
  const [endX, endZ] = end
  const dx = endX - startX
  const dz = endZ - startZ
  const length = Math.hypot(dx, dz)
  const angle = Math.atan2(dx, dz)
  const geometry = useMemo(() => {
    const segment = new BoxGeometry(0.35, 2.5, length)
    if (heightAt) {
      const positions = segment.getAttribute('position')
      for (let index = 0; index < positions.count; index++) {
        const progress = (positions.getZ(index) + length / 2) / length
        const x = startX + dx * progress
        const z = startZ + dz * progress
        positions.setY(index, positions.getY(index) + heightAt(x, z) - originY)
      }
      positions.needsUpdate = true
      segment.computeVertexNormals()
    }
    return segment
  }, [dx, dz, endX, endZ, heightAt, length, originY, startX, startZ])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh
      name={id}
      geometry={geometry}
      position={[(startX + endX) / 2, 1.25, (startZ + endZ) / 2]}
      rotation={[0, angle, 0]}
      castShadow={false}
    >
      <meshStandardMaterial color="#777a76" roughness={1} />
    </mesh>
  )
}

function Perimeter({ heightAt, originY }: { heightAt?: FayidSurfaceHeightAt; originY: number }) {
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
      {segments.map(({ id, start, end }) => (
        <PerimeterSegment
          key={id}
          id={id}
          start={start}
          end={end}
          heightAt={heightAt}
          originY={originY}
        />
      ))}
    </group>
  )
}

export function FayidAirBase({
  origin = defaultOrigin,
  activeInteriorId = null,
  openDoorIds,
  showCommsInterior = false,
  showAdminInterior = false,
  showWorkshopInterior = false,
  showHangarInterior = false,
  showBaseGround = true,
  showPlanningHelpers = true,
  groundHeightAt,
  onNpcMetricsChange,
  onWallTextureError,
}: {
  origin?: FayidWorldOrigin
  activeInteriorId?: FayidAccessibleBuildingId | null
  openDoorIds?: ReadonlySet<string>
  showCommsInterior?: boolean
  showAdminInterior?: boolean
  showWorkshopInterior?: boolean
  showHangarInterior?: boolean
  showBaseGround?: boolean
  showPlanningHelpers?: boolean
  groundHeightAt?: FayidSurfaceHeightAt
  onNpcMetricsChange?: (metrics: FayidNpcPerformanceMetrics) => void
  onWallTextureError?: (message: string) => void
}) {
  const textureAnisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())
  const airBaseRef = useRef<Group>(null)
  const [wallMaps, setWallMaps] = useState<FayidBuildingWallMaps | null>(null)
  const originY = origin[1]
  const surfaceHeightAt = useMemo(
    () => groundHeightAt
      ? (x: number, z: number) => groundHeightAt(x, z) - originY
      : undefined,
    [groundHeightAt, originY],
  )
  const surfaceMaterials = useMemo(() => createFayidSurfaceMaterials(), [])
  const surfaceDetails = useMemo<FayidSurfaceDetails>(() => ({
    joints: new MeshStandardMaterial({
      color: '#656660',
      roughness: 1,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    }),
    wear: new MeshStandardMaterial({
      color: '#4e4e49',
      roughness: 1,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
    }),
  }), [])
  useEffect(() => () => {
    Object.values(surfaceMaterials).forEach((material) => material.dispose())
    surfaceDetails.joints.dispose()
    surfaceDetails.wear.dispose()
  }, [surfaceDetails, surfaceMaterials])

  useEffect(() => {
    let active = true
    let loadedMaps: FayidBuildingWallMaps | null = null
    loadFayidBuildingWallMaps().then((maps) => {
      if (!active) {
        disposeFayidBuildingWallMaps(maps)
        return
      }
      loadedMaps = maps
      for (const texture of [maps.diffuse, maps.normal, maps.roughness]) {
        texture.anisotropy = textureAnisotropy
        texture.needsUpdate = true
      }
      setWallMaps(maps)
    }).catch((reason: unknown) => {
      if (!active) return
      const message = reason instanceof Error ? reason.message : String(reason)
      if (onWallTextureError) onWallTextureError(message)
      else console.error('Unable to load Fayid exterior wall textures.', reason)
    })
    return () => {
      active = false
      if (loadedMaps) disposeFayidBuildingWallMaps(loadedMaps)
    }
  }, [onWallTextureError, textureAnisotropy])

  useLayoutEffect(() => {
    if (!wallMaps || !airBaseRef.current) return
    const appliedCount = applyFayidBuildingWallMaps(airBaseRef.current, wallMaps)
    if (appliedCount === 0) {
      const message = 'No exterior plaster materials were found for the downloaded wall textures.'
      if (onWallTextureError) onWallTextureError(message)
      else console.error(message)
    }
  }, [onWallTextureError, wallMaps])

  useEffect(() => {
    if (!showBaseGround) return

    let active = true
    let loadedMaps: Scene01GroundMaps | null = null
    loadScene01GroundMaps().then((maps) => {
      if (!active) {
        disposeScene01GroundMaps(maps)
        return
      }

      loadedMaps = maps
      const looseSand = surfaceMaterials['loose-sand']
      const [repeatX, repeatY] = getFayidSandTextureRepeat(
        FAYID_BASE_GROUND_SIZE[0],
        FAYID_BASE_GROUND_SIZE[1],
      )
      for (const texture of [maps.diffuse, maps.normal, maps.roughness, maps.macroDiffuse]) {
        if (texture === maps.macroDiffuse) texture.repeat.set(1, 1)
        else texture.repeat.set(repeatX, repeatY)
        texture.anisotropy = textureAnisotropy
      }
      looseSand.vertexColors = false
      looseSand.color.set('#ffffff')
      looseSand.map = maps.macroDiffuse
      looseSand.normalMap = maps.normal
      looseSand.normalScale.set(0.35, 0.35)
      looseSand.roughnessMap = maps.roughness
      looseSand.needsUpdate = true
    }).catch((error: unknown) => {
      if (active) console.error('Unable to load approved Fayid loose-sand textures.', error)
    })

    return () => {
      active = false
      if (!loadedMaps) return
      const looseSand = surfaceMaterials['loose-sand']
      looseSand.vertexColors = true
      looseSand.color.set(FAYID_SURFACE_STYLES['loose-sand'].color)
      looseSand.map = null
      looseSand.normalMap = null
      looseSand.roughnessMap = null
      looseSand.needsUpdate = true
      disposeScene01GroundMaps(loadedMaps)
    }
  }, [showBaseGround, surfaceMaterials, textureAnisotropy])

  const envelope = [
    [-600, 0.16, -450],
    [600, 0.16, -450],
    [600, 0.16, 450],
    [-600, 0.16, 450],
    [-600, 0.16, -450],
  ] as [number, number, number][]

  return (
    <>
    <group ref={airBaseRef} name="FAYID_AIR_BASE_GREYBOX" position={origin}>
      <FayidDustMotes />
      {showBaseGround && (
        <>
          <mesh
            name="GROUND-PLANE-01"
            position={[-25, -0.08, 0]}
            receiveShadow={false}
          >
            <boxGeometry args={[FAYID_BASE_GROUND_SIZE[0], 0.16, FAYID_BASE_GROUND_SIZE[1]]} />
            <meshStandardMaterial color={FAYID_SURFACE_STYLES['loose-sand'].color} roughness={1} />
          </mesh>
          <SurfacePad
            name="GROUND-PLANE-LOOSE-SAND"
            center={[-25, 0]}
            size={FAYID_BASE_GROUND_SIZE}
            y={0.004}
            kind="loose-sand"
            materials={surfaceMaterials}
            details={surfaceDetails}
            seed={1}
            spacing={8}
          />
        </>
      )}
      <FayidGroundCover groundHeightAt={surfaceHeightAt} />
      <RunwayShoulders
        materials={surfaceMaterials}
        details={surfaceDetails}
        heightAt={surfaceHeightAt}
      />
      {showPlanningHelpers && FAYID_ZONES.map((zone) => <ZoneOutline key={zone.id} zone={zone} />)}
      {showPlanningHelpers && <Line points={envelope} color="#e5d6b3" lineWidth={1} />}
      <Perimeter heightAt={groundHeightAt} originY={originY} />
      {showBaseGround && (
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
      )}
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
        heightAt={surfaceHeightAt}
        integratedY={GIS_SURFACE_CLEARANCE.openGround}
      />
      {showBaseGround && (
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
      )}
      <group name="ADMIN-PLAZA-COURTYARD">
        {FAYID_ADMIN_PLAZA_SURFACE_SECTIONS.map((section, index) => (
          <SurfacePad
            key={section.id}
            name={`ADMIN-PLAZA-COURTYARD-${section.id}`}
            center={section.center}
            size={section.size}
            y={0.039}
            kind="courtyard"
            materials={surfaceMaterials}
            details={surfaceDetails}
            seed={307 + index}
            spacing={5}
            heightAt={surfaceHeightAt}
            integratedY={GIS_SURFACE_CLEARANCE.openGround}
          />
        ))}
      </group>
      <FoundationSurfaces
        materials={surfaceMaterials}
        details={surfaceDetails}
        heightAt={surfaceHeightAt}
      />
      {FAYID_ROUTES.filter((route) => route.category !== 'taxiway')
        .map((route) => (
          <RouteSurface
            key={route.id}
            route={route}
            materials={surfaceMaterials}
            heightAt={surfaceHeightAt}
          />
        ))}
      <RouteSurface route={taxiwayRoute} materials={surfaceMaterials} heightAt={surfaceHeightAt} />
      <ServiceSurfacePads
        materials={surfaceMaterials}
        details={surfaceDetails}
        heightAt={surfaceHeightAt}
      />
      {FAYID_FACILITIES.map((facility) => {
        const isSurfaceRecord = ['RUNWAY-01', 'APRON-01', 'VEHICLE-01'].includes(facility.id)
        const terrainOffset = surfaceHeightAt && !isSurfaceRecord
          ? surfaceHeightAt(facility.center[0], facility.center[1])
          : 0
        return (
          <group key={facility.id} position={[0, terrainOffset, 0]}>
            <FacilityBlock
              facility={facility}
              showCommsInterior={showCommsInterior}
              showAdminInterior={showAdminInterior}
              showWorkshopInterior={showWorkshopInterior}
              showHangarInterior={showHangarInterior}
              activeInteriorId={activeInteriorId}
              openDoorIds={openDoorIds}
              surfaceMaterials={surfaceMaterials}
              surfaceDetails={surfaceDetails}
              showBaseGround={showBaseGround}
              heightAt={surfaceHeightAt}
            />
          </group>
        )
      })}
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
    <FayidNpcPopulation
      origin={origin}
      groundHeightAt={surfaceHeightAt}
      onMetricsChange={onNpcMetricsChange}
    />
    </>
  )
}

export function FayidWalkController({
  origin = defaultOrigin,
  onFootstep,
  onInteriorFocusChange,
}: {
  origin?: FayidWorldOrigin
  onFootstep?: () => void
  onInteriorFocusChange?: (buildingId: FayidAccessibleBuildingId | null) => void
}) {
  const camera = useThree((state) => state.camera)
  const canvas = useThree((state) => state.gl.domElement)
  const position = useRef(new Vector3())
  const keys = useRef(new Set<string>())
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const direction = useRef(new Vector3())
  const footstepElapsed = useRef(0)
  const interiorFocus = useRef<FayidAccessibleBuildingId | null>(null)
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
    interiorFocus.current = getFayidInteriorFocus(originX - 5, originZ + 130)
    onInteriorFocusChange?.(interiorFocus.current)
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
      interiorFocus.current = null
      onInteriorFocusChange?.(null)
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
  }, [camera, canvas, movementKeys, onInteriorFocusChange, origin])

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
    const nextXInterior = getFayidInteriorFocus(localX, position.current.z - originZ)
    if (!isFayidPositionBlocked(
      localX,
      position.current.z - originZ,
      FAYID_PLAYER_RADIUS,
      nextXInterior,
    )) position.current.x = nextX
    const nextZInterior = getFayidInteriorFocus(position.current.x - originX, localZ)
    if (!isFayidPositionBlocked(
      position.current.x - originX,
      localZ,
      FAYID_PLAYER_RADIUS,
      nextZInterior,
    )) position.current.z = nextZ
    const distanceMoved = Math.hypot(position.current.x - previousX, position.current.z - previousZ)
    const activeInteriorId = getFayidInteriorFocus(
      position.current.x - originX,
      position.current.z - originZ,
    )
    if (activeInteriorId !== interiorFocus.current) {
      interiorFocus.current = activeInteriorId
      onInteriorFocusChange?.(activeInteriorId)
    }
    if (distanceMoved <= 0.0001) return
    const interiorFloor = getFayidInteriorFloorAt(
      position.current.x - originX,
      position.current.z - originZ,
    )
    position.current.y = originY + (interiorFloor?.topY ?? 0) + 1.65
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
