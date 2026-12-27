import { describe, expect, it, vi } from 'vitest'
import { listPublishedIds, openDiskCollision, openDiskDataset, readPublicJson } from './diskDataset.jsx'
import { NODE_CELLS, nodeSize, nodeTile, rootLevel, selectNodes } from './quadtree.jsx'
import { loadEnvironmentIndex, resolveLibraryUrl, validateManifest } from './dataset.jsx'
import { clipRoad } from './roadGeometry.jsx'

const SAMPLE = 'desert-mixed'

describe('dataset contract', () => {
  it('keeps existing environments available if a supplemental city index is unavailable', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    try {
      const fetchImpl = async (url) => {
        if (url.endsWith('index-modern-urban-v5.json')) return { ok: false, status: 404 }
        const id = url.endsWith('index-modern-urban-v4.json') ? 'modern-urban-master-v4' : 'desert'
        return { ok: true, json: async () => ({ schemaVersion: 1, environments: [{ id }] }) }
      }
      const entries = await loadEnvironmentIndex({ base: '/environment-lab/', origin: 'http://localhost', fetchImpl })
      expect(entries.map((entry) => entry.id)).toEqual(['desert', 'modern-urban-master-v4'])
      expect(warn).toHaveBeenCalledOnce()
    } finally {
      warn.mockRestore()
    }
  })

  it.each(listPublishedIds())('verifies every published file of %s, including JSON metadata', async (id) => {
    const dataset = await openDiskDataset(id, { verify: true })
    try {
      for (const record of dataset.manifest.files) await dataset.read(record.path)
      const entry = readPublicJson('environments/index.json').environments.find((item) => item.id === id)
      expect(entry.bytes).toBe(dataset.manifest.files.reduce((sum, record) => sum + record.bytes, 0))
    } finally {
      dataset.store.dispose()
    }
  }, 30000)

  it('rejects unsafe library paths', () => {
    for (const path of ['../secret.json', 'environments/../../x.bin', '/abs.json', 'environments/a/b.exe']) {
      expect(() => resolveLibraryUrl('/environment-lab/', 'http://127.0.0.1:5183', path)).toThrow()
    }
    expect(resolveLibraryUrl('/environment-lab/', 'http://127.0.0.1:5183', 'environments/desert/manifest.json'))
      .toBe('http://127.0.0.1:5183/environment-lab/environments/desert/manifest.json')
  })

  it('rejects manifests that break the tile pyramid contract', () => {
    const manifest = readPublicJson(`environments/${SAMPLE}/manifest.json`)
    expect(() => validateManifest({ ...manifest, levels: manifest.levels + 1 })).toThrow()
    expect(() => validateManifest({ ...manifest, schemaVersion: 2 })).toThrow()
    expect(() => validateManifest({ ...manifest, layers: [] })).toThrow()
    expect(validateManifest(manifest).id).toBe(SAMPLE)
  })
})

