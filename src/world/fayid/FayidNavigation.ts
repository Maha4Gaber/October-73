import {
  FAYID_FACILITIES,
  FAYID_WALK_BOUNDS,
} from './FayidMasterplan'
import type { FayidBounds, FayidFacility } from './FayidMasterplan'
import {
  FAYID_ADMIN_INTERIOR_LAYOUT,
  getFayidAdminWallSegments,
} from './FayidAdminInteriorLayout'
import { FAYID_COMMS_INTERIOR_LAYOUT } from './FayidCommsInteriorLayout'
import {
  FAYID_HANGAR_INTERIOR_LAYOUT,
  getFayidHangarWallSegments,
} from './FayidHangarInteriorLayout'
import { FAYID_WORKSHOP_INTERIOR_LAYOUT } from './FayidWorkshopInteriorLayout'

export const FAYID_PLAYER_RADIUS = 0.35
export const FAYID_ACCESSIBLE_BUILDING_IDS = [
  'ADMIN-01',
  'COMMS-01',
  'HANGAR-01',
  'WORKSHOP-01',
] as const

export type FayidAccessibleBuildingId = (typeof FAYID_ACCESSIBLE_BUILDING_IDS)[number]

export type FayidNavigationLayout = {
  facilities: readonly FayidFacility[]
  bounds: FayidBounds
}

const DEFAULT_NAVIGATION_LAYOUT: FayidNavigationLayout = {
  facilities: FAYID_FACILITIES,
  bounds: FAYID_WALK_BOUNDS,
}

const INTERIOR_FOCUS_MARGIN = 1.25

export type FayidDoorway = {
  id: string
  buildingId: FayidAccessibleBuildingId
  label: string
}

type FayidDoorwayLayout = FayidDoorway & {
  axis: 'x' | 'z'
  center: number
  face: number
  width: number
}

const FAYID_DOORWAY_LAYOUTS: readonly FayidDoorwayLayout[] = [
  {
    id: 'ADMIN-01-SOUTH',
    buildingId: 'ADMIN-01',
    label: 'مبنى الإدارة',
    axis: 'x',
    center: 0,
    face: FAYID_ADMIN_INTERIOR_LAYOUT.exterior.depth / 2,
    width: FAYID_ADMIN_INTERIOR_LAYOUT.exterior.southDoorWidth,
  },
  {
    id: 'ADMIN-01-NORTH',
    buildingId: 'ADMIN-01',
    label: 'مبنى الإدارة',
    axis: 'x',
    center: 0,
    face: -FAYID_ADMIN_INTERIOR_LAYOUT.exterior.depth / 2,
    width: FAYID_ADMIN_INTERIOR_LAYOUT.exterior.northDoorWidth,
  },
  {
    id: 'COMMS-01-WEST',
    buildingId: 'COMMS-01',
    label: 'مبنى الاتصالات',
    axis: 'z',
    center: 0,
    face: -FAYID_COMMS_INTERIOR_LAYOUT.exterior.width / 2,
    width: FAYID_COMMS_INTERIOR_LAYOUT.exterior.doorWidth,
  },
  {
    id: 'HANGAR-01-LOADING',
    buildingId: 'HANGAR-01',
    label: 'الحظيرة',
    axis: 'z',
    center: 0,
    face: -FAYID_HANGAR_INTERIOR_LAYOUT.exterior.width / 2,
    width: FAYID_HANGAR_INTERIOR_LAYOUT.exterior.loadingDoorWidth,
  },
  {
    id: 'HANGAR-01-PERSONNEL',
    buildingId: 'HANGAR-01',
    label: 'الحظيرة',
    axis: 'x',
    center: 0,
    face: FAYID_HANGAR_INTERIOR_LAYOUT.exterior.depth / 2,
    width: FAYID_HANGAR_INTERIOR_LAYOUT.exterior.personnelDoorWidth,
  },
  {
    id: 'WORKSHOP-01-SERVICE',
    buildingId: 'WORKSHOP-01',
    label: 'الورشة',
    axis: 'x',
    center: 0,
    face: FAYID_WORKSHOP_INTERIOR_LAYOUT.exterior.depth / 2,
    width: FAYID_WORKSHOP_INTERIOR_LAYOUT.exterior.serviceDoorWidth,
  },
  {
    id: 'WORKSHOP-01-PERSONNEL',
    buildingId: 'WORKSHOP-01',
    label: 'الورشة',
    axis: 'x',
    center: FAYID_WORKSHOP_INTERIOR_LAYOUT.exterior.personnelDoor.centerX,
    face: FAYID_WORKSHOP_INTERIOR_LAYOUT.exterior.depth / 2,
    width: FAYID_WORKSHOP_INTERIOR_LAYOUT.exterior.personnelDoor.width,
  },
]

