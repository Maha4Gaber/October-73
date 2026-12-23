import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainGrid } from './terrainLod.jsx'

export function createTerrainGridWorld(data) {
  const grid = createStitchedTerrainGrid({
    size: data.size,
    resolutions: [[64, 16, 64], [16, 64, 16], [64, 16, 64]],
    heightAt: createLandformHeight(data),
  })
  const group = new THREE.Group()
  const materials = ['#b79a71', '#8e765d'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))
  const wireMaterial = new THREE.LineBasicMaterial({ color: '#253932', transparent: true, opacity: 0.65 })
  const meshes = []
  const wires = []
  const low = new THREE.Color('#445e59')
  const high = new THREE.Color('#e6c995')
  const color = new THREE.Color()
  for (const chunk of grid.chunks) {
    const positions = chunk.geometry.getAttribute('position')
    const colors = new Float32Array(positions.count * 3)
    for (let i = 0; i < positions.count; i += 1) {
      const ratio = data.amplitude === 0 ? 0.5 : THREE.MathUtils.clamp((positions.getY(i) / data.amplitude + 1) / 2, 0, 1)
      color.copy(low).lerp(high, ratio).toArray(colors, i * 3)
    }
    chunk.geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const mesh = new THREE.Mesh(chunk.geometry, materials[chunk.segments === 64 ? 0 : 1])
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
    water: null,
    lodLevel: 'grid (fixed)',
    sampleHeight(x, z) {
      if (Math.abs(x) > data.size * 1.5 || Math.abs(z) > data.size * 1.5) return null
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
    update() {},
    setAppearance(roughness, wet, elevation) {
      materials.forEach((material, index) => {
        material.roughness = wet ? roughness * 0.4 : roughness
        material.color.set(elevation ? '#ffffff' : index === 0 ? '#b79a71' : '#8e765d')
        if (wet && !elevation) material.color.multiplyScalar(0.65)
        if (material.vertexColors !== elevation) {
          material.vertexColors = elevation
          material.needsUpdate = true
        }
      })
    },
    dispose() {
      grid.dispose()
      wires.forEach((wire) => wire.geometry.dispose())
      wireMaterial.dispose()
      materials.forEach((material) => material.dispose())
    },
  }
}
