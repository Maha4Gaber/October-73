export type Fayid500MissionPhase =
  | 'intro'
  | 'briefing'
  | 'reach-admin'
  | 'interact-admin'
  | 'reach-hangar'
  | 'interact-hangar'
  | 'dialogue-hangar'
  | 'complete'

export type Fayid500MissionState = {
  phase: Fayid500MissionPhase
  checkpoint: Fayid500MissionPhase
  objectiveIndex: number
  completed: boolean
}

export function createFayid500MissionState(): Fayid500MissionState {
  return {
    phase: 'intro',
    checkpoint: 'intro',
    objectiveIndex: 0,
    completed: false,
  }
}

export function startFayid500MissionBriefing(): Fayid500MissionPhase {
  return 'briefing'
}

export function startFayid500Mission(): Fayid500MissionPhase {
  return 'reach-admin'
}

export function completeFayid500AdminInteraction(
  state: Fayid500MissionState,
): Fayid500MissionState {
  if (state.phase !== 'interact-admin') return state
  return { ...state, phase: 'reach-hangar', checkpoint: 'reach-hangar', objectiveIndex: 2 }
}

export function completeFayid500HangarInteraction(
  state: Fayid500MissionState,
): Fayid500MissionState {
  if (state.phase !== 'interact-hangar' && state.phase !== 'dialogue-hangar') return state
  return { ...state, phase: 'complete', checkpoint: 'complete', objectiveIndex: 3, completed: true }
}
