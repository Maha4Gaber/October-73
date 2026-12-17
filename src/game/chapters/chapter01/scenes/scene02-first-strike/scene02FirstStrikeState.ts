import {
  CH01_ADMIN_NORTH_DOOR_POSITION,
  CH01_COMMS_DOOR_POSITION,
  CH01_COMMS_RADIO_POSITION,
  CH01_ADMIN_NORTH_DOOR_ID,
  CH01_OPERATIONS_BUILDING_ORIGIN,
  CH01_REGROUP_POSITION,
  CH01_SCENE02_START,
} from '../../chapter01FayidSpace'
import { ALTERNATIVE_NAVIGATION_LAYOUT } from '../../../../../world/fayid/FayidAlternativeNavigation'
import {
  FAYID_PLAYER_RADIUS,
  getFayidInteriorFocus,
  getFayidInteriorFloorAt,
  isFayidPositionBlocked,
} from '../../../../../world/fayid/FayidNavigation'
import { isScene01OperationsPositionBlocked } from '../scene01-fayid-operations/scene01OperationsNavigation'

export type Scene02Phase =
  | 'leave-building'
  | 'aircraft-approach'
  | 'cinematic'
  | 'return-to-building'
  | 'help-injured'
  | 'communications'
  | 'return-to-operations'
  | 'exit-building'
  | 'regroup'
  | 'complete'

export type Scene02Objective =
  | 'exit-operations'
  | 'listen-for-aircraft'
  | 'look-at-aircraft'
  | 'return-to-building'
  | 'help-injured'
  | 'check-communications'
  | 'use-radio'
  | 'exit-building'
  | 'regroup'
  | 'complete'

export type Scene02InteractableId =
  | 'injured-soldier'
  | 'radio'
  | 'operations-door'
  | 'exit-door'

export type Scene02State = {
  phase: Scene02Phase
  objective: Scene02Objective
  buildingExited: boolean
  aircraftHeard: boolean
  cinematicStarted: boolean
  cinematicComplete: boolean
  impactTriggered: boolean
  secondaryImpactTriggered: boolean
  airfieldImpactTriggered: boolean
  returnedToBuilding: boolean
  returnedToOperations: boolean
  assistingSoldier: boolean
  injuredSoldierSafe: boolean
  communicationsVisited: boolean
  radioInspected: boolean
  operationsDoorOpen: boolean
  exitDoorOpen: boolean
  exteriorReached: boolean
}

export type Scene02Event =
  | { type: 'building-exited' }
  | { type: 'aircraft-heard' }
  | { type: 'cinematic-started' }
  | { type: 'airfield-impact' }
  | { type: 'first-impact' }
  | { type: 'cinematic-completed' }
  | { type: 'secondary-impact' }
  | { type: 'operations-door-opened' }
  | { type: 'returned-to-building' }
  | { type: 'assist-started' }
  | { type: 'injured-soldier-secured' }
  | { type: 'communications-reached' }
  | { type: 'radio-inspected' }
  | { type: 'returned-to-operations' }
  | { type: 'operations-door-closed' }
  | { type: 'exit-door-opened' }
  | { type: 'exterior-reached' }
  | { type: 'regrouped' }

export type Scene02Interaction = {
  id: Scene02InteractableId
  prompt: string
  position: readonly [number, number]
  distance: number
}

export function createScene02State(): Scene02State {
  return {
    phase: 'leave-building',
    objective: 'exit-operations',
    buildingExited: false,
    aircraftHeard: false,
    cinematicStarted: false,
    cinematicComplete: false,
    impactTriggered: false,
    secondaryImpactTriggered: false,
    airfieldImpactTriggered: false,
    returnedToBuilding: false,
    returnedToOperations: false,
    assistingSoldier: false,
    injuredSoldierSafe: false,
    communicationsVisited: false,
    radioInspected: false,
    operationsDoorOpen: true,
    exitDoorOpen: false,
    exteriorReached: false,
  }
}

