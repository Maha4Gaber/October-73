import type { FayidPoint } from '../../../../../world/fayid/FayidMasterplan'

export type Fayid500NpcBehavior =
  | 'idle'
  | 'guard'
  | 'patrol'
  | 'walk'
  | 'look-at'
  | 'conversation'
  | 'return'

export type Fayid500NpcPlan = {
  id: string
  category: 'soldier' | 'officer'
  home: FayidPoint
  behavior: Fayid500NpcBehavior
  route?: readonly FayidPoint[]
  lookTarget?: FayidPoint
  speed?: number
}

export type Fayid500NpcState = {
  position: FayidPoint
  behavior: Fayid500NpcBehavior
  routeIndex: number
  facingRadians: number
}

export const FAYID_500_PATROL_ROUTE: readonly FayidPoint[] = [
  [-100, 185],
  [-70, 155],
  [-35, 122],
  [-70, 155],
]

export const FAYID_500_NPC_PLANS: readonly Fayid500NpcPlan[] = [
  {
    id: 'FAYID-500-GATE-GUARD',
    category: 'soldier',
    home: [-70, 205],
    behavior: 'guard',
    lookTarget: [-100, 220],
  },
  {
    id: 'FAYID-500-PATROL-01',
    category: 'soldier',
    home: FAYID_500_PATROL_ROUTE[0],
    behavior: 'patrol',
    route: FAYID_500_PATROL_ROUTE,
    speed: 1.15,
  },
  {
    id: 'FAYID-500-GROUND-CREW-01',
    category: 'soldier',
    home: [-20, -91],
    behavior: 'walk',
    route: [[-20, -91], [-16, -91], [-20, -91]],
    speed: 0.55,
  },
  {
    id: 'FAYID-500-GROUND-CREW-02',
    category: 'soldier',
    home: [-8, -87],
    behavior: 'idle',
    lookTarget: [55, -125],
  },
]

export function createFayid500NpcState(plan: Fayid500NpcPlan): Fayid500NpcState {
  return {
    position: plan.home,
    behavior: plan.behavior,
    routeIndex: 0,
    facingRadians: 0,
  }
}

export function setFayid500NpcBehavior(
  state: Fayid500NpcState,
  behavior: Fayid500NpcBehavior,
): Fayid500NpcState {
  return { ...state, behavior }
}

export function advanceFayid500Npc(
  plan: Fayid500NpcPlan,
  state: Fayid500NpcState,
  deltaSeconds: number,
  lookTarget: FayidPoint | null = plan.lookTarget ?? null,
): Fayid500NpcState {
  const delta = Math.min(Math.max(deltaSeconds, 0), 0.5)
  let position = state.position
  let behavior = state.behavior
  let routeIndex = state.routeIndex
  let facingRadians = state.facingRadians

  if (behavior === 'patrol' || behavior === 'walk') {
    const route = plan.route
    const target = route?.[routeIndex]
    if (target) {
      const dx = target[0] - position[0]
      const dz = target[1] - position[1]
      const distance = Math.hypot(dx, dz)
      const step = (plan.speed ?? 1) * delta
      if (distance <= step || distance < 0.001) {
        position = target
        routeIndex += 1
        if (routeIndex >= route.length) {
          if (behavior === 'patrol') routeIndex = 0
          else if (Math.hypot(position[0] - plan.home[0], position[1] - plan.home[1]) < 0.001) {
            behavior = 'idle'
            routeIndex = 0
          } else {
            behavior = 'return'
            routeIndex = route.length - 2
          }
        }
      } else {
        position = [position[0] + dx / distance * step, position[1] + dz / distance * step]
      }
      facingRadians = Math.atan2(dx, dz)
    } else {
      behavior = 'return'
    }
  } else if (behavior === 'return') {
    const route = plan.route
    const target = route?.[routeIndex] ?? plan.home
    const dx = target[0] - position[0]
    const dz = target[1] - position[1]
    const distance = Math.hypot(dx, dz)
    const step = (plan.speed ?? 1) * delta
    if (distance <= step || distance < 0.001) {
      position = target
      if (route && routeIndex > 0) {
        routeIndex -= 1
      } else {
        position = plan.home
        behavior = plan.behavior === 'walk' ? 'idle' : plan.behavior
        routeIndex = 0
      }
    } else {
      position = [position[0] + dx / distance * step, position[1] + dz / distance * step]
    }
    if (distance > 0) facingRadians = Math.atan2(dx, dz)
  }

  if (lookTarget && !['patrol', 'walk', 'return'].includes(behavior)) {
    const dx = lookTarget[0] - position[0]
    const dz = lookTarget[1] - position[1]
    if (Math.hypot(dx, dz) > 0) facingRadians = Math.atan2(dx, dz)
  }

  return { position, behavior, routeIndex, facingRadians }
}
