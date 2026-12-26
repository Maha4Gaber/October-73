import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { extractRegion } from './extraction.jsx'
import { createRegionWorld, regionTerrainGeometry } from './extractionGlb.jsx'
import { clipWaterGeometry, createWaterGeometry, createWaterSurfaceSampler } from './waterGeometry.jsx'
import { WaterSystem } from './water.jsx'

const bounds = { minX: 10, maxX: 18, minZ: 20, maxZ: 28 }

function clip(body) {
  const geometry = createWaterGeometry(body)
  const positions = clipWaterGeometry(geometry, bounds)
  geometry.dispose()
  return positions
}

function area(positions) {
  let total = 0
  for (let i = 0; i < positions.length; i += 9) {
    total += Math.abs((positions[i + 3] - positions[i]) * (positions[i + 8] - positions[i + 2])
      - (positions[i + 6] - positions[i]) * (positions[i + 5] - positions[i + 2])) / 2
  }
  return total
}

describe('region inland water', () => {
  it('samples the actual channel triangles, including curved banks and changing water level', () => {
    const geometry = createWaterGeometry({ points: [[-80, 2, 0], [0, 4, 0], [80, 6, 40]], width: 10 })
    const sample = createWaterSurfaceSampler(geometry)
    const material = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })
    const mesh = new THREE.Mesh(geometry, material)
    const ray = new THREE.Raycaster()
    for (const [x, z] of [[-40, 0], [40, 20]]) {
      ray.set(new THREE.Vector3(x, 20, z), new THREE.Vector3(0, -1, 0))
      expect(sample(x, z)).toBeCloseTo(ray.intersectObject(mesh)[0].point.y)
    }
    expect(sample(-40, 6)).toBeNull()
    material.dispose()
    geometry.dispose()
  })

  it('detects inland channels for depth, overlapping ponds and underwater transitions', () => {
    const system = new WaterSystem({
      manifest: { extentMeters: 100, seaLevel: null, rasters: { size: 2 } },
      fieldsTexture: null,
      store: { sample: () => 0 },
      bodies: [
        { points: [[-20, 2, 0], [20, 4, 0]], width: 8, depth: 3 },
        { polygon: [[-2, -2], [2, -2], [2, 2], [-2, 2]], level: 2 },
      ],
    })
    try {
      expect(system.surfaceAt(0, 0)).toBeCloseTo(3)
      expect(system.depthAt(-10, 0)).toBeCloseTo(2.5)
      expect(system.surfaceAt(0, 5)).toBeNull()
      const atmosphere = { zenithColor: new THREE.Color(), horizonColor: new THREE.Color(),
        sunDirection: new THREE.Vector3(0, 1, 0), sunColor: new THREE.Color(), fogColor: new THREE.Color(),
        fog: { density: 0 }, day: 1 }
      const camera = { position: new THREE.Vector3(0, 2, 0) }
      expect(system.update(0, camera, atmosphere)?.depth).toBeCloseTo(1)
      camera.position.set(0, 2, 5)
      expect(system.update(0, camera, atmosphere)).toBeNull()
    } finally {
      system.dispose()
    }
  })

  it('uses the highest surface when inland water overlaps the sea', () => {
    const system = new WaterSystem({
      manifest: { extentMeters: 100, seaLevel: 0, rasters: { size: 2 } },
      fieldsTexture: null,
      store: { sample: () => -1 },
      bodies: [
        { points: [[-10, 3, 0], [10, 3, 0]], width: 4 },
        { polygon: [[-2, -2], [2, -2], [2, 2], [-2, 2]], level: 2 },
      ],
    })
    try {
      expect(system.surfaceAt(0, 0)).toBeCloseTo(3)
      expect(system.depthAt(0, 0)).toBeCloseTo(4)
      expect(system.surfaceAt(0, 3)).toBeCloseTo(0)
    } finally {
      system.dispose()
    }
  })

  it('clips a crossing channel and interpolates its height', () => {
    const positions = clip({ points: [[0, 0, 24], [30, 30, 24]], width: 2 })
    expect(area(positions)).toBeCloseTo(16)
    for (let i = 0; i < positions.length; i += 3) {
      expect(positions[i]).toBeGreaterThanOrEqual(0)
      expect(positions[i]).toBeLessThanOrEqual(8)
      expect(positions[i + 1]).toBeCloseTo(positions[i] + 10)
      expect(positions[i + 2]).toBeGreaterThanOrEqual(3)
      expect(positions[i + 2]).toBeLessThanOrEqual(5)
    }
  })

  it('clips a covering pond and includes channel width across a boundary', () => {
    const pond = clip({ polygon: [[0, 0], [30, 0], [30, 40], [0, 40]], level: 2 })
    expect(area(pond)).toBeCloseTo(64)
    const channel = clip({ points: [[0, 1, 19.5], [30, 1, 19.5]], width: 2 })
    expect(area(channel)).toBeCloseTo(4)
    expect(clip({ points: [[0, 1, 18], [30, 1, 18]], width: 2 })).toHaveLength(0)
  })

  it('rejects malformed water geometry instead of silently omitting it', () => {
    expect(() => createWaterGeometry({ id: 'bad', points: [[0, 0, 0], [1, 0, 1]], width: 0 })).toThrow()
    expect(() => createWaterGeometry({ id: 'bad', polygon: [[0, 0], [1, 0], [0, 1]], level: NaN })).toThrow()
  })

  it('extracts intersecting bodies and shifts metadata into local coordinates', () => {
    const splatA = new Uint8Array(16)
    for (let i = 0; i < splatA.length; i += 4) splatA[i] = 255
    const source = {
      manifest: { extentMeters: 64, spacingMeters: 1, levels: 1, rasters: { size: 2 },
        instances: {}, layers: [], seaLevel: null },
      store: { nodeHeight: () => 0 },
      rasters: { splatA, splatB: new Uint8Array(16), fields: new Uint8Array(16) },
      features: { water: [
        { id: 'channel', points: [[0, 0, 24], [30, 30, 24]], width: 2 },
        { id: 'pond', polygon: [[0, 0], [30, 0], [30, 40], [0, 40]], level: 2 },
        { id: 'outside', points: [[0, 1, 18], [30, 1, 18]], width: 2 },
      ] },
    }
    const region = extractRegion(source, bounds)
    expect(region.metadata.counts.waterBodies).toBe(2)
    expect(region.water.map((body) => body.id)).toEqual(['channel', 'pond'])
    expect(region.water[0].points[0]).toEqual([-10, 0, 4])
    expect(region.water[1].polygon[0]).toEqual([-10, -20])
    expect(area(region.water[0].surfacePositions)).toBeCloseTo(16)
    expect(area(region.water[1].surfacePositions)).toBeCloseTo(64)
  })

  it('samples imported inland water in preview coordinates, including mesh transforms', () => {
    const metadata = { kind: 'october73-environment-region', name: 'test', grid: [9, 9], sizeMeters: [8, 8],
      spacingMeters: 1, heightRange: [0, 0], seaLevel: null, originInMaster: { x: 0, z: 0 } }
    const scene = new THREE.Group()
    const terrain = new THREE.Mesh(regionTerrainGeometry({ metadata, heights: new Float32Array(81) }))
    terrain.userData.role = 'terrain'
    scene.add(terrain)
    const waterGeometry = new THREE.BufferGeometry()
    waterGeometry.setAttribute('position', new THREE.Float32BufferAttribute([1, 2, 1, 3, 4, 1, 1, 2, 3], 3))
    const water = new THREE.Mesh(waterGeometry)
    water.userData.role = 'inlandWater'
    water.position.set(1, 1, 1)
    scene.add(water)
    const world = createRegionWorld(scene, metadata)
    expect(world.waterSurface(-1.5, -1.5)).toBeCloseTo(3.5)
    expect(world.waterSurface(3, 3)).toBeNull()
    expect(world.waterSurface(5, 5)).toBeNull()
    world.dispose()
  })
})
