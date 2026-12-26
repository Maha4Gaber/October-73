import * as THREE from 'three'
import { buildBridgeDeck, buildDecalStrip, buildJunctionPatches, buildRibbon, buildSidewalks, chainage } from './roadGeometry.jsx'

const DECAL_MATERIALS = { tire_tracks: 'decal_tire_tracks', footprints: 'decal_footprints', crosswalk: 'decal_crosswalk',
  parking: 'decal_parking', cracks: 'decal_cracks', stain: 'decal_stain' }

function meshFrom(data, material, { uv = true } = {}) {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(
    data.positions instanceof Float32Array ? data.positions : new Float32Array(data.positions), 3))
  if (uv && data.uvs) {
    geometry.setAttribute('uv', new THREE.BufferAttribute(
      data.uvs instanceof Float32Array ? data.uvs : new Float32Array(data.uvs), 2))
  }
  geometry.setIndex(data.indices)
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
  const mesh = new THREE.Mesh(geometry, material)
  mesh.receiveShadow = true
  return mesh
}

const CHUNK_POINTS = 128
const MARKING_STYLES = {
  none: 0, road: 1, runway: 2, taxiway: 3,
}

function markingStyle(road) {
  if (!road.markings) return 'none'
  if (road.class === 'runway') return 'runway'
  if (road.class === 'taxiway') return 'taxiway'
  return 'road'
}

function patchRoadMaterial(material, style) {
  const uniforms = { uMarking: { value: MARKING_STYLES[style] }, uLift: { value: 1 } }
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uLift;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        {
          vec3 roadWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
          transformed.y += uLift * clamp((distance(cameraPosition, roadWorld) - 120.0) * 0.0035, 0.0, 8.0);
        }`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uMarking;
        // Integrate the painted interval over a pixel instead of expanding thin lines at distance.
        float stripe(float offset, float radius, float pixel) {
          return max(0.0, min(offset + pixel * 0.5, radius) - max(offset - pixel * 0.5, -radius)) / pixel;
        }
        float dashCoverage(float phase) {
          float span = max(fwidth(phase), 0.00001);
          vec2 ends = phase + vec2(-0.5, 0.5) * span;
          vec2 integral = floor(ends) * 0.5 + min(fract(ends), vec2(0.5));
          return (integral.y - integral.x) / span;
        }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        if (uMarking > 0.5) {
          vec2 ruv = vMapUv;
          float paint = 0.0;
          vec3 paintColor = vec3(0.86, 0.86, 0.82);
          float aa = max(fwidth(ruv.x), 0.00001);
          float offset = ruv.x - 0.5;
          if (uMarking < 1.5) {
            paint = stripe(offset, 0.012, aa) * dashCoverage(ruv.y * 0.5);
            paint += stripe(abs(offset) - 0.455, 0.011, aa);
          } else if (uMarking < 2.5) {
            paint = stripe(offset, 0.01, aa) * dashCoverage(ruv.y * 0.1);
            paint += stripe(abs(offset) - 0.47, 0.008, aa);
          } else {
            paint = stripe(offset, 0.012, aa);
            paintColor = vec3(0.86, 0.68, 0.12);
          }
          paint *= step(0.0, ruv.x) * step(ruv.x, 1.0);
          float wear = smoothstep(0.02, 0.2, dot(diffuseColor.rgb, vec3(0.6)));
          diffuseColor.rgb = mix(diffuseColor.rgb, paintColor, paint * (0.55 + 0.4 * wear));
        }`)
  }
  material.customProgramCacheKey = () => `env-road-${style}`
  material.userData.roadUniforms = uniforms
  return material
}

/** Road ribbons, bridge decks and draped surface decals. */
export class RoadSystem {
  constructor({ roadsData, library, store, junctions = [] }) {
    this.junctions = junctions
    this.extras = []
    this.roads = roadsData.roads
    this.decals = roadsData.decals ?? []
    this.library = library
    this.store = store
    this.group = new THREE.Group()
    this.group.name = 'ENV_roads'
    this.decalGroup = new THREE.Group()
    this.decalGroup.name = 'ENV_surface_decals'
    this.materials = new Map()
    this.chunks = []
    this.decalMeshes = new Map()
    this.decalMaterials = new Map()
    this.maxDistance = 3200
    this.stats = { chunks: 0, visible: 0, decals: 0 }
  }

  async material(id, style) {
    const key = `${id}|${style}`
    if (!this.materials.has(key)) {
      const base = await this.library.standard(id)
      const material = base.clone()
      material.vertexColors = true
      material.transparent = true
      material.depthWrite = false
      material.polygonOffset = true
      material.polygonOffsetFactor = -2
      material.polygonOffsetUnits = -2
      patchRoadMaterial(material, style)
      this.materials.set(key, material)
    }
    return this.materials.get(key)
  }

  /** Opaque library material lifted above the terrain platform (sidewalks, patches, decks). */
  async plain(id, doubleSided = false) {
    const key = `plain|${id}|${doubleSided}`
    if (!this.materials.has(key)) {
      const material = (await this.library.standard(id)).clone()
      material.polygonOffset = true
      material.polygonOffsetFactor = -3
      material.polygonOffsetUnits = -3
      if (doubleSided) material.side = THREE.DoubleSide
      this.materials.set(key, material)
    }
    return this.materials.get(key)
  }

