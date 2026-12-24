import * as THREE from 'three'

/**
 * Strata band tops (metres) at a point, following the dipping layers.
 * Returns [{ id, color, bottom, top }] from deepest to the ground surface.
 */
export function strataColumn(geology, x, z, groundHeight, floor) {
  const dip = geology?.dipPerMetre ?? [0, 0]
  const shift = x * dip[0] + z * dip[1]
  const strata = geology?.strata?.length ? geology.strata : [{ id: 'undivided', color: '#8a7a6a', top: 1e9 }]
  const column = []
  let bottom = floor
  for (const layer of strata) {
    const top = Math.min(groundHeight, layer.top - shift)
    if (top > bottom) {
      column.push({ id: layer.id, color: layer.color, bottom, top })
      bottom = top
    }
    if (bottom >= groundHeight) break
  }
  if (bottom < groundHeight) {
    const last = strata[strata.length - 1]
    column.push({ id: last.id, color: last.color, bottom, top: groundHeight })
  }
  return column
}

/**
 * Vertical geological section along a line: bedrock strata with a surficial
 * soil band coloured by the dominant terrain layer.  Used with a clipping
 * plane so the terrain is cut away in front of the section.
 */
export function buildSection({ geology, sampleHeight, layerAt, layerColors, from, to, step, floor, soilDepth = 2.5 }) {
  const length = Math.hypot(to.x - from.x, to.z - from.z)
  const count = Math.max(2, Math.ceil(length / step) + 1)
  const positions = []
  const colors = []
  const indices = []
  const color = new THREE.Color()
  const stations = []
  for (let i = 0; i < count; i += 1) {
    const t = i / (count - 1)
    const x = from.x + (to.x - from.x) * t
    const z = from.z + (to.z - from.z) * t
    const ground = sampleHeight(x, z)
    if (ground === null) { stations.push(null); continue }
    const soilTop = ground
    const rockTop = ground - soilDepth
    const column = strataColumn(geology, x, z, rockTop, floor)
    const layer = layerAt ? layerAt(x, z) : null
    column.push({ id: 'soil', color: layer !== null && layerColors[layer] ? layerColors[layer] : '#b59a6d',
      bottom: rockTop, top: soilTop })
    stations.push({ x, z, column })
  }
  for (let i = 0; i < count - 1; i += 1) {
    const a = stations[i]
    const b = stations[i + 1]
    if (!a || !b) continue
    const ids = new Set([...a.column.map((band) => band.id), ...b.column.map((band) => band.id)])
    for (const id of ids) {
      const bandA = a.column.find((band) => band.id === id)
      const bandB = b.column.find((band) => band.id === id)
      const left = bandA ?? { ...bandB, bottom: bandB.bottom, top: bandB.bottom }
      const right = bandB ?? { ...bandA, bottom: bandA.bottom, top: bandA.bottom }
      const base = positions.length / 3
      positions.push(a.x, left.bottom, a.z, a.x, left.top, a.z, b.x, right.bottom, b.z, b.x, right.top, b.z)
      color.set((bandA ?? bandB).color)
      const shade = id === 'soil' ? 1 : 0.86 + 0.14 * Math.sin(i * 0.9)
      for (let k = 0; k < 4; k += 1) colors.push(color.r * shade, color.g * shade, color.b * shade)
      indices.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
    }
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors), indices, stations }
}

/** Cutaway view: clipping plane plus the section wall. */
export class Cutaway {
  constructor(renderer) {
    this.renderer = renderer
    this.group = new THREE.Group()
    this.group.name = 'ENV_cutaway'
    this.plane = new THREE.Plane()
    this.mesh = null
    this.active = false
  }

  show(world, centre, angle = 0.35, length = 900) {
    this.hide()
    const dir = new THREE.Vector3(Math.cos(angle), 0, Math.sin(angle))
    const from = { x: centre.x - dir.x * length / 2, z: centre.z - dir.z * length / 2 }
    const to = { x: centre.x + dir.x * length / 2, z: centre.z + dir.z * length / 2 }
    const half = world.manifest.extentMeters / 2
    for (const point of [from, to]) {
      point.x = THREE.MathUtils.clamp(point.x, -half, half)
      point.z = THREE.MathUtils.clamp(point.z, -half, half)
    }
    const colors = world.layerInfo.map((info) => (info
      ? `#${new THREE.Color().setRGB(info.meanColor[0], info.meanColor[1], info.meanColor[2], THREE.SRGBColorSpace).getHexString()}`
      : null))
    const data = buildSection({
      geology: world.features.geology, sampleHeight: (x, z) => world.store.sample(x, z),
      layerAt: (x, z) => world.collision.layerAt(x, z)?.layer ?? null, layerColors: colors,
      from, to, step: world.manifest.spacingMeters, floor: world.manifest.height.min - 60,
    })
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(data.positions, 3))
    geometry.setAttribute('color', new THREE.BufferAttribute(data.colors, 3))
    geometry.setIndex(data.indices)
    geometry.computeBoundingSphere()
    this.mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))
    const normal = new THREE.Vector3(-dir.z, 0, dir.x)
    this.mesh.position.copy(normal).multiplyScalar(0.08)
    this.group.add(this.mesh)
    this.plane.setFromNormalAndCoplanarPoint(normal, new THREE.Vector3(centre.x, 0, centre.z))
    this.renderer.clippingPlanes = [this.plane]
    this.active = true
    this.normal = normal
    this.centre = { ...centre }
    this.length = length
    return { from, to, normal }
  }

  hide() {
    if (this.mesh) {
      this.group.remove(this.mesh)
      this.mesh.geometry.dispose()
      this.mesh.material.dispose()
      this.mesh = null
    }
    this.renderer.clippingPlanes = []
    this.active = false
  }

  dispose() { this.hide() }
}
