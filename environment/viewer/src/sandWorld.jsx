import * as THREE from 'three'
import { readVerifiedAsset } from './assetLoader.jsx'
import { createLandformHeight } from './landforms.jsx'
import { applySoilAttributes } from './soilBlend.jsx'
import { createStitchedTerrainGrid } from './terrainLod.jsx'

async function loadTextureSet(assetPath, id, tileMeters, names, options) {
  const { root, manifest, files } = await readVerifiedAsset(assetPath, options)
  if (manifest.kind !== 'textures' || manifest.id !== id ||
      manifest.tileMeters !== tileMeters || manifest.externalTextureSources?.length !== 0 ||
      names.some((name) => !files.has(new URL(name, root).href))) {
    throw new Error('بيانات خرائط التربة الإجرائية غير مطابقة.')
  }
  const textures = []
  try {
    for (const name of names) {
      const buffer = files.get(new URL(name, root).href)
      const url = URL.createObjectURL(new globalThis.Blob([buffer], { type: 'image/png' }))
      let texture
      try {
        texture = await new THREE.TextureLoader().loadAsync(url)
      } finally {
        URL.revokeObjectURL(url)
      }
      textures.push(texture)
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.colorSpace = name.endsWith('_basecolor.png') ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.magFilter = THREE.LinearFilter
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.generateMipmaps = true
      texture.needsUpdate = true
    }
    return textures
  } catch (error) {
    textures.forEach((texture) => texture.dispose())
    throw error
  }
}

export function loadProceduralSandTextures(options) {
  return loadTextureSet('assets/procedural-sand-v2/', 'project-procedural-sand', 32,
    ['sand_basecolor.png', 'sand_normal.png', 'sand_roughness.png'], options)
}

export function loadProceduralSoilTextures(options) {
  return loadTextureSet('assets/procedural-compacted-soil-v2/', 'project-procedural-compacted-soil', 32,
    ['compacted_soil_basecolor.png', 'compacted_soil_normal.png', 'compacted_soil_roughness.png'], options)
}

export function createSandWorld(data, textures, heightAt = createLandformHeight(data)) {
  if (textures.length !== 3 || textures.some((texture) => !texture.isTexture)) {
    throw new Error('خرائط الرمل الإجرائية غير مكتملة.')
  }
  if (typeof heightAt !== 'function') throw new Error('ارتفاع سطح الرمل غير صالح.')
  let grid
  let material
  let wireMaterial
  const wires = []
  try {
    grid = createStitchedTerrainGrid({
      size: data.size,
      resolutions: [[128, 64], [64, 128]],
      heightAt,
    })
    material = new THREE.MeshStandardMaterial({
      map: textures[0], normalMap: textures[1], roughnessMap: textures[2],
      roughness: 1, metalness: 0,
    })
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
    const ray = new THREE.Raycaster()
    const origin = new THREE.Vector3()
    const down = new THREE.Vector3(0, -1, 0)
    const rayHeight = Math.max(...meshes.map((mesh) => mesh.geometry.boundingBox.max.y)) + 1
    return {
      group,
      mesh: meshes[0],
      meshes,
      viewDistance: data.size * 2.5,
      supportsElevation: false,
      sampleHeight(x, z) {
        if (Math.abs(x) > data.size || Math.abs(z) > data.size) return null
        group.updateMatrixWorld(true)
        ray.set(origin.set(x, rayHeight, z), down)
        const hit = ray.intersectObjects(meshes, false)[0]
        return hit ? hit.point.y : null
      },
      setTerrainVisible(visible) { meshes.forEach((mesh) => { mesh.visible = visible }) },
      setWireVisible(visible) { wires.forEach((wire) => { wire.visible = visible }) },
      setVegetationVisible() {},
      setWaterVisible() {},
      setRoadVisible() {},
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
        textures.forEach((texture) => texture.dispose())
      },
    }
  } catch (error) {
    if (grid) grid.dispose()
    wires.forEach((wire) => wire.geometry.dispose())
    if (wireMaterial) wireMaterial.dispose()
    if (material) material.dispose()
    textures.forEach((texture) => texture.dispose())
    throw error
  }
}
