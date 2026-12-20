import { ALTERNATIVE_FACILITIES, ALTERNATIVE_GUARDS, ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY, alternativeFacility } from './FayidAlternativePlan'
import type { FayidPoint } from './FayidMasterplan'
import type { FayidGroundCoverInstance } from './FayidGroundCover'

type Equipment = {
  facility: string
  kind: 'crate' | 'drum' | 'water-tank' | 'sandbag'
  position: FayidPoint
  radius: number
}

export const ALTERNATIVE_EQUIPMENT: readonly Equipment[] = [
  { facility: 'HANGAR-01', kind: 'crate', position: [48, -154], radius: 1 },
  { facility: 'HANGAR-01', kind: 'drum', position: [50, -157], radius: 0.6 },
  { facility: 'CONTROL-01', kind: 'crate', position: [101, -98], radius: 1 },
  { facility: 'WORKSHOP-01', kind: 'drum', position: [215, -112], radius: 0.6 },
  { facility: 'WORKSHOP-01', kind: 'crate', position: [215, -115], radius: 1 },
  { facility: 'STORE-01', kind: 'crate', position: [331, -34], radius: 1 },
  { facility: 'STORE-01', kind: 'crate', position: [331, -32], radius: 1 },
  { facility: 'COMMS-01', kind: 'crate', position: [449, -299], radius: 1 },
  { facility: 'VEHICLE-01', kind: 'drum', position: [208, 67], radius: 0.6 },
  { facility: 'VEHICLE-01', kind: 'drum', position: [232, 67], radius: 0.6 },
  { facility: 'ADMIN-01', kind: 'crate', position: [-7, 250], radius: 1 },
  { facility: 'CLINIC-01', kind: 'crate', position: [99, 348], radius: 1 },
  { facility: 'BARRACK-01', kind: 'crate', position: [359, 280], radius: 1 },
  { facility: 'MESS-01', kind: 'crate', position: [523, 209], radius: 1 },
  { facility: 'WATER-01', kind: 'water-tank', position: [-350, 154], radius: 1.7 },
  { facility: 'WATER-01', kind: 'water-tank', position: [-345, 157], radius: 1.7 },
  { facility: 'GUARD-01', kind: 'crate', position: [-395, 420], radius: 1 },
  { facility: 'GATE-01', kind: 'sandbag', position: [-433, 437], radius: 1 },
  { facility: 'GATE-01', kind: 'sandbag', position: [-407, 437], radius: 1 },
]

export const ALTERNATIVE_FUEL_BUND: readonly { start: FayidPoint; end: FayidPoint }[] = [
  { start: [477, -136], end: [523, -136] },
  { start: [477, -136], end: [477, -107] },
  { start: [523, -136], end: [523, -107] },
]

export const ALTERNATIVE_NATURE: readonly {
  kind: 'palm' | 'island-tree' | 'rock'
  position: FayidPoint
  size: number
  clearance: number
  rotation: number
}[] = [
  { kind: 'palm', position: [-10, 255], size: 7, clearance: 3.5, rotation: 0.3 },
  { kind: 'palm', position: [-10, 220], size: 6.5, clearance: 3.5, rotation: 1.5 },
  { kind: 'palm', position: [108, 355], size: 6.5, clearance: 3.5, rotation: 2.3 },
  { kind: 'palm', position: [405, 258], size: 6.5, clearance: 3.5, rotation: 0.8 },
  { kind: 'palm', position: [540, 220], size: 7, clearance: 3.5, rotation: 2 },
  { kind: 'island-tree', position: [-22, 275], size: 5, clearance: 5, rotation: 0.6 },
  { kind: 'island-tree', position: [410, 330], size: 5, clearance: 5, rotation: 2.4 },
  ...([
    [40, 300], [50, 310], [35, 310], [-50, 295], [-52, 300],
    [140, 350], [160, 325], [260, 250], [277, 245], [300, 250],
    [450, 325], [462, 320], [540, 250], [544, 255],
    [-550, -350], [-570, -340], [-520, 320], [-500, 330],
  ] as FayidPoint[]).map((position, index) => ({
    kind: 'rock' as const, position, size: 2, clearance: 1.5, rotation: index * 0.73,
  })),
]

