import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainGrid } from './terrainLod.jsx'
import { createTerrainGridTransition } from './terrainTransition.jsx'

export function createTerrainTransitionWorld(data) {
  const heightAt = createLandformHeight(data)
  const from = createStitchedTerrainGrid({ size: data.size, resolutions: [[16, 64], [64, 16]], heightAt })
  let to
  let transition
  try {
    to = createStitchedTerrainGrid({ size: data.size, resolutions: [[64, 16], [16, 64]], heightAt })
    transition = createTerrainGridTransition(from, to)
  } finally {
    from.dispose()
    if (to) to.dispose()
  }
  const group = new THREE.Group()
  const material = new THREE.MeshStandardMaterial({ color: '#b79a71', roughness: 0.85 })
  const wireMaterial = new THREE.MeshBasicMaterial({ color: '#253932', wireframe: true, depthTest: false })
  const meshes = []
  const wires = []
  for (const chunk of transition.chunks) {
    const mesh = new THREE.Mesh(chunk.geometry, material)
    const wire = new THREE.Mesh(chunk.geometry, wireMaterial)
    mesh.position.set(chunk.centerX, 0, chunk.centerZ)
    wire.position.copy(mesh.position)
    wire.visible = false
    meshes.push(mesh)
    wires.push(wire)
    group.add(mesh, wire)
  }
  const ray = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const down = new THREE.Vector3(0, -1, 0)
  let progress = 0
  return {
    group,
    water: null,
    animatedTerrain: true,
    supportsElevation: false,
    get lodLevel() { return `morph ${Math.round(progress * 100)}%` },
    sampleHeight(x, z) {
      if (Math.abs(x) > data.size || Math.abs(z) > data.size) return null
      group.updateMatrixWorld(true)
      ray.set(origin.set(x, 100, z), down)
      const hit = ray.intersectObjects(meshes, false)[0]
      return hit ? hit.point.y : null
    },
    setTerrainVisible(visible) { meshes.forEach((mesh) => { mesh.visible = visible }) },
    setWireVisible(visible) { wires.forEach((wire) => { wire.visible = visible }) },
    setVegetationVisible() {},
    setWaterVisible() {},
    setRoadVisible() {},
    update(time) {
      if (!Number.isFinite(time)) throw new Error('Invalid terrain transition time')
      progress = (1 - Math.cos(time * Math.PI / 4)) / 2
      transition.setProgress(progress)
    },
    setAppearance(roughness, wet) {
      material.roughness = wet ? roughness * 0.4 : roughness
      material.color.set('#b79a71')
      if (wet) material.color.multiplyScalar(0.65)
    },
    dispose() {
      transition.dispose()
      material.dispose()
      wireMaterial.dispose()
    },
  }
}
