import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createStitchedTerrainGrid } from './terrainLod.jsx'
import { createTerrainGridTransition } from './terrainTransition.jsx'
import { createTerrainTransitionWorld } from './terrainTransitionWorld.jsx'

describe('diagnostic terrain grid transition', () => {
  const heightAt = (x, z) => 3 * Math.sin(x * 0.2) * Math.cos(z * 0.3) + Math.sin(z * 0.4)

  it('keeps neighboring meshes joined throughout the morph and matches both endpoint surfaces', () => {
    const from = createStitchedTerrainGrid({ size: 16, resolutions: [[4, 16], [16, 4]], heightAt })
    const to = createStitchedTerrainGrid({ size: 16, resolutions: [[16, 4], [4, 16]], heightAt })
    const transition = createTerrainGridTransition(from, to)
    const material = new THREE.MeshBasicMaterial()
    const ray = new THREE.Raycaster()
    const meshes = transition.chunks.map((chunk) => {
      const mesh = new THREE.Mesh(chunk.geometry, material)
      mesh.position.set(chunk.centerX, 0, chunk.centerZ)
      mesh.updateMatrixWorld(true)
      return mesh
    })
    const disposed = []
    transition.chunks.forEach((chunk) => chunk.geometry.addEventListener('dispose', () => disposed.push(chunk)))
    try {
      for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
        transition.setProgress(progress)
        for (const [first, second, axis, seam, min] of [
          [0, 1, 'x', 0, -16], [2, 3, 'x', 0, 0],
          [0, 2, 'z', 0, -16], [1, 3, 'z', 0, 0],
        ]) {
          for (let i = 0; i <= 16; i += 1) {
            const along = min + i
            const [x, z] = axis === 'x' ? [seam, along] : [along, seam]
            ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0))
            const a = ray.intersectObject(meshes[first])[0]
            const b = ray.intersectObject(meshes[second])[0]
            expect(a).toBeDefined()
            expect(b).toBeDefined()
            expect(Math.abs(a.point.y - b.point.y)).toBeLessThanOrEqual(0.001)
            const firstIndex = axis === 'x' ? i * 17 + 16 : 16 * 17 + i
            const secondIndex = axis === 'x' ? i * 17 : i
            const normalA = new THREE.Vector3().fromBufferAttribute(
              meshes[first].geometry.getAttribute('normal'), firstIndex,
            ).normalize()
            const normalB = new THREE.Vector3().fromBufferAttribute(
              meshes[second].geometry.getAttribute('normal'), secondIndex,
            ).normalize()
            expect(normalA.angleTo(normalB)).toBeLessThan(THREE.MathUtils.degToRad(3))
          }
        }
        for (const index of [0, 1, 2, 3]) {
          const x = transition.chunks[index].centerX + 2.25
          const z = transition.chunks[index].centerZ - 3.5
          const start = from.chunks[index].field.sample(x, z).height
          const end = to.chunks[index].field.sample(x, z).height
          ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0))
          const hit = ray.intersectObject(meshes[index])[0]
          expect(hit).toBeDefined()
          expect(hit.point.y).toBeCloseTo(THREE.MathUtils.lerp(start, end, progress), 4)
        }
      }
      expect(() => transition.setProgress(1.1)).toThrow()
    } finally {
      transition.dispose()
      material.dispose()
      from.dispose()
      to.dispose()
    }
    expect(disposed).toHaveLength(4)
  })

  it('rejects grids with different locations or dimensions', () => {
    const from = createStitchedTerrainGrid({ size: 16, resolutions: [[4]], heightAt })
    const to = createStitchedTerrainGrid({ size: 16, resolutions: [[4]], heightAt, centerX: 16 })
    try {
      expect(() => createTerrainGridTransition(from, to)).toThrow('Incompatible')
    } finally {
      from.dispose()
      to.dispose()
    }
  })

  it('updates and disposes a looping viewer preview without duplicating terrain geometry', () => {
    const world = createTerrainTransitionWorld({ seed: 1973, size: 32, amplitude: 8, frequency: 0.08 })
    const meshes = world.group.children.filter((child) => child.isMesh)
    const disposed = []
    for (let i = 0; i < meshes.length; i += 2) {
      expect(meshes[i].geometry).toBe(meshes[i + 1].geometry)
      meshes[i].geometry.addEventListener('dispose', () => disposed.push(i))
    }
    try {
      world.update(0)
      expect(world.lodLevel).toBe('morph 0%')
      const start = world.sampleHeight(-8, -8)
      world.update(4)
      expect(world.lodLevel).toBe('morph 100%')
      expect(Number.isFinite(world.sampleHeight(-8, -8))).toBe(true)
      world.update(8)
      expect(world.sampleHeight(-8, -8)).toBeCloseTo(start, 5)
      world.setTerrainVisible(false)
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
      expect(() => world.update(NaN)).toThrow()
    } finally {
      world.dispose()
    }
    expect(disposed).toHaveLength(4)
  })
})
