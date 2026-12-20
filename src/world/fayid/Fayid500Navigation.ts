import { FAYID_500_FACILITIES, FAYID_500_GUARDS, FAYID_500_NAVIGATION_BOUNDS } from './Fayid500Plan'
import type { FayidNavigationLayout } from './FayidNavigation'

export const FAYID_500_NAVIGATION_LAYOUT: FayidNavigationLayout = {
  facilities: [...FAYID_500_FACILITIES, ...FAYID_500_GUARDS.slice(1)],
  bounds: FAYID_500_NAVIGATION_BOUNDS,
}
