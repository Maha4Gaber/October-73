import { describe, expect, it } from 'vitest'
import { FAYID_FACILITIES } from '../src/world/fayid/FayidMasterplan'
import type { FayidPoint } from '../src/world/fayid/FayidMasterplan'
import { ALTERNATIVE_FACILITIES, ALTERNATIVE_GUARDS, ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY, alternativeFacility } from '../src/world/fayid/FayidAlternativePlan'
import { ALTERNATIVE_EQUIPMENT, ALTERNATIVE_FUEL_BUND, ALTERNATIVE_NATURE, buildAlternativeGrassInstances, isAlternativeDressingClear } from '../src/world/fayid/FayidAlternativeDressingPlan'
import { ALTERNATIVE_NAVIGATION_LAYOUT } from '../src/world/fayid/FayidAlternativeNavigation'
import { getFayidDoorAt, getFayidInteriorFloorAt, getFayidInteriorPassageAccessId, isFayidPositionBlocked } from '../src/world/fayid/FayidNavigation'

function distanceToFootprint([x, z]: FayidPoint, id: string): number {
  const facility = alternativeFacility(id)
  const dx = Math.max(0, Math.abs(x - facility.center[0]) - facility.footprint[0] / 2)
  const dz = Math.max(0, Math.abs(z - facility.center[1]) - facility.footprint[1] / 2)
  return Math.hypot(dx, dz)
}

