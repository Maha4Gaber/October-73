export type FayidPoint = readonly [x: number, z: number]
export type FayidBounds = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

export type FayidFacility = {
  id: string
  name: string
  category: 'airfield' | 'building' | 'service' | 'security'
  center: FayidPoint
  footprint: readonly [width: number, depth: number]
  height: number
  rotation: number
  color: string
  collidable: boolean
}

export type FayidRoute = {
  id: string
  name: string
  category: 'taxiway' | 'vehicle-road' | 'pedestrian-path'
  width: number
  points: readonly FayidPoint[]
}

export const FAYID_COORDINATE_SYSTEM = {
  units: 'metres',
  origin: 'center of the local planning envelope',
  positiveX: 'east',
  positiveZ: 'south',
  verticalAxis: 'Y',
} as const

export const FAYID_PLANNING_BOUNDS: FayidBounds = {
  minX: -600,
  maxX: 600,
  minZ: -450,
  maxZ: 450,
}

// The west edge extends 50 m beyond the planning box to enclose the runway end.
export const FAYID_PERIMETER_BOUNDS: FayidBounds = {
  minX: -650,
  maxX: 600,
  minZ: -450,
  maxZ: 450,
}

export const FAYID_WALK_BOUNDS: FayidBounds = {
  minX: FAYID_PERIMETER_BOUNDS.minX + 1,
  maxX: FAYID_PERIMETER_BOUNDS.maxX - 1,
  minZ: FAYID_PERIMETER_BOUNDS.minZ + 1,
  maxZ: FAYID_PERIMETER_BOUNDS.maxZ - 1,
}

export const FAYID_GATE_OPENING = {
  centerX: -400,
  width: 25,
} as const

