import { useEffect, useMemo } from 'react'
import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import type { Texture } from 'three'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'
import { useThree } from '@react-three/fiber'

export type Scene01GroundMaps = {
  diffuse: Texture
  normal: Texture
  roughness: Texture
  macroDiffuse: Texture
}

export const SCENE01_SAND_TEXTURE_TILE_METRES = 1.5
const SCENE01_MACRO_TEXTURE_TILE_METRES = 25

const groundTextureFiles = {
  diffuse: 'sand_01_diff_2k.jpg',
  normal: 'sand_01_nor_gl_2k.exr',
  roughness: 'sand_01_rough_2k.jpg',
  macroDiffuse: 'dirt_aerial_03_diff_2k.jpg',
} as const

export function loadScene01GroundMaps(): Promise<Scene01GroundMaps> {
  const textureLoader = new TextureLoader()
  const exrLoader = new EXRLoader()
  const loaded: Texture[] = []
  let loadingFailed = false

  const load = (loader: TextureLoader | EXRLoader, file: string) =>
    loader.loadAsync(`${import.meta.env.BASE_URL}assets/textures/scene01/${file}`)
      .then((texture) => {
        if (loadingFailed) {
          texture.dispose()
          return texture
        }
        loaded.push(texture)
        return texture
      })
      .catch((reason: unknown) => {
        const detail = reason instanceof Error ? reason.message : String(reason)
        throw new Error(`Unable to load ground texture ${file}: ${detail}`)
      })

  return Promise.all([
    load(textureLoader, groundTextureFiles.diffuse),
    load(exrLoader, groundTextureFiles.normal),
    load(textureLoader, groundTextureFiles.roughness),
    load(textureLoader, groundTextureFiles.macroDiffuse),
  ]).then(([diffuse, normal, roughness, macroDiffuse]) => {
    diffuse.colorSpace = SRGBColorSpace
    macroDiffuse.colorSpace = SRGBColorSpace
    normal.colorSpace = NoColorSpace
    roughness.colorSpace = NoColorSpace

    for (const texture of [diffuse, normal, roughness, macroDiffuse]) {
      texture.wrapS = RepeatWrapping
      texture.wrapT = RepeatWrapping
      if (texture instanceof DataTexture) {
        texture.minFilter = LinearFilter
        texture.magFilter = LinearFilter
        texture.generateMipmaps = false
      } else {
        texture.minFilter = LinearMipmapLinearFilter
        texture.magFilter = LinearFilter
        texture.generateMipmaps = true
      }
      texture.needsUpdate = true
    }
    return { diffuse, normal, roughness, macroDiffuse }
  }).catch((reason: unknown) => {
    loadingFailed = true
    loaded.forEach((texture) => texture.dispose())
    throw reason
  })
}

export function disposeScene01GroundMaps(maps: Scene01GroundMaps) {
  maps.diffuse.dispose()
  maps.normal.dispose()
  maps.roughness.dispose()
  maps.macroDiffuse.dispose()
}

export function applyScene01GroundMacroBlend(material: MeshStandardMaterial, macroDiffuse: Texture) {
  const macroScale = SCENE01_SAND_TEXTURE_TILE_METRES / SCENE01_MACRO_TEXTURE_TILE_METRES
  material.onBeforeCompile = (shader) => {
    shader.uniforms.scene01MacroDiffuse = { value: macroDiffuse }
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      '#include <common>\nuniform sampler2D scene01MacroDiffuse;',
    )
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `#ifdef USE_MAP
        vec4 sandSample = texture2D( map, vMapUv );
        vec4 macroSample = texture2D(
          scene01MacroDiffuse,
          vMapUv * ${macroScale.toFixed(2)} + vec2( 0.31, 0.57 )
        );
        diffuseColor *= mix( sandSample, macroSample, 0.28 );
      #endif`,
    )
  }
  material.customProgramCacheKey = () => 'scene01-sand-detail-macro-dirt'
}

export function configureScene01GroundTextureSampling(
  maps: Scene01GroundMaps,
  repeatX: number,
  repeatY: number,
  anisotropy: number,
) {
  for (const texture of [maps.diffuse, maps.normal, maps.roughness, maps.macroDiffuse]) {
    if (texture === maps.macroDiffuse) texture.repeat.set(1, 1)
    else texture.repeat.set(repeatX, repeatY)
    texture.anisotropy = anisotropy
    texture.needsUpdate = true
  }
}

export function createScene01GroundSurfaceMaterial(maps: Scene01GroundMaps) {
  const material = new MeshStandardMaterial({
    map: maps.macroDiffuse,
    normalMap: maps.normal,
    roughnessMap: maps.roughness,
    roughness: 1,
    vertexColors: false,
  })
  material.normalScale.set(0.35, 0.35)
  return material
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
    configureScene01GroundTextureSampling(maps, repeatX, repeatY, anisotropy)
  }, [anisotropy, maps, repeatX, repeatY])

  const material = useMemo(() => createScene01GroundSurfaceMaterial(maps), [maps])

  useEffect(() => () => material.dispose(), [material])

  return <primitive object={material} attach="material" />
}
