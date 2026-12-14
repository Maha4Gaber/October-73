import { ALTERNATIVE_FACILITIES, ALTERNATIVE_GUARDS } from './FayidAlternativePlan'
import type { FayidNavigationLayout } from './FayidNavigation'

export const ALTERNATIVE_NAVIGATION_LAYOUT: FayidNavigationLayout = {
  facilities: [...ALTERNATIVE_FACILITIES, ...ALTERNATIVE_GUARDS.slice(1)],
  bounds: { minX: -649, maxX: 649, minZ: -449, maxZ: 449 },
}
