import { useEffect } from 'react'
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import type { Texture } from 'three'
import { useThree } from '@react-three/fiber'

export type Scene01GroundMaps = {
  diffuse: Texture
  normal: Texture
  roughness: Texture
}

const groundTextureFiles = {
  diffuse: 'dirt_aerial_03_diff_2k.jpg',
  normal: 'dirt_aerial_03_nor_gl_2k.jpg',
  roughness: 'dirt_aerial_03_rough_2k.jpg',
} as const

export function loadScene01GroundMaps(): Promise<Scene01GroundMaps> {
  const loader = new TextureLoader()
  const loaded: Texture[] = []
  let failed = false

  const load = (file: string) => new Promise<Texture>((resolve, reject) => {
    loader.load(
      `${import.meta.env.BASE_URL}assets/textures/scene01/${file}`,
      (texture) => {
        if (failed) {
          texture.dispose()
          return
        }
        loaded.push(texture)
        resolve(texture)
      },
      undefined,
      () => {
        if (failed) return
        failed = true
        loaded.forEach((texture) => texture.dispose())
        reject(new Error(`Unable to load ground texture: ${file}`))
      },
    )
  })

  return Promise.all([
    load(groundTextureFiles.diffuse),
    load(groundTextureFiles.normal),
    load(groundTextureFiles.roughness),
  ]).then(([diffuse, normal, roughness]) => {
    diffuse.colorSpace = SRGBColorSpace
    for (const texture of [diffuse, normal, roughness]) {
      texture.wrapS = RepeatWrapping
      texture.wrapT = RepeatWrapping
      texture.minFilter = LinearMipmapLinearFilter
      texture.magFilter = LinearFilter
      texture.generateMipmaps = true
      texture.needsUpdate = true
    }
    return { diffuse, normal, roughness }
  })
}

export function disposeScene01GroundMaps(maps: Scene01GroundMaps) {
  maps.diffuse.dispose()
  maps.normal.dispose()
  maps.roughness.dispose()
}

export function Scene01GroundMaterial({
  maps,
  repeatX,
  repeatY,
}: {
  maps: Scene01GroundMaps
  repeatX: number
  repeatY: number
}) {
  const anisotropy = useThree(({ gl }) => gl.capabilities.getMaxAnisotropy())

  useEffect(() => {
    for (const texture of [maps.diffuse, maps.normal, maps.roughness]) {
      texture.repeat.set(repeatX, repeatY)
      texture.anisotropy = anisotropy
      texture.needsUpdate = true
    }
  }, [anisotropy, maps, repeatX, repeatY])

  return (
    <meshStandardMaterial
      map={maps.diffuse}
      normalMap={maps.normal}
      normalScale={[0.45, 0.45]}
      roughnessMap={maps.roughness}
      roughness={1}
    />
  )
}