export function reduceScene02State(state: Scene02State, event: Scene02Event): Scene02State {
  switch (event.type) {
    case 'building-exited':
      if (state.phase !== 'leave-building' || state.buildingExited) return state
      return {
        ...state,
        phase: 'aircraft-approach',
        objective: 'listen-for-aircraft',
        buildingExited: true,
        operationsDoorOpen: false,
      }
    case 'aircraft-heard':
      if (state.phase !== 'aircraft-approach' || state.aircraftHeard) return state
      return { ...state, aircraftHeard: true, objective: 'look-at-aircraft' }
    case 'cinematic-started':
      if (state.phase !== 'aircraft-approach' || !state.aircraftHeard) return state
      return {
        ...state,
        phase: 'cinematic',
        objective: 'look-at-aircraft',
        cinematicStarted: true,
      }
    case 'airfield-impact':
      if (state.phase !== 'cinematic' || state.airfieldImpactTriggered) return state
      return { ...state, airfieldImpactTriggered: true }
    case 'first-impact':
      if (state.phase !== 'cinematic' || state.impactTriggered) return state
      return { ...state, impactTriggered: true }
    case 'cinematic-completed':
      if (state.phase !== 'cinematic' || !state.impactTriggered) return state
      return {
        ...state,
        phase: 'return-to-building',
        objective: 'return-to-building',
        cinematicComplete: true,
      }
    case 'secondary-impact':
      if (!state.cinematicComplete || state.secondaryImpactTriggered || state.phase === 'complete') return state
      return { ...state, secondaryImpactTriggered: true }
    case 'operations-door-opened':
      if (
        !['return-to-building', 'return-to-operations'].includes(state.phase) ||
        state.operationsDoorOpen
      ) return state
      return { ...state, operationsDoorOpen: true }
    case 'returned-to-building':
      if (state.phase !== 'return-to-building' || !state.operationsDoorOpen) return state
      return {
        ...state,
        phase: 'help-injured',
        objective: 'help-injured',
        returnedToBuilding: true,
      }
    case 'assist-started':
      if (state.phase !== 'help-injured' || state.assistingSoldier || state.injuredSoldierSafe) return state
      return { ...state, assistingSoldier: true }
    case 'injured-soldier-secured':
      if (state.phase !== 'help-injured' || !state.assistingSoldier) return state
      return {
        ...state,
        phase: 'communications',
        objective: 'check-communications',
        assistingSoldier: false,
        injuredSoldierSafe: true,
      }
    case 'communications-reached':
      if (state.phase !== 'communications') return state
      return {
        ...state,
        objective: 'use-radio',
        communicationsVisited: true,
      }
    case 'radio-inspected':
      if (
        state.radioInspected ||
        state.phase !== 'communications' ||
        !state.communicationsVisited
      ) return state
      return {
        ...state,
        phase: 'return-to-operations',
        objective: 'return-to-building',
        radioInspected: true,
        operationsDoorOpen: false,
      }
    case 'returned-to-operations':
      if (state.phase !== 'return-to-operations' || !state.operationsDoorOpen) return state
      return {
        ...state,
        phase: 'exit-building',
        objective: 'exit-building',
        returnedToOperations: true,
      }
    case 'operations-door-closed':
      if (
        state.phase !== 'exit-building' ||
        !state.operationsDoorOpen ||
        state.exitDoorOpen
      ) return state
      return { ...state, operationsDoorOpen: false }
    case 'exit-door-opened':
      if (state.phase !== 'exit-building' || state.operationsDoorOpen || state.exitDoorOpen) return state
      return { ...state, exitDoorOpen: true, operationsDoorOpen: true }
    case 'exterior-reached':
      if (state.phase !== 'exit-building' || !state.exitDoorOpen) return state
      return {
        ...state,
        phase: 'regroup',
        objective: 'regroup',
        exteriorReached: true,
      }
    case 'regrouped':
      if (state.phase !== 'regroup') return state
      return { ...state, phase: 'complete', objective: 'complete' }
  }
}

const [operationsX, , operationsZ] = CH01_OPERATIONS_BUILDING_ORIGIN

