import { describe, expect, it } from 'vitest'
import {
  FAYID_FACILITIES,
  FAYID_GATE_OPENING,
  FAYID_PERIMETER_BOUNDS,
  FAYID_PLANNING_BOUNDS,
  FAYID_PRINCIPAL_FACILITY_IDS,
  FAYID_ROUTES,
  FAYID_TAXIWAY_POINTS,
  FAYID_WALK_BOUNDS,
  getFayidFacility,
  pointInsideFayidFootprint,
} from '../src/world/fayid/FayidMasterplan'
import { FAYID_PLAYER_RADIUS, isFayidPositionBlocked } from '../src/world/fayid/FayidNavigation'

describe('Fayid greybox layout', () => {
  it('defines every required principal facility with a unique ID', () => {
    const ids = FAYID_FACILITIES.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of FAYID_PRINCIPAL_FACILITY_IDS) {
      expect(ids).toContain(id)
    }
    expect(FAYID_PRINCIPAL_FACILITY_IDS).toHaveLength(10)
  })

  it('keeps the approved anchors inside the planning bounds and the runway extension inside the perimeter', () => {
    for (const facility of FAYID_FACILITIES) {
      if (facility.id === 'RUNWAY-01') continue
      expect(facility.center[0]).toBeGreaterThanOrEqual(FAYID_PLANNING_BOUNDS.minX)
      expect(facility.center[0]).toBeLessThanOrEqual(FAYID_PLANNING_BOUNDS.maxX)
      expect(facility.center[1]).toBeGreaterThanOrEqual(FAYID_PLANNING_BOUNDS.minZ)
      expect(facility.center[1]).toBeLessThanOrEqual(FAYID_PLANNING_BOUNDS.maxZ)
    }

    const runway = getFayidFacility('RUNWAY-01')
    expect(runway).toBeDefined()
    if (!runway) throw new Error('RUNWAY-01 is missing.')
    const runwayWest = runway.center[0] - runway.footprint[0] / 2
    expect(runwayWest).toBeLessThan(FAYID_PLANNING_BOUNDS.minX)
    expect(runwayWest).toBeGreaterThan(FAYID_PERIMETER_BOUNDS.minX)
    expect(FAYID_GATE_OPENING.centerX).toBeGreaterThan(FAYID_PERIMETER_BOUNDS.minX)
  })

  it('joins runway to apron with the taxiway route', () => {
    const runway = getFayidFacility('RUNWAY-01')
    const apron = getFayidFacility('APRON-01')
    const taxiStart = FAYID_TAXIWAY_POINTS[0]
    const taxiEnd = FAYID_TAXIWAY_POINTS[FAYID_TAXIWAY_POINTS.length - 1]
    expect(runway && pointInsideFayidFootprint(taxiStart, runway)).toBe(true)
    expect(apron && pointInsideFayidFootprint(taxiEnd, apron)).toBe(true)
  })

  it('connects the entrance road, vehicle staging, and service routes', () => {
    const access = FAYID_ROUTES.find(({ id }) => id === 'ROAD-ACCESS-01')
    const logistics = FAYID_ROUTES.find(({ id }) => id === 'ROAD-LOGISTICS-01')
    const aviation = FAYID_ROUTES.find(({ id }) => id === 'ROAD-AVIATION-01')
    const parking = getFayidFacility('VEHICLE-01')
    expect(access && logistics && aviation && parking).toBeDefined()
    if (!access || !logistics || !aviation || !parking) throw new Error('A required greybox route is missing.')

    const parkingPoint = parking.center
    expect(access.points.at(-1)).toEqual(parkingPoint)
    expect(logistics.points[0]).toEqual(parkingPoint)
    expect(aviation.points[0]).toEqual(parkingPoint)
    expect(access.points[0]).toEqual([-400, FAYID_PERIMETER_BOUNDS.maxZ])
    for (const route of FAYID_ROUTES) {
      expect(route.width).toBeGreaterThan(0)
      expect(route.points.length).toBeGreaterThan(1)
      for (let index = 1; index < route.points.length; index++) {
        expect(route.points[index]).not.toEqual(route.points[index - 1])
        const start = route.points[index - 1]
        const end = route.points[index]
        const distance = Math.hypot(end[0] - start[0], end[1] - start[1])
        const samples = Math.ceil(distance / 1)
        for (let step = 0; step <= samples; step++) {
          const progress = step / samples
          const x = start[0] + (end[0] - start[0]) * progress
          const z = start[1] + (end[1] - start[1]) * progress
          if (route.id === 'ROAD-ACCESS-01' && z + FAYID_PLAYER_RADIUS > FAYID_WALK_BOUNDS.maxZ) continue
          expect(isFayidPositionBlocked(x, z), `${route.id} is blocked at (${x}, ${z})`).toBe(false)
        }
      }
    }
  })

  it('allows walking from the vehicle staging area to the administration entrance', () => {
    const start = [-5, 130] as const
    const approach = [30, 105] as const
    const distance = Math.hypot(approach[0] - start[0], approach[1] - start[1])
    const samples = Math.ceil(distance / 0.25)
    for (let index = 0; index <= samples; index++) {
      const progress = index / samples
      const x = start[0] + (approach[0] - start[0]) * progress
      const z = start[1] + (approach[1] - start[1]) * progress
      expect(isFayidPositionBlocked(x, z)).toBe(false)
    }

    const administration = getFayidFacility('ADMIN-01')
    expect(administration).toBeDefined()
    if (!administration) throw new Error('ADMIN-01 is missing.')
    expect(isFayidPositionBlocked(administration.center[0], administration.center[1])).toBe(true)
  })

  it('preserves the approved ADMIN-01 position, footprint, height, and exterior collision', () => {
    const administration = getFayidFacility('ADMIN-01')
    expect(administration).toBeDefined()
    if (!administration) throw new Error('ADMIN-01 is missing.')

    expect(administration.center).toEqual([30, 90])
    expect(administration.footprint).toEqual([24, 14])
    expect(administration.height).toBe(3.8)
    expect(administration.collidable).toBe(true)
    expect(isFayidPositionBlocked(30, 90)).toBe(true)
    expect(isFayidPositionBlocked(30, 97.5)).toBe(false)
  })

  it('preserves the approved HANGAR-01 position, footprint, height, and exterior collision', () => {
    const hangar = getFayidFacility('HANGAR-01')
    expect(hangar).toBeDefined()
    if (!hangar) throw new Error('HANGAR-01 is missing.')

    expect(hangar.center).toEqual([360, -80])
    expect(hangar.footprint).toEqual([55, 28])
    expect(hangar.height).toBe(11)
    expect(hangar.collidable).toBe(true)
    expect(isFayidPositionBlocked(360, -80)).toBe(true)
    expect(isFayidPositionBlocked(360, -65.5)).toBe(false)

    const aviationRoad = FAYID_ROUTES.find(({ id }) => id === 'ROAD-AVIATION-01')
    expect(aviationRoad?.points.at(-1)).toEqual([360, -55])
    for (let step = 0; step <= 42; step++) {
      const z = -55 - step * 0.25
      expect(isFayidPositionBlocked(360, z), `Hangar access is blocked at (360, ${z})`).toBe(false)
    }
  })

  it('preserves the approved BARRACK-01 anchor and keeps its personnel approach clear', () => {
    const barracks = getFayidFacility('BARRACK-01')
    expect(barracks).toBeDefined()
    if (!barracks) throw new Error('BARRACK-01 is missing.')

    expect(barracks.center).toEqual([-280, 200])
    expect(barracks.footprint).toEqual([35, 18])
    expect(barracks.height).toBe(3.5)
    expect(barracks.collidable).toBe(true)
    expect(isFayidPositionBlocked(-280, 200)).toBe(true)

    const personnelPath = FAYID_ROUTES.find(({ id }) => id === 'ROAD-PERSONNEL-01')
    expect(personnelPath?.points.at(-1)).toEqual([-280, 213])
    for (let step = 0; step <= 14; step++) {
      const z = 213 - step * 0.25
      expect(isFayidPositionBlocked(-280, z), `Barracks approach is blocked at (-280, ${z})`).toBe(false)
    }
  })

  it('preserves the approved COMMS-01 position, footprint, height, and exterior collision', () => {
    const comms = getFayidFacility('COMMS-01')
    expect(comms).toBeDefined()
    if (!comms) throw new Error('COMMS-01 is missing.')

    expect(comms.center).toEqual([80, 125])
    expect(comms.footprint).toEqual([9, 7])
    expect(comms.height).toBe(3.4)
    expect(comms.collidable).toBe(true)
    expect(isFayidPositionBlocked(80, 125)).toBe(true)
    expect(isFayidPositionBlocked(74.5, 125)).toBe(false)
  })

  it('preserves the approved CONTROL-01 position, footprint, height, and exterior collision', () => {
    const control = getFayidFacility('CONTROL-01')
    expect(control).toBeDefined()
    if (!control) throw new Error('CONTROL-01 is missing.')

    expect(control.center).toEqual([250, -5])
    expect(control.footprint).toEqual([12, 9])
    expect(control.height).toBe(5)
    expect(control.collidable).toBe(true)
    expect(isFayidPositionBlocked(250, -5)).toBe(true)
    expect(isFayidPositionBlocked(250, 0)).toBe(false)
  })

  it('preserves the approved WORKSHOP-01 position, footprint, height, and exterior collision', () => {
    const workshop = getFayidFacility('WORKSHOP-01')
    expect(workshop).toBeDefined()
    if (!workshop) throw new Error('WORKSHOP-01 is missing.')

    expect(workshop.center).toEqual([420, -35])
    expect(workshop.footprint).toEqual([22, 12])
    expect(workshop.height).toBe(4)
    expect(workshop.collidable).toBe(true)
    expect(isFayidPositionBlocked(420, -35)).toBe(true)
    expect(isFayidPositionBlocked(420, -26)).toBe(false)
  })

  it('preserves the approved STORE-01 position, footprint, height, and clear loading approach', () => {
    const store = getFayidFacility('STORE-01')
    expect(store).toBeDefined()
    if (!store) throw new Error('STORE-01 is missing.')

    expect(store.center).toEqual([200, 110])
    expect(store.footprint).toEqual([16, 10])
    expect(store.height).toBe(4.5)
    expect(store.collidable).toBe(true)
    expect(isFayidPositionBlocked(200, 110)).toBe(true)
    expect(isFayidPositionBlocked(200, 116.5)).toBe(false)
  })

  it('preserves the approved CLINIC-01 position, footprint, height, and clear road approach', () => {
    const clinic = getFayidFacility('CLINIC-01')
    expect(clinic).toBeDefined()
    if (!clinic) throw new Error('CLINIC-01 is missing.')

    expect(clinic.center).toEqual([-100, 180])
    expect(clinic.footprint).toEqual([12, 8])
    expect(clinic.height).toBe(3.5)
    expect(clinic.collidable).toBe(true)
    expect(isFayidPositionBlocked(-100, 180)).toBe(true)
    expect(isFayidPositionBlocked(-108, 180)).toBe(false)
    expect(isFayidPositionBlocked(-112, 180)).toBe(false)
  })

  it('preserves the approved MESS-01 position, footprint, height, and clear access path', () => {
    const mess = getFayidFacility('MESS-01')
    expect(mess).toBeDefined()
    if (!mess) throw new Error('MESS-01 is missing.')

    expect(mess.center).toEqual([-220, 270])
    expect(mess.footprint).toEqual([18, 12])
    expect(mess.height).toBe(3.5)
    expect(mess.collidable).toBe(true)
    expect(isFayidPositionBlocked(-220, 270)).toBe(true)
    expect(isFayidPositionBlocked(-232, 270)).toBe(false)
    expect(isFayidPositionBlocked(-234, 270)).toBe(false)
  })
})
