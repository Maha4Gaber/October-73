import { describe, expect, it } from 'vitest'
import {
  FAYID_ADMIN_PLAZA_SURFACE_SECTIONS,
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
import {
  FAYID_GUARD_POST_LAYOUT,
  FAYID_WATER_TOWER_LAYOUT,
} from '../src/world/fayid/FayidSupportBuildings'
import {
  FAYID_ACCESSIBLE_BUILDING_IDS,
  FAYID_PLAYER_RADIUS,
  getFayidDoorAt,
  getFayidInteriorFocus,
  getFayidInteriorPassageAccessId,
  getFayidInteriorFloorAt,
  getFayidInteriorFloorHeight,
  isFayidPositionBlocked,
} from '../src/world/fayid/FayidNavigation'
import {
  FAYID_ADMIN_INTERIOR_LAYOUT,
  getFayidAdminWallSegments,
} from '../src/world/fayid/FayidAdminInteriorLayout'
import { FAYID_COMMS_INTERIOR_LAYOUT } from '../src/world/fayid/FayidCommsInteriorLayout'
import {
  FAYID_HANGAR_INTERIOR_LAYOUT,
  getFayidHangarWallSegments,
} from '../src/world/fayid/FayidHangarInteriorLayout'
import { FAYID_WORKSHOP_INTERIOR_LAYOUT } from '../src/world/fayid/FayidWorkshopInteriorLayout'

describe('Fayid greybox layout', () => {
  it('assigns the plaza overlap to the vehicle pad and communications foundation', () => {
    const plaza = { center: [30, 130] as const, size: [100, 55] as const }
    const vehiclePad = getFayidFacility('VEHICLE-01')
    const comms = getFayidFacility('COMMS-01')
    expect(vehiclePad && comms).toBeDefined()
    if (!vehiclePad || !comms) throw new Error('A plaza surface owner is missing.')

    const bounds = ({ center, size }: { center: readonly [number, number]; size: readonly [number, number] }) => ({
      minX: center[0] - size[0] / 2,
      maxX: center[0] + size[0] / 2,
      minZ: center[1] - size[1] / 2,
      maxZ: center[1] + size[1] / 2,
    })
    const intersects = (
      first: ReturnType<typeof bounds>,
      second: ReturnType<typeof bounds>,
    ) => first.minX < second.maxX && first.maxX > second.minX &&
      first.minZ < second.maxZ && first.maxZ > second.minZ
    const sectionBounds = FAYID_ADMIN_PLAZA_SURFACE_SECTIONS.map(bounds)
    const commsFoundation = {
      center: comms.center,
      size: [comms.footprint[0] + 0.8, comms.footprint[1] + 0.8] as const,
    }

    expect(sectionBounds.every((section) => intersects(section, bounds(plaza)))).toBe(true)
    expect(sectionBounds.some((section) => intersects(section, bounds({
      center: vehiclePad.center,
      size: vehiclePad.footprint,
    })))).toBe(false)
    expect(sectionBounds.some((section) => intersects(section, bounds(commsFoundation)))).toBe(false)
    for (let first = 0; first < sectionBounds.length; first++) {
      for (let second = first + 1; second < sectionBounds.length; second++) {
        expect(intersects(sectionBounds[first], sectionBounds[second])).toBe(false)
      }
    }
    const coveredArea = FAYID_ADMIN_PLAZA_SURFACE_SECTIONS.reduce(
      (area, { size }) => area + size[0] * size[1],
      0,
    )
    expect(coveredArea).toBeCloseTo(4790.32)
  })

  it('defines every required principal facility with a unique ID', () => {
    const ids = FAYID_FACILITIES.map(({ id }) => id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of FAYID_PRINCIPAL_FACILITY_IDS) {
      expect(ids).toContain(id)
    }
    expect(FAYID_PRINCIPAL_FACILITY_IDS).toHaveLength(10)
  })

  it('preserves every existing facility ID, center, and footprint', () => {
    const approvedRecords = [
      ['RUNWAY-01', [-250, -100], [750, 55]],
      ['TAXI-01', [45, -51], [220, 18]],
      ['APRON-01', [225, -90], [170, 115]],
      ['HANGAR-01', [360, -80], [55, 28]],
      ['WORKSHOP-01', [420, -35], [22, 12]],
      ['CONTROL-01', [250, -5], [12, 9]],
      ['ADMIN-01', [30, 90], [24, 14]],
      ['COMMS-01', [80, 125], [9, 7]],
      ['VEHICLE-01', [-5, 135], [30, 22]],
      ['STORE-01', [200, 110], [16, 10]],
      ['FUEL-01', [300, 160], [45, 35]],
      ['CLINIC-01', [-100, 180], [12, 8]],
      ['BARRACK-01', [-280, 200], [35, 18]],
      ['MESS-01', [-220, 270], [18, 12]],
      ['WATER-01', [-330, 150], [10, 10]],
      ['GATE-01', [-400, 400], [25, 12]],
      ['GUARD-01', [-385, 375], [5, 4]],
    ] as const

    expect(FAYID_FACILITIES).toHaveLength(approvedRecords.length)
    expect(FAYID_FACILITIES.map(({ id }) => id)).toEqual(
      approvedRecords.map(([id]) => id),
    )
    for (const [id, center, footprint] of approvedRecords) {
      const facility = getFayidFacility(id)
      expect(facility).toBeDefined()
      if (!facility) throw new Error(`${id} is missing from the Fayid facility inventory.`)
      expect(facility.center).toEqual(center)
      expect(facility.footprint).toEqual(footprint)
    }
  })

  it('keeps new support exteriors within their existing facility envelopes', () => {
    const waterTower = getFayidFacility('WATER-01')
    const guardPost = getFayidFacility('GUARD-01')
    expect(waterTower && guardPost).toBeDefined()
    if (!waterTower || !guardPost) throw new Error('A support facility is missing.')

    expect(FAYID_WATER_TOWER_LAYOUT.tankRadius * 2).toBeLessThanOrEqual(waterTower.footprint[0])
    expect(FAYID_WATER_TOWER_LAYOUT.tankRadius * 2).toBeLessThanOrEqual(waterTower.footprint[1])
    expect(FAYID_WATER_TOWER_LAYOUT.supportOffset + FAYID_WATER_TOWER_LAYOUT.supportWidth / 2)
      .toBeLessThan(waterTower.footprint[0] / 2)
    expect(FAYID_WATER_TOWER_LAYOUT.supportOffset + FAYID_WATER_TOWER_LAYOUT.supportWidth / 2)
      .toBeLessThan(waterTower.footprint[1] / 2)
    expect(
      FAYID_WATER_TOWER_LAYOUT.tankCenterY +
      FAYID_WATER_TOWER_LAYOUT.tankHeight / 2 +
      FAYID_WATER_TOWER_LAYOUT.capHeight,
    ).toBeLessThan(waterTower.height)

    const { door, windows, wallThickness, foundationHeight, wallTop } = FAYID_GUARD_POST_LAYOUT
    const frontOpenings = [door, ...windows].sort((a, b) => a.center - b.center)
    expect(wallThickness * 2).toBeLessThan(guardPost.footprint[0])
    expect(door.width).toBeLessThan(guardPost.footprint[0] - wallThickness * 2)
    expect(door.top).toBeLessThanOrEqual(wallTop)
    for (let index = 0; index < frontOpenings.length; index++) {
      const opening = frontOpenings[index]
      expect(opening.center - opening.width / 2).toBeGreaterThanOrEqual(-guardPost.footprint[0] / 2)
      expect(opening.center + opening.width / 2).toBeLessThanOrEqual(guardPost.footprint[0] / 2)
      expect(opening.bottom).toBeGreaterThanOrEqual(foundationHeight)
      expect(opening.top).toBeLessThanOrEqual(wallTop)
      const next = frontOpenings[index + 1]
      if (next) {
        expect(opening.center + opening.width / 2).toBeLessThanOrEqual(next.center - next.width / 2)
      }
    }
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

  it('connects existing roads to separate edges of vehicle staging', () => {
    const access = FAYID_ROUTES.find(({ id }) => id === 'ROAD-ACCESS-01')
    const admin = FAYID_ROUTES.find(({ id }) => id === 'ROAD-ADMIN-01')
    const logistics = FAYID_ROUTES.find(({ id }) => id === 'ROAD-LOGISTICS-01')
    const aviation = FAYID_ROUTES.find(({ id }) => id === 'ROAD-AVIATION-01')
    const parking = getFayidFacility('VEHICLE-01')
    expect(access && admin && logistics && aviation && parking).toBeDefined()
    if (!access || !admin || !logistics || !aviation || !parking) throw new Error('A required greybox route is missing.')

    const minX = parking.center[0] - parking.footprint[0] / 2
    const maxX = parking.center[0] + parking.footprint[0] / 2
    const minZ = parking.center[1] - parking.footprint[1] / 2
    const maxZ = parking.center[1] + parking.footprint[1] / 2
    expect(access.points.at(-1)).toEqual([minX, 140])
    expect(admin.points[0]).toEqual([7 / 3, minZ])
    expect(logistics.points[0]).toEqual([maxX, 140])
    expect(aviation.points[0]).toEqual([-5, minZ])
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
          const insideStaging =
            x > minX + 0.001 && x < maxX - 0.001 &&
            z > minZ + 0.001 && z < maxZ - 0.001
          expect(insideStaging, `${route.id} crosses vehicle staging at (${x}, ${z})`).toBe(false)
          if (route.id === 'ROAD-ACCESS-01' && z + FAYID_PLAYER_RADIUS > FAYID_WALK_BOUNDS.maxZ) continue
          expect(isFayidPositionBlocked(x, z), `${route.id} is blocked at (${x}, ${z})`).toBe(false)
        }
      }
    }
  })

  it('keeps the full width of every route outside collidable building footprints', () => {
    const strictlyInside = (point: readonly [number, number], facility: (typeof FAYID_FACILITIES)[number]) => {
      const dx = point[0] - facility.center[0]
      const dz = point[1] - facility.center[1]
      const cosine = Math.cos(facility.rotation)
      const sine = Math.sin(facility.rotation)
      const localX = dx * cosine + dz * sine
      const localZ = -dx * sine + dz * cosine
      return Math.abs(localX) < facility.footprint[0] / 2 - 0.05 &&
        Math.abs(localZ) < facility.footprint[1] / 2 - 0.05
    }

    for (const route of FAYID_ROUTES) {
      for (let segment = 1; segment < route.points.length; segment++) {
        const start = route.points[segment - 1]
        const end = route.points[segment]
        const dx = end[0] - start[0]
        const dz = end[1] - start[1]
        const length = Math.hypot(dx, dz)
        const steps = Math.ceil(length / 0.5)
        const normalX = -dz / length * route.width / 2
        const normalZ = dx / length * route.width / 2
        for (let step = 0; step <= steps; step++) {
          const progress = step / steps
          const centerX = start[0] + dx * progress
          const centerZ = start[1] + dz * progress
          for (const side of [-1, 0, 1]) {
            const point: readonly [number, number] = [
              centerX + normalX * side,
              centerZ + normalZ * side,
            ]
            for (const facility of FAYID_FACILITIES.filter(({ collidable }) => collidable)) {
              expect(
                strictlyInside(point, facility),
                `${route.id} surface overlaps ${facility.id} at (${point[0]}, ${point[1]})`,
              ).toBe(false)
            }
          }
        }
      }
    }
  }, 15_000)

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
    expect(isFayidPositionBlocked(administration.center[0], administration.center[1])).toBe(false)
  })

  it('opens only the approved building entrances when the player is nearby', () => {
    expect(FAYID_ACCESSIBLE_BUILDING_IDS).toEqual([
      'ADMIN-01',
      'COMMS-01',
      'HANGAR-01',
      'WORKSHOP-01',
    ])
    expect(getFayidInteriorFocus(30, 96.9)).toBe('ADMIN-01')
    expect(getFayidInteriorFocus(75.2, 125)).toBe('COMMS-01')
    expect(getFayidInteriorFocus(332.8, -80)).toBe('HANGAR-01')
    expect(getFayidInteriorFocus(420, -28.9)).toBe('WORKSHOP-01')
    expect(getFayidDoorAt(30, 96.9)?.id).toBe('ADMIN-01-SOUTH')
    expect(getFayidDoorAt(75.2, 125)?.id).toBe('COMMS-01-WEST')
    expect(getFayidDoorAt(332.8, -80)?.id).toBe('HANGAR-01-LOADING')
    expect(getFayidDoorAt(420, -28.9)?.id).toBe('WORKSHOP-01-SERVICE')
    expect(getFayidInteriorFocus(250, -5)).toBeNull()
    expect(getFayidInteriorFocus(41.8, 90)).toBeNull()
    expect(getFayidInteriorFocus(84.4, 125)).toBeNull()
    expect(getFayidInteriorFocus(332.2, -68)).toBeNull()
    expect(getFayidInteriorFocus(430.6, -35)).toBeNull()

    const closedEntrances = [
      { position: [30, 96.9] as const, id: 'ADMIN-01' as const },
      { position: [75.2, 125] as const, id: 'COMMS-01' as const },
      { position: [332.8, -80] as const, id: 'HANGAR-01' as const },
      { position: [420, -28.9] as const, id: 'WORKSHOP-01' as const },
    ]
    for (const { position: [x, z], id } of closedEntrances) {
      expect(isFayidPositionBlocked(x, z), `${id} must block its closed entrance`).toBe(true)
      expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, id)).toBe(false)
      const doorway = getFayidDoorAt(x, z)
      expect(doorway?.buildingId).toBe(id)
      expect(getFayidInteriorPassageAccessId(x, z, new Set())).toBeNull()
      expect(getFayidInteriorPassageAccessId(x, z, new Set([doorway?.id ?? ''])))
        .toBe(id)
      expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, id, new Set())).toBe(true)
      expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, id, new Set([doorway?.id ?? ''])))
        .toBe(false)
      const wrongBuilding = FAYID_ACCESSIBLE_BUILDING_IDS.find((candidate) => candidate !== id)
      if (!wrongBuilding) throw new Error('Expected another accessible building ID.')
      expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, wrongBuilding)).toBe(true)
    }

    expect(isFayidPositionBlocked(41.8, 90, FAYID_PLAYER_RADIUS, 'ADMIN-01')).toBe(true)
    expect(isFayidPositionBlocked(84.4, 125, FAYID_PLAYER_RADIUS, 'COMMS-01')).toBe(true)
    expect(isFayidPositionBlocked(332.2, -68, FAYID_PLAYER_RADIUS, 'HANGAR-01')).toBe(true)
    expect(isFayidPositionBlocked(430.6, -35, FAYID_PLAYER_RADIUS, 'WORKSHOP-01')).toBe(true)
  })

  it('keeps the player grounded on the matching approved interior floor', () => {
    const floorSamples = [
      { id: 'ADMIN-01', position: [30, 90] as const, topY: 0.25 },
      { id: 'COMMS-01', position: [80, 125] as const, topY: 0.25 },
      { id: 'HANGAR-01', position: [360, -80] as const, topY: 0.44 },
      { id: 'WORKSHOP-01', position: [420, -35] as const, topY: 0.225 },
    ] as const
    const groundHeightAt = (x: number, z: number) => x * 0.01 + z * 0.02

    for (const { id, position: [x, z], topY } of floorSamples) {
      expect(getFayidInteriorFloorAt(x, z)).toMatchObject({ id, topY })
      const expectedHeight = groundHeightAt(x, z) + topY
      expect(getFayidInteriorFloorHeight(x, z, groundHeightAt)).toBeCloseTo(expectedHeight)
    }

    expect(getFayidInteriorFloorAt(30, 98)).toBeNull()
    expect(getFayidInteriorFloorHeight(30, 98, groundHeightAt)).toBeNull()
  })

  it('preserves the approved ADMIN-01 position, footprint, height, and exterior collision', () => {
    const administration = getFayidFacility('ADMIN-01')
    expect(administration).toBeDefined()
    if (!administration) throw new Error('ADMIN-01 is missing.')

    expect(administration.center).toEqual([30, 90])
    expect(administration.footprint).toEqual([24, 14])
    expect(administration.height).toBe(3.8)
    expect(administration.collidable).toBe(true)
    expect(isFayidPositionBlocked(30, 90)).toBe(false)
    expect(isFayidPositionBlocked(30, 97.5)).toBe(false)
  })

  it('fits ADMIN-01 rooms inside the approved footprint and provides connecting doorways', () => {
    const { floor, rooms, doors, walls } = FAYID_ADMIN_INTERIOR_LAYOUT
    for (const room of rooms) {
      expect(room.center[0] - room.size[0] / 2).toBeGreaterThanOrEqual(floor.minX)
      expect(room.center[0] + room.size[0] / 2).toBeLessThanOrEqual(floor.maxX)
      expect(room.center[1] - room.size[1] / 2).toBeGreaterThanOrEqual(floor.minZ)
      expect(room.center[1] + room.size[1] / 2).toBeLessThanOrEqual(floor.maxZ)
    }

    expect(rooms.map(({ id }) => id)).toEqual([
      'entrance-reception',
      'administrative-office',
      'officers-office',
      'meeting-room',
      'records-storage',
    ])
    expect(doors).toHaveLength(6)
    for (const door of doors) {
      const wall = walls.find(({ axis, center, openings }) =>
        openings.some((opening) => opening.width === door.width && (
          axis === 'z'
            ? Math.abs(center[0] - door.center[0]) < 0.001 && Math.abs(center[1] + opening.center - door.center[1]) < 0.001
            : Math.abs(center[1] - door.center[1]) < 0.001 && Math.abs(center[0] + opening.center - door.center[0]) < 0.001
        )),
      )
      expect(wall, `${door.from} should connect to ${door.to}`).toBeDefined()
    }
    expect(getFayidAdminWallSegments(walls[0])).toHaveLength(4)
  })

  it('allows ADMIN-01 entrance and interior routes while blocking walls and furniture', () => {
    const trace = (start: readonly [number, number], end: readonly [number, number]) => {
      const distance = Math.hypot(end[0] - start[0], end[1] - start[1])
      const steps = Math.ceil(distance / 0.1)
      for (let index = 0; index <= steps; index++) {
        const progress = index / steps
        const x = start[0] + (end[0] - start[0]) * progress
        const z = start[1] + (end[1] - start[1]) * progress
        expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, 'ADMIN-01'), `ADMIN-01 route blocked at (${x}, ${z})`).toBe(false)
      }
    }

    trace([30, 102], [30, 90])
    trace([30, 90], [30, 102])
    trace([30, 78], [30, 90])
    trace([30, 90], [30, 78])
    trace([30, 90], [30, 94.3])
    trace([30, 94.3], [34, 94.3])
    trace([30, 90], [25.5, 90])
    trace([30, 85.7], [39.5, 85.7])

    expect(isFayidPositionBlocked(33.2, 92.15)).toBe(true)
    expect(isFayidPositionBlocked(33.9, 90.65)).toBe(true)
    expect(isFayidPositionBlocked(41.05, 85.7)).toBe(true)
    expect(isFayidPositionBlocked(42, 90)).toBe(true)
  })

  it('preserves the approved HANGAR-01 position, footprint, height, and open interior floor', () => {
    const hangar = getFayidFacility('HANGAR-01')
    expect(hangar).toBeDefined()
    if (!hangar) throw new Error('HANGAR-01 is missing.')

    expect(hangar.center).toEqual([360, -80])
    expect(hangar.footprint).toEqual([55, 28])
    expect(hangar.height).toBe(11)
    expect(hangar.collidable).toBe(true)
    expect(isFayidPositionBlocked(360, -80)).toBe(false)
    expect(isFayidPositionBlocked(360, -65.5)).toBe(false)

    const aviationRoad = FAYID_ROUTES.find(({ id }) => id === 'ROAD-AVIATION-01')
    expect(aviationRoad?.points.at(-1)).toEqual([360, -55])
    for (let step = 0; step <= 42; step++) {
      const z = -55 - step * 0.25
      expect(isFayidPositionBlocked(360, z), `Hangar access is blocked at (360, ${z})`).toBe(false)
    }
  })

  it('fits HANGAR-01 rooms and equipment within the approved clear footprint', () => {
    const { floor, rooms, walls, furnitureColliders, structuralColliders } = FAYID_HANGAR_INTERIOR_LAYOUT
    for (const room of rooms) {
      expect(room.center[0] - room.size[0] / 2).toBeGreaterThanOrEqual(floor.minX - 0.0001)
      expect(room.center[0] + room.size[0] / 2).toBeLessThanOrEqual(floor.maxX + 0.0001)
      expect(room.center[1] - room.size[1] / 2).toBeGreaterThanOrEqual(floor.minZ - 0.0001)
      expect(room.center[1] + room.size[1] / 2).toBeLessThanOrEqual(floor.maxZ + 0.0001)
    }
    for (const item of [...furnitureColliders, ...structuralColliders]) {
      const contained = rooms.some((room) =>
        item.center[0] - item.size[0] / 2 >= room.center[0] - room.size[0] / 2 &&
        item.center[0] + item.size[0] / 2 <= room.center[0] + room.size[0] / 2 &&
        item.center[1] - item.size[1] / 2 >= room.center[1] - room.size[1] / 2 &&
        item.center[1] + item.size[1] / 2 <= room.center[1] + room.size[1] / 2,
      )
      expect(contained, `${item.id} must fit inside a hangar room`).toBe(true)
    }
    for (const wall of walls) {
      const solidLength = getFayidHangarWallSegments(wall).reduce((total, segment) => total + segment.length, 0)
      expect(solidLength + wall.openings.reduce((total, opening) => total + opening.width, 0)).toBeCloseTo(wall.length)
      expect(wall.openings.every(({ width }) => width > 2 * FAYID_PLAYER_RADIUS)).toBe(true)
    }
  })

  it('allows movement through both hangar entrances and all connected rooms', () => {
    const trace = (start: readonly [number, number], end: readonly [number, number], label: string) => {
      const distance = Math.hypot(end[0] - start[0], end[1] - start[1])
      const steps = Math.ceil(distance / 0.25)
      for (let step = 0; step <= steps; step++) {
        const progress = step / steps
        const x = start[0] + (end[0] - start[0]) * progress
        const z = start[1] + (end[1] - start[1]) * progress
        expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, 'HANGAR-01'), `${label} blocked at (${x}, ${z})`).toBe(false)
      }
    }

    trace([310, -80], [375, -80], 'Aircraft loading entrance')
    trace([375, -80], [310, -80], 'Aircraft loading exit')
    trace([360, -55], [360, -80], 'Personnel entrance')
    trace([360, -80], [360, -55], 'Personnel exit')
    trace([375, -80], [375, -73.4], 'Maintenance doorway alignment')
    trace([375, -73.4], [377.25, -73.4], 'Maintenance doorway approach')
    trace([377.25, -73.4], [382.23, -73.4], 'Maintenance bay entrance')
    trace([375, -80], [375, -86.6], 'Store doorway alignment')
    trace([375, -86.6], [377.25, -86.6], 'Store doorway approach')
    trace([377.25, -86.6], [382.23, -86.6], 'Tool and parts store entrance')
    trace([382.23, -73.4], [382.23, -86.6], 'Maintenance-to-store doorway')

    expect(isFayidPositionBlocked(377.25, -70)).toBe(true)
    expect(isFayidPositionBlocked(380, -80)).toBe(true)
    expect(isFayidPositionBlocked(380.1, -68.4)).toBe(true)
    expect(isFayidPositionBlocked(381.1, -76.3)).toBe(true)
    expect(isFayidPositionBlocked(381.225, -91.07)).toBe(true)
    expect(isFayidPositionBlocked(338, -66.82)).toBe(true)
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

  it('preserves COMMS-01 dimensions and fits its two connected rooms inside the footprint', () => {
    const comms = getFayidFacility('COMMS-01')
    expect(comms).toBeDefined()
    if (!comms) throw new Error('COMMS-01 is missing.')

    expect(comms.center).toEqual([80, 125])
    expect(comms.footprint).toEqual([9, 7])
    expect(comms.height).toBe(3.4)
    expect(comms.collidable).toBe(true)
    const [radioRoom, powerRoom] = FAYID_COMMS_INTERIOR_LAYOUT.rooms
    const roomWidth = radioRoom.size[0] + powerRoom.size[0] + FAYID_COMMS_INTERIOR_LAYOUT.partition.thickness
    expect(roomWidth).toBeCloseTo(FAYID_COMMS_INTERIOR_LAYOUT.floor.maxX - FAYID_COMMS_INTERIOR_LAYOUT.floor.minX)
    expect(radioRoom.size[1]).toBe(FAYID_COMMS_INTERIOR_LAYOUT.floor.maxZ - FAYID_COMMS_INTERIOR_LAYOUT.floor.minZ)
    expect(powerRoom.size[1]).toBe(radioRoom.size[1])
  })

  it('allows passage through COMMS-01 rooms while blocking walls and functional equipment', () => {
    const approachStart = [-5, 130] as const
    const doorway = [75, 125] as const
    const approachSteps = Math.ceil(Math.hypot(
      doorway[0] - approachStart[0],
      doorway[1] - approachStart[1],
    ) / 0.1)
    for (let step = 0; step <= approachSteps; step++) {
      const progress = step / approachSteps
      const x = approachStart[0] + (doorway[0] - approachStart[0]) * progress
      const z = approachStart[1] + (doorway[1] - approachStart[1]) * progress
      expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, 'COMMS-01'), `COMMS-01 exterior approach is blocked at (${x}, ${z})`).toBe(false)
    }

    const returnSteps = Math.ceil(5 / 0.1)
    for (let step = 0; step <= returnSteps; step++) {
      const x = 80 - 5 * step / returnSteps
      expect(isFayidPositionBlocked(x, 125, FAYID_PLAYER_RADIUS, 'COMMS-01'), `COMMS-01 return path is blocked at (${x}, 125)`).toBe(false)
    }

    const startX = 75
    const endX = 82.65
    const steps = Math.ceil((endX - startX) / 0.05)
    for (let step = 0; step <= steps; step++) {
      const x = startX + (endX - startX) * step / steps
      expect(isFayidPositionBlocked(x, 125, FAYID_PLAYER_RADIUS, 'COMMS-01'), `COMMS-01 passage is blocked at (${x}, 125)`).toBe(false)
    }

    expect(isFayidPositionBlocked(80, 125)).toBe(false)
    expect(isFayidPositionBlocked(81, 127)).toBe(true)
    expect(isFayidPositionBlocked(75.6, 127.25)).toBe(true)
    expect(isFayidPositionBlocked(77.85, 122.65)).toBe(true)
    expect(isFayidPositionBlocked(82.2, 126.28)).toBe(true)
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

  it('preserves the approved WORKSHOP-01 position, footprint, height, and open entrances', () => {
    const workshop = getFayidFacility('WORKSHOP-01')
    expect(workshop).toBeDefined()
    if (!workshop) throw new Error('WORKSHOP-01 is missing.')

    expect(workshop.center).toEqual([420, -35])
    expect(workshop.footprint).toEqual([22, 12])
    expect(workshop.height).toBe(4)
    expect(workshop.collidable).toBe(true)
    expect(isFayidPositionBlocked(420, -35)).toBe(false)
    expect(isFayidPositionBlocked(420, -26)).toBe(false)
  })

  it('fits the WORKSHOP-01 rooms and workshop equipment inside the approved footprint', () => {
    const { floor, rooms, partition, furnitureColliders } = FAYID_WORKSHOP_INTERIOR_LAYOUT
    for (const room of rooms) {
      expect(room.center[0] - room.size[0] / 2).toBeGreaterThanOrEqual(floor.minX)
      expect(room.center[0] + room.size[0] / 2).toBeLessThanOrEqual(floor.maxX)
      expect(room.center[1] - room.size[1] / 2).toBeGreaterThanOrEqual(floor.minZ)
      expect(room.center[1] + room.size[1] / 2).toBeLessThanOrEqual(floor.maxZ)
    }
    for (const item of furnitureColliders) {
      expect(item.center[0] - item.size[0] / 2).toBeGreaterThanOrEqual(floor.minX)
      expect(item.center[0] + item.size[0] / 2).toBeLessThanOrEqual(floor.maxX)
      expect(item.center[1] - item.size[1] / 2).toBeGreaterThanOrEqual(floor.minZ)
      expect(item.center[1] + item.size[1] / 2).toBeLessThanOrEqual(floor.maxZ)
    }
    expect(partition.openingWidth).toBeGreaterThan(2 * FAYID_PLAYER_RADIUS)
  })

  it('allows the workshop service and personnel entrances and the connected room doorway', () => {
    const checkPath = (start: readonly [number, number], end: readonly [number, number]) => {
      const distance = Math.hypot(end[0] - start[0], end[1] - start[1])
      const steps = Math.ceil(distance / 0.25)
      for (let step = 0; step <= steps; step++) {
        const progress = step / steps
        const x = start[0] + (end[0] - start[0]) * progress
        const z = start[1] + (end[1] - start[1]) * progress
        expect(isFayidPositionBlocked(x, z, FAYID_PLAYER_RADIUS, 'WORKSHOP-01'), `Workshop path is blocked at (${x}, ${z})`).toBe(false)
      }
    }

    checkPath([420, -23], [420, -35])
    checkPath([420, -35], [420, -23])
    checkPath([412, -23], [412, -35])
    checkPath([412, -35], [412, -23])
    checkPath([416, -35], [413.5, -35])
    expect(isFayidPositionBlocked(414.7, -33)).toBe(true)
    expect(isFayidPositionBlocked(421.4, -39.85)).toBe(true)
    expect(isFayidPositionBlocked(423.5, -32.6)).toBe(true)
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
