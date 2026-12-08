import { describe, expect, it } from 'vitest'
import {
  buildFayidConcreteJointGeometry,
  buildFayidConcreteWearGeometry,
  buildFayidPlanarSurfaceGeometry,
  buildFayidRouteSurfaceGeometry,
  FAYID_SURFACE_KINDS,
  FAYID_SURFACE_STYLES,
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
    expect(() => sampleFayidSurfaceColor('runway', Number.NaN, 0)).toThrow()
  })
})
