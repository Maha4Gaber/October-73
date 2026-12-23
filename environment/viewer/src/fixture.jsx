import * as THREE from 'three'

export const FIXTURE_HASH = '0ebac359df42594cf428fe92b0ee31415ac655b656c03560837e0078379a0d9f'

export async function verifyFixtureFiles(files, expectedHash = FIXTURE_HASH) {
  const entries = Array.from(files)
  const model = entries.find((file) => file.name === 'terrain.glb')
  const metadataFile = entries.find((file) => file.name === 'metadata.json')
  if (entries.length !== 2 || !model || !metadataFile ||
      model.size > 50 * 1024 * 1024 || metadataFile.size > 1024 * 1024) {
    throw new Error('اختاري terrain.glb وmetadata.json فقط.')
  }
  const metadata = JSON.parse(await metadataFile.text())
  if (!metadata || metadata.schemaVersion !== 1 || metadata.id !== 'terrain-diagnostic-fixture' ||
      metadata.glbSha256 !== expectedHash || metadata.glbBytes !== model.size) {
    throw new Error('بيانات العينة لا تطابق الإصدار المتوقع.')
  }
  if (!globalThis.crypto || !globalThis.crypto.subtle) throw new Error('فحص البصمة غير متاح.')
  const buffer = await model.arrayBuffer()
  const hash = Array.from(new Uint8Array(await globalThis.crypto.subtle.digest('SHA-256', buffer)))
    .map((byte) => byte.toString(16).padStart(2, '0')).join('')
  if (hash !== expectedHash) throw new Error('بصمة ملف GLB لا تطابق العينة المعروفة.')
  return buffer
}

function disposeScene(scene) {
  const geometries = new Set()
  const materials = new Set()
  const textures = new Set()
  scene.traverse((object) => {
    if (object.geometry) geometries.add(object.geometry)
    if (object.material) {
      for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material)
    }
  })
  materials.forEach((material) => {
    Object.values(material).forEach((value) => { if (value && value.isTexture) textures.add(value) })
    material.dispose()
  })
  textures.forEach((texture) => texture.dispose())
  geometries.forEach((geometry) => geometry.dispose())
}

export function createFixtureWorld(gltf) {
  const meshes = []
  gltf.scene.traverse((object) => { if (object.isMesh) meshes.push(object) })
  if (meshes.length !== 1 || meshes[0].isSkinnedMesh || !meshes[0].material.isMeshStandardMaterial ||
      gltf.animations.length !== 0) {
    disposeScene(gltf.scene)
    throw new Error('هندسة العينة لا تطابق النموذج الثابت المتوقع.')
  }
  const mesh = meshes[0]
  gltf.scene.updateMatrixWorld(true)
  const bounds = new THREE.Box3().setFromObject(gltf.scene)
  if (bounds.isEmpty() || ![...bounds.min.toArray(), ...bounds.max.toArray()].every(Number.isFinite)) {
    disposeScene(gltf.scene)
    throw new Error('حدود العينة غير صالحة.')
  }
  const group = new THREE.Group()
  const wireMaterial = new THREE.LineBasicMaterial({ color: '#253932', transparent: true, opacity: 0.65 })
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(mesh.geometry), wireMaterial)
  wire.matrix.copy(mesh.matrixWorld)
  wire.matrixAutoUpdate = false
  wire.visible = false
  group.add(gltf.scene, wire)
  const material = mesh.material
  const color = material.color.clone()
  const ray = new THREE.Raycaster()
  const origin = new THREE.Vector3()
  const down = new THREE.Vector3(0, -1, 0)
  return {
    group,
    water: null,
    sampleHeight(x, z) {
      if (x < bounds.min.x || x > bounds.max.x || z < bounds.min.z || z > bounds.max.z) return null
      group.updateMatrixWorld(true)
      ray.set(origin.set(x, bounds.max.y + 100, z), down)
      const hit = ray.intersectObject(mesh, false)[0]
      return hit ? hit.point.y : null
    },
    setTerrainVisible(visible) { mesh.visible = visible },
    setWireVisible(visible) { wire.visible = visible },
    setVegetationVisible() {},
    setWaterVisible() {},
    setRoadVisible() {},
    update() {},
    setAppearance(roughness, wet) {
      material.roughness = wet ? roughness * 0.4 : roughness
      material.color.copy(color)
      if (wet) material.color.multiplyScalar(0.65)
    },
    dispose() {
      wire.geometry.dispose()
      wireMaterial.dispose()
      disposeScene(gltf.scene)
    },
  }
}

export async function loadFixtureWorld(files) {
  const buffer = await verifyFixtureFiles(files)
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  const gltf = await new GLTFLoader().parseAsync(buffer, '')
  return createFixtureWorld(gltf)
}
