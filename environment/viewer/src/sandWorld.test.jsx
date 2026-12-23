import { createHash, webcrypto } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { createSandWorld, loadProceduralSandTextures, loadProceduralSoilTextures } from './sandWorld.jsx'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('Blender-authored soil materials', () => {
  it('builds a stitched 2048 metre terrain and disposes generated map resources', () => {
    const textures = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()]
    let disposed = 0
    textures.forEach((texture) => texture.addEventListener('dispose', () => { disposed += 1 }))
    const world = createSandWorld({
      size: 1024, amplitude: 42, frequency: 0.0015, seed: 1973, color: '#ffffff',
    }, textures)
    const position = world.mesh.geometry.getAttribute('position')
    const uv = world.mesh.geometry.getAttribute('uv')
    expect(uv.getX(0)).toBeCloseTo((position.getX(0) + world.mesh.position.x) / 32, 5)
    expect(uv.getY(0)).toBeCloseTo(-(position.getZ(0) + world.mesh.position.z) / 32, 5)
    expect(world.mesh.material.map).toBe(textures[0])
    expect(world.mesh.material.normalMap).toBe(textures[1])
    expect(world.mesh.material.roughnessMap).toBe(textures[2])
    expect(world.meshes).toHaveLength(4)
    expect(world.viewDistance).toBe(2560)
    expect(world.sampleHeight(0, 0)).not.toBeNull()
    expect(world.sampleHeight(1025, 0)).toBeNull()
    world.setAppearance(0.8, true)
    expect(world.mesh.material.roughness).toBeCloseTo(0.32)
    world.dispose()
    expect(disposed).toBe(3)
  }, 15000)

  it('rejects missing generated maps', () => {
    expect(() => createSandWorld({}, [new THREE.Texture()])).toThrow()
  })

  it('uses the supplied deterministic dune height field across the stitched terrain', () => {
    const textures = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()]
    const world = createSandWorld({
      size: 1024, amplitude: 42, frequency: 0.0015, seed: 1973, color: '#ffffff',
    }, textures, () => 6)
    try {
      expect(world.meshes).toHaveLength(4)
      expect(world.sampleHeight(0, 0)).toBeCloseTo(6)
    } finally {
      world.dispose()
    }
  })

  it('samples terrain above the old fixed 200 m ray origin', () => {
    const textures = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()]
    const world = createSandWorld({
      size: 1024, amplitude: 42, frequency: 0.0015, seed: 1973, color: '#ffffff',
    }, textures, () => 300)
    try {
      expect(world.sampleHeight(0, 0)).toBeCloseTo(300)
    } finally {
      world.dispose()
    }
  })

  it('verifies Blender-generated sand and compacted-soil PNGs and their map color spaces', async () => {
    vi.stubGlobal('crypto', webcrypto)
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockImplementation(async () => {
      const texture = new THREE.Texture()
      texture.image = { width: 1024, height: 1024 }
      return texture
    })
    const packages = [
      {
        folder: 'procedural-sand-v2',
        load: loadProceduralSandTextures,
        id: 'project-procedural-sand',
      },
      {
        folder: 'procedural-compacted-soil-v2',
        load: loadProceduralSoilTextures,
        id: 'project-procedural-compacted-soil',
      },
    ]
    for (const item of packages) {
      const root = new URL(`../public/assets/${item.folder}/`, import.meta.url)
      const fetchImpl = async (url) => {
        const data = await readFile(new URL(url.pathname.split('/').pop(), root))
        return {
          ok: true,
          json: async () => JSON.parse(data.toString('utf8')),
          arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
        }
      }
      const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'))
      expect(manifest.id).toBe(item.id)
      expect(manifest.tileMeters).toBe(32)
      expect(manifest.version).toBe('2.0.0')
      expect(manifest.externalTextureSources).toEqual([])
      expect(manifest.generator.resolution).toEqual([1024, 1024])
      const textures = await item.load({
        base: '/environment-lab/', origin: 'http://127.0.0.1:5183', fetchImpl,
      })
      expect(textures.map((texture) => texture.colorSpace))
        .toEqual([THREE.SRGBColorSpace, THREE.NoColorSpace, THREE.NoColorSpace])
      expect(textures.every((texture) => texture.wrapS === THREE.RepeatWrapping)).toBe(true)
      expect(textures.every((texture) => texture.image.width === 1024)).toBe(true)
      textures.forEach((texture) => texture.dispose())
    }
  }, 30000)

  it('preserves the former licensed texture packages byte-for-byte outside Viewer', async () => {
    const packages = ['polyhaven-sand-01', 'polyhaven-dirt-aerial-03']
    for (const name of packages) {
      const root = new URL(`../../production/source-assets/external-textures/${name}/`, import.meta.url)
      const manifest = JSON.parse(await readFile(new URL('manifest.json', root), 'utf8'))
      expect(manifest.license).toBe('CC0-1.0')
      for (const file of manifest.files) {
        const content = await readFile(new URL(file.path, root))
        expect(content.byteLength).toBe(file.bytes)
        expect(createHash('sha256').update(content).digest('hex')).toBe(file.sha256)
      }
    }
  })
})
