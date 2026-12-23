import { describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { createDesertMasterHeight } from './desertMasterDiagnostic.jsx'
import { createSandWorld } from './sandWorld.jsx'
import { createTerrainChunkGeometry } from './terrainChunk.jsx'
import { extractTerrainRegion } from './terrainRegion.jsx'

const sourceBounds = { minX: -10, maxX: 10, minZ: -5, maxZ: 5 }

function createSource() {
  const material = new THREE.MeshStandardMaterial({ map: new THREE.Texture() })
  const meshes = [-5, 5].map((centerX) => {
    const { geometry } = createTerrainChunkGeometry({
      size: 10, segments: 4, centerX, heightAt: (x, z) => 4 + x * 0.2 - z * 0.1,
    })
    const uv = geometry.getAttribute('uv')
    const positions = geometry.getAttribute('position')
    for (let i = 0; i < uv.count; i += 1) {
      uv.setXY(i, (positions.getX(i) + centerX) / 10, positions.getZ(i) / 10)
    }
    const mesh = new THREE.Mesh(geometry, material)
    mesh.position.x = centerX
    return mesh
  })
  return {
    meshes,
    dispose() {
      meshes.forEach((mesh) => mesh.geometry.dispose())
      material.map.dispose()
      material.dispose()
    },
  }
}

describe('diagnostic terrain region', () => {
  it('clips across chunks without changing height, UVs, winding or source coordinates', () => {
    const source = createSource()
    const bounds = { minX: -3.2, maxX: 4.1, minZ: -2.7, maxZ: 3.3 }
    const result = extractTerrainRegion(source.meshes, bounds, sourceBounds)
    try {
      const mesh = result.group.children[0]
      const positions = mesh.geometry.getAttribute('position')
      const normals = mesh.geometry.getAttribute('normal')
      const uv = mesh.geometry.getAttribute('uv')
      const box = mesh.geometry.boundingBox
      expect(box.min.x).toBeCloseTo(0, 5)
      expect(box.max.x).toBeCloseTo(bounds.maxX - bounds.minX, 5)
      expect(box.min.z).toBeCloseTo(0, 5)
      expect(box.max.z).toBeCloseTo(bounds.maxZ - bounds.minZ, 5)
      expect(result.group.userData.origin).toEqual({ x: bounds.minX, y: 0, z: bounds.minZ })
      expect(result.group.userData.sourceBounds).toEqual(bounds)
      for (let i = 0; i < positions.count; i += 1) {
        const x = positions.getX(i) + bounds.minX
        const z = positions.getZ(i) + bounds.minZ
        expect(positions.getY(i)).toBeCloseTo(4 + x * 0.2 - z * 0.1, 5)
        expect(uv.getX(i)).toBeCloseTo(x / 10, 5)
        expect(uv.getY(i)).toBeCloseTo(z / 10, 5)
        expect(normals.getY(i)).toBeGreaterThan(0)
      }
      const a = new THREE.Vector3()
      const b = new THREE.Vector3()
      const c = new THREE.Vector3()
      for (let i = 0; i < positions.count; i += 3) {
        a.fromBufferAttribute(positions, i)
        b.fromBufferAttribute(positions, i + 1).sub(a)
        c.fromBufferAttribute(positions, i + 2).sub(a)
        expect(b.cross(c).y).toBeGreaterThan(0)
      }
    } finally {
      result.dispose()
      source.dispose()
    }
  })

  it('rejects invalid bounds, missing terrain and unsupported transforms', () => {
    const source = createSource()
    try {
      for (const bounds of [
        { minX: -11, maxX: 1, minZ: -1, maxZ: 1 },
        { minX: 1, maxX: 1, minZ: -1, maxZ: 1 },
        { minX: NaN, maxX: 1, minZ: -1, maxZ: 1 },
      ]) expect(() => extractTerrainRegion(source.meshes, bounds, sourceBounds)).toThrow()
      expect(() => extractTerrainRegion([], sourceBounds, sourceBounds)).toThrow()
      source.meshes[0].scale.x = -1
      expect(() => extractTerrainRegion(source.meshes, sourceBounds, sourceBounds)).toThrow()
    } finally {
      source.dispose()
    }
  })

  it('owns its material and textures without disposing source resources', () => {
    const source = createSource()
    const material = source.meshes[0].material
    const sourceDispose = vi.spyOn(material, 'dispose')
    const textureDispose = vi.spyOn(material.map, 'dispose')
    try {
      const result = extractTerrainRegion(source.meshes, sourceBounds, sourceBounds)
      const exported = result.group.children[0].material
      expect(exported).not.toBe(material)
      expect(exported.map).not.toBe(material.map)
      result.dispose()
      expect(sourceDispose).not.toHaveBeenCalled()
      expect(textureDispose).not.toHaveBeenCalled()
    } finally {
      source.dispose()
    }
  })

  it('preserves actual diagnostic terrain heights across all four source chunks', () => {
    const data = { seed: 1973, amplitude: 70, frequency: 0.001, size: 2048 }
    const world = createSandWorld(data, Array.from({ length: 3 }, () => new THREE.Texture()),
      createDesertMasterHeight(data))
    const bounds = { minX: -512, maxX: 512, minZ: -512, maxZ: 512 }
    const region = extractTerrainRegion(world.meshes, bounds,
      { minX: -2048, maxX: 2048, minZ: -2048, maxZ: 2048 })
    try {
      region.group.updateMatrixWorld(true)
      const ray = new THREE.Raycaster()
      for (const x of [-500, -0.5, 0.5, 500]) {
        for (const z of [-500, -0.5, 0.5, 500]) {
          ray.set(new THREE.Vector3(x - bounds.minX, 1000, z - bounds.minZ), new THREE.Vector3(0, -1, 0))
          const hit = ray.intersectObject(region.group.children[0])[0]
          expect(hit).toBeDefined()
          expect(hit.point.y).toBeCloseTo(world.sampleHeight(x, z), 3)
        }
      }
    } finally {
      region.dispose()
      world.dispose()
    }
  }, 30000)
})
