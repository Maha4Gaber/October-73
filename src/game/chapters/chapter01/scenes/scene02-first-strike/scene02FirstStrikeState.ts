import { isScene01OperationsPositionBlocked } from '../scene01-fayid-operations/scene01OperationsNavigation'

export type Scene02Phase =
  | 'react-to-strike'
  | 'help-injured'
  | 'communications'
  | 'exit-building'
  | 'regroup'
  | 'complete'

export type Scene02Objective =
  | 'move-away-windows'
  | 'help-injured'
  | 'check-communications'
  | 'exit-building'
  | 'regroup'
  | 'complete'

export type Scene02InteractableId = 'injured-soldier' | 'radio' | 'exit-door'

export type Scene02State = {
  phase: Scene02Phase
  objective: Scene02Objective
  impactTriggered: boolean
  secondaryImpactTriggered: boolean
  assistingSoldier: boolean
  injuredSoldierSafe: boolean
  communicationsVisited: boolean
  radioInspected: boolean
  exitDoorOpen: boolean
  exteriorReached: boolean
}

export type Scene02Event =
  | { type: 'first-impact' }
  | { type: 'secondary-impact' }
  | { type: 'safe-position-reached' }
  | { type: 'assist-started' }
  | { type: 'injured-soldier-secured' }
  | { type: 'communications-reached' }
  | { type: 'radio-inspected' }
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
    phase: 'react-to-strike',
    objective: 'move-away-windows',
    impactTriggered: false,
    secondaryImpactTriggered: false,
    assistingSoldier: false,
    injuredSoldierSafe: false,
    communicationsVisited: false,
    radioInspected: false,
    exitDoorOpen: false,
    exteriorReached: false,
  }
}

export function reduceScene02State(state: Scene02State, event: Scene02Event): Scene02State {
  switch (event.type) {
    case 'first-impact':
      if (state.impactTriggered || state.phase === 'complete') return state
      return { ...state, impactTriggered: true }
    case 'secondary-impact':
      if (!state.impactTriggered || state.secondaryImpactTriggered || state.phase === 'complete') return state
      return { ...state, secondaryImpactTriggered: true }
    case 'safe-position-reached':
      if (state.phase !== 'react-to-strike' || !state.impactTriggered) return state
      return { ...state, phase: 'help-injured', objective: 'help-injured' }
    case 'assist-started':
      if (state.phase !== 'help-injured' || state.assistingSoldier) return state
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
        phase: 'exit-building',
        objective: 'exit-building',
        communicationsVisited: true,
      }
    case 'radio-inspected':
      if (state.radioInspected || state.phase === 'complete') return state
      return { ...state, radioInspected: true }
    case 'exit-door-opened':
      if (state.phase !== 'exit-building' || state.exitDoorOpen) return state
      return { ...state, exitDoorOpen: true }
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

export const SCENE02_INTERACTION_POSITIONS = {
  injuredSoldier: [0, -6.25],
  radio: [3.65, -1.15],
  exitDoor: [0, -8.8],
  regroup: [2.4, -15.2],
} as const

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
  if (!state.radioInspected && state.phase !== 'regroup') {
    add('radio', 'استمع إلى اللاسلكي', SCENE02_INTERACTION_POSITIONS.radio, 2.2)
  }
  if (state.phase === 'exit-building' && !state.exitDoorOpen) {
    add('exit-door', 'افتح الممر — E', SCENE02_INTERACTION_POSITIONS.exitDoor, 2.1)
  }

  candidates.sort((left, right) => left.distance - right.distance)
  return candidates[0] ?? null
}

type Scene02MovementOptions = {
  exitDoorOpen: boolean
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
  minX: -0.98,
  maxX: 0.98,
  minZ: -9.2,
  maxZ: -8.95,
}

const RADIO_STATION: Rectangle = {
  minX: 2.76,
  maxX: 4.34,
  minZ: -1.68,
  maxZ: -0.62,
}

function overlapsCircle(x: number, z: number, rectangle: Rectangle, radius: number) {
  const nearestX = Math.max(rectangle.minX, Math.min(x, rectangle.maxX))
  const nearestZ = Math.max(rectangle.minZ, Math.min(z, rectangle.maxZ))
  return Math.hypot(x - nearestX, z - nearestZ) < radius
}

export function isScene02PositionBlocked(
  x: number,
  z: number,
  { exitDoorOpen, radius = 0.24 }: Scene02MovementOptions,
) {
  if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(radius) || radius < 0) return true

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
  if (inScene01Interior && overlapsCircle(x, z, RADIO_STATION, radius)) return true
  if (!exitDoorOpen && overlapsCircle(x, z, EXIT_DOOR, radius)) return true
  return false
}

export function moveScene02Position(
  x: number,
  z: number,
  deltaX: number,
  deltaZ: number,
  options: Scene02MovementOptions,
): readonly [number, number] {
  const nextX = x + deltaX
  const nextZ = z + deltaZ
  const movedX = isScene02PositionBlocked(nextX, z, options) ? x : nextX
  const movedZ = isScene02PositionBlocked(movedX, nextZ, options) ? z : nextZ
  return [movedX, movedZ]
}

export function isScene02SafeCorridorPosition(x: number, z: number) {
  return Number.isFinite(x) && Number.isFinite(z) && z < -3.75 && z >= -7.35 && Math.abs(x) < 1.05
}

export function hasReachedScene02Radio(x: number, z: number) {
  return Math.hypot(
    x - SCENE02_INTERACTION_POSITIONS.radio[0],
    z - SCENE02_INTERACTION_POSITIONS.radio[1],
  ) <= 2.45
}

export function hasReachedScene02Exterior(x: number, z: number) {
  return Number.isFinite(x) && Number.isFinite(z) && z < -9.55
}

export function hasReachedScene02Regroup(x: number, z: number) {
  return Math.hypot(
    x - SCENE02_INTERACTION_POSITIONS.regroup[0],
    z - SCENE02_INTERACTION_POSITIONS.regroup[1],
  ) <= 1.8
}

export function hasReachedInjuredSoldierSafePosition(z: number) {
  return Number.isFinite(z) && z <= -8
}
