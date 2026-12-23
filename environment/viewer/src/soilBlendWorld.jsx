import * as THREE from 'three'
import { createLandformHeight } from './landforms.jsx'
import { createStitchedTerrainGrid } from './terrainLod.jsx'
import { applySoilAttributes, createSoilBlendMaterial } from './soilBlend.jsx'
import { createSoilSection } from './soilProfile.jsx'

const diagnosticLayers = [
  {
    id: 'surface-sand', category: 'sand', thickness: 0.8, moisture: 0.1, color: '#b89c6d',
    evidence: {
      status: 'UNVERIFIED', source: 'project-synthetic-fixture', sourceDate: null, reference: null,
      note: 'بيانات اصطناعية للمعاينة وليست وصفًا جيولوجيًا لموقع حقيقي.',
    },
  },
  {
    id: 'mixed-dirt', category: 'mixed-soil', thickness: 1.4, moisture: 0.2, color: '#846a4f',
    evidence: {
      status: 'UNVERIFIED', source: 'project-synthetic-fixture', sourceDate: null, reference: null,
      note: 'بيانات اصطناعية للمعاينة وليست وصفًا جيولوجيًا لموقع حقيقي.',
    },
  },
  {
    id: 'subsoil', category: 'rocky-soil', thickness: 2, moisture: 0.1, color: '#655849',
    evidence: {
      status: 'UNVERIFIED', source: 'project-synthetic-fixture', sourceDate: null, reference: null,
      note: 'بيانات اصطناعية للمعاينة وليست وصفًا جيولوجيًا لموقع حقيقي.',
    },
  },
]

export function createSoilBlendWorld(data, sand, dirt) {
  let grid
  let material
  let wireMaterial
  let sectionGeometry
  let sectionMaterials = []
  const wires = []
  try {
    const resolutions = data.size >= 256 ? [[128, 64], [64, 128]] : [[32, 16], [16, 32]]
    grid = createStitchedTerrainGrid({
      size: data.size, resolutions, heightAt: createLandformHeight(data),
    })
    material = createSoilBlendMaterial(sand, dirt)
    wireMaterial = new THREE.LineBasicMaterial({ color: '#253932', transparent: true, opacity: 0.65 })
    const group = new THREE.Group()
    const meshes = []
    for (const chunk of grid.chunks) {
      applySoilAttributes(chunk.geometry, chunk.centerX, chunk.centerZ, 32)
      const mesh = new THREE.Mesh(chunk.geometry, material)
      mesh.position.set(chunk.centerX, 0, chunk.centerZ)
      const wire = new THREE.LineSegments(new THREE.WireframeGeometry(chunk.geometry), wireMaterial)
      wire.position.copy(mesh.position)
      wire.visible = false
      meshes.push(mesh)
      wires.push(wire)
      group.add(mesh, wire)
    }
    sectionGeometry = createSoilSection({
      layers: diagnosticLayers, minX: -data.size, maxX: data.size, z: data.size, segments: 64,
      sampleHeight(x, z) {
        const chunk = grid.chunks.find((item) => item.row === 1 && x >= item.centerX - data.size / 2 &&
          x <= item.centerX + data.size / 2)
        const sample = chunk && chunk.field.sample(x, z)
        return sample ? sample.height : null
      },
    })
    sectionMaterials = diagnosticLayers.map((layer) => new THREE.MeshStandardMaterial({
      color: layer.color, roughness: 1, side: THREE.DoubleSide,
    }))
    const section = new THREE.Mesh(sectionGeometry, sectionMaterials)
    section.visible = false
    group.add(section)
    const ray = new THREE.Raycaster()
    const origin = new THREE.Vector3()
    const down = new THREE.Vector3(0, -1, 0)
    return {
      group,
      meshes,
      viewDistance: data.size * 2.5,
      soilProfile: diagnosticLayers,
      supportsElevation: false,
      sampleHeight(x, z) {
        group.updateMatrixWorld(true)
        ray.set(origin.set(x, 200, z), down)
        const hit = ray.intersectObjects(meshes, false)[0]
        return hit ? hit.point.y : null
      },
      setTerrainVisible(visible) { meshes.forEach((mesh) => { mesh.visible = visible }) },
      setWireVisible(visible) { wires.forEach((wire) => { wire.visible = visible }) },
      setVegetationVisible() {},
      setWaterVisible() {},
      setRoadVisible() {},
      setSoilSectionVisible(visible) { section.visible = visible },
      setSoilBlend(value) {
        if (!Number.isFinite(value) || value < 0 || value > 1) throw new Error('Invalid soil blend strength')
        material.userData.blendStrength.value = value
      },
      setSoilBlendMask(visible) {
        material.userData.showBlendMask.value = visible ? 1 : 0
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
        sectionGeometry.dispose()
        sectionMaterials.forEach((item) => item.dispose())
        ;[...sand, ...dirt].forEach((texture) => texture.dispose())
      },
    }
  } catch (error) {
    if (grid) grid.dispose()
    wires.forEach((wire) => wire.geometry.dispose())
    if (wireMaterial) wireMaterial.dispose()
    if (material) material.dispose()
    if (sectionGeometry) sectionGeometry.dispose()
    sectionMaterials.forEach((item) => item.dispose())
    ;[...sand, ...dirt].forEach((texture) => texture.dispose())
    throw error
  }
}
