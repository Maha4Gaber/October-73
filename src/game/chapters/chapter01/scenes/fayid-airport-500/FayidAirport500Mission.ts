import { FAYID_500_FACILITIES, FAYID_500_ROADS } from '../../../../../world/fayid/Fayid500Plan'

export type Fayid500MissionId = 'initial-recon' | 'supply-readiness'

export type Fayid500MissionPhase =
  | 'intro'
  | 'mission-select'
  | 'briefing'
  | 'reach-admin'
  | 'interact-admin'
  | 'reach-hangar'
  | 'interact-hangar'
  | 'dialogue-hangar'
  | 'reach-store'
  | 'interact-store'
  | 'complete'

export type Fayid500MissionObjective = {
  id: string
  phase: Fayid500MissionPhase
  kind: 'location' | 'interaction' | 'confirmation'
  label: string
  facilityId?: string
  interactionId?: string
  location?: readonly [number, number]
  radius?: number
  nextPhase: Fayid500MissionPhase
  objectiveIndex: number
}

export type Fayid500MissionDefinition = {
  id: Fayid500MissionId
  title: string
  shortDescription: string
  briefing: string
  completionText: string
  prerequisites: readonly Fayid500MissionId[]
  objectives: readonly Fayid500MissionObjective[]
}

export type Fayid500MissionState = {
  missionId: Fayid500MissionId | null
  phase: Fayid500MissionPhase
  checkpoint: Fayid500MissionPhase
  objectiveIndex: number
  completed: boolean
  completedMissionIds: readonly Fayid500MissionId[]
}

const storeAccess = FAYID_500_ROADS.find((route) => route.id === 'store')
const storeInspectionPoint = storeAccess?.points[storeAccess.points.length - 1]
if (!storeInspectionPoint) throw new Error('Missing STORE-01 service-road inspection point.')

export const FAYID_500_STORE_INSPECTION_POINT = storeInspectionPoint

const facilityCenter = (id: string): readonly [number, number] => {
  const facility = FAYID_500_FACILITIES.find((item) => item.id === id)
  if (!facility) throw new Error(`Missing Fayid 500 facility: ${id}`)
  return facility.center
}

export const FAYID_500_MISSION_REGISTRY: Readonly<Record<Fayid500MissionId, Fayid500MissionDefinition>> = {
  'initial-recon': {
    id: 'initial-recon',
    title: 'مهمة الاستطلاع الأولية',
    shortDescription: 'لقاء إداري ومراجعة نقطة المراقبة عند الهنجار.',
    briefing: 'تواصل مع ضابط الإدارة، ثم توجّه إلى نقطة المراقبة عند الهنجار.',
    completionText: 'تم الوصول إلى مبنى الإدارة ونقطة المراقبة الهنجار.',
    prerequisites: [],
    objectives: [
      {
        id: 'reach-admin',
        phase: 'reach-admin',
        kind: 'location',
        label: 'توجّه إلى مبنى الإدارة',
        facilityId: 'ADMIN-01',
        location: facilityCenter('ADMIN-01'),
        radius: 10,
        nextPhase: 'interact-admin',
        objectiveIndex: 1,
      },
      {
        id: 'interact-admin',
        phase: 'interact-admin',
        kind: 'interaction',
        label: 'تواصل مع ضابط الإدارة',
        facilityId: 'ADMIN-01',
        interactionId: 'ADMIN-01',
        nextPhase: 'reach-hangar',
        objectiveIndex: 2,
      },
      {
        id: 'reach-hangar',
        phase: 'reach-hangar',
        kind: 'location',
        label: 'توجّه إلى نقطة المراقبة عند الهنجار',
        facilityId: 'HANGAR-01',
        location: facilityCenter('HANGAR-01'),
        radius: 18,
        nextPhase: 'interact-hangar',
        objectiveIndex: 3,
      },
      {
        id: 'interact-hangar',
        phase: 'interact-hangar',
        kind: 'interaction',
        label: 'تحدث عند نقطة الهنجار',
        facilityId: 'HANGAR-01',
        interactionId: 'HANGAR-01',
        nextPhase: 'dialogue-hangar',
        objectiveIndex: 4,
      },
      {
        id: 'confirm-hangar',
        phase: 'dialogue-hangar',
        kind: 'confirmation',
        label: 'أكمل الحوار',
        facilityId: 'HANGAR-01',
        interactionId: 'HANGAR-DIALOGUE',
        nextPhase: 'complete',
        objectiveIndex: 5,
      },
    ],
  },
  'supply-readiness': {
    id: 'supply-readiness',
    title: 'فحص الجاهزية التموينية',
    shortDescription: 'تحقق من نقطة المخزن وسجّل نتيجة الفحص.',
    briefing: 'اتبع طريق الخدمة إلى المخزن، وافحص نقطة الإمداد ثم أكّد اكتمال المهمة.',
    completionText: 'اكتمل فحص نقطة الإمداد عند المخزن.',
    prerequisites: ['initial-recon'],
    objectives: [
      {
        id: 'reach-store',
        phase: 'reach-store',
        kind: 'location',
        label: 'توجّه إلى نقطة فحص المخزن',
        facilityId: 'STORE-01',
        location: FAYID_500_STORE_INSPECTION_POINT,
        radius: 7,
        nextPhase: 'interact-store',
        objectiveIndex: 1,
      },
      {
        id: 'inspect-store',
        phase: 'interact-store',
        kind: 'interaction',
        label: 'افحص نقطة الإمداد',
        facilityId: 'STORE-01',
        interactionId: 'STORE-01',
        nextPhase: 'complete',
        objectiveIndex: 2,
      },
    ],
  },
}

