import * as THREE from 'three'
import { createTerrainChunkGeometry } from './terrainChunk.jsx'
import { createLandformHeight } from './landforms.jsx'
import { diagnosticSoilWeights } from './soil.jsx'

export function createDiagnosticWorld(data) {
  const heightAt = data.kind === 'landforms'
    ? createLandformHeight(data)
    : (x, z) => data.amplitude * (
      0.6 * Math.sin(x * data.frequency) * Math.cos(z * data.frequency * 0.7)
      + 0.4 * Math.sin((x + z) * data.frequency * 0.54)
    )
  const { field, geometry } = createTerrainChunkGeometry({
    size: data.size,
    segments: 64,
    heightAt,
  })
  const positions = geometry.getAttribute('position')
  const elevationColors = new Float32Array(positions.count * 3)
  const soilColors = new Float32Array(positions.count * 3)
  const low = new THREE.Color('#445e59')
  const high = new THREE.Color('#e6c995')
  const sand = new THREE.Color('#c7a674')
  const rock = new THREE.Color('#706355')
  const sediment = new THREE.Color('#8a7256')
  const color = new THREE.Color()
  const component = new THREE.Color()
  const normal = geometry.getAttribute('normal')

  for (let i = 0; i < positions.count; i += 1) {
    const height = field.vertexHeight(i % (field.segments + 1), Math.floor(i / (field.segments + 1)))
    positions.setY(i, height)
    const ratio = data.amplitude === 0 ? 0.5 : THREE.MathUtils.clamp((height / data.amplitude + 1) / 2, 0, 1)
    color.copy(low).lerp(high, ratio).toArray(elevationColors, i * 3)
    const slope = Math.acos(THREE.MathUtils.clamp(normal.getY(i), 0, 1))
    const moisture = data.amplitude === 0 ? 0.5 : THREE.MathUtils.clamp(0.5 - height / (2 * data.amplitude), 0, 1)
    const weights = diagnosticSoilWeights(slope, moisture)
    color.copy(sand).multiplyScalar(weights.sand)
      .add(component.copy(rock).multiplyScalar(weights.rock))
      .add(component.copy(sediment).multiplyScalar(weights.sediment))
      .toArray(soilColors, i * 3)
  }
  const colors = new THREE.BufferAttribute(elevationColors.slice(), 3)
  geometry.setAttribute('color', colors)

  const material = new THREE.MeshStandardMaterial({
    color: data.color,
    roughness: 0.85,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  })
  const mesh = new THREE.Mesh(geometry, material)
  const wireGeometry = new THREE.WireframeGeometry(geometry)
  const wireMaterial = new THREE.LineBasicMaterial({ color: '#253932', transparent: true, opacity: 0.65 })
  const wire = new THREE.LineSegments(wireGeometry, wireMaterial)
  wire.visible = false
  const group = new THREE.Group()
  group.add(mesh, wire)

  const raycaster = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const down = new THREE.Vector3(0, -1, 0)
  const sampleHeight = (x, z) => {
    if (Math.abs(x) > data.size / 2 || Math.abs(z) > data.size / 2) return null
    group.updateMatrixWorld(true)
    raycaster.set(origin.set(x, 100, z), down)
    const hit = raycaster.intersectObject(mesh, false)[0]
    return hit ? hit.point.y : null
  }

  return {
    group,
    mesh,
    sampleHeight,
    setTerrainVisible(visible) { mesh.visible = visible },
    setWireVisible(visible) { wire.visible = visible },
    setAppearance(roughness, wet, elevation) {
      material.roughness = wet ? roughness * 0.4 : roughness
      const vertexColors = elevation || data.kind === 'landforms'
      if (vertexColors) {
        colors.array.set(elevation ? elevationColors : soilColors)
        colors.needsUpdate = true
      }
      material.color.set(vertexColors ? '#ffffff' : data.color)
      if (wet && !elevation) material.color.multiplyScalar(0.65)
      if (material.vertexColors !== vertexColors) {
        material.vertexColors = vertexColors
        material.needsUpdate = true
      }
    },
    dispose() {
      geometry.dispose()
      material.dispose()
      wireGeometry.dispose()
      wireMaterial.dispose()
    },
  }
}
