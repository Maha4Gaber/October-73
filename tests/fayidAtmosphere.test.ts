import { describe, expect, it } from 'vitest'
import {
  FAYID_FACILITIES,
  FAYID_ROUTES,
  FAYID_TAXIWAY_POINTS,
} from '../src/world/fayid/FayidMasterplan'
import { buildFayidDustMotes } from '../src/world/fayid/FayidAtmosphere'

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

describe('Fayid atmosphere', () => {
  it('creates the same 48 lightweight dust motes on every build', () => {
    const motes = buildFayidDustMotes()

    expect(motes).toHaveLength(48)
    expect(buildFayidDustMotes()).toEqual(motes)
    expect(motes.every(({ x, y, z, size, phase }) =>
      [x, y, z, size, phase].every(Number.isFinite),
    )).toBe(true)
  })

  it('keeps dust clusters away from facilities, route corridors, and taxiway', () => {
    for (const { x, z } of buildFayidDustMotes()) {
      for (const facility of FAYID_FACILITIES) {
        const dx = x - facility.center[0]
        const dz = z - facility.center[1]
        const cosine = Math.cos(facility.rotation)
        const sine = Math.sin(facility.rotation)
        const localX = cosine * dx - sine * dz
        const localZ = sine * dx + cosine * dz
        expect(
          Math.abs(localX) > facility.footprint[0] / 2 + 8
            || Math.abs(localZ) > facility.footprint[1] / 2 + 8,
          `${facility.id} is too close to a dust mote at (${x}, ${z})`,
        ).toBe(true)
      }

      for (const route of FAYID_ROUTES) {
        for (let index = 1; index < route.points.length; index += 1) {
          expect(
            distanceToSegment(x, z, route.points[index - 1], route.points[index]),
            `${route.id} is too close to a dust mote at (${x}, ${z})`,
          ).toBeGreaterThan(route.width / 2 + 6)
        }
      }

      for (let index = 1; index < FAYID_TAXIWAY_POINTS.length; index += 1) {
        expect(
          distanceToSegment(x, z, FAYID_TAXIWAY_POINTS[index - 1], FAYID_TAXIWAY_POINTS[index]),
          `TAXI-01 is too close to a dust mote at (${x}, ${z})`,
        ).toBeGreaterThan(18 / 2 + 6)
      }
    }
  })
})
