import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createStitchedTerrainGrid, selectTerrainGridLevels } from './terrainLod.jsx'
import { createTerrainAdaptiveWorld } from './terrainAdaptiveWorld.jsx'

function activeMeshes(world) {
  return world.group.children[0].children.filter((child) => child.isMesh && !child.material.wireframe)
}

function triangleCount(meshes) {
  return meshes.reduce((sum, mesh) => sum + mesh.geometry.index.count / 3, 0)
}

describe('diagnostic adaptive terrain grid', () => {
  it('selects each chunk independently with hysteresis at its bounds', () => {
    const grid = createStitchedTerrainGrid({ size: 16, resolutions: [[4, 4]], heightAt: () => 0 })
    try {
      const first = selectTerrainGridLevels(grid, ['coarse', 'fine'], { x: -15, z: 0 }, 3, 8)
      expect(first).toEqual(['fine', 'coarse'])
      expect(selectTerrainGridLevels(grid, first, { x: -5, z: 0 }, 3, 8)).toEqual(first)
      expect(selectTerrainGridLevels(grid, first, { x: 8, z: 0 }, 3, 8)).toEqual(['coarse', 'fine'])
      expect(() => selectTerrainGridLevels(grid, first, { x: NaN, z: 0 }, 3, 8)).toThrow()
    } finally {
      grid.dispose()
    }
  })

  it('morphs selected chunks, keeps seams aligned, then releases dense geometry', () => {
    const world = createTerrainAdaptiveWorld({ seed: 1973, size: 32, amplitude: 8, frequency: 0.08 })
    const near = new THREE.Vector3(0, 20, 0)
    const far = new THREE.Vector3(200, 20, 200)
    const oldGeometry = activeMeshes(world).map((mesh) => mesh.geometry)
    const oldDisposed = []
    oldGeometry.forEach((geometry) => geometry.addEventListener('dispose', () => oldDisposed.push(geometry)))
    const ray = new THREE.Raycaster()
    try {
      expect(triangleCount(activeMeshes(world))).toBe(1152)
      world.update(0, near)
      expect(world.lodLevel).toContain('morph 0%')
      const morphMeshes = activeMeshes(world)
      expect(triangleCount(morphMeshes)).toBe(18432)
      for (const time of [0.2, 0.5, 0.75]) {
        world.update(time, near)
        const meshes = activeMeshes(world)
        world.group.updateMatrixWorld(true)
        for (let i = 0; i <= 16; i += 1) {
          ray.set(new THREE.Vector3(16, 100, -16 + 2 * i), new THREE.Vector3(0, -1, 0))
          const first = ray.intersectObject(meshes[4])[0]
          const second = ray.intersectObject(meshes[5])[0]
          expect(first).toBeDefined()
          expect(second).toBeDefined()
          expect(Math.abs(first.point.y - second.point.y)).toBeLessThanOrEqual(0.001)
        }
      }
      expect(oldDisposed).toHaveLength(9)
      expect(world.lodLevel).toBe('fine 5/9')
      expect(triangleCount(activeMeshes(world))).toBe(10752)
      world.update(1, far)
      world.setTerrainVisible(false)
      world.update(1.75, far)
      expect(world.lodLevel).toBe('fine 0/9')
      expect(triangleCount(activeMeshes(world))).toBe(1152)
      expect(activeMeshes(world).every((mesh) => !mesh.visible)).toBe(true)
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
      expect(world.sampleHeight(49, 0)).toBeNull()
    } finally {
      world.dispose()
    }
  })

  it('disposes both active and transition geometries when interrupted', () => {
    const world = createTerrainAdaptiveWorld({ seed: 1973, size: 32, amplitude: 8, frequency: 0.08 })
    const disposed = []
    activeMeshes(world).forEach((mesh) => mesh.geometry.addEventListener('dispose', () => disposed.push('old')))
    world.update(0, new THREE.Vector3(0, 20, 0))
    activeMeshes(world).forEach((mesh) => mesh.geometry.addEventListener('dispose', () => disposed.push('transition')))
    world.dispose()
    expect(disposed.filter((value) => value === 'old')).toHaveLength(9)
    expect(disposed.filter((value) => value === 'transition')).toHaveLength(9)
  })

  it('finishes an in-flight transition before responding to a changed camera', () => {
    const world = createTerrainAdaptiveWorld({ seed: 1973, size: 32, amplitude: 8, frequency: 0.08 })
    const near = new THREE.Vector3(0, 20, 0)
    const far = new THREE.Vector3(200, 20, 200)
    try {
      world.update(0, near)
      world.update(0.749999, far)
      const before = world.sampleHeight(7, 7)
      world.update(0.75, far)
      expect(world.lodLevel).toContain('morph 0%')
      expect(Math.abs(world.sampleHeight(7, 7) - before)).toBeLessThan(0.001)
      world.update(1.5, far)
      expect(world.lodLevel).toBe('fine 0/9')
      expect(() => world.update(2, { x: NaN, y: 1, z: 0 })).toThrow()
    } finally {
      world.dispose()
    }
  })
})