function circleIntersectsRectangle(
  x: number,
  z: number,
  radius: number,
  center: readonly [number, number],
  size: readonly [number, number],
): boolean {
  const nearestX = Math.max(center[0] - size[0] / 2, Math.min(center[0] + size[0] / 2, x))
  const nearestZ = Math.max(center[1] - size[1] / 2, Math.min(center[1] + size[1] / 2, z))
  return (x - nearestX) ** 2 + (z - nearestZ) ** 2 < radius ** 2
}

function getLocalPosition(x: number, z: number, buildingId: FayidAccessibleBuildingId, layout: FayidNavigationLayout) {
  const facility = layout.facilities.find(({ id }) => id === buildingId)
  if (!facility) throw new Error(`Missing accessible Fayid facility ${buildingId}.`)
  const dx = x - facility.center[0]
  const dz = z - facility.center[1]
  const cosine = Math.cos(facility.rotation)
  const sine = Math.sin(facility.rotation)
  return {
    x: dx * cosine + dz * sine,
    z: -dx * sine + dz * cosine,
  }
}

function isNearDoorway(
  x: number,
  z: number,
  doorway: FayidDoorwayLayout,
  radius: number,
  normalMargin: number,
  layout: FayidNavigationLayout,
) {
  const local = getLocalPosition(x, z, doorway.buildingId, layout)
  const along = doorway.axis === 'x' ? local.x : local.z
  const across = doorway.axis === 'x' ? local.z : local.x
  return Math.abs(along - doorway.center) <= doorway.width / 2 + radius &&
    Math.abs(across - doorway.face) <= normalMargin
}

export function getFayidDoorAt(x: number, z: number, layout = DEFAULT_NAVIGATION_LAYOUT): FayidDoorway | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new Error('Invalid Fayid doorway position.')
  }
  return FAYID_DOORWAY_LAYOUTS.find((doorway) =>
    isNearDoorway(x, z, doorway, FAYID_PLAYER_RADIUS, INTERIOR_FOCUS_MARGIN, layout),
  ) ?? null
}

export function getFayidInteriorFocus(x: number, z: number, layout = DEFAULT_NAVIGATION_LAYOUT): FayidAccessibleBuildingId | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new Error('Invalid Fayid interior focus position.')
  }

  const floor = getFayidInteriorFloorAt(x, z, layout)
  if (floor) return floor.id

  return getFayidDoorAt(x, z, layout)?.buildingId ?? null
}

export function getFayidInteriorPassageAccessId(
  x: number,
  z: number,
  openDoorIds: ReadonlySet<string>,
  layout = DEFAULT_NAVIGATION_LAYOUT,
): FayidAccessibleBuildingId | null {
  const floor = getFayidInteriorFloorAt(x, z, layout)
  if (floor) return floor.id
  const doorway = getFayidDoorAt(x, z, layout)
  return doorway && openDoorIds.has(doorway.id) ? doorway.buildingId : null
}