describe('independent fictional airbase alternative', () => {
  it('uses the alternative building positions for navigation without changing the existing layout', () => {
    const layout = ALTERNATIVE_NAVIGATION_LAYOUT
    const door = getFayidDoorAt(10, 247, layout)
    expect(door?.id).toBe('ADMIN-01-SOUTH')
    expect(getFayidDoorAt(10, 247)).toBeNull()
    expect(getFayidInteriorFloorAt(10, 240, layout)?.id).toBe('ADMIN-01')
    expect(getFayidInteriorFloorAt(30, 90)?.id).toBe('ADMIN-01')
    const closed = new Set<string>()
    const opened = new Set(['ADMIN-01-SOUTH'])
    expect(isFayidPositionBlocked(10, 247, 0.35, null, closed, layout)).toBe(true)
    const access = getFayidInteriorPassageAccessId(10, 247, opened, layout)
    expect(access).toBe('ADMIN-01')
    expect(isFayidPositionBlocked(10, 247, 0.35, access, opened, layout)).toBe(false)
    expect(isFayidPositionBlocked(649, 0, 0.35, null, undefined, layout)).toBe(true)
    expect(isFayidPositionBlocked(630, 430, 0.35, null, undefined, layout)).toBe(true)
  })

  it('uses the requested facilities without changing the existing layout', () => {
    const ids = [
      'RUNWAY-01', 'TAXI-01', 'APRON-01', 'HANGAR-01', 'CONTROL-01',
      'WORKSHOP-01', 'STORE-01', 'ADMIN-01', 'COMMS-01', 'VEHICLE-01',
      'FUEL-01', 'CLINIC-01', 'BARRACK-01', 'MESS-01', 'WATER-01',
      'GATE-01', 'GUARD-01',
    ]
    expect(ALTERNATIVE_FACILITIES.map(({ id }) => id).sort()).toEqual(ids.sort())
    expect(new Set(ALTERNATIVE_FACILITIES.map(({ id }) => id)).size).toBe(ids.length)
    expect(FAYID_FACILITIES.find(({ id }) => id === 'COMMS-01')?.center).toEqual([80, 125])
    expect(alternativeFacility('COMMS-01').center).not.toEqual([80, 125])
    expect(ALTERNATIVE_GUARDS.every(({ id }) => id === 'GUARD-01')).toBe(true)
    expect(ALTERNATIVE_GUARDS.length).toBeGreaterThan(1)
  })

  it('connects each service branch to the main road and the open service areas', () => {
    const main = ALTERNATIVE_ROADS[0]
    expect(distanceToFootprint(main.points[1], 'GATE-01')).toBe(0)
    expect(distanceToFootprint(main.points[main.points.length - 1], 'FUEL-01')).toBeLessThan(2)
    for (const [index, route] of ALTERNATIVE_ROADS.slice(1).entries()) {
      const connectedPoints = ALTERNATIVE_ROADS.slice(0, index + 1).flatMap(({ points }) => points)
      expect(connectedPoints, `${route.id} joins the road network`).toContainEqual(route.points[0])
    }
    for (const [routeId, facilityId] of [['water', 'WATER-01'], ['vehicle', 'VEHICLE-01']]) {
      const route = ALTERNATIVE_ROADS.find(({ id }) => id === routeId)!
      expect(distanceToFootprint(route.points[route.points.length - 1], facilityId)).toBeLessThan(2)
    }
  })

  it('approaches actual building entrances from the correct side and reaches their landing', () => {
    const entrances: { routeId: string; door: FayidPoint; landing: FayidPoint; outward: FayidPoint }[] = [
      { routeId: 'guard', door: [-400, 427], landing: [-400, 427.2], outward: [0, 1] },
      { routeId: 'admin', door: [10, 247], landing: [10, 247.6], outward: [0, 1] },
      { routeId: 'admin-north', door: [10, 233], landing: [10, 233], outward: [0, -1] },
      { routeId: 'clinic', door: [84, 340], landing: [80.2, 340], outward: [-1, 0] },
      { routeId: 'control', door: [90, -85.5], landing: [90, -85.1], outward: [0, 1] },
      { routeId: 'control-west', door: [84, -87.8], landing: [84, -87.8], outward: [-1, 0] },
      { routeId: 'hangar', door: [15, -131], landing: [15, -119.7], outward: [0, 1] },
      { routeId: 'workshop', door: [200, -99], landing: [200, -93], outward: [0, 1] },
      { routeId: 'workshop-personnel', door: [192, -99], landing: [192, -98.7], outward: [0, 1] },
      { routeId: 'store', door: [320, -25], landing: [320, -21.1], outward: [0, 1] },
      { routeId: 'store-personnel', door: [314, -25], landing: [314, -25], outward: [0, 1] },
      { routeId: 'barracks', door: [380, 284], landing: [380, 288], outward: [0, 1] },
      { routeId: 'barracks-secondary', door: [392.2, 284], landing: [392.2, 284.55], outward: [0, 1] },
      { routeId: 'mess', door: [501, 200], landing: [496, 200], outward: [-1, 0] },
      { routeId: 'mess-rear', door: [519, 200], landing: [519, 200], outward: [1, 0] },
      { routeId: 'comms', door: [435.5, -290], landing: [435.1, -290], outward: [-1, 0] },
    ]
    for (const { routeId, door, landing, outward } of entrances) {
      const route = ALTERNATIVE_ROADS.find(({ id }) => id === routeId)
      expect(route, `missing route ${routeId}`).toBeDefined()
      if (!route) continue
      const end = route.points[route.points.length - 1]
      const previous = route.points[route.points.length - 2]
      expect(end, `${routeId} landing`).toEqual(landing)
      const approach: FayidPoint = [previous[0] - door[0], previous[1] - door[1]]
      expect(approach[0] * outward[1] - approach[1] * outward[0], `${routeId} alignment`).toBeCloseTo(0)
      expect(approach[0] * outward[0] + approach[1] * outward[1], `${routeId} approach side`).toBeGreaterThan(0)
    }
  })

  it('keeps roads clear of buildings except for their final approach to the destination', () => {
    const destinations: Record<string, string> = {
      access: 'FUEL-01', guard: 'GUARD-01', water: 'WATER-01', admin: 'ADMIN-01', 'admin-north': 'ADMIN-01', clinic: 'CLINIC-01',
      control: 'CONTROL-01', hangar: 'HANGAR-01', vehicle: 'VEHICLE-01',
      workshop: 'WORKSHOP-01', store: 'STORE-01', barracks: 'BARRACK-01',
      mess: 'MESS-01', comms: 'COMMS-01',
      'control-west': 'CONTROL-01', 'workshop-personnel': 'WORKSHOP-01',
      'store-personnel': 'STORE-01', 'barracks-secondary': 'BARRACK-01', 'mess-rear': 'MESS-01',
    }
    for (const route of ALTERNATIVE_ROADS) {
      const collidable = ALTERNATIVE_FACILITIES.filter(({ collidable }) => collidable)
      const closest = new Map(collidable.map(({ id }) => [id, Infinity]))
      for (let i = 1; i < route.points.length; i++) {
        const [ax, az] = route.points[i - 1]
        const [bx, bz] = route.points[i]
        const length = Math.hypot(bx - ax, bz - az)
        const steps = Math.ceil(length)
        for (let step = 0; step <= steps; step++) {
          const point: FayidPoint = [ax + (bx - ax) * step / steps, az + (bz - az) * step / steps]
          for (const { id } of collidable) {
            if (id === destinations[route.id] && i === route.points.length - 1 && length * (1 - step / steps) < 8) continue
            closest.set(id, Math.min(closest.get(id) ?? Infinity, distanceToFootprint(point, id)))
          }
        }
      }
      for (const [id, distance] of closest) {
        expect(distance, `${route.id} intersects ${id}`).toBeGreaterThan(route.width / 2)
      }
    }
  })

  it('connects aircraft surfaces and keeps vehicle road widths off them', () => {
    expect(distanceToFootprint(ALTERNATIVE_TAXIWAY.points[0], 'RUNWAY-01')).toBe(0)
    expect(distanceToFootprint(ALTERNATIVE_TAXIWAY.points[1], 'APRON-01')).toBe(0)
    expect(distanceToFootprint([-12.5, -145], 'HANGAR-01')).toBe(0)
    expect(distanceToFootprint([-12.5, -145], 'APRON-01')).toBe(0)
    for (const route of ALTERNATIVE_ROADS) {
      let closest = Infinity
      let closestTaxiway = Infinity
      for (let i = 1; i < route.points.length; i++) {
        const [ax, az] = route.points[i - 1]
        const [bx, bz] = route.points[i]
        const steps = Math.ceil(Math.hypot(bx - ax, bz - az))
        for (let step = 0; step <= steps; step++) {
          const point: FayidPoint = [ax + (bx - ax) * step / steps, az + (bz - az) * step / steps]
          for (const id of ['RUNWAY-01', 'APRON-01']) {
            closest = Math.min(closest, distanceToFootprint(point, id))
          }
          const [start, end] = ALTERNATIVE_TAXIWAY.points
          const dx = end[0] - start[0]
          const dz = end[1] - start[1]
          const t = Math.max(0, Math.min(1, ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / (dx * dx + dz * dz)))
          closestTaxiway = Math.min(closestTaxiway, Math.hypot(point[0] - start[0] - t * dx, point[1] - start[1] - t * dz))
        }
      }
      expect(closest, `${route.id} near aircraft surfaces`).toBeGreaterThan(route.width / 2)
      expect(closestTaxiway, `${route.id} near taxiway`).toBeGreaterThan((route.width + ALTERNATIVE_TAXIWAY.width) / 2)
    }
  })

  it('separates the fuel area from administration and accommodation in the illustration', () => {
    const fuel = alternativeFacility('FUEL-01')
    for (const id of ['ADMIN-01', 'BARRACK-01']) {
      expect(distanceToFootprint(fuel.center, id)).toBeGreaterThan(100)
    }
  })

  it('places equipment and the open fuel enclosure clear of buildings, roads and aircraft areas', () => {
    for (const { facility, position, radius } of ALTERNATIVE_EQUIPMENT) {
      expect(isAlternativeDressingClear(position, radius, facility === 'VEHICLE-01' ? facility : undefined),
        `${facility} equipment at ${position}`).toBe(true)
    }
    for (const { start, end } of ALTERNATIVE_FUEL_BUND) {
      const length = Math.hypot(end[0] - start[0], end[1] - start[1])
      for (let i = 0; i <= length; i++) {
        const point: FayidPoint = [
          start[0] + (end[0] - start[0]) * i / length,
          start[1] + (end[1] - start[1]) * i / length,
        ]
        expect(isAlternativeDressingClear(point, 0.5, 'FUEL-01'), `fuel bund at ${point}`).toBe(true)
      }
    }
  })

  it('keeps nature models clear of routes, facilities, equipment and each other', () => {
    for (const [index, item] of ALTERNATIVE_NATURE.entries()) {
      expect(isAlternativeDressingClear(item.position, item.clearance), `${item.kind} at ${item.position}`).toBe(true)
      for (const equipment of ALTERNATIVE_EQUIPMENT) {
        expect(Math.hypot(item.position[0] - equipment.position[0], item.position[1] - equipment.position[1]),
          `${item.kind} near ${equipment.facility} equipment`).toBeGreaterThanOrEqual(item.clearance + equipment.radius)
      }
      for (const other of ALTERNATIVE_NATURE.slice(index + 1)) {
        expect(Math.hypot(item.position[0] - other.position[0], item.position[1] - other.position[1]),
          `${item.kind} at ${item.position} near ${other.kind} at ${other.position}`).toBeGreaterThanOrEqual(item.clearance + other.clearance)
      }
    }
  })

  it('keeps repeatable sparse grass clear of facilities, routes, equipment and nature', () => {
    const grass = buildAlternativeGrassInstances()
    expect(grass).toEqual(buildAlternativeGrassInstances())
    expect(grass.length).toBeGreaterThan(50)
    for (const { position: [x, , z] } of grass) {
      expect(isAlternativeDressingClear([x, z], 1.2)).toBe(true)
      for (const item of ALTERNATIVE_EQUIPMENT) {
        expect(Math.hypot(x - item.position[0], z - item.position[1])).toBeGreaterThanOrEqual(item.radius + 1.2)
      }
      for (const item of ALTERNATIVE_NATURE) {
        expect(Math.hypot(x - item.position[0], z - item.position[1])).toBeGreaterThanOrEqual(item.clearance + 1.2)
      }
    }
  })
})