  async build() {
    for (const road of this.roads) {
      const entry = this.library.entry(road.material)
      const material = await this.material(road.material, markingStyle(road))
      const stations = chainage(road.points)
      for (let start = 0; start < road.points.length - 1; start += CHUNK_POINTS) {
        const end = Math.min(road.points.length - 1, start + CHUNK_POINTS)
        const data = buildRibbon(road, start, end, entry.tileMeters, stations, { shoulders: !road.sidewalk })
        if (road.sidewalk) {
          const paving = this.library.entry('pavement_tiles')
          const walk = meshFrom(buildSidewalks(road, start, end, paving.tileMeters, stations, road.curbHeight || 0.15),
            await this.plain('pavement_tiles'))
          walk.userData.road = road.id
          this.group.add(walk)
          this.chunks.push(walk)
        }
        const geometry = new THREE.BufferGeometry()
        geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
        geometry.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2))
        geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 4))
        geometry.setIndex(data.indices)
        geometry.computeVertexNormals()
        geometry.computeBoundingSphere()
        const mesh = new THREE.Mesh(geometry, material)
        mesh.renderOrder = 2
        mesh.receiveShadow = true
        mesh.userData.road = road.id
        this.group.add(mesh)
        this.chunks.push(mesh)
      }
    }
    for (const road of this.roads) {
      for (const [from, to] of road.bridges ?? []) {
        if (to - from < 1) continue
        const deck = meshFrom(buildBridgeDeck(road, Math.max(0, from - 1), Math.min(road.points.length - 1, to + 1)),
          await this.plain('concrete_cast', true), { uv: false })
        deck.castShadow = true
        deck.userData.bridge = road.id
        this.group.add(deck)
        this.extras.push(deck)
      }
    }
    if (this.junctions.length) {
      const asphalt = this.library.entry('asphalt_road')
      const patches = buildJunctionPatches(this.junctions, asphalt.tileMeters)
      const add = async (data, materialId, order) => {
        if (!data.indices.length) return
        const mesh = meshFrom(data, await this.plain(materialId))
        mesh.renderOrder = order
        this.group.add(mesh)
        this.extras.push(mesh)
      }
      await add(patches.asphalt, 'asphalt_road', 3)
      await add(patches.island, 'grass_lawn', 3)
      await add(patches.kerb, 'concrete_cast', 3)
    }
    this.stats.chunks = this.chunks.length
    return this
  }

  /** Build or refresh decal strips near the camera once fine terrain is resident. */
  async updateDecals(camera, radius = 420) {
    const sample = (x, z) => this.store.sampleLevel(0, x, z) ?? this.store.sampleLevel(1, x, z)
    for (let index = 0; index < this.decals.length; index += 1) {
      const decal = this.decals[index]
      const near = decal.points.some((point, i) => i % 8 === 0 &&
        Math.hypot(point[0] - camera.position.x, point[1] - camera.position.z) < radius)
      const existing = this.decalMeshes.get(index)
      if (!near) {
        if (existing) {
          this.decalGroup.remove(existing)
          existing.geometry.dispose()
          this.decalMeshes.delete(index)
        }
        continue
      }
      if (existing && existing.userData.complete) continue
      const materialId = DECAL_MATERIALS[decal.type]
      if (!materialId || !this.library.entries.has(materialId)) continue
      if (!this.decalMaterials.has(materialId)) {
        this.decalMaterials.set(materialId, await this.library.standard(materialId, { decal: true }))
      }
      const material = this.decalMaterials.get(materialId)
      const data = buildDecalStrip(decal.points, decal.width, sample, this.library.entry(materialId).tileMeters)
      if (data.indices.length === 0) continue
      const geometry = new THREE.BufferGeometry()
      geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
      geometry.setAttribute('uv', new THREE.BufferAttribute(data.uvs, 2))
      geometry.setIndex(data.indices)
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      if (existing) {
        this.decalGroup.remove(existing)
        existing.geometry.dispose()
      }
      const mesh = new THREE.Mesh(geometry, material)
      mesh.renderOrder = 3
      mesh.userData.complete = data.positions.length / 3 >= decal.points.length * 5
      this.decalGroup.add(mesh)
      this.decalMeshes.set(index, mesh)
    }
    this.stats.decals = this.decalMeshes.size
  }

  update(camera) {
    let visible = 0
    for (const mesh of this.chunks) {
      const sphere = mesh.geometry.boundingSphere
      mesh.visible = sphere.center.distanceTo(camera.position) - sphere.radius < this.maxDistance
      if (mesh.visible) visible += 1
    }
    this.stats.visible = visible
  }

  setVisible(visible) { this.group.visible = visible }

  setDecalsVisible(visible) { this.decalGroup.visible = visible }

  dispose() {
    for (const mesh of this.chunks) mesh.geometry.dispose()
    for (const mesh of this.extras) mesh.geometry.dispose()
    for (const mesh of this.decalMeshes.values()) mesh.geometry.dispose()
    for (const material of this.materials.values()) material.dispose()
  }
}
