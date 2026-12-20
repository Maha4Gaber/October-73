import type { FayidPoint } from './FayidMasterplan'
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'
import type { CharacterVisualCategory } from '../../game/characters/characterTypes'

export type FayidNpcRole =
  | 'officer'
  | 'soldier'
  | 'driver'
  | 'aircraft-technician'
  | 'radio-operator'
  | 'storekeeper'
  | 'medical-staff'
  | 'guard'
  | 'mess-staff'

export type FayidNpcMotion = 'idle' | 'walk' | 'turn' | 'talk' | 'work' | 'sit' | 'radio'
export type FayidNpcCarryItem = 'clipboard' | 'radio' | 'toolbox' | 'crate' | null
export type FayidNpcTier = 'L0' | 'L1' | 'L2'
export type FayidNpcArea =
  | 'administration'
  | 'communications'
  | 'maintenance'
  | 'service'
  | 'personnel'
  | 'security'
  | 'background'

export type FayidNpcDefinition = {
  id: string
  role: FayidNpcRole
  visualCategory: CharacterVisualCategory
  area: FayidNpcArea
  position: FayidPoint
  facing: number
  motion: FayidNpcMotion
  variation: number
  interactive: boolean
  carry: FayidNpcCarryItem
  lookUp?: boolean
  path?: readonly [FayidPoint, FayidPoint]
  partnerId?: string
}

type NpcOptions = Partial<Pick<
  FayidNpcDefinition,
  'facing' | 'variation' | 'interactive' | 'carry' | 'path' | 'partnerId'
>>

function variationForId(id: string): number {
  let hash = 0
  for (const character of id) hash = (hash * 31 + character.charCodeAt(0)) >>> 0
  return hash % 6
}

export function getFayidNpcGroundHeight(
  heightAt: FayidSurfaceHeightAt | undefined,
  x: number,
  z: number,
  fallback = 0,
): number {
  const height = heightAt ? heightAt(x, z) : fallback
  if (!Number.isFinite(height)) throw new Error('Invalid Fayid NPC ground height.')
  return height
}

const visualCategoryByRole: Record<FayidNpcRole, CharacterVisualCategory> = {
  officer: 'officer',
  soldier: 'soldier',
  driver: 'soldier',
  'aircraft-technician': 'soldier',
  'radio-operator': 'soldier',
  storekeeper: 'soldier',
  'medical-staff': 'soldier',
  guard: 'soldier',
  'mess-staff': 'soldier',
}

export function getFayidNpcVisualCategory(role: FayidNpcRole): CharacterVisualCategory {
  return visualCategoryByRole[role]
}

function npc(
  id: string,
  role: FayidNpcRole,
  area: FayidNpcArea,
  position: FayidPoint,
  motion: FayidNpcMotion = 'idle',
  options: NpcOptions = {},
): FayidNpcDefinition {
  return {
    id,
    role,
    visualCategory: getFayidNpcVisualCategory(role),
    area,
    position,
    motion,
    facing: options.facing ?? 0,
    variation: options.variation ?? variationForId(id),
    interactive: options.interactive ?? false,
    carry: options.carry ?? null,
    ...options,
  }
}

