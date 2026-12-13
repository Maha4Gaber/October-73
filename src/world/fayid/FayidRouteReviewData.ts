import { FAYID_COORDINATE_SYSTEM, FAYID_ROUTES, FAYID_TAXIWAY_ROUTE } from './FayidMasterplan'
import type { FayidRoute } from './FayidMasterplan'

export const FAYID_ROUTE_SOURCE = {
  id: 'SC01-FICTIONAL-PLAN',
  description: 'Project-authored Fayid scene layout; not a historical or surveyed road map.',
  confidence: 'fictional',
  reference: 'src/world/fayid/FayidMasterplan.ts',
} as const

export const FAYID_REVIEW_ROUTES: readonly FayidRoute[] = [
  ...FAYID_ROUTES,
  FAYID_TAXIWAY_ROUTE,
]

export function createFayidRouteReviewData() {
  return {
    format: 'october73-local-routes-v1',
    coordinateSystem: FAYID_COORDINATE_SYSTEM,
    source: FAYID_ROUTE_SOURCE,
    routes: FAYID_REVIEW_ROUTES.map((route) => ({
      id: route.id,
      name: route.name,
      category: route.category,
      widthMetres: route.width,
      sourceId: FAYID_ROUTE_SOURCE.id,
      points: route.points.map(([x, z]) => [x, z]),
    })),
  }
}
