import { describe, expect, it } from 'vitest'
import { extractRegion } from './extraction.jsx'
import { MicroScatter, placeMicroCell } from './microScatter.jsx'

const rule = { asset: 'crop', group: 'vegetation', cellMeters: 4, maxDensity: 1,
  layerDensity: [[0, 1]], field: 'vegetation', scale: [1, 1], sink: 0.25 }
const manifest = { id: 'test', extentMeters: 64, spacingMeters: 1, levels: 1, rasters: { size: 2 },
  instances: {}, layers: [], seaLevel: null }
const splatA = new Uint8Array(16)
for (let i = 0; i < splatA.length; i += 4) splatA[i] = 255
const splatB = new Uint8Array(16)
const fields = new Uint8Array(16).fill(255)

async function setup(rules = [rule], seaLevel = null, available = true) {
  const worldManifest = { ...manifest, seaLevel }
  const micro = new MicroScatter({ manifest: worldManifest, rules,
    assets: { has: () => available, load: async () => ({}) }, store: {},
    splat: { a: splatA, b: splatB }, fields })
  await micro.prepare()
  return { manifest: worldManifest, store: { nodeHeight: () => 2 }, micro,
    rasters: { splatA, splatB, fields }, features: { micro: rules } }
}

const left = { minX: 8, maxX: 16, minZ: 16, maxZ: 24 }
const right = { minX: 16, maxX: 24, minZ: 16, maxZ: 24 }
const whole = { ...left, maxX: right.maxX }
const worldPositions = (region) => region.instances.map((item) =>
  [item.x + region.bounds.minX, item.y, item.z + region.bounds.minZ, item.rotation, item.scale])
  .sort((a, b) => a[0] - b[0] || a[2] - b[2])

describe('micro detail extraction', () => {
  it('uses the master placement algorithm at full density and preserves adjacent-region positions', async () => {
    const source = await setup()
    source.micro.setDensity(0.1)
    source.micro.setGroupVisible('vegetation', false)
    const region = extractRegion(source, whole)
    const first = extractRegion(source, left)
    const second = extractRegion(source, right)
    const expected = []
    for (let z = 4; z < 6; z += 1) {
      for (let x = 2; x < 6; x += 1) {
        const placed = placeMicroCell(rule, 0, x, z, () => 1)
        for (let i = 0; i < placed.length; i += 4) expected.push([placed[i], 1.75, placed[i + 1], placed[i + 2], 1])
      }
    }
    expected.sort((a, b) => a[0] - b[0] || a[2] - b[2])
    expect(worldPositions(region)).toEqual(expected)
    expect([...worldPositions(first), ...worldPositions(second)].sort((a, b) => a[0] - b[0] || a[2] - b[2]))
      .toEqual(expected)
    expect(region.metadata.counts.microInstances).toBe(expected.length)
    expect(region.metadata.counts.byAsset.crop).toBe(expected.length)
  })

  it('honours the no-instances option and reports missing micro assets instead of silently omitting them', async () => {
    const source = await setup([rule], null, false)
    expect(() => extractRegion(source, left)).toThrow('غير متاحة')
    const region = extractRegion(source, left, { includeInstances: false })
    expect(region.instances).toEqual([])
    expect(region.metadata.counts.microInstances).toBe(0)
    expect(region.metadata.counts.instances).toBe(0)
  })

  it('applies underwater filtering and rejects oversized exports', async () => {
    const source = await setup([{ ...rule, underwater: true }], 1)
    expect(source.micro.extract(left, () => 2)).toHaveLength(0)
    expect(source.micro.extract(left, () => 0).length).toBeGreaterThan(0)
    expect(() => source.micro.extract({ minX: 0, maxX: 2000, minZ: 0, maxZ: 2000 }, () => 0))
      .toThrow('المنطقة كبيرة')
  })

  it('rejects invalid placement rules before producing invalid transforms', async () => {
    const source = await setup([{ ...rule, sink: NaN }])
    expect(() => extractRegion(source, left)).toThrow('غير صالحة')
  })
})
