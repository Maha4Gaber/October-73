import { ALTERNATIVE_EQUIPMENT, ALTERNATIVE_NATURE } from '../../../../../../world/fayid/FayidAlternativeDressingPlan'
import { ALTERNATIVE_NAVIGATION_LAYOUT } from '../../../../../../world/fayid/FayidAlternativeNavigation'
import { ALTERNATIVE_AIRCRAFT_POSITIONS, ALTERNATIVE_VEHICLE_OFFSETS, alternativeFacility } from '../../../../../../world/fayid/FayidAlternativePlan'
import type { Scene01Point } from './Scene01Config'
import type { Scene01RouteProgress } from './Scene01Navigation'
import { SCENE01_PLAYER_RADIUS } from './Scene01Navigation'
import { getFayidInteriorFocus } from '../../../../../../world/fayid/FayidNavigation'

export const ALTERNATIVE_SCENE_TRANSFORM = {
  origin: [40, 0, 253] as Scene01Point,
  rotationY: Math.PI / 2,
}

export const ALTERNATIVE_SCENE_POSITIONS = {
  playerStart: [40.25, 1.25, 252.55] as Scene01Point,
  playerExit: [40.05, 1.65, 251.05] as Scene01Point,
  adminEntrance: [10, 0, 248.5] as Scene01Point,
  adminHall: [10, 0, 244.3] as Scene01Point,
  radioHall: [10, 0, 240] as Scene01Point,
  conversation: [11.5, 0, 244.3] as Scene01Point,
  mahmoud: [12.4, 0, 244.3] as Scene01Point,
  fawzy: [14, 0, 243.5] as Scene01Point,
  radioRoom: [11.6, 0, 240] as Scene01Point,
  radioDevice: [13.9, 0, 240.65] as Scene01Point,
  eastSouth: [25, 0, 251] as Scene01Point,
  eastNorth: [25, 0, 229] as Scene01Point,
  operationsView: [10, 0, 210] as Scene01Point,
  returnToJeep: [40.05, 0, 251.05] as Scene01Point,
}

export function isAlternativeScenePositionBlocked(x: number, z: number): boolean {
  const radius = SCENE01_PLAYER_RADIUS
  if (x + radius > 37.9 && x - radius < 42.1 && z + radius > 251.6 && z - radius < 254.4) return true
  for (const [aircraftX, aircraftZ] of ALTERNATIVE_AIRCRAFT_POSITIONS) {
    if ((Math.abs(x - aircraftX) < 1.5 + radius && Math.abs(z - aircraftZ) < 7.88 + radius) ||
      (Math.abs(x - aircraftX) < 3.575 + radius && Math.abs(z - aircraftZ) < 1.5 + radius)) return true
  }
  const [parkingX, parkingZ] = alternativeFacility('VEHICLE-01').center
  for (const offset of ALTERNATIVE_VEHICLE_OFFSETS) {
    if (Math.abs(x - parkingX - offset) < 1.4 + radius && Math.abs(z - parkingZ + 2) < 2.5 + radius) return true
  }
  if (ALTERNATIVE_EQUIPMENT.some((item) =>
    Math.hypot(x - item.position[0], z - item.position[1]) < radius + item.radius)) return true
  if (ALTERNATIVE_NATURE.some((item) =>
    Math.hypot(x - item.position[0], z - item.position[1]) < radius + (item.kind === 'rock' ? 0.9 : 0.45))) return true
  return [[454, -315], [464, -282], [-630, -430], [630, -430], [630, 430]]
    .some(([towerX, towerZ]) => Math.hypot(x - towerX, z - towerZ) < radius + 3)
}

export function isNearAlternativeSceneVehicle(x: number, z: number): boolean {
  return Math.hypot(x - ALTERNATIVE_SCENE_POSITIONS.returnToJeep[0], z - ALTERNATIVE_SCENE_POSITIONS.returnToJeep[2]) <= 2.5
}

export function getAlternativeSceneRouteTarget(
  [x, z]: readonly [number, number],
  progress: Scene01RouteProgress,
): Scene01Point | null {
  const p = ALTERNATIVE_SCENE_POSITIONS
  if (!progress.openingComplete || progress.sceneReady || progress.activeSequence === 'conversation' || progress.playerMode === 'entering') return null
  if (progress.playerMode !== 'walking') return p.playerExit
  const inside = getFayidInteriorFocus(x, z, ALTERNATIVE_NAVIGATION_LAYOUT) === 'ADMIN-01'
  if (!progress.conversationComplete) {
    if (!inside && Math.hypot(x - p.adminEntrance[0], z - p.adminEntrance[2]) > 1.5) return p.adminEntrance
    return z > p.adminHall[2] + 0.5 ? p.adminHall : p.conversation
  }
  if (!progress.inspectedTargets.includes('radioRoom')) {
    if (z > 241 && x > 10.6) return p.adminHall
    return z > 240.6 ? p.radioHall : p.radioRoom
  }
  if (inside) {
    if (x > 10.6 && z < 241) return p.radioHall
    return z < p.adminHall[2] - 0.5 ? p.adminHall : p.adminEntrance
  }
  if (!progress.viewpointComplete) {
    if (z > 247.35 && x < 24.5) return p.eastSouth
    if (z > 229.5 && x >= 24.5) return p.eastNorth
    return p.operationsView
  }
  if (z < 229.5 && x < 24.5) return p.eastNorth
  if (z < 250 && x >= 24.5) return p.eastSouth
  return p.returnToJeep
}
