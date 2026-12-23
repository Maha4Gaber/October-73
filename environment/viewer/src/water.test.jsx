import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createDiagnosticWater, diagnosticWaveHeight, nextUnderwaterState } from './water.jsx'

describe('diagnostic water', () => {
  it('updates mesh vertices from the wave function and rejects samples outside its bounds', () => {
    const water = createDiagnosticWater(64, 0.5)
    try {
      water.update(3)
      const positions = water.mesh.geometry.getAttribute('position')
      const i = 120
      expect(positions.getY(i)).toBeCloseTo(diagnosticWaveHeight(positions.getX(i), positions.getZ(i), 3, 0.5), 6)
      const ray = new THREE.Raycaster(new THREE.Vector3(1.7, 10, -3.2), new THREE.Vector3(0, -1, 0))
      water.mesh.updateMatrixWorld(true)
      expect(water.surfaceHeight(1.7, -3.2)).toBeCloseTo(ray.intersectObject(water.mesh)[0].point.y, 5)
      expect(water.surfaceHeight(33, 0)).toBeNull()
      expect(() => water.surfaceHeight(NaN, 0)).toThrow()
    } finally {
      water.dispose()
    }
  })

  it('uses hysteresis when entering and leaving water and resets outside it', () => {
    expect(nextUnderwaterState(false, 0.9, 1)).toBe(false)
    expect(nextUnderwaterState(false, 0.8, 1)).toBe(true)
    expect(nextUnderwaterState(true, 1.1, 1)).toBe(true)
    expect(nextUnderwaterState(true, 1.2, 1)).toBe(false)
    expect(nextUnderwaterState(true, 0, null)).toBe(false)
    expect(() => nextUnderwaterState(false, NaN, 0)).toThrow()
  })
})
