import * as THREE from 'three'
import { createTerrainChunkGeometry } from './terrainChunk.jsx'
import { createLandformHeight } from './landforms.jsx'
import { diagnosticSoilWeights } from './soil.jsx'
import { distributeVegetation } from './vegetation.jsx'
import { createDiagnosticWater } from './water.jsx'
import { createDiagnosticRoadGeometry } from './road.jsx'

export function createDiagnosticWorld(data) {
  const heightAt = ['landforms', 'water', 'road'].includes(data.kind)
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

  let vegetation = null
  if (data.kind === 'landforms') {
    const half = data.size / 2
    const placement = distributeVegetation({
      seed: data.seed,
      count: 160,
      maxCandidates: 4000,
      minSpacing: 0.8,
      namespace: 'landforms',
      bounds: { minX: -half, maxX: half, minZ: -half, maxZ: half },
      maxSlopeRadians: 0.45,
      minMoisture: 0.15,
      isExcluded: (x, z) => Math.hypot(x, z) < 3,
      sampleSurface: (x, z) => {
        const sample = field.sample(x, z)
        if (!sample) return null
        return {
          ...sample,
          moisture: data.amplitude === 0 ? 0.5 : THREE.MathUtils.clamp(0.5 - sample.height / (2 * data.amplitude), 0, 1),
        }
      },
    })
    if (placement.instances.length !== 160) {
      geometry.dispose()
      throw new Error(`Insufficient diagnostic vegetation placements: ${placement.instances.length}/160`)
    }
    const plantGeometry = new THREE.ConeGeometry(0.25, 0.9, 5)
    const plantMaterial = new THREE.MeshStandardMaterial({ color: '#706d42', roughness: 1 })
    vegetation = new THREE.InstancedMesh(plantGeometry, plantMaterial, placement.instances.length)
    const instance = new THREE.Object3D()
    placement.instances.forEach((plant, index) => {
      instance.position.set(plant.x, plant.y + 0.45 * plant.scale, plant.z)
      instance.rotation.y = plant.rotation
      instance.scale.setScalar(plant.scale)
      instance.updateMatrix()
      vegetation.setMatrixAt(index, instance.matrix)
    })
    vegetation.instanceMatrix.needsUpdate = true
  }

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
  if (vegetation) group.add(vegetation)
  const water = data.kind === 'water' ? createDiagnosticWater(data.size, data.waterLevel) : null
  if (water) group.add(water.mesh)
  let road = null
  if (data.kind === 'road') {
    const scale = data.size / 128
    const points = [
      { x: -50 * scale, z: 25 * scale }, { x: -28 * scale, z: 12 * scale },
      { x: -12 * scale, z: 16 * scale }, { x: 8 * scale, z: -6 * scale },
      { x: 28 * scale, z: -10 * scale }, { x: 50 * scale, z: -25 * scale },
    ]
    const roadData = createDiagnosticRoadGeometry({
      points, width: 4, shoulder: 1,
      terrain: { size: data.size, segments: field.segments, centerX: 0, centerZ: 0 },
      sampleHeight: (x, z) => {
        const sample = field.sample(x, z)
        return sample ? sample.height : null
      },
    })
    road = new THREE.Mesh(roadData.geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }))
    group.add(road)
  }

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
    vegetation,
    water,
    road,
    sampleHeight,
    setTerrainVisible(visible) { mesh.visible = visible },
    setWireVisible(visible) { wire.visible = visible },
    setVegetationVisible(visible) { if (vegetation) vegetation.visible = visible },
    setWaterVisible(visible) { if (water) water.mesh.visible = visible },
    setRoadVisible(visible) { if (road) road.visible = visible },
    update(time) { if (water) water.update(time) },
    setAppearance(roughness, wet, elevation) {
      material.roughness = wet ? roughness * 0.4 : roughness
      const vertexColors = elevation || ['landforms', 'water', 'road'].includes(data.kind)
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
      if (vegetation) {
        vegetation.geometry.dispose()
        vegetation.material.dispose()
        vegetation.dispose()
      }
      if (water) water.dispose()
      if (road) {
        road.geometry.dispose()
        road.material.dispose()
      }
    },
  }
}
