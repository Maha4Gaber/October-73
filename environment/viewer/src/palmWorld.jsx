import * as THREE from 'three'
import { createSandWorld } from './sandWorld.jsx'
import { disposeScene } from './sceneResources.jsx'

export function createPalmWorld(data, textures, gltf) {
  let world
  let ownsTextures = true
  try {
    if (!gltf || !gltf.scene || !Array.isArray(gltf.animations) || gltf.animations.length) {
      throw new Error('نموذج النخيل الثابت غير صالح.')
    }
    gltf.scene.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(gltf.scene)
    const size = bounds.getSize(new THREE.Vector3())
    if (bounds.isEmpty() || !size.toArray().every(Number.isFinite) || size.y <= 0) {
      throw new Error('حدود نموذج النخيل غير صالحة.')
    }
    ownsTextures = false
    world = createSandWorld(data, textures)
    const palms = new THREE.Group()
    const scale = 7 / size.y
    const placements = [
      [-12, -16, 0.3], [8, -20, 1.6], [-22, -32, 2.8],
      [18, -38, 4.2], [-5, -48, 5.4],
    ]
    for (const [x, z, rotation] of placements) {
      const height = world.sampleHeight(x, z)
      if (height === null) throw new Error('تعذر وضع النخيل على سطح الرمل.')
      const tree = gltf.scene.clone(true)
      const centerX = (bounds.min.x + bounds.max.x) / 2
      const centerZ = (bounds.min.z + bounds.max.z) / 2
      const offset = new THREE.Group()
      offset.position.set(-centerX, -bounds.min.y, -centerZ)
      offset.add(tree)
      const placement = new THREE.Group()
      placement.position.set(x, height, z)
      placement.rotation.y = rotation
      placement.scale.setScalar(scale)
      placement.add(offset)
      palms.add(placement)
    }
    world.group.add(palms)
    return {
      ...world,
      palms,
      setVegetationVisible(visible) { palms.visible = visible },
      dispose() {
        world.group.remove(palms)
        disposeScene(gltf.scene)
        world.dispose()
      },
    }
  } catch (error) {
    if (world) world.dispose()
    else if (ownsTextures) textures.forEach((texture) => texture.dispose())
    if (gltf && gltf.scene) disposeScene(gltf.scene)
    throw error
  }
}
