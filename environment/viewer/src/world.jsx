import * as THREE from 'three'
import { createHeightfield } from './heightfield.jsx'

export function createDiagnosticWorld(data) {
  const field = createHeightfield({
    size: data.size,
    segments: 64,
    heightAt: (x, z) => data.amplitude * (
      0.6 * Math.sin(x * data.frequency) * Math.cos(z * data.frequency * 0.7)
      + 0.4 * Math.sin((x + z) * data.frequency * 0.54)
    ),
  })
  const geometry = new THREE.PlaneGeometry(data.size, data.size, field.segments, field.segments)
  geometry.rotateX(-Math.PI / 2)
  const positions = geometry.getAttribute('position')
  const colors = new Float32Array(positions.count * 3)
  const low = new THREE.Color('#445e59')
  const high = new THREE.Color('#e6c995')
  const color = new THREE.Color()

  for (let i = 0; i < positions.count; i += 1) {
    const height = field.vertexHeight(i % (field.segments + 1), Math.floor(i / (field.segments + 1)))
    positions.setY(i, height)
    const ratio = data.amplitude === 0 ? 0.5 : THREE.MathUtils.clamp((height / data.amplitude + 1) / 2, 0, 1)
    color.copy(low).lerp(high, ratio).toArray(colors, i * 3)
  }
  positions.needsUpdate = true
  geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()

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
      material.color.set(elevation ? '#ffffff' : data.color)
      if (wet && !elevation) material.color.multiplyScalar(0.65)
      if (material.vertexColors !== elevation) {
        material.vertexColors = elevation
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
