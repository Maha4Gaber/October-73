import { webcrypto } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { afterEach, describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { createSandWorld, loadDirtTextures, loadSandTextures } from './sandWorld.jsx'

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('diagnostic sand material', () => {
  it('uses metre-scaled UVs, PBR maps and disposes resources', () => {
    const textures = [new THREE.Texture(), new THREE.Texture(), new THREE.Texture()]
    let disposed = 0
    textures.forEach((texture) => texture.addEventListener('dispose', () => { disposed += 1 }))
    const world = createSandWorld({ size: 20, amplitude: 0, frequency: 0.08, color: '#ffffff' }, textures)
    const position = world.mesh.geometry.getAttribute('position')
    const uv = world.mesh.geometry.getAttribute('uv')
    expect(uv.getX(0)).toBeCloseTo(position.getX(0) / 1.5, 5)
    expect(uv.getY(0)).toBeCloseTo(-position.getZ(0) / 1.5, 5)
    expect(world.mesh.material.map).toBe(textures[0])
    expect(world.mesh.material.normalMap).toBe(textures[1])
    expect(world.mesh.material.roughnessMap).toBe(textures[2])
    world.setAppearance(0.8, true)
    expect(world.mesh.material.roughness).toBeCloseTo(0.32)
    world.dispose()
    expect(disposed).toBe(3)
  })

  it('rejects missing maps', () => {
    expect(() => createSandWorld({}, [new THREE.Texture()])).toThrow()
  })

  it('verifies real files and configures color spaces and EXR orientation', async () => {
    vi.stubGlobal('crypto', webcrypto)
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockImplementation(async () => new THREE.Texture())
    const root = new URL('../public/assets/sand-01/', import.meta.url)
    const fetchImpl = async (url) => {
      const data = await readFile(new URL(url.pathname.split('/').pop(), root))
      return {
        ok: true,
        json: async () => JSON.parse(data.toString('utf8')),
        arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      }
    }
    const textures = await loadSandTextures({
      base: '/environment-lab/', origin: 'http://127.0.0.1:5183', fetchImpl,
    })
    expect(textures.map((texture) => texture.colorSpace))
      .toEqual([THREE.SRGBColorSpace, THREE.NoColorSpace, THREE.NoColorSpace])
    expect(textures.every((texture) => texture.wrapS === THREE.RepeatWrapping)).toBe(true)
    expect(textures[1].image.width).toBe(2048)
    expect(textures[1].image.height).toBe(2048)
    expect(textures[1].flipY).toBe(false)
    textures.forEach((texture) => texture.dispose())
  }, 20000)

  it('verifies the separate dirt files and configures their color spaces', async () => {
    vi.stubGlobal('crypto', webcrypto)
    vi.spyOn(THREE.TextureLoader.prototype, 'loadAsync').mockImplementation(async () => new THREE.Texture())
    const root = new URL('../public/assets/dirt-aerial-03/', import.meta.url)
    const fetchImpl = async (url) => {
      const data = await readFile(new URL(url.pathname.split('/').pop(), root))
      return {
        ok: true,
        json: async () => JSON.parse(data.toString('utf8')),
        arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength),
      }
    }
    const textures = await loadDirtTextures({
      base: '/environment-lab/', origin: 'http://127.0.0.1:5183', fetchImpl,
    })
    expect(textures.map((texture) => texture.colorSpace))
      .toEqual([THREE.SRGBColorSpace, THREE.NoColorSpace, THREE.NoColorSpace])
    textures.forEach((texture) => texture.dispose())
  }, 20000)
})