export function getFayidInteriorFloorAt(
  x: number,
  z: number,
  layout = DEFAULT_NAVIGATION_LAYOUT,
): { id: FayidAccessibleBuildingId; center: readonly [number, number]; topY: number } | null {
  if (!Number.isFinite(x) || !Number.isFinite(z)) {
    throw new Error('Invalid Fayid interior floor position.')
  }

  for (const id of FAYID_ACCESSIBLE_BUILDING_IDS) {
    const facility = layout.facilities.find(({ id: facilityId }) => facilityId === id)
    if (!facility) throw new Error(`Missing accessible Fayid facility ${id}.`)
    const dx = x - facility.center[0]
    const dz = z - facility.center[1]
    const cosine = Math.cos(facility.rotation)
    const sine = Math.sin(facility.rotation)
    const localX = dx * cosine + dz * sine
    const localZ = -dx * sine + dz * cosine
    const floor = id === 'ADMIN-01'
      ? FAYID_ADMIN_INTERIOR_LAYOUT.floor
      : id === 'COMMS-01'
        ? FAYID_COMMS_INTERIOR_LAYOUT.floor
        : id === 'HANGAR-01'
          ? FAYID_HANGAR_INTERIOR_LAYOUT.floor
          : FAYID_WORKSHOP_INTERIOR_LAYOUT.floor
    if (
      localX >= floor.minX + FAYID_PLAYER_RADIUS &&
      localX <= floor.maxX - FAYID_PLAYER_RADIUS &&
      localZ >= floor.minZ + FAYID_PLAYER_RADIUS &&
      localZ <= floor.maxZ - FAYID_PLAYER_RADIUS
    ) return { id, center: facility.center, topY: floor.topY }
  }
  return null
}

export function getFayidInteriorFloorHeight(
  x: number,
  z: number,
  groundHeightAt: (x: number, z: number) => number,
  layout = DEFAULT_NAVIGATION_LAYOUT,
): number | null {
  const floor = getFayidInteriorFloorAt(x, z, layout)
  return floor ? groundHeightAt(floor.center[0], floor.center[1]) + floor.topY : null
}

function isCommsPositionBlocked(
  localX: number,
  localZ: number,
  radius: number,
  activeInteriorId: FayidAccessibleBuildingId | null,
): boolean {
  const { exterior, floor, partition, furnitureColliders } = FAYID_COMMS_INTERIOR_LAYOUT
  if (!circleIntersectsRectangle(localX, localZ, radius, [0, 0], [exterior.width, exterior.depth])) {
    return false
  }

  const insideRoom =
    localX >= floor.minX + radius &&
    localX <= floor.maxX - radius &&
    localZ >= floor.minZ + radius &&
    localZ <= floor.maxZ - radius
  const insideEntryPassage =
    localX >= -exterior.width / 2 - radius &&
    localX <= floor.minX + radius &&
    Math.abs(localZ) <= exterior.doorWidth / 2 - radius
  if (!insideRoom && !insideEntryPassage) return true
  if (insideEntryPassage) return activeInteriorId !== 'COMMS-01'

  const partitionCollides = circleIntersectsRectangle(
    localX,
    localZ,
    radius,
    [partition.centerX, 0],
    [partition.thickness, floor.maxZ - floor.minZ],
  )
  const canPassPartition = Math.abs(localZ) <= partition.openingWidth / 2 - radius
  if (partitionCollides && !canPassPartition) return true

  return furnitureColliders.some(({ center, size }) =>
    circleIntersectsRectangle(localX, localZ, radius, center, size),
  )
}