export const FAYID_FACILITIES: readonly FayidFacility[] = [
  {
    id: 'RUNWAY-01',
    name: 'Runway representation',
    category: 'airfield',
    center: [-250, -100],
    footprint: [750, 55],
    height: 0.08,
    rotation: 0,
    color: '#59616a',
    collidable: false,
  },
  {
    id: 'TAXI-01',
    name: 'Taxiway',
    category: 'airfield',
    center: [45, -51],
    footprint: [220, 18],
    height: 0.1,
    rotation: 0,
    color: '#747a7c',
    collidable: false,
  },
  {
    id: 'APRON-01',
    name: 'Aircraft apron',
    category: 'airfield',
    center: [225, -90],
    footprint: [170, 115],
    height: 0.12,
    rotation: 0,
    color: '#99978e',
    collidable: false,
  },
  {
    id: 'HANGAR-01',
    name: 'Main aircraft hangar',
    category: 'building',
    center: [360, -80],
    footprint: [55, 28],
    height: 11,
    rotation: 0,
    color: '#8f8878',
    collidable: true,
  },
  {
    id: 'WORKSHOP-01',
    name: 'Aircraft maintenance workshop',
    category: 'building',
    center: [420, -35],
    footprint: [22, 12],
    height: 4,
    rotation: 0,
    color: '#a1967f',
    collidable: true,
  },
  {
    id: 'CONTROL-01',
    name: 'Airfield control building',
    category: 'building',
    center: [250, -5],
    footprint: [12, 9],
    height: 5,
    rotation: 0,
    color: '#a49a84',
    collidable: true,
  },
  {
    id: 'ADMIN-01',
    name: 'Administration and command',
    category: 'building',
    center: [30, 90],
    footprint: [24, 14],
    height: 3.8,
    rotation: 0,
    color: '#c0ae8e',
    collidable: true,
  },
  {
    id: 'COMMS-01',
    name: 'Communications',
    category: 'building',
    center: [80, 125],
    footprint: [9, 7],
    height: 3.4,
    rotation: 0,
    color: '#b7a88e',
    collidable: true,
  },
  {
    id: 'VEHICLE-01',
    name: 'Vehicle parking and staging',
    category: 'service',
    center: [-5, 135],
    footprint: [30, 22],
    height: 0.12,
    rotation: 0,
    color: '#8b8576',
    collidable: false,
  },
  {
    id: 'STORE-01',
    name: 'Supply warehouse',
    category: 'building',
    center: [200, 110],
    footprint: [16, 10],
    height: 4.5,
    rotation: 0,
    color: '#a89778',
    collidable: true,
  },
  {
    id: 'FUEL-01',
    name: 'Fuel storage and service area',
    category: 'service',
    center: [300, 160],
    footprint: [45, 35],
    height: 1.2,
    rotation: 0,
    color: '#8c8170',
    collidable: true,
  },
  {
    id: 'CLINIC-01',
    name: 'Medical clinic',
    category: 'building',
    center: [-100, 180],
    footprint: [12, 8],
    height: 3.5,
    rotation: 0,
    color: '#c2b9a2',
    collidable: true,
  },
  {
    id: 'BARRACK-01',
    name: 'Personnel accommodation',
    category: 'building',
    center: [-280, 200],
    footprint: [35, 18],
    height: 3.5,
    rotation: 0,
    color: '#a79b83',
    collidable: true,
  },
  {
    id: 'MESS-01',
    name: 'Mess hall',
    category: 'building',
    center: [-220, 270],
    footprint: [18, 12],
    height: 3.5,
    rotation: 0,
    color: '#b0a084',
    collidable: true,
  },
  {
    id: 'WATER-01',
    name: 'Water storage service zone',
    category: 'service',
    center: [-330, 150],
    footprint: [10, 10],
    height: 7,
    rotation: 0,
    color: '#9a9682',
    collidable: true,
  },
  {
    id: 'GATE-01',
    name: 'Main entrance',
    category: 'security',
    center: [-400, 400],
    footprint: [25, 12],
    height: 3,
    rotation: 0,
    color: '#a99d84',
    collidable: false,
  },
  {
    id: 'GUARD-01',
    name: 'Guard post',
    category: 'security',
    center: [-385, 375],
    footprint: [5, 4],
    height: 2.8,
    rotation: 0,
    color: '#b7a88e',
    collidable: true,
  },
]

export const FAYID_PRINCIPAL_FACILITY_IDS = [
  'HANGAR-01',
  'ADMIN-01',
  'COMMS-01',
  'WORKSHOP-01',
  'STORE-01',
  'BARRACK-01',
  'MESS-01',
  'CLINIC-01',
  'CONTROL-01',
  'FUEL-01',
] as const

export const FAYID_TAXIWAY_POINTS: readonly FayidPoint[] = [
  [-50, -72.5],
  [-35, -43],
  [10, -30],
  [70, -30],
  [110, -45],
  [140, -70],
]

export const FAYID_TAXIWAY_ROUTE: FayidRoute = {
  id: 'TAXI-01',
  name: 'Taxiway',
  category: 'taxiway',
  width: 18,
  points: FAYID_TAXIWAY_POINTS,
}

export const FAYID_ADMIN_PLAZA_SURFACE_SECTIONS = [
  { id: 'NORTH-WEST', center: [27.3, 113.25], size: [94.6, 21.5] },
  { id: 'NORTH-EAST', center: [77.3, 111.45], size: [5.4, 17.9] },
  { id: 'MIDDLE-EAST', center: [42.3, 126.8], size: [64.6, 5.6] },
  { id: 'SOUTH-EAST', center: [45, 137.8], size: [70, 16.4] },
  { id: 'SOUTH', center: [30, 151.75], size: [100, 11.5] },
] as const