export const FAYID_NPC_ROSTER: readonly FayidNpcDefinition[] = [
  npc('ADMIN-OFFICER-01', 'officer', 'administration', [20, 111], 'idle', { interactive: true }),
  npc('ADMIN-OFFICER-02', 'officer', 'administration', [36, 112], 'talk', { partnerId: 'ADMIN-CLERK-01' }),
  npc('ADMIN-CLERK-01', 'soldier', 'administration', [42, 126], 'talk', { partnerId: 'ADMIN-OFFICER-02', carry: 'clipboard' }),
  npc('ADMIN-MESSENGER-01', 'soldier', 'administration', [49, 138], 'walk', {
    path: [[49, 138], [17, 138]],
    carry: 'clipboard',
  }),
  npc('ADMIN-SENTRY-01', 'soldier', 'administration', [9, 114], 'turn', { facing: Math.PI / 2 }),
  npc('ADMIN-ORDERLY-01', 'soldier', 'administration', [43, 145], 'sit'),

  npc('COMMS-OPERATOR-01', 'radio-operator', 'communications', [70, 125], 'radio', { interactive: true, carry: 'radio' }),
  npc('COMMS-ASSISTANT-01', 'radio-operator', 'communications', [92, 123], 'work', { carry: 'radio' }),
  npc('COMMS-MESSENGER-01', 'soldier', 'communications', [74, 135], 'idle'),
  npc('COMMS-SENTRY-01', 'soldier', 'communications', [92, 136], 'walk', { path: [[92, 136], [70, 136]] }),

  npc('HANGAR-TECHNICIAN-01', 'aircraft-technician', 'maintenance', [270, -120], 'work', { carry: 'toolbox' }),
  npc('HANGAR-TECHNICIAN-02', 'aircraft-technician', 'maintenance', [284, -70], 'work', { carry: 'toolbox' }),
  npc('HANGAR-TECHNICIAN-03', 'aircraft-technician', 'maintenance', [297, -60], 'talk', { partnerId: 'HANGAR-TECHNICIAN-04' }),
  npc('HANGAR-TECHNICIAN-04', 'aircraft-technician', 'maintenance', [302, -70], 'talk', { partnerId: 'HANGAR-TECHNICIAN-03' }),
  npc('HANGAR-TECHNICIAN-05', 'aircraft-technician', 'maintenance', [315, -95], 'walk', { path: [[315, -95], [289, -95]], carry: 'toolbox' }),
  npc('WORKSHOP-MECHANIC-01', 'aircraft-technician', 'maintenance', [405, -22], 'work', { carry: 'toolbox' }),

  npc('PARKING-DRIVER-01', 'driver', 'service', [-18, 130], 'idle'),
  npc('PARKING-DRIVER-02', 'driver', 'service', [-11, 144], 'sit'),
  npc('STORE-KEEPER-01', 'storekeeper', 'service', [191, 121], 'work', { carry: 'crate' }),
  npc('STORE-KEEPER-02', 'storekeeper', 'service', [210, 121], 'idle'),
  npc('FUEL-ATTENDANT-01', 'driver', 'service', [277, 183], 'work'),

  npc('BARRACK-SOLDIER-01', 'soldier', 'personnel', [-280, 215], 'walk', { path: [[-280, 215], [-260, 228]] }),
  npc('BARRACK-SOLDIER-02', 'soldier', 'personnel', [-305, 221], 'sit'),
  npc('MESS-SERVICE-01', 'mess-staff', 'personnel', [-233, 269], 'idle'),
  npc('MESS-SERVICE-02', 'mess-staff', 'personnel', [-240, 260], 'walk', { path: [[-240, 260], [-251, 250]], carry: 'crate' }),
  npc('CLINIC-MEDIC-01', 'medical-staff', 'personnel', [-109, 178], 'idle', { interactive: true }),
  npc('CLINIC-MEDIC-02', 'medical-staff', 'personnel', [-89, 182], 'work', { carry: 'clipboard' }),

  npc('GATE-GUARD-01', 'guard', 'security', [-416, 410], 'idle', { interactive: true }),
  npc('GATE-GUARD-02', 'guard', 'security', [-390, 382], 'talk', { partnerId: 'GATE-GUARD-03' }),
  npc('GATE-GUARD-03', 'guard', 'security', [-412, 384], 'talk', { partnerId: 'GATE-GUARD-02' }),
  npc('GATE-PATROL-01', 'guard', 'security', [-432, 405], 'walk', { path: [[-432, 405], [-390, 405]] }),

  npc('BACKGROUND-SOLDIER-01', 'soldier', 'background', [125, -95], 'idle'),
  npc('BACKGROUND-TECHNICIAN-01', 'aircraft-technician', 'background', [235, -135], 'work', { carry: 'toolbox' }),
  npc('BACKGROUND-SOLDIER-02', 'soldier', 'background', [130, -120], 'turn'),
  npc('BACKGROUND-DRIVER-01', 'driver', 'background', [152, 147], 'walk', { path: [[150, 150], [175, 142]] }),
  npc('BACKGROUND-FUEL-01', 'driver', 'background', [322, 190], 'work'),
  npc('BACKGROUND-MEDIC-01', 'medical-staff', 'background', [-122, 166], 'idle'),
  npc('BACKGROUND-SOLDIER-03', 'soldier', 'background', [-252, 208], 'talk', { partnerId: 'BACKGROUND-SOLDIER-04' }),
  npc('BACKGROUND-SOLDIER-04', 'soldier', 'background', [-250, 214], 'talk', { partnerId: 'BACKGROUND-SOLDIER-03' }),
  npc('WATER-TECHNICIAN-01', 'aircraft-technician', 'background', [-342, 162], 'work', { carry: 'toolbox' }),
  npc('WATER-DRIVER-01', 'driver', 'background', [-318, 160], 'idle'),
  npc('BACKGROUND-MESSENGER-01', 'soldier', 'background', [-150, 185], 'walk', { path: [[-150, 185], [-135, 182]], carry: 'clipboard' }),
]

export const FAYID_NPC_LOD_DISTANCES = {
  interactive: 24,
  nearby: 110,
} as const

export function getFayidNpcTier(distance: number, interactive: boolean): FayidNpcTier {
  if (!Number.isFinite(distance) || distance < 0) {
    throw new Error('NPC distance must be a non-negative finite number.')
  }
  if (interactive && distance <= FAYID_NPC_LOD_DISTANCES.interactive) return 'L0'
  if (distance <= FAYID_NPC_LOD_DISTANCES.nearby) return 'L1'
  return 'L2'
}
