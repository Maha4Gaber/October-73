import { FAYID_FACILITIES } from './FayidMasterplan'
import type { FayidFacility, FayidPoint, FayidRoute } from './FayidMasterplan'
import type { FayidBounds } from './FayidMasterplan'

// An independent visual interpretation, not a survey or a safety design.
const positions: Record<string, FayidPoint> = {
  'RUNWAY-01': [-300, -275],
  'TAXI-01': [-210, -220],
  'APRON-01': [-155, -140],
  'HANGAR-01': [15, -145],
  'CONTROL-01': [90, -90],
  'WORKSHOP-01': [200, -105],
  'STORE-01': [320, -30],
  'COMMS-01': [440, -290],
  'FUEL-01': [500, -120],
  'VEHICLE-01': [220, 75],
  'ADMIN-01': [10, 240],
  'CLINIC-01': [90, 340],
  'BARRACK-01': [380, 275],
  'MESS-01': [510, 200],
  'WATER-01': [-360, 160],
  'GATE-01': [-420, 450],
  'GUARD-01': [-400, 425],
}

export const ALTERNATIVE_FACILITIES: readonly FayidFacility[] = FAYID_FACILITIES.map((facility) => {
  const center = positions[facility.id]
  if (!center) throw new Error(`Missing alternative position for ${facility.id}`)
  const footprint = facility.id === 'RUNWAY-01' ? [650, 45] as const
    : facility.id === 'APRON-01' ? [285, 110] as const
      : facility.footprint
  return { ...facility, center, footprint }
})

export function alternativeFacility(id: string): FayidFacility {
  const facility = ALTERNATIVE_FACILITIES.find((item) => item.id === id)
  if (!facility) throw new Error(`Alternative facility ${id} is missing`)
  return facility
}

export const ALTERNATIVE_GUARDS: readonly FayidFacility[] = [
  alternativeFacility('GUARD-01'),
  { ...alternativeFacility('GUARD-01'), center: [-630, -430] },
  { ...alternativeFacility('GUARD-01'), center: [630, -430] },
  { ...alternativeFacility('GUARD-01'), center: [630, 430] },
]

export const ALTERNATIVE_AIRCRAFT_POSITIONS: readonly FayidPoint[] = [
  [-270, -165], [-245, -115], [-165, -110],
]

export const ALTERNATIVE_VEHICLE_OFFSETS = [-10, -4, 4, 10] as const

export type FayidEnvironmentLayout = {
  facilities: readonly FayidFacility[]
  guards: readonly FayidFacility[]
  aircraftPositions: readonly FayidPoint[]
  roads: readonly FayidRoute[]
  taxiway: FayidRoute
  perimeter: {
    bounds: FayidBounds
    gateCenterX: number
    gateWidth: number
  }
  runwayMarkings: {
    startX: number
    endX: number
    count: number
    length: number
    width: number
  }
  watchtowers: readonly { center: FayidPoint; height: number }[]
}

export const ALTERNATIVE_TAXIWAY: FayidRoute = {
  id: 'TAXI-01', name: 'Taxiway', category: 'taxiway', width: 18,
  points: [[-210, -260], [-210, -190]],
}

export const ALTERNATIVE_ROADS: readonly FayidRoute[] = [
  {
    id: 'access', name: 'Access', category: 'vehicle-road', width: 10,
    points: [[-420, 480], [-420, 450], [-420, 440], [-420, 350], [-300, 260], [-160, 210],
      [-20, 180], [80, 150], [220, 130], [300, 110], [400, 90], [500, 60], [500, -102]],
  },
  { id: 'guard', name: 'Guard', category: 'pedestrian-path', width: 2,
    points: [[-420, 440], [-400, 440], [-400, 427.2]] },
  { id: 'water', name: 'Water', category: 'vehicle-road', width: 6,
    points: [[-300, 260], [-360, 230], [-360, 165]] },
  { id: 'admin', name: 'Administration', category: 'vehicle-road', width: 6,
    points: [[-20, 180], [30, 205], [30, 260], [10, 260], [10, 247.6]] },
  { id: 'admin-north', name: 'Administration north', category: 'vehicle-road', width: 6,
    points: [[-20, 180], [10, 205], [10, 233]] },
  { id: 'clinic', name: 'Clinic', category: 'vehicle-road', width: 6,
    points: [[80, 150], [80, 300], [75, 320], [75, 340], [80.2, 340]] },
  { id: 'control', name: 'Control', category: 'vehicle-road', width: 6,
    points: [[80, 150], [60, 110], [60, -70], [78, -70], [90, -70], [90, -85.1]] },
  { id: 'control-west', name: 'Control west entrance', category: 'pedestrian-path', width: 2,
    points: [[78, -70], [78, -87.8], [84, -87.8]] },
  { id: 'hangar', name: 'Hangar', category: 'vehicle-road', width: 6,
    points: [[80, 150], [120, 110], [120, -115], [15, -115], [15, -119.7]] },
  { id: 'vehicle', name: 'Vehicle', category: 'vehicle-road', width: 6,
    points: [[220, 130], [220, 86]] },
  { id: 'workshop', name: 'Workshop', category: 'vehicle-road', width: 6,
    points: [[300, 110], [280, 110], [280, -75], [200, -75], [200, -93]] },
  { id: 'workshop-personnel', name: 'Workshop personnel', category: 'pedestrian-path', width: 2,
    points: [[200, -75], [192, -75], [192, -98.7]] },
  { id: 'store', name: 'Store', category: 'vehicle-road', width: 6,
    points: [[300, 110], [320, 110], [320, -21.1]] },
  { id: 'store-personnel', name: 'Store personnel', category: 'pedestrian-path', width: 2,
    points: [[320, -21.1], [314, -21.1], [314, -25]] },
  { id: 'barracks', name: 'Barracks', category: 'vehicle-road', width: 6,
    points: [[400, 90], [420, 240], [420, 300], [392.2, 300], [380, 300], [380, 288]] },
  { id: 'barracks-secondary', name: 'Barracks secondary entrance', category: 'pedestrian-path', width: 2,
    points: [[392.2, 300], [392.2, 284.55]] },
  { id: 'mess', name: 'Mess', category: 'vehicle-road', width: 6,
    points: [[400, 90], [450, 125], [480, 150], [480, 200], [496, 200]] },
  { id: 'mess-rear', name: 'Mess rear entrance', category: 'pedestrian-path', width: 2,
    points: [[480, 150], [530, 150], [530, 200], [519, 200]] },
  { id: 'comms', name: 'Communications', category: 'vehicle-road', width: 6,
    points: [[500, 60], [560, 60], [560, -220], [410, -220], [410, -290], [435.1, -290]] },
]

export const ALTERNATIVE_WORLD_LAYOUT: FayidEnvironmentLayout = {
  facilities: ALTERNATIVE_FACILITIES,
  guards: ALTERNATIVE_GUARDS,
  aircraftPositions: ALTERNATIVE_AIRCRAFT_POSITIONS,
  roads: ALTERNATIVE_ROADS,
  taxiway: ALTERNATIVE_TAXIWAY,
  perimeter: {
    bounds: { minX: -650, maxX: 650, minZ: -450, maxZ: 450 },
    gateCenterX: -420,
    gateWidth: 25,
  },
  runwayMarkings: { startX: -600, endX: -24, count: 19, length: 15, width: 1.2 },
  watchtowers: [
    { center: [454, -315], height: 35 },
    { center: [464, -282], height: 20 },
  ],
}
