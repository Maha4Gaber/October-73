import { describe, expect, it } from 'vitest'
import {
  buildFayidConcreteJointGeometry,
  buildFayidConcreteWearGeometry,
  buildFayidPlanarSurfaceGeometry,
  buildFayidRouteSurfaceGeometry,
  FAYID_SURFACE_KINDS,
  FAYID_SURFACE_STYLES,
  getFayidDirtTextureRepeat,
  sampleFayidSurfaceColor,
} from '../src/world/fayid/FayidSurfaceMaterials'

describe('Fayid surface materials', () => {
  it('provides deterministic variation and distinct, rough surface styles', () => {
    const first = sampleFayidSurfaceColor('loose-sand', 12, 38)
    expect(sampleFayidSurfaceColor('loose-sand', 12, 38)).toEqual(first)
    expect(sampleFayidSurfaceColor('loose-sand', 12, 38)).not.toEqual(
      sampleFayidSurfaceColor('loose-sand', 43, 71),
    )

    for (const kind of FAYID_SURFACE_KINDS) {
      expect(FAYID_SURFACE_STYLES[kind].roughness).toBeGreaterThanOrEqual(0.9)
      expect(FAYID_SURFACE_STYLES[kind].roughness).toBeLessThanOrEqual(1)
    }

    const palette = FAYID_SURFACE_KINDS.map((kind) =>
      sampleFayidSurfaceColor(kind, 17, -23).join(','),
    )
    expect(new Set(palette).size).toBe(FAYID_SURFACE_KINDS.length)
  })

  it('creates valid colorized planar and route geometry', () => {
    const plane = buildFayidPlanarSurfaceGeometry(24, 16, [10, -5], 'apron', 4)
    const route = buildFayidRouteSurfaceGeometry(
      [[0, 0], [0, 12], [8, 20]],
      6,
      0.12,
      'vehicle-road',
    )

    expect(plane.getAttribute('position').count).toBeGreaterThan(0)
    expect(plane.getAttribute('color').count).toBe(plane.getAttribute('position').count)
    expect(route.getAttribute('position').count).toBeGreaterThan(0)
    expect(route.getAttribute('color').count).toBe(route.getAttribute('position').count)
    expect(route.index?.count).toBeGreaterThan(0)
    expect(Array.from(route.getAttribute('color').array).every(Number.isFinite)).toBe(true)

    plane.dispose()
    route.dispose()
  })

  it('tiles the approved loose-sand texture at its 25 m source scale', () => {
    expect(getFayidDirtTextureRepeat(1250, 920)).toEqual([50, 36.8])
    expect(() => getFayidDirtTextureRepeat(0, 20)).toThrow()
  })

  it('uses neutral, varied vertex color for loose-sand texture breakup', () => {
    const color = sampleFayidSurfaceColor('loose-sand', 12, 38)
    expect(color[0]).toBe(color[1])
    expect(color[1]).toBe(color[2])
    expect(color[0]).toBeGreaterThan(0.5)
    expect(color[0]).toBeLessThan(1.5)
    expect(sampleFayidSurfaceColor('loose-sand', 12, 38)).not.toEqual(
      sampleFayidSurfaceColor('loose-sand', 43, 71),
    )
  })

  it('drapes planar surfaces and blends route junction heights over supplied terrain', () => {
    const heightAt = (x: number, z: number) => x * 0.01 + z * 0.02
    const plane = buildFayidPlanarSurfaceGeometry(10, 8, [3, -2], 'apron', 2, heightAt)
    const planePositions = plane.getAttribute('position')
    for (let index = 0; index < planePositions.count; index++) {
      const x = 3 + planePositions.getX(index)
      const z = -2 + planePositions.getZ(index)
      expect(planePositions.getY(index)).toBeCloseTo(heightAt(x, z))
    }

    const route = buildFayidRouteSurfaceGeometry(
      [[0, 0], [0, 10]],
      4,
      0,
      'taxiway',
      heightAt,
      (progress) => 0.01 + progress * 0.004,
    )
    const routePositions = route.getAttribute('position')
    const acrossSegments = Math.max(12, Math.min(40, Math.ceil(4 / 0.25)))
    for (let index = 0; index <= acrossSegments; index++) {
      const x = routePositions.getX(index)
      const z = routePositions.getZ(index)
      expect(routePositions.getY(index)).toBeCloseTo(heightAt(x, z) + 0.01)
    }
    const finalRow = routePositions.count - acrossSegments - 1
    for (let index = finalRow; index < routePositions.count; index++) {
      const x = routePositions.getX(index)
      const z = routePositions.getZ(index)
      expect(routePositions.getY(index)).toBeCloseTo(heightAt(x, z) + 0.014)
    }

    plane.dispose()
    route.dispose()
  })

  it('builds concrete joint and restrained wear geometry deterministically', () => {
    const joints = buildFayidConcreteJointGeometry(30, 20, 91)
    const repeatedJoints = buildFayidConcreteJointGeometry(30, 20, 91)
    const wear = buildFayidConcreteWearGeometry(30, 20, 91)

    expect(joints.getAttribute('position').count).toBeGreaterThan(0)
    expect(Array.from(joints.getAttribute('position').array)).toEqual(
      Array.from(repeatedJoints.getAttribute('position').array),
    )
    expect(wear.getAttribute('position').count).toBeGreaterThan(0)
    expect(wear.index?.count).toBeGreaterThan(0)

    joints.dispose()
    repeatedJoints.dispose()
    wear.dispose()
  })

  it('rejects invalid surface geometry and sample inputs', () => {
    expect(() => buildFayidPlanarSurfaceGeometry(0, 10, [0, 0], 'gravel')).toThrow()
    expect(() => buildFayidRouteSurfaceGeometry([[0, 0]], 4, 0.1, 'taxiway')).toThrow()
    expect(() => buildFayidPlanarSurfaceGeometry(2, 2, [0, 0], 'gravel', 1, () => Number.NaN)).toThrow()
    expect(() => sampleFayidSurfaceColor('runway', Number.NaN, 0)).toThrow()
  })
})
