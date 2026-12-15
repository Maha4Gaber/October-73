import {
  SCENE01_AIRCRAFT,
  SCENE01_INTERACTION_RANGE,
  SCENE01_POSITIONS,
  transformScene01Point,
} from './Scene01Config'
import type { Scene01Point } from './Scene01Config'
import { getFayidInteriorFocus } from '../../../../../../world/fayid/FayidNavigation'

export type Scene01PlanarPoint = readonly [number, number]
export type Scene01RouteProgress = {
  playerMode: 'seated' | 'entering' | 'exiting' | 'walking'
  openingComplete: boolean
  conversationComplete: boolean
  inspectedTargets: readonly 'radioRoom'[]
  viewpointComplete: boolean
  activeSequence: string | null
  sceneReady: boolean
}

export const SCENE01_PLAYER_RADIUS = 0.35

const localVehicleCollider = {
  minX: -1.4,
  maxX: 1.4,
  minZ: -2.1,
  maxZ: 2.1,
} as const

const localSceneObstacles = [
  localVehicleCollider,
]

type Rectangle = { minX: number; maxX: number; minZ: number; maxZ: number }

function transformRectangle(rectangle: Rectangle): Rectangle {
 const corners: Scene01Point[] = [
   transformScene01Point([rectangle.minX, 0, rectangle.minZ]),
   transformScene01Point([rectangle.minX, 0, rectangle.maxZ]),
   transformScene01Point([rectangle.maxX, 0, rectangle.minZ]),
   transformScene01Point([rectangle.maxX, 0, rectangle.maxZ]),
 ]
 return {
   minX: Math.min(...corners.map(([x]) => x)),
   maxX: Math.max(...corners.map(([x]) => x)),
   minZ: Math.min(...corners.map(([, , z]) => z)),
   maxZ: Math.max(...corners.map(([, , z]) => z)),
 }
}

export const SCENE01_VEHICLE_COLLIDER = transformRectangle(localVehicleCollider)
const SCENE01_OBSTACLES = [
  ...localSceneObstacles.map(transformRectangle),
  ...SCENE01_AIRCRAFT.flatMap(({ center: [x, z], length, width }) => [
    { minX: x - 1.5, maxX: x + 1.5, minZ: z - length / 2, maxZ: z + length / 2 },
    { minX: x - width / 2, maxX: x + width / 2, minZ: z - 1.5, maxZ: z + 1.5 },
  ]),
]

function isInsideRectangle(point: Scene01PlanarPoint, rectangle: Rectangle) {
  return point[0] > rectangle.minX &&
    point[0] < rectangle.maxX &&
    point[1] > rectangle.minZ &&
    point[1] < rectangle.maxZ
}

export function isScene01PositionBlocked(x: number, z: number) {
  return SCENE01_OBSTACLES.some((area) =>
    x + SCENE01_PLAYER_RADIUS > area.minX &&
    x - SCENE01_PLAYER_RADIUS < area.maxX &&
    z + SCENE01_PLAYER_RADIUS > area.minZ &&
    z - SCENE01_PLAYER_RADIUS < area.maxZ,
  )
}

export function isNearScene01Vehicle(x: number, z: number) {
  return Math.hypot(
    x - SCENE01_POSITIONS.returnToJeep[0],
    z - SCENE01_POSITIONS.returnToJeep[2],
  ) <= SCENE01_INTERACTION_RANGE
}

export function getScene01RouteTarget(
  position: Scene01PlanarPoint,
  progress: Scene01RouteProgress,
): Scene01Point | null {
  if (
    !progress.openingComplete ||
    progress.sceneReady ||
    progress.activeSequence === 'conversation'
  ) return null

  if (progress.playerMode === 'entering') return null
  if (progress.playerMode !== 'walking') return SCENE01_POSITIONS.playerExit

  const interior = getFayidInteriorFocus(position[0], position[1])
  if (interior === 'ADMIN-01' && progress.conversationComplete) {
    return position[0] > SCENE01_POSITIONS.adminHall[0] + 0.9
      ? SCENE01_POSITIONS.adminHall
      : SCENE01_POSITIONS.adminEntrance
  }
  if (
    interior === 'COMMS-01' &&
    (!progress.conversationComplete || progress.inspectedTargets.includes('radioRoom'))
  ) return SCENE01_POSITIONS.commsEntrance

  if (!progress.conversationComplete) {
    if (
      interior !== 'ADMIN-01' &&
      Math.hypot(position[0] - SCENE01_POSITIONS.adminEntrance[0], position[1] - SCENE01_POSITIONS.adminEntrance[2]) > 1.5
    ) return SCENE01_POSITIONS.adminEntrance
    return position[1] > SCENE01_POSITIONS.adminHall[2] + 0.5
      ? SCENE01_POSITIONS.adminHall
      : SCENE01_POSITIONS.conversation
  }
  if (progress.viewpointComplete) return SCENE01_POSITIONS.returnToJeep
  if (!progress.inspectedTargets.includes('radioRoom')) {
    return interior === 'COMMS-01' ||
      Math.hypot(position[0] - SCENE01_POSITIONS.commsEntrance[0], position[1] - SCENE01_POSITIONS.commsEntrance[2]) <= 1.5
      ? SCENE01_POSITIONS.radioRoom
      : SCENE01_POSITIONS.commsEntrance
  }
  return SCENE01_POSITIONS.operationsView
}

