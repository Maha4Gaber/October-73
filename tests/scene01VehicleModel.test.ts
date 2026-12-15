import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BoxGeometry, Group, Mesh, MeshStandardMaterial } from 'three'
import { loadScene01VehicleModel, disposeScene01VehicleModel } from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01VehicleModel'
import { disposeScene01Aircraft, loadScene01Aircraft } from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Aircraft'

const loader = vi.hoisted(() => ({ loadAsync: vi.fn() }))
vi.mock('three/addons/loaders/GLTFLoader.js', () => ({
  GLTFLoader: class {
    loadAsync = loader.loadAsync
  },
}))

describe('SC01 vehicle model', () => {
  beforeEach(() => loader.loadAsync.mockReset())

  it('grounds and centers the exterior and disposes its resources', async () => {
    const scene = new Group()
    const geometry = new BoxGeometry(4, 2, 2)
    const material = new MeshStandardMaterial()
    const mesh = new Mesh(geometry, material)
    mesh.position.set(1, 2, 3)
    scene.add(mesh)
    loader.loadAsync.mockResolvedValue({ scene })

    const model = await loadScene01VehicleModel()
    expect(model.offset[0]).toBeCloseTo(-3 * 0.85)
    expect(model.offset[1]).toBeCloseTo(-0.85)
    expect(model.offset[2]).toBeCloseTo(0.85)
    expect(mesh.castShadow).toBe(true)
    const onDispose = vi.fn()
    geometry.addEventListener('dispose', onDispose)
    disposeScene01VehicleModel(model.scene)
    expect(onDispose).toHaveBeenCalledOnce()
  })

  it('rejects models without usable geometry', async () => {
    loader.loadAsync.mockResolvedValue({ scene: new Group() })
    await expect(loadScene01VehicleModel()).rejects.toThrow('invalid bounds')
  })

  it('grounds both aircraft and releases a successfully loaded model if the other fails', async () => {
    const makeScene = () => {
      const scene = new Group()
      const mesh = new Mesh(new BoxGeometry(4, 2, 8), new MeshStandardMaterial())
      mesh.position.set(1, 2, 3)
      scene.add(mesh)
      return { scene, mesh }
    }
    const first = makeScene()
    const second = makeScene()
    loader.loadAsync.mockResolvedValueOnce(first).mockResolvedValueOnce(second)
    const models = await loadScene01Aircraft()
    expect(models.mig21.position.toArray()).toEqual([-1, -1, -3])
    expect(first.mesh.castShadow).toBe(true)
    disposeScene01Aircraft(models)

    const loaded = makeScene()
    const onDispose = vi.fn()
    loaded.mesh.geometry.addEventListener('dispose', onDispose)
    loader.loadAsync.mockResolvedValueOnce(loaded).mockRejectedValueOnce(new Error('missing'))
    await expect(loadScene01Aircraft()).rejects.toThrow('missing')
    expect(onDispose).toHaveBeenCalledOnce()
  })
})
