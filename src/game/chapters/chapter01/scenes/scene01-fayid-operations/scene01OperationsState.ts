export type Scene01OperationsPhase =
  | 'free-exploration'
  | 'awaiting-telephone'
  | 'understand-situation'
  | 'move-to-corridor'
  | 'complete'

export type Scene01OperationsObjective =
  | 'none'
  | 'understand-situation'
  | 'corridor'
  | 'complete'

export type Scene01OptionalObject = 'paperwork' | 'map' | 'telephone' | 'clock'
export type Scene01OperationsInteractableId = 'dutyOfficer' | 'youngAirman' | Scene01OptionalObject

export type Scene01OperationsState = {
  phase: Scene01OperationsPhase
  objective: Scene01OperationsObjective
  introductionPlayed: boolean
  disturbancePlayed: boolean
  telephoneAnswered: boolean
  assignmentGiven: boolean
  airmanConversationPlayed: boolean
  inspectedObjects: readonly Scene01OptionalObject[]
}

export type Scene01OperationsEvent =
  | { type: 'introduction-completed' }
  | { type: 'telephone-answered' }
  | { type: 'assignment-given' }
  | { type: 'airman-conversation-completed' }
  | { type: 'object-inspected'; object: Scene01OptionalObject }
  | { type: 'corridor-reached' }

export function createScene01OperationsState(): Scene01OperationsState {
  return {
    phase: 'free-exploration',
    objective: 'none',
    introductionPlayed: false,
    disturbancePlayed: false,
    telephoneAnswered: false,
    assignmentGiven: false,
    airmanConversationPlayed: false,
    inspectedObjects: [],
  }
}

export function reduceScene01OperationsState(
  state: Scene01OperationsState,
  event: Scene01OperationsEvent,
): Scene01OperationsState {
  switch (event.type) {
    case 'introduction-completed':
      if (state.phase !== 'free-exploration') return state
      return {
        ...state,
        phase: 'awaiting-telephone',
        introductionPlayed: true,
        disturbancePlayed: true,
      }
    case 'telephone-answered':
      if (state.phase !== 'awaiting-telephone') return state
      return {
        ...state,
        phase: 'understand-situation',
        objective: 'understand-situation',
        telephoneAnswered: true,
      }
    case 'assignment-given':
      if (state.phase !== 'understand-situation') return state
      return {
        ...state,
        phase: 'move-to-corridor',
        objective: 'corridor',
        assignmentGiven: true,
      }
    case 'airman-conversation-completed':
      if (state.airmanConversationPlayed) return state
      return { ...state, airmanConversationPlayed: true }
    case 'object-inspected':
      if (state.inspectedObjects.includes(event.object)) return state
      return {
        ...state,
        inspectedObjects: [...state.inspectedObjects, event.object],
      }
    case 'corridor-reached':
      if (state.phase !== 'move-to-corridor') return state
      return { ...state, phase: 'complete', objective: 'complete' }
  }
}

export const SCENE01_OPERATIONS_INTERACTION_POSITIONS = {
  dutyOfficer: [-2.2, -2.45],
  youngAirman: [2.45, -1.55],
  paperwork: [-2.05, -0.95],
  map: [4.2, -1.2],
  telephone: [-2.77, -1.2],
  clock: [4.1, -3.9],
} as const

export type Scene01OperationsInteractionTarget = {
  id: Scene01OperationsInteractableId
  prompt: string
  position: readonly [number, number]
  distance: number
}

export function getScene01OperationsInteraction(
  x: number,
  z: number,
  state: Scene01OperationsState,
): Scene01OperationsInteractionTarget | null {
  const inRoom = z >= -3.65 && x >= -5.65 && x <= 5.65
  const inCorridor = z < -3.65 && z >= -8.7 && x >= -1.05 && x <= 1.05
  if (!inRoom || inCorridor) return null

  const candidates: Scene01OperationsInteractionTarget[] = []
  const add = (
    id: Scene01OperationsInteractionTarget['id'],
    prompt: string,
    position: readonly [number, number],
    distance = 2.75,
  ) => {
    const targetDistance = Math.hypot(x - position[0], z - position[1])
    if (targetDistance <= distance) {
      candidates.push({ id, prompt, position, distance: targetDistance })
    }
  }

  if (!state.introductionPlayed) {
    add('dutyOfficer', 'تحدث مع ضابط النوبة', SCENE01_OPERATIONS_INTERACTION_POSITIONS.dutyOfficer, 3.3)
  } else if (state.phase === 'understand-situation') {
    add('dutyOfficer', 'تحدث مع ضابط النوبة', SCENE01_OPERATIONS_INTERACTION_POSITIONS.dutyOfficer, 3.3)
  }

  if (!state.airmanConversationPlayed) {
    add('youngAirman', 'تحدث مع الجندي الشاب', SCENE01_OPERATIONS_INTERACTION_POSITIONS.youngAirman)
  }

  if (!state.inspectedObjects.includes('paperwork')) {
    add('paperwork', 'تفقد الأوراق', SCENE01_OPERATIONS_INTERACTION_POSITIONS.paperwork, 2.1)
  }
  if (!state.inspectedObjects.includes('map')) {
    add('map', 'تفقد الخريطة', SCENE01_OPERATIONS_INTERACTION_POSITIONS.map, 2.6)
  }
  if (state.phase === 'awaiting-telephone') {
    add('telephone', 'رد على الهاتف', SCENE01_OPERATIONS_INTERACTION_POSITIONS.telephone, 2.1)
  } else if (!state.inspectedObjects.includes('telephone')) {
    add('telephone', 'تفقد الهاتف', SCENE01_OPERATIONS_INTERACTION_POSITIONS.telephone, 2.1)
  }
  if (!state.inspectedObjects.includes('clock')) {
    add('clock', 'تفقد الساعة', SCENE01_OPERATIONS_INTERACTION_POSITIONS.clock, 2.6)
  }

  candidates.sort((left, right) => left.distance - right.distance)
  return candidates[0] ?? null
}
