import * as THREE from 'three'
import { fetchJson, fetchVerified, resolveLibraryUrl } from './dataset.jsx'

/** Pack decoded RGBA maps of one material into the two terrain array layers. */
export function packLayerPixels(basecolor, normal, hrm, albedoOut, normalOut, offset) {
  const count = basecolor.length / 4
  for (let i = 0; i < count; i += 1) {
    const s = i * 4
    const t = offset + s
    albedoOut[t] = basecolor[s]
    albedoOut[t + 1] = basecolor[s + 1]
    albedoOut[t + 2] = basecolor[s + 2]
    albedoOut[t + 3] = hrm[s]
    normalOut[t] = normal[s]
    normalOut[t + 1] = normal[s + 1]
    normalOut[t + 2] = hrm[s + 1]
    normalOut[t + 3] = hrm[s + 2]
  }
}

export function rockFlag(materialId) {
  if (materialId === 'rock_bedrock' || materialId === 'rock_coastal' || materialId === 'seabed_rock') return 1
  if (materialId === 'rock_eroded') return 0.45
  return 0
}

export class MaterialLibrary {
  constructor(options) {
    this.options = options
    this.entries = new Map()
    this.bitmaps = new Map()
    this.textures = new Map()
    this.materials = new Map()
    this.canvas = null
  }

  async init() {
    const url = resolveLibraryUrl(this.options.base, this.options.origin, 'materials/index.json')
    const index = await fetchJson(url, this.options)
    if (index.schemaVersion !== 1 || !Array.isArray(index.materials)) throw new Error('فهرس الخامات غير صالح.')
    for (const entry of index.materials) this.entries.set(entry.id, entry)
    this.version = index.libraryVersion
    return this
  }

  async loadModernUrbanMaterials(version = 'v4') {
    if (version === 'v5') await this.loadModernUrbanMaterials('v4')
    if (!['v4', 'v5'].includes(version)) throw new Error('إصدار خامات المدينة غير معروف.')
    if (!this.modernUrbanMaterials) this.modernUrbanMaterials = new Map()
    if (!this.modernUrbanMaterials.has(version)) {
      const url = resolveLibraryUrl(this.options.base, this.options.origin, `materials/index-modern-urban-${version}.json`)
      const promise = fetchJson(url, this.options).then((index) => {
        if (index.schemaVersion !== 1 || !Array.isArray(index.materials)) {
          throw new Error('فهرس خامات المدينة الحديثة غير صالح.')
        }
        for (const entry of index.materials) {
          if (entry.id.startsWith('modern_') && entry.id.endsWith(`_${version}`)) this.entries.set(entry.id, entry)
        }
      })
      this.modernUrbanMaterials.set(version, promise)
      promise.catch(() => this.modernUrbanMaterials.delete(version))
    }
    return this.modernUrbanMaterials.get(version)
  }

  entry(id) {
    const entry = this.entries.get(id)
    if (!entry) throw new Error(`الخامة ${id} غير موجودة في مكتبة الخامات.`)
    return entry
  }

  list(category) {
    return [...this.entries.values()].filter((entry) => !category || entry.category === category)
  }

