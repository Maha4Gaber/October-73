import * as THREE from 'three'
import { createHeightfield } from './heightfield.jsx'

// Geometry uses a local origin; place its mesh at (centerX, 0, centerZ).
export function createTerrainChunkGeometry({ size, segments, heightAt, centerX = 0, centerZ = 0 }) {
  const field = createHeightfield({ size, segments, heightAt, centerX, centerZ })
  if (!Number.isFinite(Math.fround(size / 2))) {
    throw new Error('Terrain chunk geometry exceeds Float32 bounds')
  }
  const step = size / segments
  const minX = centerX - size / 2
  const minZ = centerZ - size / 2
  const side = segments + 1
  const normals = new Float32Array(side * side * 3)

  function height(column, row) {
    if (column >= 0 && column <= segments && row >= 0 && row <= segments) {
      return field.vertexHeight(column, row)
    }
    const value = heightAt(minX + column * step, minZ + row * step)
    if (!Number.isFinite(value) || !Number.isFinite(Math.fround(value))) {
      throw new Error(`Invalid terrain halo height at ${column}, ${row}`)
    }
    return Math.fround(value)
  }

  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      const dx = (height(column + 1, row) - height(column - 1, row)) / (2 * step)
      const dz = (height(column, row + 1) - height(column, row - 1)) / (2 * step)
      const length = Math.hypot(dx, 1, dz)
      if (!Number.isFinite(length)) throw new Error('Terrain normal cannot be represented')
      const index = (row * side + column) * 3
      normals[index] = -dx / length
      normals[index + 1] = 1 / length
      normals[index + 2] = -dz / length
    }
  }

  const geometry = new THREE.PlaneGeometry(size, size, segments, segments)
  geometry.rotateX(-Math.PI / 2)
  const positions = geometry.getAttribute('position')
  for (let i = 0; i < positions.count; i += 1) {
    positions.setY(i, field.vertexHeight(i % side, Math.floor(i / side)))
  }
  positions.needsUpdate = true
  geometry.setAttribute('normal', new THREE.BufferAttribute(normals, 3))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return { geometry, field }
}
