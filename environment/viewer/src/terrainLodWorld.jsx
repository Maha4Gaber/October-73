import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainPair } from './terrainLod.jsx'

export function createTerrainLodWorld(data) {
  const pair = createStitchedTerrainPair({
    size: data.size, fineSegments: 64, coarseSegments: 16,
    heightAt: createLandformHeight(data),
  })
  const group = new THREE.Group()
  const materials = ['#b79a71', '#a88b67'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))
  const geometries = [pair.fine.geometry, pair.coarse.geometry]
  const locations = [pair.fineLocation, pair.coarseLocation]
  const wireMaterial = new THREE.LineBasicMaterial({ color: '#253932', transparent: true, opacity: 0.65 })
  const wires = []
  const meshes = geometries.map((geometry, index) => {
    const positions = geometry.getAttribute('position')
    const colors = new Float32Array(positions.count * 3)
    const low = new THREE.Color('#445e59')
    const high = new THREE.Color('#e6c995')
    const color = new THREE.Color()
    for (let i = 0; i < positions.count; i += 1) {
      const ratio = data.amplitude === 0 ? 0.5 : THREE.MathUtils.clamp((positions.getY(i) / data.amplitude + 1) / 2, 0, 1)
      color.copy(low).lerp(high, ratio).toArray(colors, i * 3)
    }
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    const mesh = new THREE.Mesh(geometry, materials[index])
    mesh.position.set(locations[index].centerX, 0, locations[index].centerZ)
    const wire = new THREE.LineSegments(new THREE.WireframeGeometry(geometry), wireMaterial)
    wire.position.copy(mesh.position)
    wire.visible = false
    wires.push(wire)
    group.add(mesh, wire)
    return mesh
  })
  const ray = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const down = new THREE.Vector3(0, -1, 0)
  return {
    group,
    water: null,
    sampleHeight(x, z) {
      if (Math.abs(x) > data.size || Math.abs(z) > data.size / 2) return null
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
        material.color.set(elevation ? '#ffffff' : index === 0 ? '#b79a71' : '#a88b67')
        if (wet && !elevation) material.color.multiplyScalar(0.65)
        if (material.vertexColors !== elevation) {
          material.vertexColors = elevation
          material.needsUpdate = true
        }
      })
    },
    dispose() {
      geometries.forEach((geometry) => geometry.dispose())
      materials.forEach((material) => material.dispose())
      wires.forEach((wire) => wire.geometry.dispose())
      wireMaterial.dispose()
    },
  }
}
