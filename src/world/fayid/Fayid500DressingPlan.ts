import { FAYID_500_FACILITIES, FAYID_500_GUARDS, FAYID_500_ROADS, FAYID_500_TAXIWAY } from './Fayid500Plan'
import type { FayidEnvironmentDressing } from './FayidAlternativeDressingPlan'
import type { FayidGroundCoverInstance } from './FayidGroundCover'
import type { FayidPoint } from './FayidMasterplan'

const nature: FayidEnvironmentDressing['nature'] = [
  { kind: 'palm', position: [-210, -120], size: 7, clearance: 3.5, rotation: 0.3 },
  { kind: 'palm', position: [-210, 80], size: 6.5, clearance: 3.5, rotation: 1.5 },
  { kind: 'palm', position: [215, 75], size: 6.5, clearance: 3.5, rotation: 2.3 },
  { kind: 'palm', position: [215, 200], size: 6.5, clearance: 3.5, rotation: 0.8 },
  { kind: 'island-tree', position: [-175, -165], size: 5, clearance: 5, rotation: 0.6 },
  { kind: 'island-tree', position: [205, -155], size: 5, clearance: 5, rotation: 2.4 },
  ...([
    [-235, -150], [-235, -100], [-235, -50], [-235, 0], [-235, 50],
    [-235, 100], [-235, 150], [-235, 185], [-235, 215],
    [235, -150], [235, -100], [235, -50], [235, 0], [235, 50],
    [235, 100], [235, 150], [235, 185], [235, 215],
  ] as FayidPoint[]).map((position, index) => ({
    kind: 'rock' as const, position, size: 2, clearance: 1.5, rotation: index * 0.73,
  })),
]

const equipment: FayidEnvironmentDressing['equipment'] = [
  { facility: 'HANGAR-01', kind: 'crate', position: [48, -151], radius: 1 },
  { facility: 'HANGAR-01', kind: 'drum', position: [59, -151], radius: 0.6 },
  { facility: 'CONTROL-01', kind: 'crate', position: [96, -108], radius: 1 },
  { facility: 'WORKSHOP-01', kind: 'drum', position: [144, -55], radius: 0.6 },
  { facility: 'WORKSHOP-01', kind: 'crate', position: [144, -62], radius: 1 },
  { facility: 'STORE-01', kind: 'crate', position: [170, 8], radius: 1 },
  { facility: 'COMMS-01', kind: 'crate', position: [152, -95], radius: 1 },
  { facility: 'VEHICLE-01', kind: 'drum', position: [53, 15], radius: 0.6 },
  { facility: 'VEHICLE-01', kind: 'drum', position: [77, 15], radius: 0.6 },
  { facility: 'ADMIN-01', kind: 'crate', position: [20, 105], radius: 1 },
  { facility: 'CLINIC-01', kind: 'crate', position: [32, 147], radius: 1 },
  { facility: 'BARRACK-01', kind: 'crate', position: [110, 136], radius: 1 },
  { facility: 'MESS-01', kind: 'crate', position: [190, 160], radius: 1 },
  { facility: 'WATER-01', kind: 'water-tank', position: [-140, 120], radius: 1.7 },
  { facility: 'WATER-01', kind: 'water-tank', position: [-140, 126], radius: 1.7 },
  { facility: 'GUARD-01', kind: 'crate', position: [-80, 215], radius: 1 },
  { facility: 'GATE-01', kind: 'sandbag', position: [-115, 237], radius: 1 },
  { facility: 'GATE-01', kind: 'sandbag', position: [-85, 237], radius: 1 },
]

const fuelBund: FayidEnvironmentDressing['fuelBund'] = [
  { start: [163, -57.5], end: [207, -57.5] },
  { start: [163, -57.5], end: [163, -22.5] },
  { start: [207, -57.5], end: [207, -22.5] },
]

function distanceToSegment(point: FayidPoint, start: FayidPoint, end: FayidPoint): number {
  const dx = end[0] - start[0]
  const dz = end[1] - start[1]
  const lengthSquared = dx * dx + dz * dz
  const t = lengthSquared === 0 ? 0 : Math.max(0, Math.min(1,
    ((point[0] - start[0]) * dx + (point[1] - start[1]) * dz) / lengthSquared))
  return Math.hypot(point[0] - start[0] - t * dx, point[1] - start[1] - t * dz)
}

export function isFayid500DressingClear(point: FayidPoint, radius: number, allowedFacilityId?: string): boolean {
  const [x, z] = point
  if (![x, z, radius].every(Number.isFinite) || radius < 0) return false
  if (Math.abs(x) + radius >= 249 || Math.abs(z) + radius >= 249) return false
  if ([...FAYID_500_FACILITIES, ...FAYID_500_GUARDS.slice(1)].some(({ id, center, footprint }) =>
    id !== allowedFacilityId &&
    Math.abs(x - center[0]) <= footprint[0] / 2 + radius &&
    Math.abs(z - center[1]) <= footprint[1] / 2 + radius)) return false
  for (const route of [...FAYID_500_ROADS, FAYID_500_TAXIWAY]) {
    for (let index = 1; index < route.points.length; index += 1) {
      if (distanceToSegment(point, route.points[index - 1], route.points[index]) <= route.width / 2 + radius) return false
    }
  }
  return !fuelBund.some(({ start, end }) => distanceToSegment(point, start, end) <= radius + 0.6)
}

export function buildFayid500GrassInstances(): FayidGroundCoverInstance[] {
  const instances: FayidGroundCoverInstance[] = []
  for (let x = -240; x <= 240; x += 10) {
    for (let z = -240; z <= 240; z += 10) {
      const sample = Math.abs(Math.sin(x * 12.9898 + z * 78.233) * 43758.5453) % 1
      const point: FayidPoint = [x + (sample - 0.5) * 4, z + (sample - 0.5) * 4]
      if (sample < 0.48 || !isFayid500DressingClear(point, 1.2)) continue
      instances.push({
        position: [point[0], 0.01, point[1]],
        rotation: (sample * 2 * Math.PI) % (2 * Math.PI),
      })
    }
  }
  return instances
}

export const FAYID_500_DRESSING: FayidEnvironmentDressing = {
  nature,
  equipment,
  fuelBund,
  grassInstances: buildFayid500GrassInstances(),
}
