import * as THREE from 'three'
import { readVerifiedAsset } from './assetLoader.jsx'
import { createDiagnosticWorld } from './world.jsx'

const names = ['sand_01_diff_2k.jpg', 'sand_01_nor_gl_2k.exr', 'sand_01_rough_2k.jpg']

export async function loadSandTextures(options) {
  const { root, manifest, files } = await readVerifiedAsset('assets/sand-01/', options)
  if (manifest.kind !== 'textures' || manifest.id !== 'polyhaven-sand-01' ||
      manifest.tileMeters !== 1.5 || names.some((name) => !files.has(new URL(name, root).href))) {
    throw new Error('بيانات خرائط الرمل غير مطابقة.')
  }
  const textures = []
  try {
    const { EXRLoader } = await import('three/examples/jsm/loaders/EXRLoader.js')
    for (const name of names) {
      const buffer = files.get(new URL(name, root).href)
      let texture
      if (name.endsWith('.exr')) {
        const image = new EXRLoader().parse(buffer)
        texture = new THREE.DataTexture(image.data, image.width, image.height, image.format, image.type)
        texture.flipY = true
        texture.needsUpdate = true
      } else {
        const url = URL.createObjectURL(new Blob([buffer], { type: 'image/jpeg' }))
        try {
          texture = await new THREE.TextureLoader().loadAsync(url)
        } finally {
          URL.revokeObjectURL(url)
        }
      }
      textures.push(texture)
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.colorSpace = name === names[0] ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.magFilter = THREE.LinearFilter
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.generateMipmaps = true
      texture.needsUpdate = true
    }
    return textures
  } catch (error) {
    textures.forEach((texture) => texture.dispose())
    throw error
  }
}

export function createSandWorld(data, textures) {
  if (textures.length !== 3 || textures.some((texture) => !texture.isTexture)) {
    throw new Error('خرائط الرمل غير مكتملة.')
  }
  let world
  let material
  try {
    world = createDiagnosticWorld(data)
    const position = world.mesh.geometry.getAttribute('position')
    const uv = world.mesh.geometry.getAttribute('uv')
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, position.getX(i) / 1.5, -position.getZ(i) / 1.5)
    }
    uv.needsUpdate = true
    material = new THREE.MeshStandardMaterial({
      map: textures[0], normalMap: textures[1], roughnessMap: textures[2],
      roughness: 1, metalness: 0,
    })
    world.mesh.material = material
    return {
      ...world,
      supportsElevation: false,
      setAppearance(roughness, wet) {
        material.roughness = wet ? roughness * 0.4 : roughness
        material.color.set(wet ? '#a6a6a6' : '#ffffff')
      },
      dispose() {
        material.dispose()
        textures.forEach((texture) => texture.dispose())
        world.dispose()
      },
    }
  } catch (error) {
    if (material) material.dispose()
    if (world) world.dispose()
    textures.forEach((texture) => texture.dispose())
    throw error
  }
}
