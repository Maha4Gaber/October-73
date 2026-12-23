import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createRockWorld } from './rockWorld.jsx'

describe('licensed diagnostic rock placement', () => {
  it('instances one source mesh, exposes visibility and releases shared resources', () => {
    const geometry = new THREE.BoxGeometry(0.2, 0.1, 0.3)
    const material = new THREE.MeshStandardMaterial()
    const source = new THREE.Group()
    source.add(new THREE.Mesh(geometry, material))
    const disposed = []
    geometry.addEventListener('dispose', () => disposed.push('geometry'))
    material.addEventListener('dispose', () => disposed.push('material'))
    const world = createRockWorld(
      { size: 64, seed: 1973, amplitude: 3, frequency: 0.08, color: '#a58b6a' },
      { scene: source, animations: [] },
    )
    try {
      expect(world.rocks.count).toBe(5)
      world.setRocksVisible(false)
      expect(world.rocks.visible).toBe(false)
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
    } finally {
      world.dispose()
    }
    expect(disposed).toEqual(['material', 'geometry'])
  })
})