function isAdminPositionBlocked(
  localX: number,
  localZ: number,
  radius: number,
  activeInteriorId: FayidAccessibleBuildingId | null,
): boolean {
  const { exterior, floor, walkableAreas, walls, furnitureColliders } = FAYID_ADMIN_INTERIOR_LAYOUT
  if (!circleIntersectsRectangle(localX, localZ, radius, [0, 0], [exterior.width, exterior.depth])) {
    return false
  }

  const insideFloor =
    localX >= floor.minX + radius &&
    localX <= floor.maxX - radius &&
    localZ >= floor.minZ + radius &&
    localZ <= floor.maxZ - radius
  const insideSouthEntrance =
    Math.abs(localX) <= exterior.southDoorWidth / 2 - radius &&
    localZ >= floor.maxZ - radius &&
    localZ <= exterior.depth / 2 + 0.8
  const insideNorthEntrance =
    Math.abs(localX) <= exterior.northDoorWidth / 2 - radius &&
    localZ <= floor.minZ + radius &&
    localZ >= -exterior.depth / 2 - 0.45

  if (!insideFloor) {
    return !(
      activeInteriorId === 'ADMIN-01' &&
      (insideSouthEntrance || insideNorthEntrance)
    )
  }
  if (!walkableAreas.some(({ center, size }) => circleIntersectsRectangle(localX, localZ, radius, center, size))) {
    return true
  }

  const blockedByWall = walls.some((wall) =>
    getFayidAdminWallSegments(wall).some((segment) => {
      const center: readonly [number, number] = wall.axis === 'z'
        ? [wall.center[0], wall.center[1] + segment.center]
        : [wall.center[0] + segment.center, wall.center[1]]
      const size: readonly [number, number] = wall.axis === 'z'
        ? [wall.thickness, segment.length]
        : [segment.length, wall.thickness]
      return circleIntersectsRectangle(localX, localZ, radius, center, size)
    }),
  )
  if (blockedByWall) return true

  return furnitureColliders.some(({ center, size }) =>
    circleIntersectsRectangle(localX, localZ, radius, center, size),
  )
}

function isWorkshopPositionBlocked(
  localX: number,
  localZ: number,
  radius: number,
  activeInteriorId: FayidAccessibleBuildingId | null,
): boolean {
  const { exterior, floor, walkableAreas, partition, furnitureColliders } = FAYID_WORKSHOP_INTERIOR_LAYOUT
  if (!circleIntersectsRectangle(localX, localZ, radius, [0, 0], [exterior.width, exterior.depth])) {
    return false
  }

  const insideFloor =
    localX >= floor.minX + radius &&
    localX <= floor.maxX - radius &&
    localZ >= floor.minZ + radius &&
    localZ <= floor.maxZ - radius
  const insideServiceEntrance =
    Math.abs(localX) <= exterior.serviceDoorWidth / 2 - radius &&
    localZ >= floor.maxZ - radius &&
    localZ <= exterior.depth / 2 + 0.8
  const insidePersonnelEntrance =
    Math.abs(localX - exterior.personnelDoor.centerX) <= exterior.personnelDoor.width / 2 - radius &&
    localZ >= floor.maxZ - radius &&
    localZ <= exterior.depth / 2 + 0.8

  if (!insideFloor) {
    return !(
      activeInteriorId === 'WORKSHOP-01' &&
      (insideServiceEntrance || insidePersonnelEntrance)
    )
  }
  if (!walkableAreas.some(({ center, size }) =>
    circleIntersectsRectangle(localX, localZ, radius, center, size),
  )) return true

  const blockedByPartition = partition.segments.some(({ centerZ, length }) =>
    circleIntersectsRectangle(
      localX,
      localZ,
      radius,
      [partition.centerX, centerZ],
      [partition.thickness, length],
    ),
  )
  if (blockedByPartition) return true

  return furnitureColliders.some(({ center, size }) =>
    circleIntersectsRectangle(localX, localZ, radius, center, size),
  )
}

