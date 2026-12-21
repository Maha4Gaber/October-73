import { FAYID_500_FACILITIES } from '../../../../../world/fayid/Fayid500Plan'
import { FAYID_500_NPC_PLANS } from './FayidAirport500AI'
import {
  FAYID_500_STORE_INSPECTION_POINT,
  getFayid500AvailableInteractionIds,
} from './FayidAirport500Mission'
import type { Fayid500MissionState } from './FayidAirport500Mission'

export type Fayid500InteractionTarget = {
  id: string
  label: string
  position: readonly [number, number]
  radius: number
}

const facilityPosition = (id: string): readonly [number, number] => {
  const facility = FAYID_500_FACILITIES.find((item) => item.id === id)
  if (!facility) throw new Error(`Missing Fayid 500 interaction facility: ${id}`)
  return facility.center
}

const gateGuard = FAYID_500_NPC_PLANS.find((plan) => plan.id === 'FAYID-500-GATE-GUARD')
if (!gateGuard) throw new Error('Missing Fayid 500 gate guard actor.')

const INTERACTION_POINTS: Readonly<Record<string, Fayid500InteractionTarget>> = {
  'ADMIN-01': {
    id: 'ADMIN-01',
    label: 'ضابط مبنى الإدارة',
    position: facilityPosition('ADMIN-01'),
    radius: 18,
  },
  'HANGAR-01': {
    id: 'HANGAR-01',
    label: 'نقطة المراقبة عند الهنجار',
    position: facilityPosition('HANGAR-01'),
    radius: 18,
  },
  'STORE-01': {
    id: 'STORE-01',
    label: 'نقطة فحص الإمداد',
    position: FAYID_500_STORE_INSPECTION_POINT,
    radius: 7,
  },
  'GUARD-01': {
    id: 'GUARD-01',
    label: 'حارس البوابة',
    position: gateGuard.home,
    radius: 14,
  },
}

export function getFayid500InteractionTargets(
  state: Fayid500MissionState,
): readonly Fayid500InteractionTarget[] {
  return getFayid500AvailableInteractionIds(state).map((id) => {
    const target = INTERACTION_POINTS[id]
    if (!target) throw new Error(`Missing Fayid 500 interaction definition: ${id}`)
    return target
  })
}
