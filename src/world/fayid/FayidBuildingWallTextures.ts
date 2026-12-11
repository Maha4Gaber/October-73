import {
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
} from 'three'
import type { MeshStandardMaterialParameters, Object3D, Texture } from 'three'
import { EXRLoader } from 'three/addons/loaders/EXRLoader.js'

export const FAYID_EXTERIOR_WALL_MATERIAL_NAME = 'FAYID-EXTERIOR-PLASTER'

export type FayidBuildingWallMaps = {
  diffuse: Texture
  normal: Texture
  roughness: Texture
}

const wallTextureFiles = {
  diffuse: 'plaster_brick_01_diff_2k.jpg',
  normal: 'plaster_brick_01_nor_gl_2k.exr',
  roughness: 'plaster_brick_01_rough_2k.jpg',
} as const

type AsyncTextureLoader = {
  loadAsync: (url: string) => Promise<Texture>
}

function configureTexture(texture: Texture, colorSpace: typeof SRGBColorSpace | typeof NoColorSpace) {
  texture.colorSpace = colorSpace
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.repeat.set(3, 1.15)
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

export function loadFayidBuildingWallMaps(): Promise<FayidBuildingWallMaps> {
  const textureLoader = new TextureLoader()
  const exrLoader = new EXRLoader()
  const loaded: Texture[] = []
  let loadingFailed = false
  const load = (loader: AsyncTextureLoader, file: string) =>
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
        throw new Error(`Unable to load building wall texture ${file}: ${detail}`)
      })

  return Promise.all([
    load(textureLoader, wallTextureFiles.diffuse),
    load(exrLoader, wallTextureFiles.normal),
    load(textureLoader, wallTextureFiles.roughness),
  ]).then(([diffuse, normal, roughness]) => {
    configureTexture(diffuse, SRGBColorSpace)
    configureTexture(normal, NoColorSpace)
    configureTexture(roughness, NoColorSpace)
    return { diffuse, normal, roughness }
  }).catch((reason: unknown) => {
    loadingFailed = true
    loaded.forEach((texture) => texture.dispose())
    throw reason
  })
}

export function disposeFayidBuildingWallMaps(maps: FayidBuildingWallMaps) {
  maps.diffuse.dispose()
  maps.normal.dispose()
  maps.roughness.dispose()
}

export function createFayidExteriorWallMaterial(
  parameters: MeshStandardMaterialParameters,
): MeshStandardMaterial {
  const material = new MeshStandardMaterial(parameters)
  material.name = FAYID_EXTERIOR_WALL_MATERIAL_NAME
  return material
}

export function applyFayidBuildingWallMaps(
  root: Object3D,
  maps: FayidBuildingWallMaps,
): number {
  let appliedCount = 0
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return
    const materials = Array.isArray(object.material) ? object.material : [object.material]
    for (const material of materials) {
      if (
        !(material instanceof MeshStandardMaterial) ||
        material.name !== FAYID_EXTERIOR_WALL_MATERIAL_NAME
      ) continue
      material.map = maps.diffuse
      material.normalMap = maps.normal
      material.roughnessMap = maps.roughness
      material.color.set('#f5e8d1')
      material.roughness = 1
      material.normalScale.set(0.24, 0.24)
      material.needsUpdate = true
      appliedCount += 1
    }
  })
  return appliedCount
}
