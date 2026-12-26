import * as THREE from 'three'
import { fetchJson, fetchVerified, resolveLibraryUrl } from './dataset.jsx'

const FOLIAGE = new Set(['shrub', 'tree', 'micro'])

export const windUniforms = { uWind: { value: new THREE.Vector4(1, 0, 0.3, 0) } }

export function resolveAssetMaterialId(materialId, category) {
  return materialId === 'facade_glass' && category === 'building' ? 'facade_glass_daylight' : materialId
}

/** Bend foliage with the wind: displacement grows with height above the root. */
function patchWind(material, height) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWind = windUniforms.uWind
    shader.uniforms.uSwayHeight = { value: Math.max(height, 0.2) }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform vec4 uWind;\nuniform float uSwayHeight;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          #ifdef USE_INSTANCING
            vec3 swayRoot = instanceMatrix[3].xyz;
          #else
            vec3 swayRoot = modelMatrix[3].xyz;
          #endif
          float swayAmount = pow(clamp(position.y / uSwayHeight, 0.0, 1.0), 1.6);
          float swayPhase = uWind.w * (1.3 + fract(swayRoot.x * 0.13) * 0.8) + swayRoot.x * 0.21 + swayRoot.z * 0.17;
          float sway = (sin(swayPhase) * 0.6 + sin(swayPhase * 2.7 + position.x * 3.0) * 0.25 + 0.35)
            * uWind.z * swayAmount * uSwayHeight * 0.07;
          transformed.x += uWind.x * sway;
          transformed.z += uWind.y * sway;
        }`)
  }
  material.customProgramCacheKey = () => `env-wind-${height.toFixed(2)}`
}

/** Catalogue of generated GLB assets with LODs and library materials. */
export class AssetLibrary {
  constructor(options, materials) {
    this.options = options
    this.materials = materials
    this.entries = new Map()
    this.loaded = new Map()
    this.variants = new Map()
  }

  async init() {
    const url = resolveLibraryUrl(this.options.base, this.options.origin, 'library/index.json')
    const index = await fetchJson(url, this.options)
    if (index.schemaVersion !== 1 || !Array.isArray(index.assets)) throw new Error('فهرس الأصول غير صالح.')
    for (const asset of index.assets) this.entries.set(asset.id, asset)
    this.version = index.libraryVersion
    return this
  }

  entry(id) {
    const entry = this.entries.get(id)
    if (!entry) throw new Error(`الأصل ${id} غير موجود في كتالوج المكتبة.`)
    return entry
  }

  has(id) { return this.entries.has(id) }

  list(category) {
    return [...this.entries.values()].filter((entry) => !category || entry.category === category)
  }

  sizes() {
    return new Map([...this.entries.values()].map((entry) => [entry.id, entry.size]))
  }

  async material(materialId, entry) {
    const resolvedMaterialId = resolveAssetMaterialId(materialId, entry.category)
    const foliage = FOLIAGE.has(entry.category) && materialId.startsWith('veg_') && materialId !== 'veg_bark'
    const key = `${resolvedMaterialId}|${foliage ? entry.size[2].toFixed(1) : 'solid'}`
    if (!this.variants.has(key)) {
      const promise = this.materials.standard(resolvedMaterialId).then((base) => {
        if (!foliage) return base
        const material = base.clone()
        material.side = THREE.DoubleSide
        material.name = materialId
        material.userData.libraryId = materialId
        patchWind(material, entry.size[2])
        return material
      })
      this.variants.set(key, promise)
    }
    return this.variants.get(key)
  }

  /** Load an asset: returns { entry, lods: [[{ geometry, material }]] }. */
  load(id) {
    if (!this.loaded.has(id)) {
      const promise = (async () => {
        const entry = this.entry(id)
        const url = resolveLibraryUrl(this.options.base, this.options.origin, `library/${entry.file}`)
        const data = await fetchVerified(url, entry, this.options)
        const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
        const gltf = await new GLTFLoader().parseAsync(data, '')
        gltf.scene.updateMatrixWorld(true)
        const lods = []
        for (const child of gltf.scene.children) {
          const match = /^LOD(\d)$/.exec(child.name)
          if (!match) continue
          const parts = []
          const meshes = []
          child.traverse((object) => { if (object.isMesh) meshes.push(object) })
          for (const mesh of meshes) {
            const geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
            geometry.computeBoundingSphere()
            geometry.computeBoundingBox()
            const materialId = mesh.material.name.replace(/^ENV_MAT_/, '')
            parts.push({ geometry, materialId, material: await this.material(materialId, entry) })
          }
          lods[Number(match[1])] = parts
        }
        gltf.scene.traverse((object) => {
          if (object.isMesh) {
            object.geometry.dispose()
            object.material.dispose()
          }
        })
        if (!lods[0]) throw new Error(`الأصل ${id} لا يحتوي LOD0.`)
        for (let level = 1; level < 3; level += 1) if (!lods[level]) lods[level] = lods[level - 1]
        return { id, entry, lods }
      })()
      this.loaded.set(id, promise)
      promise.catch(() => this.loaded.delete(id))
    }
    return this.loaded.get(id)
  }

  dispose() {
    for (const promise of this.loaded.values()) {
      promise.then((asset) => asset.lods.forEach((parts) => parts.forEach((part) => part.geometry.dispose())))
        .catch(() => {})
    }
    for (const promise of this.variants.values()) {
      promise.then((material) => { if (material.userData.libraryId && material.side === THREE.DoubleSide) material.dispose() })
        .catch(() => {})
    }
    this.loaded.clear()
    this.variants.clear()
  }
}
