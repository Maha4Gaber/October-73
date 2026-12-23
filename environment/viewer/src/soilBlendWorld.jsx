import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainGrid } from './terrainLod.jsx'
import { applySoilAttributes, createSoilBlendMaterial } from './soilBlend.jsx'

export function createSoilBlendWorld(data, sand, dirt) {
  let grid
  let material
  let wireMaterial
  const wires = []
  try {
    grid = createStitchedTerrainGrid({
      size: data.size, resolutions: [[32, 16], [16, 32]], heightAt: createLandformHeight(data),
    })
    material = createSoilBlendMaterial(sand, dirt)
    wireMaterial = new THREE.LineBasicMaterial({ color: '#253932', transparent: true, opacity: 0.65 })
    const group = new THREE.Group()
    const meshes = []
    for (const chunk of grid.chunks) {
      applySoilAttributes(chunk.geometry, chunk.centerX, chunk.centerZ)
      const mesh = new THREE.Mesh(chunk.geometry, material)
      mesh.position.set(chunk.centerX, 0, chunk.centerZ)
      const wire = new THREE.LineSegments(new THREE.WireframeGeometry(chunk.geometry), wireMaterial)
      wire.position.copy(mesh.position)
      wire.visible = false
      meshes.push(mesh)
      wires.push(wire)
      group.add(mesh, wire)
    }
    const ray = new THREE.Raycaster()
    const origin = new THREE.Vector3()
    const down = new THREE.Vector3(0, -1, 0)
    return {
      group,
      meshes,
      supportsElevation: false,
      sampleHeight(x, z) {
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
      setSoilBlend(value) {
        if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid soil blend strength')
        material.userData.blendStrength.value = value
      },
      update() {},
      setAppearance(roughness, wet) {
        material.roughness = wet ? roughness * 0.4 : roughness
        material.color.set(wet ? '#a6a6a6' : '#ffffff')
      },
      dispose() {
        grid.dispose()
        wires.forEach((wire) => wire.geometry.dispose())
        wireMaterial.dispose()
        material.dispose()
        ;[...sand, ...dirt].forEach((texture) => texture.dispose())
      },
    }
  } catch (error) {
    if (grid) grid.dispose()
    wires.forEach((wire) => wire.geometry.dispose())
    if (wireMaterial) wireMaterial.dispose()
    if (material) material.dispose()
    ;[...sand, ...dirt].forEach((texture) => texture.dispose())
    throw error
  }
}
