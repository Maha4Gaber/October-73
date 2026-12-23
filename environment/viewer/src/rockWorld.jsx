import * as THREE from 'three'
import { createDiagnosticWorld } from './world.jsx'
import { disposeScene } from './sceneResources.jsx'

export function createRockWorld(data, gltf) {
  const meshes = []
  gltf.scene.traverse((object) => { if (object.isMesh) meshes.push(object) })
  if (meshes.length !== 1 || meshes[0].isSkinnedMesh || !meshes[0].material.isMeshStandardMaterial ||
      gltf.animations.length) {
    disposeScene(gltf.scene)
    throw new Error('نموذج الصخر لا يطابق الأصل الثابت المتوقع.')
  }
  let world
  let instances
  try {
    world = createDiagnosticWorld({ ...data, kind: 'landforms' })
    const mesh = meshes[0]
    gltf.scene.updateMatrixWorld(true)
    const bounds = new THREE.Box3().setFromObject(gltf.scene)
    if (bounds.isEmpty() || ![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) {
      throw new Error('حدود نموذج الصخر غير صالحة.')
    }
    const placements = [
      [-0.18, -0.13, 7.5, 0.3], [0.22, -0.25, 9, 1.8], [0.12, 0.10, 10, 2.7],
      [-0.35, 0.20, 6, 4.2], [0.32, 0.30, 7, 5.3],
    ]
    instances = new THREE.InstancedMesh(mesh.geometry, mesh.material, placements.length)
    const transform = new THREE.Object3D()
    const matrix = new THREE.Matrix4()
    placements.forEach(([px, pz, scale, rotation], index) => {
      const x = px * data.size
      const z = pz * data.size
      const height = world.sampleHeight(x, z)
      if (height === null) throw new Error('تعذر وضع الصخر على سطح الاختبار.')
      transform.position.set(x, height - bounds.min.y * scale, z)
      transform.rotation.y = rotation
      transform.scale.setScalar(scale)
      transform.updateMatrix()
      matrix.multiplyMatrices(transform.matrix, mesh.matrixWorld)
      instances.setMatrixAt(index, matrix)
    })
    instances.instanceMatrix.needsUpdate = true
    instances.computeBoundingSphere()
    world.group.add(instances)
    const originalColor = mesh.material.color.clone()
    return {
      ...world,
      rocks: instances,
      setRocksVisible(visible) { instances.visible = visible },
      setAppearance(roughness, wet, elevation) {
        world.setAppearance(roughness, wet, elevation)
        mesh.material.roughness = wet ? roughness * 0.4 : roughness
        mesh.material.color.copy(originalColor)
        if (wet) mesh.material.color.multiplyScalar(0.65)
      },
      dispose() {
        instances.dispose()
        disposeScene(gltf.scene)
        world.dispose()
      },
    }
  } catch (error) {
    if (instances) instances.dispose()
    if (world) world.dispose()
    disposeScene(gltf.scene)
    throw error
  }
}
