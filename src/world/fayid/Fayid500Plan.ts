import { FAYID_FACILITIES } from './FayidMasterplan'
import type { FayidBounds, FayidFacility, FayidPoint, FayidRoute } from './FayidMasterplan'
import type { FayidEnvironmentLayout } from './FayidAlternativePlan'

export const FAYID_500_BOUNDS: FayidBounds = {
  minX: -250,
  maxX: 250,
  minZ: -250,
  maxZ: 250,
}

const centers: Record<string, FayidPoint> = {
  'RUNWAY-01': [0, -200],
  'TAXI-01': [-90, -168.75],
  'APRON-01': [-55, -125],
  'HANGAR-01': [55, -125],
  'CONTROL-01': [110, -105],
  'WORKSHOP-01': [125, -55],
  'STORE-01': [155, 0],
  'COMMS-01': [145, -95],
  'FUEL-01': [185, -40],
  'VEHICLE-01': [65, 20],
  'ADMIN-01': [0, 90],
  'CLINIC-01': [45, 140],
  'BARRACK-01': [125, 120],
  'MESS-01': [175, 160],
  'WATER-01': [-125, 120],
  'GATE-01': [-100, 220],
  'GUARD-01': [-80, 210],
}

export const FAYID_500_FACILITIES: readonly FayidFacility[] = FAYID_FACILITIES.map((facility) => {
  const center = centers[facility.id]
  if (!center) throw new Error(`Missing 500 m Fayid position for ${facility.id}.`)
  const footprint = facility.id === 'RUNWAY-01' ? [440, 45] as const
    : facility.id === 'APRON-01' ? [140, 70] as const
      : facility.id === 'TAXI-01' ? [18, 17.5] as const
      : facility.footprint
  return { ...facility, center, footprint }
})

export function fayid500Facility(id: string): FayidFacility {
  const facility = FAYID_500_FACILITIES.find((item) => item.id === id)
  if (!facility) throw new Error(`500 m Fayid facility ${id} is missing.`)
  return facility
}

export const FAYID_500_GUARDS: readonly FayidFacility[] = [
  fayid500Facility('GUARD-01'),
  { ...fayid500Facility('GUARD-01'), center: [-230, -230] },
  { ...fayid500Facility('GUARD-01'), center: [230, -230] },
  { ...fayid500Facility('GUARD-01'), center: [230, 230] },
]

export const FAYID_500_AIRCRAFT_POSITIONS: readonly FayidPoint[] = [
  [-105, -130],
  [-55, -130],
  [-5, -130],
]

export const FAYID_500_TAXIWAY: FayidRoute = {
  id: 'TAXI-01',
  name: 'Taxiway',
  category: 'taxiway',
  width: 18,
  points: [[-90, -177.5], [-90, -160]],
}

export const FAYID_500_ROADS: readonly FayidRoute[] = [
  {
    id: 'access',
    name: 'Main access',
    category: 'vehicle-road',
    width: 10,
    points: [[-100, 245], [-100, 220], [-100, 185], [-70, 155], [-35, 122], [0, 104]],
  },
  { id: 'guard', name: 'Gate pedestrian access', category: 'pedestrian-path', width: 2,
    points: [[-100, 220], [-80, 220], [-80, 212]] },
  { id: 'water', name: 'Water service', category: 'vehicle-road', width: 6,
    points: [[-70, 155], [-95, 140], [-120, 128], [-125, 126]] },
  { id: 'admin', name: 'Administration south', category: 'vehicle-road', width: 6,
    points: [[0, 104], [0, 99]] },
  { id: 'admin-north', name: 'Administration north', category: 'pedestrian-path', width: 2,
    points: [[20, 75], [10, 75], [0, 81]] },
  { id: 'admin-east', name: 'Administration east access', category: 'pedestrian-path', width: 2,
    points: [[20, 125], [20, 75]] },
  { id: 'clinic', name: 'Clinic access', category: 'vehicle-road', width: 6,
    points: [[0, 104], [20, 125], [30, 140], [38, 140]] },
  { id: 'personnel', name: 'Personnel access', category: 'vehicle-road', width: 6,
    points: [[20, 125], [65, 125], [107, 125], [125, 132]] },
  { id: 'mess', name: 'Mess access', category: 'pedestrian-path', width: 2,
    points: [[107, 125], [140, 145], [166, 160]] },
  { id: 'vehicle', name: 'Vehicle area access', category: 'vehicle-road', width: 6,
    points: [[0, 104], [35, 70], [60, 42], [65, 31]] },
  { id: 'service', name: 'Service road', category: 'vehicle-road', width: 6,
    points: [[35, 70], [80, 35], [120, 20], [150, 8]] },
  { id: 'store', name: 'Store access', category: 'vehicle-road', width: 6,
    points: [[150, 8], [155, 6]] },
  { id: 'workshop', name: 'Workshop access', category: 'vehicle-road', width: 6,
    points: [[120, 20], [130, -5], [128, -30], [125, -48]] },
  { id: 'control', name: 'Control building access', category: 'pedestrian-path', width: 2,
    points: [[35, 70], [70, 35], [90, 0], [100, -35], [110, -100]] },
  { id: 'comms', name: 'Communications access', category: 'vehicle-road', width: 6,
    points: [[130, -30], [138, -50], [138, -80], [140, -95]] },
  { id: 'fuel', name: 'Fuel service spur', category: 'vehicle-road', width: 6,
    points: [[150, 8], [175, -5], [185, -20]] },
  { id: 'hangar', name: 'Hangar personnel access', category: 'pedestrian-path', width: 2,
    points: [[-55, -90], [-15, -100], [20, -110], [55, -111]] },
]

export const FAYID_500_PERIMETER = {
  bounds: FAYID_500_BOUNDS,
  gateCenterX: -100,
  gateWidth: 25,
} as const

export const FAYID_500_WATCHTOWERS: readonly { center: FayidPoint; height: number }[] = [
  { center: [158, -120], height: 35 },
  { center: [170, -87], height: 20 },
]

export const FAYID_500_NAVIGATION_BOUNDS: FayidBounds = {
  minX: -249,
  maxX: 249,
  minZ: -249,
  maxZ: 249,
}

export const FAYID_500_WORLD_LAYOUT: FayidEnvironmentLayout = {
  facilities: FAYID_500_FACILITIES,
  guards: FAYID_500_GUARDS,
  aircraftPositions: FAYID_500_AIRCRAFT_POSITIONS,
  roads: FAYID_500_ROADS,
  taxiway: FAYID_500_TAXIWAY,
  perimeter: {
    bounds: FAYID_500_PERIMETER.bounds,
    gateCenterX: FAYID_500_PERIMETER.gateCenterX,
    gateWidth: FAYID_500_PERIMETER.gateWidth,
  },
  runwayMarkings: { startX: -210, endX: 210, count: 19, length: 8, width: 1.2 },
  watchtowers: FAYID_500_WATCHTOWERS,
}
