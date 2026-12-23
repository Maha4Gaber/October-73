import { describe, expect, it } from 'vitest'
import * as THREE from 'three'
import { createTerrainChunkGeometry } from './terrainChunk.jsx'

describe('terrain chunk geometry', () => {
  const heightAt = (x, z) => 2 * Math.sin(x * 0.17) + Math.cos(z * 0.21) + x * z * 0.005

  it.each(['x', 'z'])('aligns positions and smooth normals across neighboring %s edges', (axis) => {
    const options = { size: 8, segments: 16, heightAt }
    const first = axis === 'x' ? { centerX: -4, centerZ: 0 } : { centerX: 0, centerZ: -4 }
    const second = axis === 'x' ? { centerX: 4, centerZ: 0 } : { centerX: 0, centerZ: 4 }
    const left = createTerrainChunkGeometry({ ...options, ...first })
    const right = createTerrainChunkGeometry({ ...options, ...second })
    try {
      const positionsA = left.geometry.getAttribute('position')
      const positionsB = right.geometry.getAttribute('position')
      const normalsA = left.geometry.getAttribute('normal')
      const normalsB = right.geometry.getAttribute('normal')
      let maxPositionError = 0
      let maxNormalAngle = 0
      for (let row = 0; row <= options.segments; row += 1) {
        const a = axis === 'x' ? row * 17 + 16 : 16 * 17 + row
        const b = axis === 'x' ? row * 17 : row
        const delta = Math.hypot(
          positionsA.getX(a) + first.centerX - positionsB.getX(b) - second.centerX,
          positionsA.getY(a) - positionsB.getY(b),
          positionsA.getZ(a) + first.centerZ - positionsB.getZ(b) - second.centerZ,
        )
        maxPositionError = Math.max(maxPositionError, delta)
        const na = new THREE.Vector3().fromBufferAttribute(normalsA, a).normalize()
        const nb = new THREE.Vector3().fromBufferAttribute(normalsB, b).normalize()
        maxNormalAngle = Math.max(maxNormalAngle, na.angleTo(nb))
      }
      expect(maxPositionError).toBeLessThanOrEqual(0.001)
      expect(maxNormalAngle).toBeLessThanOrEqual(THREE.MathUtils.degToRad(3))
    } finally {
      left.geometry.dispose()
      right.geometry.dispose()
    }
  })

  it('matches the visual triangles on a quarter-metre grid across a chunk boundary', () => {
    const options = { size: 8, segments: 8, heightAt }
    const left = createTerrainChunkGeometry({ ...options, centerX: -4 })
    const right = createTerrainChunkGeometry({ ...options, centerX: 4 })
    const material = new THREE.MeshBasicMaterial()
    const meshes = [new THREE.Mesh(left.geometry, material), new THREE.Mesh(right.geometry, material)]
    meshes[0].position.x = -4
    meshes[1].position.x = 4
    meshes.forEach((mesh) => mesh.updateMatrixWorld(true))
    const raycaster = new THREE.Raycaster()
    const direction = new THREE.Vector3(0, -1, 0)
    let maxError = 0
    try {
      for (let ix = -32; ix <= 32; ix += 1) {
        for (let iz = -16; iz <= 16; iz += 1) {
          const x = ix / 4
          const z = iz / 4
          const chunk = x <= 0 ? left : right
          const mesh = x <= 0 ? meshes[0] : meshes[1]
          raycaster.set(new THREE.Vector3(x, 100, z), direction)
          const hits = raycaster.intersectObject(mesh)
          expect(hits.length).toBeGreaterThan(0)
          maxError = Math.max(maxError, Math.abs(chunk.field.sample(x, z).height - hits[0].point.y))
        }
      }
      expect(maxError).toBeLessThanOrEqual(0.02)
    } finally {
      left.geometry.dispose()
      right.geometry.dispose()
      material.dispose()
    }
  })

  it('rejects missing samples beyond the edge instead of inventing normals', () => {
    expect(() => createTerrainChunkGeometry({
      size: 2,
      segments: 1,
      heightAt: (x, z) => Math.abs(x) > 1 || Math.abs(z) > 1 ? NaN : 0,
    })).toThrow('Invalid terrain halo height')
  })
})
