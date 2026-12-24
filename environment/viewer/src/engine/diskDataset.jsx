import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { TileStore } from './tileStore.jsx'
import { RoadIndex } from './roadGeometry.jsx'
import { CollisionWorld } from './collision.jsx'
import { validateManifest } from './dataset.jsx'
import { sha256 } from '../digest.jsx'

const publicRoot = new URL('../../public/', import.meta.url)

export function publicPath(relative) {
  return fileURLToPath(new URL(relative, publicRoot))
}

export function readPublicJson(relative) {
  return JSON.parse(readFileSync(publicPath(relative), 'utf8'))
}

export function readPublicBinary(relative) {
  const buffer = readFileSync(publicPath(relative))
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength)
}

export function listPublishedIds() {
  return readPublicJson('environments/index.json').environments.map((entry) => entry.id)
}

/** Open a published dataset straight from disk (used by data-driven tests). */
export async function openDiskDataset(id, { verify = false } = {}) {
  const prefix = `environments/${id}/`
  const manifest = validateManifest(readPublicJson(`${prefix}manifest.json`))
  const records = new Map(manifest.files.map((file) => [file.path, file]))
  const read = async (path) => {
    const data = readPublicBinary(prefix + path)
    const record = records.get(path)
    if (!record) throw new Error(`${path} is not listed in the manifest`)
    if (data.byteLength !== record.bytes) throw new Error(`${path} size differs from the manifest`)
    if (verify && await sha256(data) !== record.sha256) throw new Error(`${path} hash differs from the manifest`)
    return data
  }
  const store = new TileStore(manifest, (level, tx, tz) => read(`tiles/L${level}/${tx}_${tz}.bin`),
    { maxTiles: 400, concurrency: 8 })
  await store.init()
  const decoder = new globalThis.TextDecoder()
  const roadsData = JSON.parse(decoder.decode(await read(manifest.roads.file)))
  const features = JSON.parse(decoder.decode(await read(manifest.features)))
  return { id, manifest, records, read, store, roadsData, features }
}

export async function openDiskCollision(dataset, { withInstances = true } = {}) {
  const { manifest, store, roadsData, features } = dataset
  const roadIndex = new RoadIndex(roadsData.roads)
  const splat = {
    a: new Uint8Array(await dataset.read('splat_a.bin')),
    b: new Uint8Array(await dataset.read('splat_b.bin')),
  }
  let instanceData = null
  let assetSizes = null
  if (withInstances) {
    instanceData = new Float32Array(await dataset.read('instances.bin'))
    try {
      const catalog = readPublicJson('library/index.json')
      assetSizes = new Map(catalog.assets.map((asset) => [asset.id, asset.size]))
    } catch {
      assetSizes = new Map()
    }
  }
  return new CollisionWorld({ store, roadIndex, manifest, instanceData, assetSizes, splat, soils: features.soils })
}