describe('height tile pyramid', () => {
  it('verifies published file hashes and keeps neighbouring tiles watertight', async () => {
    const dataset = await openDiskDataset(SAMPLE, { verify: true })
    const { store, manifest } = dataset
    await store.ensureArea(0, -store.half, -store.half, store.half, store.half)
    const side = store.tilesPerSide(0)
    let maxGap = 0
    for (let tz = 0; tz < side; tz += 1) {
      for (let tx = 0; tx < side - 1; tx += 1) {
        const left = store.get(0, tx, tz)
        const right = store.get(0, tx + 1, tz)
        const top = store.get(0, tz, tx)
        const bottom = store.get(0, tz, tx + 1)
        for (let i = 0; i <= manifest.tileCells; i += 1) {
          maxGap = Math.max(maxGap, Math.abs(left[i * 257 + 256] - right[i * 257]),
            Math.abs(top[256 * 257 + i] - bottom[i]))
        }
      }
    }
    expect(maxGap).toBe(0)
    dataset.store.dispose()
  })

  it('keeps coarser levels as exact decimations of the finest level', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    const { store } = dataset
    await store.ensureArea(0, -store.half, -store.half, store.half, store.half)
    await store.ensureArea(1, -store.half, -store.half, store.half, store.half)
    let maxDifference = 0
    for (let cz = 0; cz <= 512; cz += 16) {
      for (let cx = 0; cx <= 512; cx += 16) {
        maxDifference = Math.max(maxDifference,
          Math.abs(store.nodeHeight(1, cx, cz) - store.nodeHeight(0, cx * 2, cz * 2)))
      }
    }
    expect(maxDifference).toBe(0)
    const top = store.levels - 1
    const scale = 1 << top
    expect(store.nodeHeight(top, 100, 60)).toBe(store.nodeHeight(0, 100 * scale, 60 * scale))
    store.dispose()
  })

  it('samples exactly at nodes, linearly inside triangles and reports slope', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    const { store } = dataset
    await store.ensureArea(0, -200, -200, 200, 200)
    const x = -store.half + 500 * store.spacing
    const z = -store.half + 520 * store.spacing
    expect(store.sample(x, z)).toBeCloseTo(store.nodeHeight(0, 500, 520), 6)
    const a = store.nodeHeight(0, 500, 520)
    const d = store.nodeHeight(0, 501, 520)
    const b = store.nodeHeight(0, 500, 521)
    expect(store.sample(x + 1, z + 1)).toBeCloseTo(a + 0.25 * (d - a) + 0.25 * (b - a), 5)
    expect(store.sample(store.half + 1, 0)).toBeNull()
    const surface = store.surface(x, z)
    expect(surface.normal.y).toBeGreaterThan(0)
    expect(Math.hypot(surface.normal.x, surface.normal.y, surface.normal.z)).toBeCloseTo(1, 6)
    store.dispose()
  })

  it('falls back to coarser resident data and streams finer tiles on request', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    const { store } = dataset
    expect(store.residentLevel(10, 10)).toBe(store.levels - 1)
    const coarse = store.sample(10, 10)
    expect(coarse).not.toBeNull()
    await store.ensureArea(0, 0, 0, 20, 20)
    expect(store.residentLevel(10, 10)).toBe(0)
    expect(Math.abs(store.sample(10, 10) - coarse)).toBeLessThan(25)
    await expect(store.request(0, 99, 0)).rejects.toThrow()
    store.dispose()
  })

  it('evicts least recently used tiles but never the top level', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    const { store } = dataset
    store.maxTiles = 4
    await store.ensureArea(0, -store.half, -store.half, store.half, store.half)
    expect(store.tiles.size).toBeLessThanOrEqual(4)
    expect(store.has(store.levels - 1, 0, 0)).toBe(true)
    expect(store.stats.evicted).toBeGreaterThan(0)
    store.dispose()
  })
})

describe('quadtree LOD selection', () => {
  it('tiles the whole world without gaps or overlaps at any camera position', () => {
    const manifest = readPublicJson('environments/desert/manifest.json')
    for (const eye of [{ x: 0, y: 400, z: 0, ground: 300 }, { x: 7900, y: 260, z: -7900, ground: 250 },
      { x: -3000, y: 9000, z: 2000, ground: 300 }]) {
      const nodes = selectNodes(manifest, eye)
      const area = nodes.reduce((sum, node) => sum + node.size * node.size, 0)
      expect(area).toBe(manifest.extentMeters ** 2)
      expect(nodes.length).toBeLessThanOrEqual(260)
      const keys = new Set(nodes.map((node) => `${node.level}:${node.ix}:${node.iz}`))
      expect(keys.size).toBe(nodes.length)
    }
  })

  it('refines near the camera and stays coarse far away', () => {
    const manifest = readPublicJson('environments/desert/manifest.json')
    const nodes = selectNodes(manifest, { x: 100, y: 302, z: 100, ground: 300 })
    const near = nodes.find((node) => node.x <= 100 && node.z <= 100 && node.x + node.size > 100 && node.z + node.size > 100)
    expect(near.level).toBe(0)
    expect(near.size).toBe(NODE_CELLS * manifest.spacingMeters)
    expect(Math.max(...nodes.map((node) => node.level))).toBeGreaterThanOrEqual(4)
    const high = selectNodes(manifest, { x: 100, y: 6000, z: 100, ground: 300 })
    expect(Math.min(...high.map((node) => node.level))).toBeGreaterThan(2)
  })

  it('maps nodes to height tiles consistently', () => {
    const manifest = readPublicJson('environments/desert/manifest.json')
    const top = rootLevel(manifest)
    expect(nodeSize(manifest, top)).toBe(manifest.extentMeters)
    const root = nodeTile(manifest, { level: top, ix: 0, iz: 0 })
    expect(root).toMatchObject({ level: manifest.levels - 1, tx: 0, tz: 0, cx: 0, cz: 0 })
    expect(root.stride * NODE_CELLS).toBe(manifest.tileCells)
    const fine = nodeTile(manifest, { level: 0, ix: 17, iz: 9 })
    expect(fine).toMatchObject({ level: 0, stride: 1, tx: 2, tz: 1, cx: 17 * 32, cz: 9 * 32 })
  })
})