export function createFayid500MissionState(): Fayid500MissionState {
  return {
    missionId: null,
    phase: 'intro',
    checkpoint: 'intro',
    objectiveIndex: 0,
    completed: false,
    completedMissionIds: [],
  }
}

export function startFayid500MissionBriefing(): Fayid500MissionPhase {
  return 'briefing'
}

export function startFayid500Mission(): Fayid500MissionPhase {
  return 'reach-admin'
}

export function showFayid500MissionSelection(
  state: Fayid500MissionState,
): Fayid500MissionState {
  return { ...state, missionId: null, phase: 'mission-select', checkpoint: 'mission-select', objectiveIndex: 0, completed: false }
}

export function selectFayid500Mission(
  state: Fayid500MissionState,
  missionId: Fayid500MissionId,
): Fayid500MissionState {
  const mission = FAYID_500_MISSION_REGISTRY[missionId]
  const unlocked = mission.prerequisites.every((id) => state.completedMissionIds.includes(id))
  if (!unlocked) return state
  return { ...state, missionId, phase: 'briefing', checkpoint: 'briefing', objectiveIndex: 0, completed: false }
}

export function getFayid500MissionObjective(
  state: Fayid500MissionState,
): Fayid500MissionObjective | null {
  if (!state.missionId) return null
  return FAYID_500_MISSION_REGISTRY[state.missionId].objectives
    .find((objective) => objective.phase === state.phase) ?? null
}

export function getFayid500AvailableInteractionIds(
  state: Fayid500MissionState,
): readonly string[] {
  if (!state.missionId || state.phase === 'intro' || state.phase === 'mission-select' ||
    state.phase === 'briefing' || state.phase === 'complete') return []

  const objective = getFayid500MissionObjective(state)
  const target = objective?.kind === 'interaction' ? objective.interactionId : undefined
  return target ? ['GUARD-01', target] : ['GUARD-01']
}

export function startSelectedFayid500Mission(
  state: Fayid500MissionState,
): Fayid500MissionState {
  if (!state.missionId) return state
  const mission = FAYID_500_MISSION_REGISTRY[state.missionId]
  if (!mission.prerequisites.every((id) => state.completedMissionIds.includes(id))) return state
  const firstObjective = mission.objectives[0]
  if (!firstObjective) throw new Error(`Mission "${state.missionId}" has no objectives.`)
  return {
    ...state,
    phase: firstObjective.phase,
    checkpoint: firstObjective.phase,
    objectiveIndex: firstObjective.objectiveIndex,
    completed: false,
  }
}

export function advanceFayid500Mission(
  state: Fayid500MissionState,
  event:
    | { kind: 'location'; position: readonly [number, number] }
    | { kind: 'interaction'; interactionId: string }
    | { kind: 'confirmation'; interactionId: string },
): Fayid500MissionState {
  const objective = getFayid500MissionObjective(state)
  if (!objective || objective.kind !== event.kind) return state

  if (event.kind === 'location') {
    if (!objective.location || objective.radius === undefined) return state
    const distance = Math.hypot(
      event.position[0] - objective.location[0],
      event.position[1] - objective.location[1],
    )
    if (distance > objective.radius) return state
  } else if (objective.interactionId !== event.interactionId) {
    return state
  }

  const completedMissionIds = objective.nextPhase === 'complete' && state.missionId &&
    !state.completedMissionIds.includes(state.missionId)
    ? [...state.completedMissionIds, state.missionId]
    : state.completedMissionIds

  return {
    ...state,
    phase: objective.nextPhase,
    checkpoint: objective.nextPhase,
    objectiveIndex: objective.objectiveIndex,
    completed: objective.nextPhase === 'complete',
    completedMissionIds,
  }
}

export function completeFayid500AdminInteraction(
  state: Fayid500MissionState,
): Fayid500MissionState {
  if (state.missionId !== 'initial-recon' || state.phase !== 'interact-admin') return state
  return advanceFayid500Mission(
    state,
    { kind: 'interaction', interactionId: 'ADMIN-01' },
  )
}

export function completeFayid500HangarInteraction(
  state: Fayid500MissionState,
): Fayid500MissionState {
  if (state.missionId !== 'initial-recon') return state
  if (state.phase === 'interact-hangar') {
    return advanceFayid500Mission(
      state,
      { kind: 'interaction', interactionId: 'HANGAR-01' },
    )
  }
  if (state.phase === 'dialogue-hangar') {
    return advanceFayid500Mission(
      state,
      { kind: 'confirmation', interactionId: 'HANGAR-DIALOGUE' },
    )
  }
  return state
}

export function restartFayid500Mission(
  state: Fayid500MissionState,
): Fayid500MissionState {
  return {
    ...createFayid500MissionState(),
    missionId: state.missionId,
    completedMissionIds: [...state.completedMissionIds],
  }
}

export function restoreFayid500MissionCheckpoint(
  state: Fayid500MissionState,
): Fayid500MissionState {
  if (state.checkpoint === 'complete' || state.checkpoint === 'mission-select' ||
    state.checkpoint === 'intro') return state
  return { ...state, phase: state.checkpoint, completed: false }
}