export type FayidEnvironmentDressing = {
  nature: typeof ALTERNATIVE_NATURE
  equipment: typeof ALTERNATIVE_EQUIPMENT
  fuelBund: typeof ALTERNATIVE_FUEL_BUND
  grassInstances: readonly FayidGroundCoverInstance[]
}

const LANDSCAPED_FACILITIES = [
  'HANGAR-01', 'CONTROL-01', 'WORKSHOP-01', 'STORE-01', 'COMMS-01',
  'VEHICLE-01', 'ADMIN-01', 'CLINIC-01', 'BARRACK-01', 'MESS-01',
  'WATER-01', 'GUARD-01',
] as const

function distanceToSegment(point: FayidPoint, start: FayidPoint, end: FayidPoint): number {
  const dx = end[0] - start[0]
  const dz = end[1] - start[1]
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / lengthSquared))
  return Math.hypot(point[0] - start[0] - t * dx, point[1] - start[1] - t * dz)
}

export function isAlternativeDressingClear(point: FayidPoint, radius: number, allowedFacilityId?: string): boolean {
  const [x, z] = point
  if (Math.abs(x) + radius >= 645 || Math.abs(z) + radius >= 445) return false
  const excludedFacilities = [...ALTERNATIVE_FACILITIES.filter(({ id }) => id !== 'TAXI-01' && id !== allowedFacilityId), ...ALTERNATIVE_GUARDS.slice(1)]
  if (excludedFacilities.some(({ center, footprint }) =>
    Math.abs(x - center[0]) <= footprint[0] / 2 + radius
    && Math.abs(z - center[1]) <= footprint[1] / 2 + radius)) return false
  for (const route of [...ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY]) {
    for (let index = 1; index < route.points.length; index++) {
      if (distanceToSegment(point, route.points[index - 1], route.points[index]) <= route.width / 2 + radius) return false
    }
  }
  return ![[454, -315], [464, -282], [-630, -430], [630, -430], [630, 430]]
    .some(([towerX, towerZ]) => Math.hypot(x - towerX, z - towerZ) < radius + 4)
}

export function buildAlternativeGrassInstances(): FayidGroundCoverInstance[] {
  const result: FayidGroundCoverInstance[] = []
  for (const [facilityIndex, id] of LANDSCAPED_FACILITIES.entries()) {
    const facility = alternativeFacility(id)
    const dx = facility.footprint[0] / 2 + 5
    const dz = facility.footprint[1] / 2 + 5
    const anchors: FayidPoint[] = [
      [-dx, -dz], [dx, -dz], [-dx, dz], [dx, dz],
      [-dx, 0], [dx, 0], [0, -dz], [0, dz],
    ]
    for (const [anchorIndex, [offsetX, offsetZ]] of anchors.entries()) {
      for (let index = 0; index < 3; index++) {
        const point: FayidPoint = [
          facility.center[0] + offsetX + (index - 1) * 1.2,
          facility.center[1] + offsetZ + (index % 2) * 1.1,
        ]
        if (!isAlternativeDressingClear(point, 1.2)) continue
        if (ALTERNATIVE_EQUIPMENT.some(({ position, radius }) =>
          Math.hypot(point[0] - position[0], point[1] - position[1]) < radius + 1.2)) continue
        if (ALTERNATIVE_NATURE.some(({ position, clearance }) =>
          Math.hypot(point[0] - position[0], point[1] - position[1]) < clearance + 1.2)) continue
        result.push({
          position: [point[0], 0.01, point[1]],
          rotation: (facilityIndex * 1.3 + anchorIndex * 0.9 + index * 2.1) % (2 * Math.PI),
        })
      }
    }
  }
  return result
}

export const ALTERNATIVE_ENVIRONMENT_DRESSING: FayidEnvironmentDressing = {
  nature: ALTERNATIVE_NATURE,
  equipment: ALTERNATIVE_EQUIPMENT,
  fuelBund: ALTERNATIVE_FUEL_BUND,
  grassInstances: buildAlternativeGrassInstances(),
}
