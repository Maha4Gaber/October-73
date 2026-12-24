import * as THREE from 'three'

const PATCH = 6
const SEGMENTS = 160

function patchGeometry(width, depth, segmentsX, segmentsZ, tileMeters, tiling) {
  const geometry = new THREE.PlaneGeometry(width, depth, segmentsX, segmentsZ)
  geometry.rotateX(-Math.PI / 2)
  const position = geometry.getAttribute('position')
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < position.count; i += 1) {
    uv.setXY(i, position.getX(i) / tileMeters * tiling, position.getZ(i) / tileMeters * tiling)
  }
  geometry.userData.patch = { width, depth, segmentsX, segmentsZ }
  return geometry
}

/**
 * Material sample stage: two close-up displaced patches (A and B), a
 * height-blended transition strip between them and a wide far-field plane.
 */
export class MaterialSample {
  constructor(library) {
    this.library = library
    this.group = new THREE.Group()
    this.group.name = 'ENV_material_samples'
    this.params = { wet: 0, roughness: 1, normal: 1, tiling: 1, blend: 0.5, displacement: 1 }
    this.items = []
    this.ids = [null, null]
    this.blendUniforms = { uBlendEdge: { value: 0.5 }, uBlendSoft: { value: 0.18 } }
  }

  async show(idA, idB) {
    this.clear()
    this.ids = [idA, idB || idA]
    const entries = this.ids.map((id) => this.library.entry(id))
    const bases = await Promise.all(this.ids.map((id) => this.library.standard(id, { displacement: true })))
    const make = (index, geometry, { displaced = true, blend = false } = {}) => {
      const material = bases[index].clone()
      material.normalScale = new THREE.Vector2(1, -1)
      if (!displaced) material.displacementMap = null
      if (blend) {
        material.transparent = true
        material.onBeforeCompile = (shader) => {
          Object.assign(shader.uniforms, this.blendUniforms)
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform float uBlendEdge;\nuniform float uBlendSoft;\nvarying float vBlendX;')
            .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
              {
                float blendHeight = texture2D(roughnessMap, vRoughnessMapUv).r;
                float blendT = vBlendX + (blendHeight - 0.5) * 0.35;
                diffuseColor.a *= smoothstep(uBlendEdge - uBlendSoft, uBlendEdge + uBlendSoft, blendT);
              }`)
          shader.vertexShader = shader.vertexShader
            .replace('#include <common>', '#include <common>\nvarying float vBlendX;')
            .replace('#include <begin_vertex>', `#include <begin_vertex>\nvBlendX = position.x / ${(PATCH * 2).toFixed(1)} + 0.5;`)
        }
        material.customProgramCacheKey = () => 'env-sample-blend'
      }
      const mesh = new THREE.Mesh(geometry, material)
      mesh.receiveShadow = true
      this.items.push({ mesh, material, entry: entries[index], index, displaced })
      this.group.add(mesh)
      return mesh
    }
    const near = (index) => patchGeometry(PATCH, PATCH, SEGMENTS, SEGMENTS, entries[index].tileMeters, this.params.tiling)
    make(0, near(0)).position.set(-PATCH / 2 - 0.15, 0, 0)
    make(1, near(1)).position.set(PATCH / 2 + 0.15, 0, 0)
    const strip = (index) => patchGeometry(PATCH * 2, PATCH, SEGMENTS, 80, entries[index].tileMeters, this.params.tiling)
    make(0, strip(0)).position.set(0, 0, -PATCH - 0.3)
    const overlay = make(1, strip(1), { blend: true })
    overlay.position.set(0, 0.002, -PATCH - 0.3)
    overlay.renderOrder = 2
    const far = (index) => patchGeometry(70, 140, 1, 1, entries[index].tileMeters, this.params.tiling)
    make(0, far(0), { displaced: false }).position.set(-35.2, -0.06, 0)
    make(1, far(1), { displaced: false }).position.set(35.2, -0.06, 0)
    this.apply()
    return this
  }

  apply() {
    const { wet, roughness, normal, displacement, blend } = this.params
    this.blendUniforms.uBlendEdge.value = 1 - blend
    for (const item of this.items) {
      const darkening = item.entry.wetDarkening ?? 0.3
      item.material.color.setScalar(1 - darkening * wet)
      item.material.roughness = THREE.MathUtils.clamp(roughness * (1 - 0.65 * wet), 0, 2)
      item.material.normalScale.set(normal, -normal)
      if (item.displaced) {
        item.material.displacementScale = item.entry.reliefMeters * displacement
        item.material.displacementBias = -item.entry.reliefMeters * displacement * 0.5
      }
    }
  }

  set(values) {
    const retile = values.tiling !== undefined && values.tiling !== this.params.tiling
    Object.assign(this.params, values)
    if (retile) {
      for (const item of this.items) {
        const patch = item.mesh.geometry.userData.patch
        const uv = item.mesh.geometry.getAttribute('uv')
        const position = item.mesh.geometry.getAttribute('position')
        for (let i = 0; i < position.count; i += 1) {
          uv.setXY(i, position.getX(i) / item.entry.tileMeters * this.params.tiling,
            position.getZ(i) / item.entry.tileMeters * this.params.tiling)
        }
        uv.needsUpdate = true
        item.mesh.geometry.userData.patch = patch
      }
    }
    this.apply()
  }

  clear() {
    for (const item of this.items) {
      this.group.remove(item.mesh)
      item.mesh.geometry.dispose()
      item.material.dispose()
    }
    this.items = []
  }

  dispose() { this.clear() }
}
