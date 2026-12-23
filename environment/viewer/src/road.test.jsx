import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createDiagnosticRoadGeometry } from './road.jsx'
import { createDiagnosticWorld } from './world.jsx'
import { createHeightfield } from './heightfield.jsx'
import { createLandformHeight } from './landforms.jsx'

describe('diagnostic road geometry', () => {
  const sampleHeight = (x, z) => 0.1 * x + 0.2 * z
  const options = {
    points: [{ x: -5, z: 0 }, { x: 0, z: 1 }, { x: 5, z: 0 }],
    width: 4, shoulder: 1, sampleHeight,
    terrain: { size: 20, segments: 10, centerX: 0, centerZ: 0 },
  }

  it('builds a triangulated strip whose vertices follow the ground', () => {
    const { geometry } = createDiagnosticRoadGeometry(options)
    try {
      const positions = geometry.getAttribute('position')
      expect(positions.count).toBeGreaterThan(0)
      expect(positions.count % 3).toBe(0)
      for (let i = 0; i < positions.count; i += 1) {
        expect(positions.getY(i) - sampleHeight(positions.getX(i), positions.getZ(i))).toBeCloseTo(0.04, 5)
      }
      const material = new THREE.MeshBasicMaterial()
      try {
        const mesh = new THREE.Mesh(geometry, material)
        const ray = new THREE.Raycaster(new THREE.Vector3(0, 10, 1), new THREE.Vector3(0, -1, 0))
        expect(ray.intersectObject(mesh).length).toBeGreaterThan(0)
      } finally {
        material.dispose()
      }
    } finally {
      geometry.dispose()
    }
  })

  it('rejects missing ground and invalid or repeated points', () => {
    expect(() => createDiagnosticRoadGeometry({ ...options, sampleHeight: () => null })).toThrow('road ground')
    expect(() => createDiagnosticRoadGeometry({ ...options, points: [{ x: 0, z: 0 }, { x: 0, z: 0 }] })).toThrow()
    expect(() => createDiagnosticRoadGeometry({ ...options, width: 0 })).toThrow()
  })

  it('creates a switchable road in the diagnostic scene and releases it', () => {
    const world = createDiagnosticWorld({ kind: 'road', seed: 1973, size: 128, amplitude: 8, frequency: 0.08, color: '#a58b6a' })
    const disposed = []
    world.road.geometry.addEventListener('dispose', () => disposed.push('geometry'))
    world.road.material.addEventListener('dispose', () => disposed.push('material'))
    world.setRoadVisible(false)
    expect(world.road.visible).toBe(false)
    world.dispose()
    expect(disposed).toEqual(['geometry', 'material'])
  })

  it('keeps diagnostic road triangle centers above the terrain', () => {
    const world = createDiagnosticWorld({ kind: 'road', seed: 1973, size: 128, amplitude: 8, frequency: 0.08, color: '#a58b6a' })
    const field = createHeightfield({
      size: 128, segments: 64,
      heightAt: createLandformHeight({ seed: 1973, amplitude: 8, frequency: 0.08 }),
    })
    try {
      const positions = world.road.geometry.getAttribute('position')
      let minimumGap = Infinity
      let maximumGap = -Infinity
      for (let i = 0; i < positions.count; i += 3) {
        const a = i
        const b = i + 1
        const c = i + 2
        const x = (positions.getX(a) + positions.getX(b) + positions.getX(c)) / 3
        const z = (positions.getZ(a) + positions.getZ(b) + positions.getZ(c)) / 3
        const y = (positions.getY(a) + positions.getY(b) + positions.getY(c)) / 3
        const gap = y - field.sample(x, z).height
        minimumGap = Math.min(minimumGap, gap)
        maximumGap = Math.max(maximumGap, gap)
      }
      expect(minimumGap).toBeGreaterThan(0.039)
      expect(maximumGap).toBeLessThan(0.041)
      const curve = new THREE.CatmullRomCurve3([
        [-50, 25], [-28, 12], [-12, 16], [8, -6], [28, -10], [50, -25],
      ].map(([x, z]) => new THREE.Vector3(x, 0, z)))
      const ray = new THREE.Raycaster()
      const direction = new THREE.Vector3(0, -1, 0)
      world.road.updateMatrixWorld(true)
      const samples = Math.ceil(curve.getLength() / 0.25)
      for (let i = 0; i <= samples; i += 1) {
        const point = curve.getPointAt(i / samples)
        ray.set(new THREE.Vector3(point.x, 100, point.z), direction)
        expect(ray.intersectObject(world.road).length).toBeGreaterThan(0)
      }
    } finally {
      world.dispose()
    }
  })
})
