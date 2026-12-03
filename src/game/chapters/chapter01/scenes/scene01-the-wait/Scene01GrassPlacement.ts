import { SCENE01_POSITIONS, SCENE01_WAYPOINTS } from './Scene01Config'
import type { Scene01Point } from './Scene01Config'

export type Scene01GrassInstance = {
  position: [number, number, number]
  rotation: number
}

const area = { minX: -60, maxX: 60, minZ: -45, maxZ: 45 }
const tileWidth = 1.03
const tileDepth = 1.02
const pathHalfWidth = 1.2
const pathCenterClearance = pathHalfWidth + Math.hypot(tileWidth / 2, tileDepth / 2)

const clearRectangles: { center: Scene01Point; halfWidth: number; halfDepth: number }[] = [
  { center: SCENE01_POSITIONS.playerStart, halfWidth: 1.5, halfDepth: 2.4 },
  { center: SCENE01_POSITIONS.operationsBuilding, halfWidth: 11, halfDepth: 7 },
  { center: SCENE01_POSITIONS.equipmentStore, halfWidth: 5, halfDepth: 3.5 },
  { center: SCENE01_POSITIONS.shelter, halfWidth: 6.5, halfDepth: 4.5 },
  { center: SCENE01_POSITIONS.noticeBoard, halfWidth: 1.4, halfDepth: 0.8 },
]

const clearCircles: { center: Scene01Point; radius: number }[] = [
  { center: SCENE01_POSITIONS.waterContainer, radius: 1 },
  { center: SCENE01_POSITIONS.mahmoud, radius: 0.75 },
  { center: SCENE01_POSITIONS.fawzy, radius: 0.75 },
]

const route = SCENE01_WAYPOINTS.map(({ position }) => [position[0], position[2]] as const)

function hashCell(x: number, z: number): number {
  let value = Math.imul(x | 0, 374761393) ^ Math.imul(z | 0, 668265263) ^ 1973
  value = Math.imul(value ^ (value >>> 15), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

function distanceToSegment(x: number, z: number, start: readonly [number, number], end: readonly [number, number]) {
  const deltaX = end[0] - start[0]
  const deltaZ = end[1] - start[1]
  const lengthSquared = deltaX * deltaX + deltaZ * deltaZ
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((x - start[0]) * deltaX + (z - start[1]) * deltaZ) / lengthSquared))
  return Math.hypot(x - (start[0] + projection * deltaX), z - (start[1] + projection * deltaZ))
}

function isClearOfWalkways(x: number, z: number): boolean {
  for (let index = 0; index < route.length - 1; index++) {
    if (distanceToSegment(x, z, route[index], route[index + 1]) < pathCenterClearance) return false
  }
  return true
}

function isClearOfStructures(x: number, z: number): boolean {
  const insideRectangle = clearRectangles.some(({ center, halfWidth, halfDepth }) =>
    Math.abs(x - center[0]) < halfWidth && Math.abs(z - center[2]) < halfDepth,
  )
  if (insideRectangle) return false

  return !clearCircles.some(({ center, radius }) =>
    Math.hypot(x - center[0], z - center[2]) < radius,
  )
}

export function buildScene01GrassInstances(
  groundHeightAt: (x: number, z: number) => number,
): Scene01GrassInstance[] {
  const instances: Scene01GrassInstance[] = []
  for (let row = 0; row < area.maxZ - area.minZ; row++) {
    const z = area.minZ + row + 0.5
    for (let column = 0; column < area.maxX - area.minX; column++) {
      const x = area.minX + column + 0.5
      if (!isClearOfWalkways(x, z) || !isClearOfStructures(x, z)) continue
      const height = groundHeightAt(x, z)
      if (!Number.isFinite(height)) throw new Error(`Invalid ground height for grass at (${x}, ${z}).`)
      instances.push({
        position: [x, height + 0.002, z],
        rotation: Math.floor(hashCell(column, row) * 4) * Math.PI / 2,
      })
    }
  }
  return instances
}

export { pathCenterClearance as scene01GrassPathCenterClearance }