  async bitmap(id, file) {
    const key = `${id}/${file}`
    if (!this.bitmaps.has(key)) {
      const entry = this.entry(id)
      const record = entry.files.find((item) => item.path === file)
      if (!record) throw new Error(`الملف ${file} غير مدرج للخامة ${id}.`)
      const promise = (async () => {
        const url = resolveLibraryUrl(this.options.base, this.options.origin, `materials/${id}/${file}`)
        const data = await fetchVerified(url, record, this.options)
        return globalThis.createImageBitmap(new globalThis.Blob([data], { type: 'image/png' }),
          { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
      })()
      this.bitmaps.set(key, promise)
      promise.catch(() => this.bitmaps.delete(key))
    }
    return this.bitmaps.get(key)
  }

  async pixels(id, file, size) {
    const bitmap = await this.bitmap(id, file)
    if (!this.canvas) {
      this.canvas = document.createElement('canvas')
      this.context = this.canvas.getContext('2d', { willReadFrequently: true })
    }
    this.canvas.width = size
    this.canvas.height = size
    this.context.imageSmoothingQuality = 'high'
    this.context.clearRect(0, 0, size, size)
    this.context.drawImage(bitmap, 0, 0, size, size)
    return this.context.getImageData(0, 0, size, size).data
  }

  /** Build the two DataArrayTextures used by the terrain shader for up to eight layers. */
  async layerArrays(layers, resolution = 512) {
    const depth = 8
    const albedo = new Uint8Array(resolution * resolution * 4 * depth)
    const normal = new Uint8Array(resolution * resolution * 4 * depth)
    const info = []
    for (let i = 0; i < depth; i += 1) {
      const layer = layers[i]
      if (!layer) {
        info.push(null)
        continue
      }
      const entry = this.entry(layer.material)
      const [base, norm, hrm] = [
        await this.pixels(layer.material, 'basecolor.png', resolution),
        await this.pixels(layer.material, 'normal.png', resolution),
        await this.pixels(layer.material, 'hrm.png', resolution),
      ]
      packLayerPixels(base, norm, hrm, albedo, normal, i * resolution * resolution * 4)
      info.push({
        material: layer.material,
        tileMeters: layer.tileMeters,
        normalStrength: Math.min(2.5, entry.tileMeters / layer.tileMeters) * 1.15,
        wetDarkening: entry.wetDarkening ?? 0.3,
        rock: rockFlag(layer.material),
        meanColor: entry.meanColor,
        meanRoughness: entry.meanRoughness,
      })
    }
    const make = (data, srgb) => {
      const texture = new THREE.DataArrayTexture(data, resolution, resolution, depth)
      texture.format = THREE.RGBAFormat
      texture.type = THREE.UnsignedByteType
      texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping
      texture.magFilter = THREE.LinearFilter
      texture.minFilter = THREE.LinearMipmapLinearFilter
      texture.generateMipmaps = true
      texture.anisotropy = 4
      texture.needsUpdate = true
      return texture
    }
    return { albedo: make(albedo, true), normal: make(normal, false), info, resolution }
  }

  async texture(id, file, srgb) {
    const key = `${id}/${file}`
    if (!this.textures.has(key)) {
      const promise = this.bitmap(id, file).then((bitmap) => {
        const texture = new THREE.Texture(bitmap)
        texture.flipY = false
        texture.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
        texture.wrapS = texture.wrapT = THREE.RepeatWrapping
        texture.magFilter = THREE.LinearFilter
        texture.minFilter = THREE.LinearMipmapLinearFilter
        texture.generateMipmaps = true
        texture.anisotropy = 4
        texture.needsUpdate = true
        return texture
      })
      this.textures.set(key, promise)
    }
    return this.textures.get(key)
  }

  /**
   * Standard PBR material from the library maps (shared, cached by id+variant).
   * hrm.png follows the glTF layout: G roughness, B metallic, R height.
   */
  async standard(id, { variant = '', displacement = false, transparent = false, decal = false } = {}) {
    const key = `${id}|${variant}|${displacement}|${transparent}|${decal}`
    if (!this.materials.has(key)) {
      const promise = (async () => {
        const entry = this.entry(id)
        const [map, normalMap, hrm] = await Promise.all([
          this.texture(id, 'basecolor.png', true),
          this.texture(id, 'normal.png', false),
          this.texture(id, 'hrm.png', false),
        ])
        const material = new THREE.MeshStandardMaterial({
          map, normalMap, roughnessMap: hrm, metalnessMap: decal ? null : hrm,
          roughness: 1, metalness: decal ? 0 : 1, transparent: transparent || decal,
        })
        if (decal) {
          material.alphaMap = hrm
          material.depthWrite = false
          material.polygonOffset = true
          material.polygonOffsetFactor = -4
          material.polygonOffsetUnits = -4
          material.onBeforeCompile = (shader) => {
            shader.fragmentShader = shader.fragmentShader.replace('#include <alphamap_fragment>',
              'diffuseColor.a *= texture2D( alphaMap, vAlphaMapUv ).b;')
          }
          material.customProgramCacheKey = () => 'env-decal-v1'
        }
        if (displacement) {
          material.displacementMap = hrm
          material.displacementScale = entry.reliefMeters
          material.displacementBias = -entry.reliefMeters * 0.5
        }
        material.name = id
        material.normalScale.set(1, -1)
        material.userData.libraryId = id
        material.userData.tileMeters = entry.tileMeters
        return material
      })()
      this.materials.set(key, promise)
    }
    return this.materials.get(key)
  }

  dispose() {
    for (const promise of this.materials.values()) promise.then((material) => material.dispose()).catch(() => {})
    for (const promise of this.textures.values()) promise.then((texture) => texture.dispose()).catch(() => {})
    for (const promise of this.bitmaps.values()) promise.then((bitmap) => bitmap.close()).catch(() => {})
    this.materials.clear()
    this.textures.clear()
    this.bitmaps.clear()
  }
}
