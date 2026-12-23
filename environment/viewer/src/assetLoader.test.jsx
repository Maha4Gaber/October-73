import { createHash, webcrypto } from 'node:crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { readVerifiedAsset, resolveAssetRoot, validateAssetManifest } from './assetLoader.jsx'

const bytes = new Uint8Array([1, 2, 3])
const manifest = {
  schemaVersion: 1,
  id: 'test-asset',
  version: '1.0.0',
  entrypoint: 'model.gltf',
  files: [{ path: 'model.gltf', bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }],
}

afterEach(() => { vi.unstubAllGlobals() })

describe('verified local asset loading', () => {
  it('rejects external roots, traversal, duplicates and invalid metadata', () => {
    expect(resolveAssetRoot('/environment-lab/', 'assets/rock-07/', 'http://127.0.0.1:5183').href)
      .toBe('http://127.0.0.1:5183/environment-lab/assets/rock-07/')
    expect(() => resolveAssetRoot('https://elsewhere.test/', 'assets/rock-07/', 'http://127.0.0.1:5183')).toThrow()
    expect(() => resolveAssetRoot('/environment-lab/', 'assets/../other/', 'http://127.0.0.1:5183')).toThrow()
    expect(() => validateAssetManifest({ ...manifest, files: [...manifest.files, manifest.files[0]] })).toThrow()
    expect(() => validateAssetManifest({ ...manifest, files: [{ ...manifest.files[0], path: '../model.gltf' }] })).toThrow()
    expect(() => validateAssetManifest({ ...manifest, schemaVersion: 2 })).toThrow()
  })

  it('accepts verified PNG texture packages while rejecting unsupported map paths', () => {
    const png = new Uint8Array([5, 6, 7])
    const textureManifest = {
      schemaVersion: 1,
      id: 'procedural-soil',
      version: '1.0.0',
      kind: 'textures',
      entrypoint: 'soil_basecolor.png',
      tileMeters: 256,
      files: [{
        path: 'soil_basecolor.png',
        bytes: png.length,
        sha256: createHash('sha256').update(png).digest('hex'),
      }],
    }
    expect(validateAssetManifest(textureManifest)).toBe(textureManifest)
    expect(() => validateAssetManifest({
      ...textureManifest,
      files: [{ ...textureManifest.files[0], path: 'soil_basecolor.tif' }],
    })).toThrow()
  })

  it('accepts a GLB entry point without allowing unsafe paths', () => {
    const glb = { ...manifest, entrypoint: 'model.glb', files: [{ ...manifest.files[0], path: 'model.glb' }] }
    expect(validateAssetManifest(glb)).toBe(glb)
    expect(() => validateAssetManifest({
      ...glb, files: [{ ...glb.files[0], path: '../model.glb' }],
    })).toThrow()
  })

  it('checks each file hash and surfaces missing or changed resources', async () => {
    vi.stubGlobal('crypto', webcrypto)
    const fetchImpl = vi.fn(async (url) => url.pathname.endsWith('manifest.json')
      ? { ok: true, json: async () => manifest }
      : { ok: true, arrayBuffer: async () => bytes.buffer.slice(0) })
    const controller = new AbortController()
    const options = { base: '/environment-lab/', origin: 'http://127.0.0.1:5183', signal: controller.signal, fetchImpl }
    const result = await readVerifiedAsset('assets/test-asset/', options)
    expect(result.files.size).toBe(1)
    expect(fetchImpl.mock.calls.every((call) => call[1].signal === controller.signal)).toBe(true)
    fetchImpl.mockImplementation(async (url) => url.pathname.endsWith('manifest.json')
      ? { ok: true, json: async () => manifest }
      : { ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 4]).buffer })
    await expect(readVerifiedAsset('assets/test-asset/', options)).rejects.toThrow('بصمة')
    fetchImpl.mockImplementation(async () => ({ ok: false, status: 404 }))
    await expect(readVerifiedAsset('assets/test-asset/', options)).rejects.toThrow('404')
  })
})