describe('roads, collision and vehicle support on published data', () => {
  it('drives every road of the sample variant without terrain breaking through the deck', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    await dataset.store.ensureArea(0, -dataset.store.half, -dataset.store.half, dataset.store.half, dataset.store.half)
    const collision = await openDiskCollision(dataset, { withInstances: false })
    expect(dataset.roadsData.roads.length).toBeGreaterThan(1)
    dataset.roadsData.roads.forEach((road, index) => {
      const report = collision.driveRoad(index)
      expect(report.samples).toBeGreaterThan(5)
      expect(report.missing).toBe(0)
      expect(report.maxTerrainAboveDeck).toBeLessThanOrEqual(0.02)
      expect(report.maxGrade).toBeLessThanOrEqual(0.16)
      expect(report.maxRollDeg).toBeLessThan(6)
      expect(report.ok).toBe(true)
    })
    dataset.store.dispose()
  })

  it('reports road and soil support and blocks unwalkable slopes', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    const { store } = dataset
    await store.ensureArea(0, -store.half, -store.half, store.half, store.half)
    const collision = await openDiskCollision(dataset, { withInstances: false })
    const road = dataset.roadsData.roads[0]
    const point = road.points[Math.floor(road.points.length / 2)]
    const onRoad = collision.surface(point[0], point[2])
    expect(onRoad.kind).toBe('road')
    expect(onRoad.friction).toBe(road.friction)
    let soil = null
    for (let x = -1800; x < 1800 && !soil; x += 37) {
      const candidate = collision.surface(x, 1500)
      if (candidate && candidate.kind === 'terrain') soil = candidate
    }
    expect(soil.friction).toBeGreaterThan(0.2)
    expect(soil.friction).toBeLessThan(1)
    expect(Number.isInteger(soil.layer)).toBe(true)
    let steep = null
    let steepest = 0
    for (let z = -store.half + 20; z < store.half - 20; z += 8) {
      for (let x = -store.half + 20; x < store.half - 20; x += 8) {
        const slope = store.surface(x, z).slopeRadians
        if (slope > steepest && !collision.roadIndex.query(x, z)) { steepest = slope; steep = { x, z } }
      }
    }
    expect(steepest * 180 / Math.PI).toBeGreaterThan(52)
    const surface = store.surface(steep.x, steep.z)
    const length = Math.hypot(surface.normal.x, surface.normal.z)
    const uphill = { x: -surface.normal.x / length, z: -surface.normal.z / length }
    const moved = collision.move({ x: steep.x - uphill.x * 3, z: steep.z - uphill.z * 3 }, uphill.x * 8, uphill.z * 8)
    expect(moved.blocked).toBe('slope')
    const edge = collision.move({ x: store.half - 1, z: 0 }, 5, 0)
    expect(edge.blocked).toBe('edge')
    store.dispose()
  })

  it('clips roads to an extraction rectangle and keeps source references', async () => {
    const dataset = await openDiskDataset(SAMPLE)
    const road = dataset.roadsData.roads[0]
    const pieces = clipRoad(road, { minX: -600, maxX: 600, minZ: -2048, maxZ: 2048 })
    expect(pieces.length).toBeGreaterThan(0)
    for (const piece of pieces) {
      expect(piece.sourceRoad).toBe(road.id)
      expect(piece.points.every((point) => point[0] >= -600 && point[0] <= 600)).toBe(true)
      expect(piece.points[0]).toEqual(road.points[piece.sourceStartIndex])
    }
    dataset.store.dispose()
  })
})
