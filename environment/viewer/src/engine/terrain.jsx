import * as THREE from 'three'
import { NODE_CELLS, nodeKey, nodeTile, selectNodes } from './quadtree.jsx'

const V = NODE_CELLS + 1
const GRID_VERTS = V * V
const VERTS = GRID_VERTS + 4 * V

function buildIndex() {
  const indices = []
  for (let row = 0; row < NODE_CELLS; row += 1) {
    for (let col = 0; col < NODE_CELLS; col += 1) {
      const a = row * V + col
      const b = a + V
      const d = a + 1
      const c = b + 1
      indices.push(a, b, d, b, c, d)
    }
  }
  const north = GRID_VERTS
  const south = north + V
  const west = south + V
  const east = west + V
  for (let i = 0; i < NODE_CELLS; i += 1) {
    const n0 = i
    const n1 = i + 1
    indices.push(n0, n1, north + i, n1, north + i + 1, north + i)
    const s0 = NODE_CELLS * V + i
    const s1 = s0 + 1
    indices.push(s0, south + i, s1, s1, south + i, south + i + 1)
    const w0 = i * V
    const w1 = (i + 1) * V
    indices.push(w0, west + i, w1, w1, west + i, west + i + 1)
    const e0 = i * V + NODE_CELLS
    const e1 = (i + 1) * V + NODE_CELLS
    indices.push(e0, e1, east + i, e1, east + i + 1, east + i)
  }
  return new THREE.BufferAttribute(new Uint16Array(indices), 1)
}

export const NODE_TRIANGLES = (NODE_CELLS * NODE_CELLS + 4 * NODE_CELLS) * 2

/**
 * Fill node vertex data from the tile store.
 * Returns { minY, maxY, provisional } and writes local positions and normals.
 */
export function fillNodeData(store, manifest, node, positions, normals, scratch) {
  const tile = nodeTile(manifest, node)
  const step = node.size / NODE_CELLS
  const ring = V + 2
  const heights = scratch
  const resident = store.has(tile.level, tile.tx, tile.tz)
  const half = store.half
  for (let row = -1; row <= V; row += 1) {
    for (let col = -1; col <= V; col += 1) {
      let height = resident ? store.nodeHeight(tile.level, tile.cx + col * tile.stride, tile.cz + row * tile.stride) : NaN
      if (Number.isNaN(height)) {
        const x = Math.max(-half, Math.min(half, node.x + col * step))
        const z = Math.max(-half, Math.min(half, node.z + row * step))
        height = store.sample(x, z, resident ? tile.level : tile.level + 1)
        if (height === null) height = store.sample(x, z) ?? store.minHeight
      }
      heights[(row + 1) * ring + col + 1] = height
    }
  }
  let minY = Infinity
  let maxY = -Infinity
  const inv = 1 / (2 * step)
  for (let row = 0; row < V; row += 1) {
    for (let col = 0; col < V; col += 1) {
      const center = (row + 1) * ring + col + 1
      const height = heights[center]
      const index = (row * V + col) * 3
      positions[index] = col * step
      positions[index + 1] = height
      positions[index + 2] = row * step
      const dx = (heights[center + 1] - heights[center - 1]) * inv
      const dz = (heights[center + ring] - heights[center - ring]) * inv
      const length = Math.hypot(dx, dz, 1)
      normals[index] = -dx / length
      normals[index + 1] = 1 / length
      normals[index + 2] = -dz / length
      if (height < minY) minY = height
      if (height > maxY) maxY = height
    }
  }
  const drop = Math.max(2, step * 1.25)
  const copy = (target, source) => {
    const t = (GRID_VERTS + target) * 3
    const s = source * 3
    positions[t] = positions[s]
    positions[t + 1] = positions[s + 1] - drop
    positions[t + 2] = positions[s + 2]
    normals[t] = normals[s]
    normals[t + 1] = normals[s + 1]
    normals[t + 2] = normals[s + 2]
  }
  for (let i = 0; i < V; i += 1) {
    copy(i, i)
    copy(V + i, NODE_CELLS * V + i)
    copy(2 * V + i, i * V)
    copy(3 * V + i, i * V + NODE_CELLS)
  }
  return { minY, maxY, provisional: !resident }
}

