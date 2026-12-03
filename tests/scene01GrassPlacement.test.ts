import { describe, expect, it } from 'vitest'
import { SCENE01_POSITIONS, SCENE01_WAYPOINTS } from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config'
import {
  buildScene01GrassInstances,
  scene01GrassPathCenterClearance,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GrassPlacement'

function distanceToSegment(
  x: number,
  z: number,
  start: readonly [number, number],
  end: readonly [number, number],
) {
  const deltaX = end[0] - start[0]
  const deltaZ = end[1] - start[1]
  const lengthSquared = deltaX * deltaX + deltaZ * deltaZ
  const projection = Math.max(
    0,
    Math.min(1, ((x - start[0]) * deltaX + (z - start[1]) * deltaZ) / lengthSquared),
  )
  return Math.hypot(x - (start[0] + projection * deltaX), z - (start[1] + projection * deltaZ))
}

describe('SC01 ground-cover placement', () => {
  it('covers the playable area while leaving the route and structures clear', () => {
    const instances = buildScene01GrassInstances(() => 0)
    const route = SCENE01_WAYPOINTS.map(({ position }) => [position[0], position[2]] as const)
    const routeSegments = route.slice(0, -1).map((start, index) => [start, route[index + 1]] as const)
    const clearRectangles = [
      { center: SCENE01_POSITIONS.playerStart, halfWidth: 1.5, halfDepth: 2.4 },
      { center: SCENE01_POSITIONS.operationsBuilding, halfWidth: 11, halfDepth: 7 },
      { center: SCENE01_POSITIONS.equipmentStore, halfWidth: 5, halfDepth: 3.5 },
      { center: SCENE01_POSITIONS.shelter, halfWidth: 6.5, halfDepth: 4.5 },
      { center: SCENE01_POSITIONS.noticeBoard, halfWidth: 1.4, halfDepth: 0.8 },
    ]
    const clearCircles = [
      { center: SCENE01_POSITIONS.waterContainer, radius: 1 },
      { center: SCENE01_POSITIONS.mahmoud, radius: 0.75 },
      { center: SCENE01_POSITIONS.fawzy, radius: 0.75 },
    ]

    expect(instances.length).toBeGreaterThan(9000)
    expect(instances.every(({ position: [x, , z] }) =>
      x >= -60 && x < 60 && z >= -45 && z < 45,
    )).toBe(true)
    expect(instances.every(({ position: [x, , z] }) =>
      routeSegments.every(([start, end]) =>
        distanceToSegment(x, z, start, end) >= scene01GrassPathCenterClearance,
      ),
    )).toBe(true)
    expect(instances.every(({ position: [x, , z] }) =>
      clearRectangles.every(({ center, halfWidth, halfDepth }) =>
        Math.abs(x - center[0]) >= halfWidth || Math.abs(z - center[2]) >= halfDepth,
      ) && clearCircles.every(({ center, radius }) =>
        Math.hypot(x - center[0], z - center[2]) >= radius,
      ),
    )).toBe(true)
  })

  it('places each grass patch on the sampled terrain height', () => {
    const instances = buildScene01GrassInstances((x, z) => x * 0.1 + z * 0.2)
    const [x, y, z] = instances[0].position
    expect(y).toBeCloseTo(x * 0.1 + z * 0.2 + 0.002)
  })
})
