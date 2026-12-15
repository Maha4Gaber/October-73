import { describe, expect, it } from 'vitest'
import { Texture } from 'three'
import {
  configureScene01GroundTextureSampling,
  createScene01GroundSurfaceMaterial,
  type Scene01GroundMaps,
} from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundMaterial'

describe('SC01 ground material', () => {
  it('uses the broad aerial image once while retaining tiled PBR detail maps', () => {
    const maps: Scene01GroundMaps = {
      diffuse: new Texture(),
      normal: new Texture(),
      roughness: new Texture(),
      macroDiffuse: new Texture(),
    }

    configureScene01GroundTextureSampling(maps, 960, 720, 8)

    expect(maps.macroDiffuse.repeat.toArray()).toEqual([1, 1])
    expect(maps.diffuse.repeat.toArray()).toEqual([960, 720])
    expect(maps.normal.repeat.toArray()).toEqual([960, 720])
    expect(maps.roughness.repeat.toArray()).toEqual([960, 720])

    const material = createScene01GroundSurfaceMaterial(maps)
    expect(material.map).toBe(maps.macroDiffuse)
    expect(material.vertexColors).toBe(false)
    expect(material.color.toArray()).toEqual([1, 1, 1])
    material.dispose()
    Object.values(maps).forEach((texture) => texture.dispose())
  })
})
