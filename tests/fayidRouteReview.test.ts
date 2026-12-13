import { describe, expect, it } from 'vitest'
import { FAYID_ROUTES, FAYID_TAXIWAY_POINTS } from '../src/world/fayid/FayidMasterplan'
import { createFayidRouteReviewData, FAYID_ROUTE_SOURCE } from '../src/world/fayid/FayidRouteReviewData'

describe('Fayid route review export', () => {
  it('exports the live route coordinates and source classification without claiming GIS positions', () => {
    const data = createFayidRouteReviewData()
    expect(data.routes).toHaveLength(FAYID_ROUTES.length + 1)
    for (const route of FAYID_ROUTES) {
      const exported = data.routes.find(({ id }) => id === route.id)
      expect(exported?.points).toEqual(route.points)
      expect(exported?.widthMetres).toBe(route.width)
      expect(exported?.sourceId).toBe(FAYID_ROUTE_SOURCE.id)
    }
    expect(data.routes.find(({ id }) => id === 'TAXI-01')?.points).toEqual(FAYID_TAXIWAY_POINTS)
    expect(data.source.confidence).toBe('fictional')
    expect(data.coordinateSystem.units).toBe('metres')
  })

  it('returns independent coordinates so export consumers cannot modify the live routes', () => {
    const data = createFayidRouteReviewData()
    data.routes[0].points[0][0] = 123456
    expect(FAYID_ROUTES[0].points[0][0]).not.toBe(123456)
  })
})