export const SCENE02_INTERACTION_POSITIONS = {
  injuredSoldier: [operationsX, operationsZ - 6.25],
  radio: CH01_COMMS_RADIO_POSITION,
  operationsDoor: CH01_ADMIN_NORTH_DOOR_POSITION,
  exitDoor: CH01_ADMIN_NORTH_DOOR_POSITION,
  regroup: CH01_REGROUP_POSITION,
} as const

export type Scene02NavigationTarget = {
  label: string
  position: readonly [number, number]
}

export function getScene02NavigationTarget(
  objective: Scene02Objective,
  insideBuilding: boolean,
): Scene02NavigationTarget | null {
  if (insideBuilding) return null
  switch (objective) {
    case 'return-to-building':
      return { label: 'مبنى العمليات', position: SCENE02_INTERACTION_POSITIONS.operationsDoor }
    case 'check-communications':
      return { label: 'مبنى الاتصالات', position: CH01_COMMS_DOOR_POSITION }
    case 'regroup':
      return { label: 'نقطة التجمع', position: SCENE02_INTERACTION_POSITIONS.regroup }
    default:
      return null
  }
}

export function getScene02Interaction(
  x: number,
  z: number,
  state: Scene02State,
): Scene02Interaction | null {
  if (!Number.isFinite(x) || !Number.isFinite(z) || state.phase === 'complete') return null

  const candidates: Scene02Interaction[] = []
  const add = (
    id: Scene02Interaction['id'],
    prompt: string,
    position: readonly [number, number],
    maximumDistance: number,
  ) => {
    const distance = Math.hypot(x - position[0], z - position[1])
    if (distance <= maximumDistance) candidates.push({ id, prompt, position, distance })
  }

  if (state.phase === 'help-injured' && !state.injuredSoldierSafe) {
    add('injured-soldier', 'ساعد الجندي المصاب', SCENE02_INTERACTION_POSITIONS.injuredSoldier, 2.5)
  }
  if (state.phase === 'communications' && state.communicationsVisited && !state.radioInspected) {
    add('radio', 'استخدم جهاز اللاسلكي', SCENE02_INTERACTION_POSITIONS.radio, 2.2)
  }
  if (
    ['return-to-building', 'return-to-operations'].includes(state.phase) &&
    !state.operationsDoorOpen
  ) {
    add('operations-door', 'افتح باب مبنى العمليات', SCENE02_INTERACTION_POSITIONS.operationsDoor, 2.2)
  }
  if (state.phase === 'exit-building' && !state.operationsDoorOpen) {
    add('exit-door', 'افتح باب الخروج', SCENE02_INTERACTION_POSITIONS.exitDoor, 2.2)
  }

  candidates.sort((left, right) => left.distance - right.distance)
  return candidates[0] ?? null
}

type Scene02MovementOptions = {
  operationsDoorOpen: boolean
  radius?: number
}

type Rectangle = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

const CORRIDOR_DEBRIS: Rectangle = {
  minX: 0.42,
  maxX: 1.05,
  minZ: -5.9,
  maxZ: -5.05,
}

const EXIT_DOOR: Rectangle = {
  minX: -0.58,
  maxX: 0.58,
  minZ: -7.12,
  maxZ: -6.88,
}

function overlapsCircle(x: number, z: number, rectangle: Rectangle, radius: number) {
  const nearestX = Math.max(rectangle.minX, Math.min(x, rectangle.maxX))
  const nearestZ = Math.max(rectangle.minZ, Math.min(z, rectangle.maxZ))
  return Math.hypot(x - nearestX, z - nearestZ) < radius
}

