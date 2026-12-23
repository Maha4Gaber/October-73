import { describe, expect, it, vi } from 'vitest'
import * as THREE from 'three'
import { createStitchedTerrainGrid, createStitchedTerrainPair, selectTerrainLod } from './terrainLod.jsx'
import { createTerrainLodWorld } from './terrainLodWorld.jsx'
import { createTerrainGridWorld } from './terrainGridWorld.jsx'

describe('diagnostic terrain LOD stitching', () => {
  const heightAt = (x, z) => 3 * Math.sin(x * 0.2) * Math.cos(z * 0.3) + Math.sin(z * 0.4)

  it.each(['x', 'z'])('aligns the fine edge with coarse triangles and normals on %s', (axis) => {
    const options = { size: 16, fineSegments: 32, coarseSegments: 8, heightAt, axis }
    const pair = createStitchedTerrainPair(options)
    try {
      const fineNormals = pair.fine.geometry.getAttribute('normal')
      const coarseNormals = pair.coarse.geometry.getAttribute('normal')
      for (let i = 0; i <= options.fineSegments; i += 1) {
        const along = -8 + 16 * i / options.fineSegments
        const [x, z] = axis === 'x' ? [0, along] : [along, 0]
        expect(Math.abs(pair.fine.field.sample(x, z).height - pair.coarse.field.sample(x, z).height))
          .toBeLessThanOrEqual(0.001)
        const coordinate = i * options.coarseSegments / options.fineSegments
        const lower = Math.min(Math.floor(coordinate), options.coarseSegments - 1)
        const lowerIndex = axis === 'x' ? lower * 9 : lower
        const upperIndex = axis === 'x' ? (lower + 1) * 9 : lower + 1
        const expected = new THREE.Vector3().fromBufferAttribute(coarseNormals, lowerIndex)
          .lerp(new THREE.Vector3().fromBufferAttribute(coarseNormals, upperIndex), coordinate - lower).normalize()
        const index = axis === 'x' ? i * 33 + 32 : 32 * 33 + i
        const actual = new THREE.Vector3().fromBufferAttribute(fineNormals, index).normalize()
        expect(actual.angleTo(expected)).toBeLessThanOrEqual(THREE.MathUtils.degToRad(3))
      }
      const material = new THREE.MeshBasicMaterial()
      try {
        const fineMesh = new THREE.Mesh(pair.fine.geometry, material)
        const coarseMesh = new THREE.Mesh(pair.coarse.geometry, material)
        fineMesh.position.set(pair.fineLocation.centerX, 0, pair.fineLocation.centerZ)
        coarseMesh.position.set(pair.coarseLocation.centerX, 0, pair.coarseLocation.centerZ)
        fineMesh.updateMatrixWorld(true)
        coarseMesh.updateMatrixWorld(true)
        const ray = new THREE.Raycaster()
        const direction = new THREE.Vector3(0, -1, 0)
        for (let i = 0; i <= 128; i += 1) {
          const along = -8 + i / 8
          const [x, z] = axis === 'x' ? [0, along] : [along, 0]
          ray.set(new THREE.Vector3(x, 100, z), direction)
          const fineHit = ray.intersectObject(fineMesh)[0]
          const coarseHit = ray.intersectObject(coarseMesh)[0]
          expect(fineHit).toBeDefined()
          expect(coarseHit).toBeDefined()
          expect(Math.abs(fineHit.point.y - coarseHit.point.y)).toBeLessThanOrEqual(0.001)
        }
      } finally {
        material.dispose()
      }
    } finally {
      pair.fine.geometry.dispose()
      pair.coarse.geometry.dispose()
    }
  })

  it('rejects incompatible resolutions', () => {
    expect(() => createStitchedTerrainPair({ size: 16, fineSegments: 10, coarseSegments: 3, heightAt })).toThrow()
    expect(() => createStitchedTerrainPair({ size: 16, fineSegments: 8, coarseSegments: 8, heightAt })).toThrow()
  })

  it('uses hysteresis to avoid repeated LOD switching near a threshold', () => {
    expect(selectTerrainLod('fine', 80, 40, 80)).toBe('coarse')
    expect(selectTerrainLod('coarse', 60, 40, 80)).toBe('coarse')
    expect(selectTerrainLod('coarse', 40, 40, 80)).toBe('fine')
    expect(selectTerrainLod('fine', 60, 40, 80)).toBe('fine')
    expect(() => selectTerrainLod('fine', -1, 40, 80)).toThrow()
  })

  it('creates a two-chunk viewer world that samples both sides and disposes resources', () => {
    const world = createTerrainLodWorld({ seed: 1973, size: 64, amplitude: 8, frequency: 0.08 })
    const disposed = []
    const observedMaterials = new Set()
    world.group.children.filter((child) => child.isMesh).forEach((mesh) => {
      mesh.geometry.addEventListener('dispose', () => disposed.push('geometry'))
      if (!observedMaterials.has(mesh.material)) {
        mesh.material.addEventListener('dispose', () => disposed.push('material'))
        observedMaterials.add(mesh.material)
      }
    })
    try {
      expect(Number.isFinite(world.sampleHeight(-10, 0))).toBe(true)
      expect(Number.isFinite(world.sampleHeight(10, 0))).toBe(true)
      expect(world.sampleHeight(65, 0)).toBeNull()
      world.update(0, new THREE.Vector3(100, 0, 0), 'orbit')
      expect(world.lodLevel).toBe('coarse')
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
      world.update(1, new THREE.Vector3(50, 0, 0), 'orbit')
      expect(world.lodLevel).toBe('coarse')
      world.update(2, new THREE.Vector3(100, 0, 0), 'first')
      expect(world.lodLevel).toBe('fine')
      world.setTerrainVisible(false)
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
      world.update(3, new THREE.Vector3(100, 0, 0), 'orbit')
      expect(world.group.children.filter((child) => child.isMesh && child.visible)).toHaveLength(0)
    } finally {
      world.dispose()
    }
    expect(disposed.filter((item) => item === 'geometry')).toHaveLength(3)
    expect(disposed.filter((item) => item === 'material')).toHaveLength(2)
  })

  it('stitches a fine chunk against all four coarse neighbors and shared corners', () => {
    const grid = createStitchedTerrainGrid({
      size: 16,
      resolutions: [[32, 8, 32], [8, 32, 8], [32, 8, 32]],
      heightAt,
    })
    try {
      const center = grid.chunks[4]
      const material = new THREE.MeshBasicMaterial()
      const centerMesh = new THREE.Mesh(center.geometry, material)
      centerMesh.position.set(center.centerX, 0, center.centerZ)
      centerMesh.updateMatrixWorld(true)
      const ray = new THREE.Raycaster()
      for (const [neighborIndex, axis, seam] of [[1, 'z', -8], [3, 'x', -8], [5, 'x', 8], [7, 'z', 8]]) {
        const neighbor = grid.chunks[neighborIndex]
        const neighborMesh = new THREE.Mesh(neighbor.geometry, material)
        neighborMesh.position.set(neighbor.centerX, 0, neighbor.centerZ)
        neighborMesh.updateMatrixWorld(true)
        for (let i = 0; i <= 128; i += 1) {
          const along = -8 + i / 8
          const [x, z] = axis === 'x' ? [seam, along] : [along, seam]
          expect(Math.abs(center.field.sample(x, z).height - neighbor.field.sample(x, z).height))
            .toBeLessThanOrEqual(0.001)
          if (i % 8 === 0) {
            ray.set(new THREE.Vector3(x, 100, z), new THREE.Vector3(0, -1, 0))
            const first = ray.intersectObject(centerMesh)[0]
            const second = ray.intersectObject(neighborMesh)[0]
            expect(first).toBeDefined()
            expect(second).toBeDefined()
            expect(Math.abs(first.point.y - second.point.y)).toBeLessThanOrEqual(0.001)
          }
        }
        const centerNormals = center.geometry.getAttribute('normal')
        const neighborNormals = neighbor.geometry.getAttribute('normal')
        for (let i = 0; i <= 32; i += 1) {
          const coordinate = i / 4
          const lower = Math.min(Math.floor(coordinate), 7)
          const targetIndex = axis === 'x' ? i * 33 + (seam < 0 ? 0 : 32) : (seam < 0 ? 0 : 32) * 33 + i
          const lowerIndex = axis === 'x' ? lower * 9 + (seam < 0 ? 8 : 0) : (seam < 0 ? 8 : 0) * 9 + lower
          const upperIndex = axis === 'x' ? lowerIndex + 9 : lowerIndex + 1
          const expected = new THREE.Vector3().fromBufferAttribute(neighborNormals, lowerIndex)
            .lerp(new THREE.Vector3().fromBufferAttribute(neighborNormals, upperIndex), coordinate - lower).normalize()
          const actual = new THREE.Vector3().fromBufferAttribute(centerNormals, targetIndex).normalize()
          expect(actual.angleTo(expected)).toBeLessThan(THREE.MathUtils.degToRad(3))
        }
      }
      material.dispose()
      for (const [cornerX, cornerZ] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) {
        const normals = grid.chunks.filter((chunk) =>
          Math.abs(chunk.centerX - cornerX) === 8 && Math.abs(chunk.centerZ - cornerZ) === 8)
          .map((chunk) => {
            const column = cornerX > chunk.centerX ? chunk.segments : 0
            const row = cornerZ > chunk.centerZ ? chunk.segments : 0
            const index = row * (chunk.segments + 1) + column
            return new THREE.Vector3().fromBufferAttribute(chunk.geometry.getAttribute('normal'), index).normalize()
          })
        expect(normals).toHaveLength(4)
        normals.slice(1).forEach((normal) => expect(normal.angleTo(normals[0])).toBeLessThan(0.001))
      }
    } finally {
      grid.dispose()
    }
  })

  it('rejects incompatible grid neighbors and releases chunks after a generation error', () => {
    expect(() => createStitchedTerrainGrid({ size: 16, resolutions: [[10, 4]], heightAt })).toThrow()
    expect(() => createStitchedTerrainGrid({
      size: 16, resolutions: Array.from({ length: 16 }, () => Array(16).fill(256)), heightAt,
    })).toThrow('budget')
    const dispose = vi.spyOn(THREE.BufferGeometry.prototype, 'dispose')
    try {
      expect(() => createStitchedTerrainGrid({
        size: 16, resolutions: [[8, 8]],
        heightAt: (x, z) => {
          if (x > 2) throw new Error('injected height failure')
          return heightAt(x, z)
        },
      })).toThrow('injected height failure')
      expect(dispose).toHaveBeenCalled()
    } finally {
      dispose.mockRestore()
    }
  })

  it('aligns every edge in a grid with three resolutions', () => {
    const grid = createStitchedTerrainGrid({
      size: 16, resolutions: [[4, 8, 16], [4, 16, 16], [4, 4, 8]], heightAt,
    })
    try {
      for (const chunk of grid.chunks) {
        for (const [dr, dc] of [[0, 1], [1, 0]]) {
          const row = chunk.row + dr
          const column = chunk.column + dc
          if (row >= grid.rows || column >= grid.columns) continue
          const neighbor = grid.chunks[row * grid.columns + column]
          for (let i = 0; i <= 32; i += 1) {
            const along = -8 + i / 2
            const x = chunk.centerX + (dc ? 8 : along)
            const z = chunk.centerZ + (dr ? 8 : along)
            expect(Math.abs(chunk.field.sample(x, z).height - neighbor.field.sample(x, z).height))
              .toBeLessThanOrEqual(0.001)
          }
        }
      }
    } finally {
      grid.dispose()
    }
  })

  it('shows a fixed nine-chunk diagnostic world and releases its terrain', () => {
    const world = createTerrainGridWorld({ seed: 1973, size: 32, amplitude: 8, frequency: 0.08 })
    const meshes = world.group.children.filter((child) => child.isMesh)
    const disposed = []
    meshes.forEach((mesh) => mesh.geometry.addEventListener('dispose', () => disposed.push(mesh)))
    try {
      expect(meshes).toHaveLength(9)
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
      expect(Number.isFinite(world.sampleHeight(16, 0))).toBe(true)
      expect(world.sampleHeight(49, 0)).toBeNull()
      world.setTerrainVisible(false)
      expect(Number.isFinite(world.sampleHeight(0, 0))).toBe(true)
    } finally {
      world.dispose()
    }
    expect(disposed).toHaveLength(9)
  })
})
