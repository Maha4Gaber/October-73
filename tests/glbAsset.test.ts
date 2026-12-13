import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Texture } from 'three'
import { disposeGlbAsset, loadGlbAsset } from '../src/world/assets/glbAsset'

const loader = vi.hoisted(() => ({ loadAsync: vi.fn() }))
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class {
    loadAsync = loader.loadAsync
  },
}))

describe('GLB asset loader', () => {
  beforeEach(() => loader.loadAsync.mockReset())

  it('loads the requested asset, enables shadows and disposes shared resources once', async () => {
    const scene = new Group()
    const geometry = new BoxGeometry(4, 1, 4)
    const texture = new Texture()
    const material = new MeshStandardMaterial({ map: texture })
    const first = new Mesh(geometry, material)
    scene.add(first, new Mesh(geometry, material))
    const onGeometryDispose = vi.fn()
    const onMaterialDispose = vi.fn()
    const onTextureDispose = vi.fn()
    geometry.addEventListener('dispose', onGeometryDispose)
    material.addEventListener('dispose', onMaterialDispose)
    texture.addEventListener('dispose', onTextureDispose)
    loader.loadAsync.mockResolvedValue({ scene })

    expect(await loadGlbAsset('/test.glb')).toBe(scene)
    expect(loader.loadAsync).toHaveBeenCalledWith('/test.glb')
    expect(first.castShadow && first.receiveShadow).toBe(true)
    disposeGlbAsset(scene)
    expect(onGeometryDispose).toHaveBeenCalledOnce()
    expect(onMaterialDispose).toHaveBeenCalledOnce()
    expect(onTextureDispose).toHaveBeenCalledOnce()
  })

  it('reports loading and invalid geometry failures', async () => {
    loader.loadAsync.mockRejectedValueOnce(new Error('missing asset'))
    await expect(loadGlbAsset('/missing.glb')).rejects.toThrow('missing asset')
    loader.loadAsync.mockResolvedValueOnce({ scene: new Group() })
    await expect(loadGlbAsset('/empty.glb')).rejects.toThrow('Invalid model bounds')
  })
})