function isOperationsRoomPositionBlocked(
  x: number,
  z: number,
  options: Scene02MovementOptions,
  radius: number,
) {
  const inScene01Interior = !isScene01OperationsPositionBlocked(x, z, radius)
  const inDoorPassage =
    x >= -1.15 + radius &&
    x <= 1.15 - radius &&
    z >= -9.75 + radius &&
    z <= -8.5 + radius
  const inExterior =
    x >= -8 + radius &&
    x <= 8 - radius &&
    z >= -18 + radius &&
    z <= -9.35 + radius

  if (!inScene01Interior && !inDoorPassage && !inExterior) return true
  if (inScene01Interior && overlapsCircle(x, z, CORRIDOR_DEBRIS, radius)) return true
  if (!options.operationsDoorOpen && overlapsCircle(x, z, EXIT_DOOR, radius)) return true
  return false
}

function isInsideScene02OperationsNavigation(x: number, z: number) {
  const localX = x - operationsX
  const localZ = z - operationsZ
  return localX >= -7.5 && localX <= 7.5 && localZ >= -17.5 && localZ <= 3.5
}

export function isScene02PositionBlocked(
  x: number,
  z: number,
  options: Scene02MovementOptions,
) {
  const radius = options.radius ?? FAYID_PLAYER_RADIUS
  if (![x, z, radius].every(Number.isFinite) || radius < 0) return true

  if (isInsideScene02OperationsNavigation(x, z)) {
    return isOperationsRoomPositionBlocked(
      x - operationsX,
      z - operationsZ,
      options,
      radius,
    )
  }

  const openDoors = new Set<string>(['COMMS-01-WEST'])
  if (options.operationsDoorOpen) openDoors.add(CH01_ADMIN_NORTH_DOOR_ID)
  return isFayidPositionBlocked(
    x,
    z,
    radius,
    getFayidInteriorFocus(x, z, ALTERNATIVE_NAVIGATION_LAYOUT),
    openDoors,
    ALTERNATIVE_NAVIGATION_LAYOUT,
  )
}

export function moveScene02Position(
  x: number,
  z: number,
  deltaX: number,
  deltaZ: number,
  options: Scene02MovementOptions,
): readonly [number, number] {
  const nextX = x + deltaX
  const movedX = isScene02PositionBlocked(nextX, z, options) ? x : nextX
  const nextZ = z + deltaZ
  const movedZ = isScene02PositionBlocked(movedX, nextZ, options) ? z : nextZ
  return [movedX, movedZ]
}

export function isScene02SafeCorridorPosition(x: number, z: number) {
  return Number.isFinite(x) &&
    Number.isFinite(z) &&
    Math.abs(x - operationsX) < 1.05 &&
    z < operationsZ - 3.75 &&
    z >= operationsZ - 7.35
}

export function hasExitedOperationsBuilding(x: number, z: number) {
  return Number.isFinite(x) &&
    Number.isFinite(z) &&
    Math.abs(x - operationsX) <= 3 &&
    z < operationsZ - 11.6
}

export function hasLookedTowardSky(pitch: number) {
  return Number.isFinite(pitch) && pitch >= Math.PI / 12
}

export function hasReturnedToOperations(x: number, z: number) {
  return   getFayidInteriorFloorAt(x, z, ALTERNATIVE_NAVIGATION_LAYOUT)?.id === 'ADMIN-01'
}

export function hasReachedScene02Radio(x: number, z: number) {
  return Math.hypot(
    x - SCENE02_INTERACTION_POSITIONS.radio[0],
    z - SCENE02_INTERACTION_POSITIONS.radio[1],
  ) <= 2.45
}

export function hasReachedScene02Exterior(x: number, z: number) {
  return Number.isFinite(x) &&
    Number.isFinite(z) &&
    Math.abs(x - operationsX) <= 2.5 &&
    z < CH01_SCENE02_START[1] - 1
}

export function hasReachedScene02Regroup(x: number, z: number) {
  return Math.hypot(
    x - SCENE02_INTERACTION_POSITIONS.regroup[0],
    z - SCENE02_INTERACTION_POSITIONS.regroup[1],
  ) <= 2
}

export function hasReachedInjuredSoldierSafePosition(x: number, z: number) {
  return Number.isFinite(x) &&
    Number.isFinite(z) &&
    Math.abs(x - operationsX) < 1.05 &&
    z <= CH01_SCENE02_START[1] + 0.2
}
