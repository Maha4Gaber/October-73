import * as THREE from 'three'
import { createSandWorld } from './sandWorld.jsx'
import { disposeScene } from './sceneResources.jsx'
import { distributeVegetation } from './vegetation.jsx'

export function createShrubWorld(data, textures, gltf) {
  let world
  let ownsTextures = true
  try {
    if (!gltf?.scene || !Array.isArray(gltf.animations) || gltf.animations.length ||
        gltf.scene.children.length !== 5) {
      throw new Error('نموذج الشجيرات الثابت غير صالح.')
    }
    gltf.scene.updateMatrixWorld(true)
    const sources = gltf.scene.children.map((source) => {
      const bounds = new THREE.Box3().setFromObject(source)
      const size = bounds.getSize(new THREE.Vector3())
      if (bounds.isEmpty() || !size.toArray().every(Number.isFinite) || size.y <= 0) {
        throw new Error('حدود إحدى الشجيرات غير صالحة.')
      }
      return { source, bounds }
    })
    ownsTextures = false
    world = createSandWorld(data, textures)
    const placements = distributeVegetation({
      seed: data.seed, count: 5, maxCandidates: 100, namespace: 'shrub-diagnostic',
      bounds: { minX: -10, maxX: 10, minZ: -30, maxZ: -10 },
      minSpacing: 3, maxSlopeRadians: 0.5, minMoisture: 0,
      sampleSurface(x, z) {
        const heights = [[x, z], [x + 1, z], [x - 1, z], [x, z + 1], [x, z - 1]]
          .map(([px, pz]) => world.sampleHeight(px, pz))
        if (heights.some((height) => height === null)) return null
        const slopeRadians = Math.atan(Math.hypot((heights[1] - heights[2]) / 2, (heights[3] - heights[4]) / 2))
        return { height: heights[0], slopeRadians, moisture: 0 }
      },
    })
    if (placements.instances.length !== sources.length) throw new Error('تعذر إيجاد مواضع صالحة لكل الشجيرات.')
    const shrubs = new THREE.Group()
    placements.instances.forEach((instance, index) => {
      const { source, bounds } = sources[index]
      const offset = new THREE.Group()
      offset.position.set(-(bounds.min.x + bounds.max.x) / 2, -bounds.min.y, -(bounds.min.z + bounds.max.z) / 2)
      offset.add(source.clone(true))
      const placement = new THREE.Group()
      placement.position.set(instance.x, instance.y, instance.z)
      placement.rotation.y = instance.rotation
      placement.scale.setScalar(instance.scale)
      placement.add(offset)
      shrubs.add(placement)
    })
    world.group.add(shrubs)
    return {
      ...world,
      viewDistance: 3,
      initialPosition: { x: placements.instances[0].x, z: placements.instances[0].z },
      shrubs,
      placements: placements.instances,
      setVegetationVisible(visible) { shrubs.visible = visible },
      dispose() {
        world.group.remove(shrubs)
        disposeScene(gltf.scene)
        world.dispose()
      },
    }
  } catch (error) {
    if (world) world.dispose()
    else if (ownsTextures) textures.forEach((texture) => texture.dispose())
    if (gltf?.scene) disposeScene(gltf.scene)
    throw error
  }
}
