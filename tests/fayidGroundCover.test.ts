import { describe, expect, it } from 'vitest'
import {
  FAYID_FACILITIES,
  FAYID_GATE_OPENING,
  FAYID_PERIMETER_BOUNDS,
  FAYID_ROUTES,
  FAYID_TAXIWAY_POINTS,
} from '../src/world/fayid/FayidMasterplan'
import { buildFayidGroundCoverInstances } from '../src/world/fayid/FayidGroundCover'

function distanceToSegment(
  x: number,
  z: number,
  start: readonly [number, number],
  end: readonly [number, number],
): number {
  const dx = end[0] - start[0]
  const dz = end[1] - start[1]
  const lengthSquared = dx * dx + dz * dz
  const progress = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((x - start[0]) * dx + (z - start[1]) * dz) / lengthSquared))
  return Math.hypot(x - (start[0] + progress * dx), z - (start[1] + progress * dz))
}

describe('Fayid perimeter ground cover', () => {
  it('creates deterministic sparse samples inside the approved perimeter margin', () => {
    const groundHeightAt = (x: number, z: number) => x * 0.001 + z * 0.002
    const instances = buildFayidGroundCoverInstances(groundHeightAt)

    expect(instances.length).toBeGreaterThan(0)
    expect(instances.length).toBeLessThan(300)
    expect(buildFayidGroundCoverInstances(groundHeightAt)).toEqual(instances)

    for (const { position } of instances) {
      const [x, y, z] = position
      const nearestEdge = Math.min(
        x - FAYID_PERIMETER_BOUNDS.minX,
        FAYID_PERIMETER_BOUNDS.maxX - x,
        z - FAYID_PERIMETER_BOUNDS.minZ,
        FAYID_PERIMETER_BOUNDS.maxZ - z,
      )
      expect(nearestEdge).toBeGreaterThanOrEqual(7)
      expect(nearestEdge).toBeLessThanOrEqual(10)
      expect(y).toBeCloseTo(groundHeightAt(x, z) + 0.002)
    }
  })

  it('keeps samples clear of the gate approach, facilities, and route surfaces', () => {
    const instances = buildFayidGroundCoverInstances()

    for (const { position: [x, , z] } of instances) {
      expect(
        Math.abs(x - FAYID_GATE_OPENING.centerX) > FAYID_GATE_OPENING.width / 2 + 10
          || z < FAYID_PERIMETER_BOUNDS.maxZ - 45,
      ).toBe(true)

      for (const facility of FAYID_FACILITIES) {
        const dx = x - facility.center[0]
        const dz = z - facility.center[1]
        const cosine = Math.cos(facility.rotation)
        const sine = Math.sin(facility.rotation)
        const localX = cosine * dx - sine * dz
        const localZ = sine * dx + cosine * dz
        const outsideFootprint = Math.abs(localX) > facility.footprint[0] / 2 + 4
          || Math.abs(localZ) > facility.footprint[1] / 2 + 4
        expect(outsideFootprint).toBe(true)
      }

      for (const route of FAYID_ROUTES) {
        const minimumClearance = route.width / 2 + 1.5 + 0.75
        for (let index = 1; index < route.points.length; index++) {
          expect(
            distanceToSegment(x, z, route.points[index - 1], route.points[index]),
          ).toBeGreaterThan(minimumClearance)
        }
      }

      for (let index = 1; index < FAYID_TAXIWAY_POINTS.length; index++) {
        expect(
          distanceToSegment(x, z, FAYID_TAXIWAY_POINTS[index - 1], FAYID_TAXIWAY_POINTS[index]),
        ).toBeGreaterThan(18 / 2 + 1.5 + 0.75)
      }
    }
  })

  it('rejects invalid terrain height samples', () => {
    expect(() => buildFayidGroundCoverInstances(() => Number.NaN)).toThrow(
      'Invalid Fayid ground-cover height sample',
    )
  })
})