export class Terrain {
  constructor({ manifest, store, material, splitFactor = 1.6, maxNodes = 260 }) {
    this.manifest = manifest
    this.store = store
    this.material = material
    this.splitFactor = splitFactor
    this.maxNodes = maxNodes
    this.group = new THREE.Group()
    this.group.name = 'ENV_terrain'
    this.index = buildIndex()
    this.nodes = new Map()
    this.pool = []
    this.scratch = new Float32Array((V + 2) * (V + 2))
    this.dirty = new Set()
    this.onNodeRender = null
    this.stats = { nodes: 0, triangles: 0, provisional: 0, built: 0 }
    this.unsubscribe = store.onTile((level, tx, tz) => {
      for (const [key, entry] of this.nodes) {
        if (entry.tile.level === level && entry.tile.tx === tx && entry.tile.tz === tz) this.dirty.add(key)
      }
    })
  }

  acquireGeometry() {
    const pooled = this.pool.pop()
    if (pooled) return pooled
    const geometry = new THREE.BufferGeometry()
    geometry.setIndex(this.index)
    geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(VERTS * 3), 3))
    geometry.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(VERTS * 3), 3))
    geometry.boundingSphere = new THREE.Sphere()
    geometry.boundingBox = new THREE.Box3()
    return geometry
  }

  fill(entry) {
    const geometry = entry.mesh.geometry
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    const info = fillNodeData(this.store, this.manifest, entry.node, position.array, normal.array, this.scratch)
    position.needsUpdate = true
    normal.needsUpdate = true
    const size = entry.node.size
    const drop = Math.max(2, size / NODE_CELLS * 1.25)
    geometry.boundingBox.min.set(0, info.minY - drop, 0)
    geometry.boundingBox.max.set(size, info.maxY, size)
    geometry.boundingBox.getBoundingSphere(geometry.boundingSphere)
    entry.provisional = info.provisional
    entry.minY = info.minY
    entry.maxY = info.maxY
    this.stats.built += 1
  }

  update(eye) {
    const selected = selectNodes(this.manifest, eye, { splitFactor: this.splitFactor, maxNodes: this.maxNodes })
    const wanted = new Map()
    const wantedTiles = new Set()
    for (const node of selected) {
      const key = nodeKey(node.level, node.ix, node.iz)
      wanted.set(key, node)
      if (node.level < this.manifest.levels) {
        const tile = nodeTile(this.manifest, node)
        wantedTiles.add(this.store.key(tile.level, tile.tx, tile.tz))
        if (!this.store.has(tile.level, tile.tx, tile.tz)) {
          this.store.request(tile.level, tile.tx, tile.tz, node.distance).catch(() => {})
        }
      }
    }
    this.store.prune((level, tx, tz) => wantedTiles.has(this.store.key(level, tx, tz)))
    for (const [key, entry] of this.nodes) {
      if (!wanted.has(key)) {
        this.group.remove(entry.mesh)
        this.pool.push(entry.mesh.geometry)
        this.nodes.delete(key)
        this.dirty.delete(key)
      }
    }
    let provisional = 0
    for (const [key, node] of wanted) {
      let entry = this.nodes.get(key)
      if (!entry) {
        const mesh = new THREE.Mesh(this.acquireGeometry(), this.material)
        mesh.position.set(node.x, 0, node.z)
        mesh.matrixAutoUpdate = false
        mesh.updateMatrix()
        mesh.receiveShadow = true
        mesh.userData.level = node.level
        entry = { node, mesh, tile: nodeTile(this.manifest, node), provisional: false }
        if (this.onNodeRender) mesh.onBeforeRender = () => this.onNodeRender(entry)
        this.fill(entry)
        this.nodes.set(key, entry)
        this.group.add(mesh)
      } else if (this.dirty.has(key)) {
        this.fill(entry)
        this.dirty.delete(key)
      }
      if (entry.provisional) provisional += 1
    }
    this.stats.nodes = this.nodes.size
    this.stats.triangles = this.nodes.size * NODE_TRIANGLES
    this.stats.provisional = provisional
    return this.stats
  }

  setNodeRenderHook(hook) {
    this.onNodeRender = hook
    for (const entry of this.nodes.values()) {
      entry.mesh.onBeforeRender = hook ? () => hook(entry) : () => {}
    }
  }

  dispose() {
    this.unsubscribe()
    for (const entry of this.nodes.values()) {
      this.group.remove(entry.mesh)
      entry.mesh.geometry.dispose()
    }
    for (const geometry of this.pool) geometry.dispose()
    this.nodes.clear()
    this.pool = []
  }
}
