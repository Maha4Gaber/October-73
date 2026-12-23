import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainPair, selectTerrainLod } from './terrainLod.jsx'
import { createTerrainChunkGeometry } from './terrainChunk.jsx'

export function createTerrainLodWorld(data) {
  const heightAt = createLandformHeight(data)
  const pair = createStitchedTerrainPair({
    size: data.size, fineSegments: 64, coarseSegments: 16,
    heightAt,
  })
  let lowLeft
  try {
    lowLeft = createTerrainChunkGeometry({
      size: data.size, segments: 16, heightAt, ...pair.fineLocation,
    })
  } catch (error) {
    pair.fine.geometry.dispose()
    pair.coarse.geometry.dispose()
    throw error
  }
  const group = new THREE.Group()
  const materials = ['#b79a71', '#a88b67'].map((color) => new THREE.MeshStandardMaterial({ color, roughness: 0.85 }))
  const geometries = [pair.fine.geometry, pair.coarse.geometry, lowLeft.geometry]
  const locations = [pair.fineLocation, pair.coarseLocation, pair.fineLocation]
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
    const mesh = new THREE.Mesh(geometry, materials[index === 2 ? 0 : index])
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
  let lodLevel = 'fine'
  let terrainVisible = true
  let wireVisible = false
  const updateVisibility = () => {
    meshes[0].visible = terrainVisible && lodLevel === 'fine'
    meshes[1].visible = terrainVisible
    meshes[2].visible = terrainVisible && lodLevel === 'coarse'
    wires[0].visible = wireVisible && lodLevel === 'fine'
    wires[1].visible = wireVisible
    wires[2].visible = wireVisible && lodLevel === 'coarse'
  }
  updateVisibility()
  return {
    group,
    water: null,
    get lodLevel() { return lodLevel },
    sampleHeight(x, z) {
      if (Math.abs(x) > data.size || Math.abs(z) > data.size / 2) return null
      group.updateMatrixWorld(true)
      ray.set(origin.set(x, 100, z), down)
      const active = lodLevel === 'fine' ? [meshes[0], meshes[1]] : [meshes[2], meshes[1]]
      const hit = ray.intersectObjects(active, false)[0]
      return hit ? hit.point.y : null
    },
    setTerrainVisible(visible) { terrainVisible = visible; updateVisibility() },
    setWireVisible(visible) { wireVisible = visible; updateVisibility() },
    setVegetationVisible() {},
    setWaterVisible() {},
    setRoadVisible() {},
    update(time, cameraPosition, mode) {
      if (!Number.isFinite(time) || !cameraPosition ||
          ![cameraPosition.x, cameraPosition.y, cameraPosition.z].every(Number.isFinite) ||
          !['orbit', 'top', 'first', 'third'].includes(mode)) {
        throw new Error('Invalid terrain LOD viewer state')
      }
      const next = mode === 'first' || mode === 'third' ? 'fine'
        : selectTerrainLod(lodLevel, Math.hypot(cameraPosition.x, cameraPosition.y, cameraPosition.z), data.size * 0.7, data.size * 0.9)
      if (next !== lodLevel) {
        lodLevel = next
        updateVisibility()
      }
    },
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