export const FAYID_ROUTES: readonly FayidRoute[] = [
  {
    id: 'ROAD-ACCESS-01',
    name: 'Main access road',
    category: 'vehicle-road',
    width: 6,
    points: [
      [-400, 450], [-400, 360], [-360, 320], [-300, 275], [-250, 235],
      [-190, 200], [-150, 180], [-100, 165], [-50, 150], [-20, 140],
    ],
  },
  {
    id: 'ROAD-ADMIN-01',
    name: 'Administration access',
    category: 'pedestrian-path',
    width: 2,
    points: [[7 / 3, 124], [5, 120], [15, 108], [30, 105]],
  },
  {
    id: 'ROAD-LOGISTICS-01',
    name: 'Logistics service road',
    category: 'vehicle-road',
    width: 5,
    points: [[10, 140], [80, 140], [130, 145], [170, 140], [190, 130], [200, 121]],
  },
  {
    id: 'ROAD-FUEL-01',
    name: 'Fuel service spur',
    category: 'vehicle-road',
    width: 5,
    points: [[200, 121], [230, 130], [255, 145], [274, 160]],
  },
  {
    id: 'ROAD-AVIATION-01',
    name: 'Hangar service road',
    category: 'vehicle-road',
    width: 5,
    points: [
      [-5, 124], [50, 110], [60, 90], [120, 55], [180, 25], [230, 12],
      [270, 12], [320, 0], [350, -30], [360, -55],
    ],
  },
  {
    id: 'ROAD-WORKSHOP-01',
    name: 'Workshop service spur',
    category: 'vehicle-road',
    width: 4,
    points: [[360, -55], [390, -30], [420, -23]],
  },
  {
    id: 'ROAD-CLINIC-01',
    name: 'Clinic access spur',
    category: 'vehicle-road',
    width: 5,
    points: [[-100, 165], [-112, 165], [-112, 180]],
  },
  {
    id: 'ROAD-PERSONNEL-01',
    name: 'Accommodation access',
    category: 'pedestrian-path',
    width: 2,
    points: [[-250, 235], [-270, 230], [-280, 220], [-280, 213]],
  },
  {
    id: 'ROAD-MESS-01',
    name: 'Mess access path',
    category: 'pedestrian-path',
    width: 2,
    points: [[-250, 235], [-245, 250], [-234, 270]],
  },
  {
    id: 'ROAD-WATER-01',
    name: 'Water-service access',
    category: 'vehicle-road',
    width: 4,
    points: [[-360, 320], [-360, 270], [-355, 220], [-345, 185], [-337, 150]],
  },
]

export const FAYID_ZONES = [
  {
    id: 'ZONE-AVIATION-01',
    name: 'Aviation',
    bounds: { minX: -625, maxX: 400, minZ: -170, maxZ: -20 },
    color: '#8195a3',
  },
  {
    id: 'ZONE-ADMIN-01',
    name: 'Command and administration',
    bounds: { minX: -45, maxX: 115, minZ: 70, maxZ: 165 },
    color: '#b8a47f',
  },
  {
    id: 'ZONE-SERVICE-01',
    name: 'Logistics and service',
    bounds: { minX: 175, maxX: 350, minZ: 95, maxZ: 200 },
    color: '#9a8d78',
  },
  {
    id: 'ZONE-PERSONNEL-01',
    name: 'Personnel',
    bounds: { minX: -370, maxX: -190, minZ: 140, maxZ: 310 },
    color: '#a39b82',
  },
] as const

export function getFayidFacility(id: string): FayidFacility | undefined {
  return FAYID_FACILITIES.find((facility) => facility.id === id)
}

export function pointInsideFayidFootprint(point: FayidPoint, facility: FayidFacility): boolean {
  const [dx, dz] = [point[0] - facility.center[0], point[1] - facility.center[1]]
  const cosine = Math.cos(facility.rotation)
  const sine = Math.sin(facility.rotation)
  const localX = dx * cosine + dz * sine
  const localZ = -dx * sine + dz * cosine
  return Math.abs(localX) <= facility.footprint[0] / 2 &&
    Math.abs(localZ) <= facility.footprint[1] / 2
}
