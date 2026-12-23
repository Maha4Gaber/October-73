import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { validateAssetManifest } from './assetLoader.jsx'
import { createShrubWorld } from './shrubWorld.jsx'

describe('diagnostic dry shrub world', () => {
  it('places five variants deterministically on the surface and disposes shared resources', () => {
    const scene = new THREE.Group()
    const geometry = new THREE.BoxGeometry(1, 2, 1)
    const material = new THREE.MeshStandardMaterial()
    let disposed = 0
    geometry.addEventListener('dispose', () => { disposed += 1 })
    material.addEventListener('dispose', () => { disposed += 1 })
    for (let i = 0; i < 5; i += 1) {
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.x = i
      scene.add(mesh)
    }
    const textures = Array.from({ length: 3 }, () => new THREE.Texture())
    const world = createShrubWorld({ size: 128, seed: 1973, amplitude: 3, frequency: 0.01 },
      textures, { scene, animations: [] })
    try {
      expect(world.shrubs.children).toHaveLength(5)
      expect(world.initialPosition).toEqual({ x: world.placements[0].x, z: world.placements[0].z })
      for (const [index, shrub] of world.shrubs.children.entries()) {
        expect(shrub.position.y).toBeCloseTo(world.sampleHeight(shrub.position.x, shrub.position.z), 5)
        expect(shrub.children[0].children[0].geometry).toBe(geometry)
        expect(shrub.position.x).toBe(world.placements[index].x)
      }
      world.setVegetationVisible(false)
      expect(world.shrubs.visible).toBe(false)
    } finally {
      world.dispose()
    }
    expect(disposed).toBe(2)
  }, 30000)

  it('rejects an incomplete model and releases textures', () => {
    const textures = Array.from({ length: 3 }, () => new THREE.Texture())
    let disposed = 0
    textures.forEach((texture) => texture.addEventListener('dispose', () => { disposed += 1 }))
    expect(() => createShrubWorld({}, textures, { scene: new THREE.Group(), animations: [] })).toThrow()
    expect(disposed).toBe(3)
  })

  it('keeps Viewer copies identical to the downloaded source and manifest', async () => {
    const viewer = new URL('../public/assets/wild-rooibos-bush/', import.meta.url)
    const source = new URL('../../production/source-assets/wild-rooibos-bush-1k-verified/', import.meta.url)
    const manifest = validateAssetManifest(JSON.parse(await readFile(new URL('manifest.json', viewer), 'utf8')))
    for (const file of manifest.files) {
      const data = await readFile(new URL(file.path, viewer))
      expect(data).toEqual(await readFile(new URL(file.path, source)))
      expect(data.length).toBe(file.bytes)
      expect(createHash('sha256').update(data).digest('hex')).toBe(file.sha256)
    }
  })
})
