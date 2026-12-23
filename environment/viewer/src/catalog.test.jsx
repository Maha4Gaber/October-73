import { describe, expect, it, vi } from 'vitest'
import { loadSceneData, resolveSceneUrl, sceneCategories, scenes, scenesInCategory, validateScene } from './catalog.jsx'

const valid = { schemaVersion: 1, size: 64, amplitude: 3, frequency: 0.13, color: '#a58b6a' }

describe('scene data boundaries', () => {
  it('organizes every existing scene into a known category without losing scenes', () => {
    const all = sceneCategories.flatMap((category) => scenesInCategory(category.id))
    expect(all).toHaveLength(scenes.length)
    expect(new Set(all.map((scene) => scene.id)).size).toBe(scenes.length)
    expect(scenesInCategory('vegetation').map((scene) => scene.id)).toEqual(['palms', 'shrubs'])
    expect(scenesInCategory('weather')).toEqual([])
    expect(() => scenesInCategory('unknown')).toThrow()
  })

  it('accepts a documented scene and rejects unsupported or invalid data', () => {
    expect(validateScene(valid)).toEqual({ size: 64, amplitude: 3, frequency: 0.13, color: '#a58b6a' })
    expect(() => validateScene({ ...valid, schemaVersion: 2 })).toThrow()
    expect(() => validateScene({ ...valid, size: Number.NaN })).toThrow()
    expect(() => validateScene({ ...valid, amplitude: -1 })).toThrow()
    expect(() => validateScene({ ...valid, color: 'red' })).toThrow()
    expect(validateScene({ ...valid, kind: 'landforms', seed: 1973 }))
      .toEqual({ size: 64, amplitude: 3, frequency: 0.13, color: '#a58b6a', kind: 'landforms', seed: 1973 })
    expect(() => validateScene({ ...valid, kind: 'landforms', seed: -1 })).toThrow()
    expect(() => validateScene({ ...valid, kind: 'unknown' })).toThrow()
    expect(validateScene({ ...valid, kind: 'water', seed: 1, waterLevel: 0 }).waterLevel).toBe(0)
    expect(() => validateScene({ ...valid, kind: 'water', seed: 1, waterLevel: NaN })).toThrow()
    expect(validateScene({ ...valid, kind: 'road', seed: 1 }).kind).toBe('road')
    expect(validateScene({ ...valid, kind: 'lod-grid', seed: 1 }).kind).toBe('lod-grid')
    expect(() => validateScene({ ...valid, kind: 'lod-grid', seed: -1 })).toThrow()
    expect(validateScene({ ...valid, kind: 'lod-morph', seed: 1 }).kind).toBe('lod-morph')
    expect(validateScene({ ...valid, kind: 'lod-adaptive', seed: 1 }).kind).toBe('lod-adaptive')
    expect(validateScene({ ...valid, kind: 'rocks', seed: 1 }).kind).toBe('rocks')
    expect(validateScene({ ...valid, kind: 'sand', seed: 1, extentMeters: 128 }).kind).toBe('sand')
    expect(validateScene({ ...valid, kind: 'dunes', seed: 1, extentMeters: 128 }).kind).toBe('dunes')
    expect(validateScene({ ...valid, kind: 'desert-master', seed: 1, extentMeters: 128 }).kind).toBe('desert-master')
    expect(validateScene({ ...valid, kind: 'palms', seed: 1, extentMeters: 128 }).kind).toBe('palms')
    expect(validateScene({ ...valid, kind: 'shrubs', seed: 1, extentMeters: 128 }).kind).toBe('shrubs')
    expect(() => validateScene({ ...valid, kind: 'shrubs', seed: 1 })).toThrow()
    expect(validateScene({ ...valid, kind: 'soil-blend', seed: 1, extentMeters: 128 }).kind).toBe('soil-blend')
    expect(() => validateScene({ ...valid, kind: 'soil-blend' })).toThrow()
    expect(validateScene({
      ...valid, size: 1024, amplitude: 42, frequency: 0.0015, kind: 'sand', seed: 1973, extentMeters: 2048,
    })).toMatchObject({ size: 1024, amplitude: 42, frequency: 0.0015, seed: 1973, extentMeters: 2048 })
    expect(() => validateScene({
      ...valid, size: 1024, kind: 'dunes', seed: 1973, extentMeters: 1024,
    })).toThrow()
    expect(() => validateScene({ ...valid, size: 2049 })).toThrow()
    expect(() => validateScene({ ...valid, frequency: 0.00001 })).toThrow()
  })

  it('allows only local scene paths under the viewer base', () => {
    expect(resolveSceneUrl('/environment-lab/', 'scenes/mesh-diagnostic.json', 'http://127.0.0.1:5183'))
      .toBe('http://127.0.0.1:5183/environment-lab/scenes/mesh-diagnostic.json')
    for (const path of ['../package.json', 'scenes/%2e%2e.json', 'https://other.example/a.json', 'scenes/a.json?x=1']) {
      expect(() => resolveSceneUrl('/environment-lab/', path, 'http://127.0.0.1:5183')).toThrow()
    }
    expect(() => resolveSceneUrl('https://other.example/', 'scenes/a.json', 'http://127.0.0.1:5183')).toThrow()
  })

  it('surfaces missing scene responses and forwards cancellation', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 404 })
    const controller = new AbortController()
    await expect(loadSceneData('scenes/missing.json', {
      base: '/environment-lab/',
      origin: 'http://127.0.0.1:5183',
      signal: controller.signal,
      fetchImpl,
    })).rejects.toThrow('404')
    expect(fetchImpl.mock.calls[0][1].signal).toBe(controller.signal)
  })
})
