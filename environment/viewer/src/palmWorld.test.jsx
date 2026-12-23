import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createPalmWorld } from './palmWorld.jsx'

describe('diagnostic palm world', () => {
  it('places shared trees on the surface, toggles them and releases their resources', () => {
    const textures = Array.from({ length: 3 }, () => new THREE.Texture())
    const geometry = new THREE.BoxGeometry(2, 4, 2)
    const material = new THREE.MeshStandardMaterial()
    let disposed = 0
    geometry.addEventListener('dispose', () => { disposed += 1 })
    material.addEventListener('dispose', () => { disposed += 1 })
    const scene = new THREE.Group()
    scene.add(new THREE.Mesh(geometry, material))
    const world = createPalmWorld({
      size: 128, seed: 1973, amplitude: 3, frequency: 0.01,
    }, textures, { scene, animations: [] })
    try {
      expect(world.palms.children).toHaveLength(5)
      for (const palm of world.palms.children) {
        expect(palm.position.y).toBeCloseTo(world.sampleHeight(palm.position.x, palm.position.z), 5)
        expect(palm.children[0].children[0].children[0].geometry).toBe(geometry)
      }
      world.setVegetationVisible(false)
      expect(world.palms.visible).toBe(false)
    } finally {
      world.dispose()
    }
    expect(disposed).toBe(2)
  }, 15000)
})