function isHangarPositionBlocked(
  localX: number,
  localZ: number,
  radius: number,
  activeInteriorId: FayidAccessibleBuildingId | null,
): boolean {
  const { exterior, floor, walkableAreas, walls, furnitureColliders, structuralColliders } = FAYID_HANGAR_INTERIOR_LAYOUT
  if (!circleIntersectsRectangle(localX, localZ, radius, [0, 0], [exterior.width, exterior.depth])) {
    return false
  }

  const insideFloor =
    localX >= floor.minX + radius &&
    localX <= floor.maxX - radius &&
    localZ >= floor.minZ + radius &&
    localZ <= floor.maxZ - radius
  const insideLoadingEntrance =
    localX <= floor.minX + radius &&
    localX >= -exterior.width / 2 - 0.8 &&
    Math.abs(localZ) <= exterior.loadingDoorWidth / 2 - radius
  const insidePersonnelEntrance =
    Math.abs(localX) <= exterior.personnelDoorWidth / 2 - radius &&
    localZ >= floor.maxZ - radius &&
    localZ <= exterior.depth / 2 + 0.8

  if (!insideFloor) {
    return !(
      activeInteriorId === 'HANGAR-01' &&
      (insideLoadingEntrance || insidePersonnelEntrance)
    )
  }
  if (!walkableAreas.some(({ center, size }) =>
    circleIntersectsRectangle(localX, localZ, radius, center, size),
  )) return true

  const blockedByWall = walls.some((wall) =>
    getFayidHangarWallSegments(wall).some((segment) => {
      const center: readonly [number, number] = wall.axis === 'z'
        ? [wall.center[0], wall.center[1] + segment.center]
        : [wall.center[0] + segment.center, wall.center[1]]
      const size: readonly [number, number] = wall.axis === 'z'
        ? [wall.thickness, segment.length]
        : [segment.length, wall.thickness]
      return circleIntersectsRectangle(localX, localZ, radius, center, size)
    }),
  )
  if (blockedByWall) return true

  return [...furnitureColliders, ...structuralColliders].some(({ center, size }) =>
    circleIntersectsRectangle(localX, localZ, radius, center, size),
  )
}

export function isFayidPositionBlocked(
  x: number,
  z: number,
  radius = FAYID_PLAYER_RADIUS,
  activeInteriorId: FayidAccessibleBuildingId | null = null,
  openDoorIds?: ReadonlySet<string>,
  layout = DEFAULT_NAVIGATION_LAYOUT,
): boolean {
  if (![x, z, radius].every(Number.isFinite) || radius < 0) {
    throw new Error('Invalid Fayid movement position.')
  }
  if (
    x - radius < layout.bounds.minX ||
    x + radius > layout.bounds.maxX ||
    z - radius < layout.bounds.minZ ||
    z + radius > layout.bounds.maxZ
  ) return true

  if (openDoorIds) {
    const closedDoor = FAYID_DOORWAY_LAYOUTS.some((doorway) =>
      !openDoorIds.has(doorway.id) &&
      isNearDoorway(x, z, doorway, radius, radius + 0.1, layout),
    )
    if (closedDoor) return true
  }

  return layout.facilities.some((facility) => {
    if (!facility.collidable) return false
    const dx = x - facility.center[0]
    const dz = z - facility.center[1]
    const cosine = Math.cos(facility.rotation)
    const sine = Math.sin(facility.rotation)
    const localX = dx * cosine + dz * sine
    const localZ = -dx * sine + dz * cosine
    if (facility.id === 'COMMS-01') {
      return isCommsPositionBlocked(localX, localZ, radius, activeInteriorId)
    }
    if (facility.id === 'ADMIN-01') {
      return isAdminPositionBlocked(localX, localZ, radius, activeInteriorId)
    }
    if (facility.id === 'HANGAR-01') {
      return isHangarPositionBlocked(localX, localZ, radius, activeInteriorId)
    }
    if (facility.id === 'WORKSHOP-01') {
      return isWorkshopPositionBlocked(localX, localZ, radius, activeInteriorId)
    }

    const halfWidth = facility.footprint[0] / 2
    const halfDepth = facility.footprint[1] / 2
    return circleIntersectsRectangle(
      localX,
      localZ,
      radius,
      [0, 0],
      [halfWidth * 2, halfDepth * 2],
    )
  })
}