function segmentCrossesRectangle(
  start: Scene01PlanarPoint,
  end: Scene01PlanarPoint,
  rectangle: Rectangle,
) {
  const deltaX = end[0] - start[0]
  const deltaZ = end[1] - start[1]
  let enter = 0
  let exit = 1

  for (const [origin, delta, minimum, maximum] of [
    [start[0], deltaX, rectangle.minX, rectangle.maxX],
    [start[1], deltaZ, rectangle.minZ, rectangle.maxZ],
  ]) {
    if (Math.abs(delta) < 1e-9) {
      if (origin <= minimum || origin >= maximum) return false
      continue
    }
    const first = (minimum - origin) / delta
    const second = (maximum - origin) / delta
    enter = Math.max(enter, Math.min(first, second))
    exit = Math.min(exit, Math.max(first, second))
    if (enter >= exit) return false
  }

  return exit > 0 && enter < 1 && exit - enter > 1e-9
}

function distanceBetween(start: Scene01PlanarPoint, end: Scene01PlanarPoint) {
  return Math.hypot(end[0] - start[0], end[1] - start[1])
}

export function findScene01Path(
  start: Scene01PlanarPoint,
  target: Scene01PlanarPoint,
): Scene01PlanarPoint[] {
  const obstacles = SCENE01_OBSTACLES.map((area) => ({
    minX: area.minX - SCENE01_PLAYER_RADIUS,
    maxX: area.maxX + SCENE01_PLAYER_RADIUS,
    minZ: area.minZ - SCENE01_PLAYER_RADIUS,
    maxZ: area.maxZ + SCENE01_PLAYER_RADIUS,
  }))
  const startsInsideJeep = isInsideRectangle(start, obstacles[0])
  const targetsJeepExit =
    Math.hypot(
      target[0] - SCENE01_POSITIONS.playerExit[0],
      target[1] - SCENE01_POSITIONS.playerExit[2],
    ) < 1e-6
  if (startsInsideJeep && targetsJeepExit) {
    if (obstacles.slice(1).some((area) => segmentCrossesRectangle(start, target, area))) {
      return []
    }
    return [start, target]
  }
  if (obstacles.some((area) => isInsideRectangle(start, area) || isInsideRectangle(target, area))) {
    return []
  }

  const cornerOffset = 0.06
  const nodes: Scene01PlanarPoint[] = [
    start,
    target,
    ...obstacles.flatMap((area) => [
      [area.minX - cornerOffset, area.minZ - cornerOffset] as const,
      [area.maxX + cornerOffset, area.minZ - cornerOffset] as const,
      [area.maxX + cornerOffset, area.maxZ + cornerOffset] as const,
      [area.minX - cornerOffset, area.maxZ + cornerOffset] as const,
    ]),
  ]
  const distances = nodes.map(() => Number.POSITIVE_INFINITY)
  const previous = nodes.map(() => -1)
  const visited = nodes.map(() => false)
  distances[0] = 0

  for (let iteration = 0; iteration < nodes.length; iteration++) {
    let current = -1
    for (let index = 0; index < nodes.length; index++) {
      if (!visited[index] && (current === -1 || distances[index] < distances[current])) {
        current = index
      }
    }
    if (current === -1 || !Number.isFinite(distances[current])) break
    if (current === 1) break
    visited[current] = true

    for (let next = 0; next < nodes.length; next++) {
      if (visited[next] || current === next) continue
      if (obstacles.some((area) => segmentCrossesRectangle(nodes[current], nodes[next], area))) continue
      const candidateDistance = distances[current] + distanceBetween(nodes[current], nodes[next])
      if (candidateDistance < distances[next]) {
        distances[next] = candidateDistance
        previous[next] = current
      }
    }
  }

  if (!Number.isFinite(distances[1])) return []
  const route: Scene01PlanarPoint[] = []
  for (let current = 1; current !== -1; current = previous[current]) {
    route.push(nodes[current])
  }
  return route.reverse()
}
