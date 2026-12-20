import { describe, expect, it } from 'vitest'
import {
  ALTERNATIVE_FACILITIES,
} from '../src/world/fayid/FayidAlternativePlan'
import {
  FAYID_500_AIRCRAFT_POSITIONS,
  FAYID_500_BOUNDS,
  FAYID_500_FACILITIES,
  FAYID_500_ROADS,
  FAYID_500_TAXIWAY,
  FAYID_500_WORLD_LAYOUT,
  fayid500Facility,
} from '../src/world/fayid/Fayid500Plan'
import { FAYID_500_NAVIGATION_LAYOUT } from '../src/world/fayid/Fayid500Navigation'
import { FAYID_500_DRESSING, isFayid500DressingClear } from '../src/world/fayid/Fayid500DressingPlan'
import { getFayidDoorAt } from '../src/world/fayid/FayidNavigation'
import type { FayidPoint } from '../src/world/fayid/FayidMasterplan'

function isWithinBounds(point: FayidPoint, marginX = 0, marginZ = marginX): boolean {
  return point[0] - marginX >= FAYID_500_BOUNDS.minX &&
    point[0] + marginX <= FAYID_500_BOUNDS.maxX &&
    point[1] - marginZ >= FAYID_500_BOUNDS.minZ &&
    point[1] + marginZ <= FAYID_500_BOUNDS.maxZ
}

describe('Fayid 500 m environment foundation', () => {
  it('keeps the original layouts unchanged and preserves all facility identities', () => {
    expect(FAYID_500_FACILITIES.map(({ id }) => id).sort())
      .toEqual(ALTERNATIVE_FACILITIES.map(({ id }) => id).sort())
    expect(ALTERNATIVE_FACILITIES.find(({ id }) => id === 'RUNWAY-01')?.footprint[0]).toBe(650)
    expect(fayid500Facility('RUNWAY-01').footprint).toEqual([440, 45])
    expect(fayid500Facility('APRON-01').footprint).toEqual([140, 70])
    for (const facility of FAYID_500_FACILITIES.filter(({ id }) => !['RUNWAY-01', 'APRON-01', 'TAXI-01'].includes(id))) {
      expect(facility.footprint).toEqual(ALTERNATIVE_FACILITIES.find(({ id }) => id === facility.id)?.footprint)
    }
  })

  it('keeps facility footprints, gates, posts and route surfaces inside the 500 m bounds', () => {
    for (const facility of [...FAYID_500_FACILITIES, ...FAYID_500_WORLD_LAYOUT.guards]) {
      expect(isWithinBounds(facility.center, facility.footprint[0] / 2, facility.footprint[1] / 2), facility.id).toBe(true)
    }
    for (const route of [...FAYID_500_ROADS, FAYID_500_TAXIWAY]) {
      for (const point of route.points) {
        if (route.id === 'access' && point[1] === FAYID_500_BOUNDS.maxZ) continue
        expect(isWithinBounds(point, route.width / 2), `${route.id} ${point}`).toBe(true)
      }
    }
    expect(FAYID_500_WORLD_LAYOUT.perimeter.bounds).toEqual(FAYID_500_BOUNDS)
    expect(FAYID_500_AIRCRAFT_POSITIONS.every((point) => isWithinBounds(point))).toBe(true)
  })

  it('connects the new taxiway and runway to the apron without extending the runway', () => {
    const runway = fayid500Facility('RUNWAY-01')
    const apron = fayid500Facility('APRON-01')
    expect(runway.footprint[0]).toBe(440)
    expect(FAYID_500_TAXIWAY.points[0][1]).toBe(runway.center[1] + runway.footprint[1] / 2)
    expect(FAYID_500_TAXIWAY.points[1][1]).toBe(apron.center[1] - apron.footprint[1] / 2)
    expect(FAYID_500_TAXIWAY.points[0][0]).toBe(FAYID_500_TAXIWAY.points[1][0])
    expect(FAYID_500_AIRCRAFT_POSITIONS).toHaveLength(3)
  })

  it('keeps each building access route joined to the road graph or apron', () => {
    const routePoints = FAYID_500_ROADS.flatMap(({ points }) => points)
    for (const route of FAYID_500_ROADS) {
      if (route.id === 'hangar') {
        expect(route.points[0][1]).toBe(fayid500Facility('APRON-01').center[1] + fayid500Facility('APRON-01').footprint[1] / 2)
      } else {
        expect(routePoints, `${route.id} joins the road graph`).toContainEqual(route.points[0])
      }
    }
    expect(getFayidDoorAt(0, 97, FAYID_500_NAVIGATION_LAYOUT)?.id).toBe('ADMIN-01-SOUTH')
    expect(getFayidDoorAt(0, 83, FAYID_500_NAVIGATION_LAYOUT)?.id).toBe('ADMIN-01-NORTH')
    expect(getFayidDoorAt(140.5, -95, FAYID_500_NAVIGATION_LAYOUT)?.id).toBe('COMMS-01-WEST')
    expect(getFayidDoorAt(55, -111, FAYID_500_NAVIGATION_LAYOUT)?.id).toBe('HANGAR-01-PERSONNEL')
    expect(getFayidDoorAt(125, -49, FAYID_500_NAVIGATION_LAYOUT)?.id).toBe('WORKSHOP-01-SERVICE')
  })

  it('keeps authored vegetation and props clear of roads, facilities and the boundary', () => {
    for (const item of FAYID_500_DRESSING.nature) {
      expect(isFayid500DressingClear(item.position, item.clearance), `${item.kind} at ${item.position}`).toBe(true)
    }
    for (const item of FAYID_500_DRESSING.equipment) {
      expect(isFayid500DressingClear(item.position, item.radius, item.facility), `${item.kind} at ${item.position}`).toBe(true)
    }
    expect(FAYID_500_DRESSING.grassInstances.length).toBeGreaterThan(100)
    for (const { position: [x, , z] } of FAYID_500_DRESSING.grassInstances) {
      expect(isFayid500DressingClear([x, z], 1.2)).toBe(true)
    }
  })
})
