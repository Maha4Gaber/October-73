import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three'
import { describe, expect, it } from 'vitest'
import {
  applyFayidBuildingWallMaps,
  createFayidExteriorWallMaterial,
  type FayidBuildingWallMaps,
} from '../src/world/fayid/FayidBuildingWallTextures'

describe('Fayid exterior wall textures', () => {
  it('applies the downloaded PBR maps only to tagged exterior plaster materials', () => {
    const maps: FayidBuildingWallMaps = {
      diffuse: new Texture(),
      normal: new Texture(),
      roughness: new Texture(),
    }
    const wallMaterial = createFayidExteriorWallMaterial({ color: '#d2c8b3' })
    const trimMaterial = new MeshStandardMaterial({ color: '#555b55' })
    const root = new Group()
    const geometry = new BoxGeometry(4, 3, 0.3)
    root.add(new Mesh(geometry, wallMaterial))
    root.add(new Mesh(geometry, trimMaterial))

    expect(applyFayidBuildingWallMaps(root, maps)).toBe(1)
    expect(wallMaterial.map).toBe(maps.diffuse)
    expect(wallMaterial.normalMap).toBe(maps.normal)
    expect(wallMaterial.roughnessMap).toBe(maps.roughness)
    expect(trimMaterial.map).toBeNull()

    geometry.dispose()
    wallMaterial.dispose()
    trimMaterial.dispose()
    Object.values(maps).forEach((texture) => texture.dispose())
  })
})
