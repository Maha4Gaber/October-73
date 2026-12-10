import { useEffect, useMemo } from 'react'
import {
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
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

  const material = useMemo(() => {
    const created = new MeshStandardMaterial({
      map: maps.diffuse,
      normalMap: maps.normal,
      roughnessMap: maps.roughness,
      roughness: 1,
      vertexColors: true,
    })
    created.normalScale.set(0.45, 0.45)
    // The source map is dark; a neutral gain retains its natural sand color.
    created.color.setRGB(2, 1.95, 1.8)
    // A second, much larger sample of the same map hides the 25 m tiling at walking and aerial distances.
    created.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        `#ifdef USE_MAP
          vec4 nearSample = texture2D( map, vMapUv );
          vec4 farSample = texture2D( map, vMapUv * 0.137 + vec2( 0.31, 0.57 ) );
          diffuseColor *= mix( nearSample, farSample, 0.42 );
        #endif`,
      )
    }
    created.customProgramCacheKey = () => 'scene01-ground-breakup'
    return created
  }, [maps])

  useEffect(() => () => material.dispose(), [material])

  return <primitive object={material} attach="material" />
}
