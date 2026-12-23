import { createHash, webcrypto } from 'node:crypto'
import { File } from 'node:buffer'
import * as THREE from 'three'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createFixtureWorld, verifyFixtureFiles } from './fixture.jsx'

function filesFor(contents) {
  const hash = createHash('sha256').update(contents).digest('hex')
  const metadata = { schemaVersion: 1, id: 'terrain-diagnostic-fixture', glbSha256: hash, glbBytes: contents.length }
  return {
    hash,
    files: [new File([contents], 'terrain.glb'), new File([JSON.stringify(metadata)], 'metadata.json')],
  }
}

afterEach(() => { vi.unstubAllGlobals() })

describe('local terrain fixture', () => {
  it('accepts only the expected paired bytes and rejects a modified GLB', async () => {
    vi.stubGlobal('crypto', webcrypto)
    const { hash, files } = filesFor('fixture bytes')
    await expect(verifyFixtureFiles(files, hash)).resolves.toBeInstanceOf(ArrayBuffer)
    const changed = [new File(['fixture byteS'], 'terrain.glb'), files[1]]
    await expect(verifyFixtureFiles(changed, hash)).rejects.toThrow('بصمة')
    await expect(verifyFixtureFiles([files[0]], hash)).rejects.toThrow()
    await expect(verifyFixtureFiles(files, 'wrong')).rejects.toThrow()
  })

  it('samples the imported surface and disposes resources after inspection', () => {
    const geometry = new THREE.PlaneGeometry(10, 10).rotateX(-Math.PI / 2)
    const material = new THREE.MeshStandardMaterial()
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.y = 2
    const scene = new THREE.Group()
    scene.add(mesh)
    const geometryDisposed = vi.spyOn(geometry, 'dispose')
    const materialDisposed = vi.spyOn(material, 'dispose')
    const world = createFixtureWorld({ scene, animations: [] })
    expect(world.sampleHeight(0, 0)).toBeCloseTo(2)
    expect(world.sampleHeight(6, 0)).toBeNull()
    world.setTerrainVisible(false)
    world.setWireVisible(true)
    expect(world.sampleHeight(0, 0)).toBeCloseTo(2)
    expect(world.group.children[1].visible).toBe(true)
    world.dispose()
    expect(geometryDisposed).toHaveBeenCalledOnce()
    expect(materialDisposed).toHaveBeenCalledOnce()
  })
})
