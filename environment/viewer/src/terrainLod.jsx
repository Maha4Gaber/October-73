import * as THREE from 'three'
import { createTerrainChunkGeometry } from './terrainChunk.jsx'

export function selectTerrainLod(current, distance, nearDistance, farDistance) {
  if (!['fine', 'coarse'].includes(current) || !Number.isFinite(distance) || distance < 0 ||
      !Number.isFinite(nearDistance) || nearDistance < 0 ||
      !Number.isFinite(farDistance) || farDistance <= nearDistance) {
    throw new Error('Invalid terrain LOD selection parameters')
  }
  if (current === 'fine' && distance >= farDistance) return 'coarse'
  if (current === 'coarse' && distance <= nearDistance) return 'fine'
  return current
}

export function selectTerrainGridLevels(grid, current, camera, nearDistance, farDistance) {
  if (!grid || !Array.isArray(grid.chunks) || grid.chunks.length === 0 || !Array.isArray(current) ||
      current.length !== grid.chunks.length || !Number.isFinite(grid.size) || grid.size <= 0 ||
      !camera || !Number.isFinite(camera.x) || !Number.isFinite(camera.z) ||
      !Number.isFinite(nearDistance) || nearDistance < 0 ||
      !Number.isFinite(farDistance) || farDistance <= nearDistance) {
    throw new Error('Invalid terrain grid LOD selection')
  }
  return grid.chunks.map((chunk, index) => {
    if (!Number.isFinite(chunk.centerX) || !Number.isFinite(chunk.centerZ)) {
      throw new Error('Invalid terrain grid chunk position')
    }
    const dx = Math.max(0, Math.abs(camera.x - chunk.centerX) - grid.size / 2)
    const dz = Math.max(0, Math.abs(camera.z - chunk.centerZ) - grid.size / 2)
    return selectTerrainLod(current[index], Math.hypot(dx, dz), nearDistance, farDistance)
  })
}

export function createStitchedTerrainPair({
  size, fineSegments, coarseSegments, heightAt, axis = 'x', centerX = 0, centerZ = 0,
}) {
  if (!Number.isFinite(size) || size <= 0 ||
      !Number.isInteger(fineSegments) || !Number.isInteger(coarseSegments) ||
      coarseSegments < 1 || fineSegments <= coarseSegments || fineSegments > 1024 ||
      fineSegments % coarseSegments !== 0 || !['x', 'z'].includes(axis) ||
      !Number.isFinite(centerX) || !Number.isFinite(centerZ) || typeof heightAt !== 'function') {
    throw new Error('Invalid terrain LOD pair parameters')
  }
  const seam = axis === 'x' ? centerX : centerZ
  const fineCenter = seam - size / 2
  const coarseCenter = seam + size / 2
  const fineMin = fineCenter - size / 2
  const coarseMin = coarseCenter - size / 2
  if (fineMin + fineSegments * (size / fineSegments) !== coarseMin) {
    throw new Error('Terrain LOD pair boundary is not exactly representable')
  }
  const fineLocation = axis === 'x' ? { centerX: fineCenter, centerZ } : { centerX, centerZ: fineCenter }
  const coarseLocation = axis === 'x' ? { centerX: coarseCenter, centerZ } : { centerX, centerZ: coarseCenter }
  const coarse = createTerrainChunkGeometry({ size, segments: coarseSegments, heightAt, ...coarseLocation })
  const stitchedHeight = (x, z) => {
    if ((axis === 'x' ? x === coarseMin : z === coarseMin)) {
      const sample = coarse.field.sample(x, z)
      if (sample) return sample.height
    }
    return heightAt(x, z)
  }
  let fine
  try {
    fine = createTerrainChunkGeometry({ size, segments: fineSegments, heightAt: stitchedHeight, ...fineLocation })
  } catch (error) {
    coarse.geometry.dispose()
    throw error
  }
  const fineNormals = fine.geometry.getAttribute('normal')
  const coarseNormals = coarse.geometry.getAttribute('normal')
  const first = new THREE.Vector3()
  const second = new THREE.Vector3()
  for (let i = 0; i <= fineSegments; i += 1) {
    const coordinate = i * coarseSegments / fineSegments
    const lower = Math.min(Math.floor(coordinate), coarseSegments - 1)
    const fraction = coordinate - lower
    const fineIndex = axis === 'x' ? i * (fineSegments + 1) + fineSegments : fineSegments * (fineSegments + 1) + i
    const lowerIndex = axis === 'x' ? lower * (coarseSegments + 1) : lower
    const upperIndex = axis === 'x' ? (lower + 1) * (coarseSegments + 1) : lower + 1
    first.fromBufferAttribute(coarseNormals, lowerIndex)
    second.fromBufferAttribute(coarseNormals, upperIndex)
    first.lerp(second, fraction).normalize()
    fineNormals.setXYZ(fineIndex, first.x, first.y, first.z)
  }
  fineNormals.needsUpdate = true
  return { fine, coarse, fineLocation, coarseLocation }
}

export function createStitchedTerrainGrid({ size, resolutions, heightAt, centerX = 0, centerZ = 0 }) {
  if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(centerX) || !Number.isFinite(centerZ) ||
      typeof heightAt !== 'function' || !Array.isArray(resolutions) || resolutions.length < 1 ||
      resolutions.length > 16 || !Array.isArray(resolutions[0]) || resolutions[0].length < 1 ||
      resolutions[0].length > 16 || resolutions.some((row) => !Array.isArray(row) ||
        row.length !== resolutions[0].length || row.some((value) => !Number.isInteger(value) || value < 1 || value > 256))) {
    throw new Error('Invalid terrain LOD grid parameters')
  }
  const rows = resolutions.length
  const columns = resolutions[0].length
  if (resolutions.flat().reduce((total, value) => total + (value + 1) ** 2, 0) > 1000000) {
    throw new Error('Terrain LOD grid vertex budget exceeded')
  }
  const minX = centerX - columns * size / 2
  const minZ = centerZ - rows * size / 2
  const chunks = []
  const neighbors = (row, column) => [
    { row, column: column - 1, edge: 'west' },
    { row, column: column + 1, edge: 'east' },
    { row: row - 1, column, edge: 'north' },
    { row: row + 1, column, edge: 'south' },
  ].filter((item) => item.row >= 0 && item.row < rows && item.column >= 0 && item.column < columns)
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const segments = resolutions[row][column]
      const x = minX + column * size
      const z = minZ + row * size
      if (!Number.isFinite(x) || !Number.isFinite(z) ||
          x + segments * (size / segments) !== minX + (column + 1) * size ||
          z + segments * (size / segments) !== minZ + (row + 1) * size ||
          x + size / 2 - size / 2 !== x || z + size / 2 - size / 2 !== z ||
          neighbors(row, column).some((item) => {
            const other = resolutions[item.row][item.column]
            return Math.max(segments, other) % Math.min(segments, other) !== 0
          })) {
        throw new Error('Incompatible terrain LOD grid boundaries or resolutions')
      }
    }
  }
  const at = (row, column) => chunks[row * columns + column]
  try {
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const segments = resolutions[row][column]
        const location = { centerX: minX + (column + 0.5) * size, centerZ: minZ + (row + 0.5) * size }
        chunks.push({ row, column, segments, ...location,
          ...createTerrainChunkGeometry({ size, segments, heightAt, ...location }) })
      }
    }
    for (const chunk of [...chunks].sort((a, b) => a.segments - b.segments)) {
      const coarse = neighbors(chunk.row, chunk.column)
        .map((item) => ({ ...item, chunk: at(item.row, item.column) }))
        .filter((item) => item.chunk.segments < chunk.segments)
      if (!coarse.length) continue
      const x0 = minX + chunk.column * size
      const x1 = x0 + size
      const z0 = minZ + chunk.row * size
      const z1 = z0 + size
      const stitchedHeight = (x, z) => {
        const matches = coarse.filter(({ edge }) =>
          (edge === 'west' && x === x0 && z >= z0 && z <= z1) ||
          (edge === 'east' && x === x1 && z >= z0 && z <= z1) ||
          (edge === 'north' && z === z0 && x >= x0 && x <= x1) ||
          (edge === 'south' && z === z1 && x >= x0 && x <= x1))
        if (!matches.length) return heightAt(x, z)
        const samples = matches.map(({ chunk: neighbor }) => neighbor.field.sample(x, z))
        if (samples.some((sample) => !sample) ||
            samples.some((sample) => Math.abs(sample.height - samples[0].height) > 0.001)) {
          throw new Error('Terrain LOD grid corner samples disagree')
        }
        return samples[0].height
      }
      const replacement = createTerrainChunkGeometry({
        size, segments: chunk.segments, centerX: chunk.centerX, centerZ: chunk.centerZ, heightAt: stitchedHeight,
      })
      chunk.geometry.dispose()
      chunk.geometry = replacement.geometry
      chunk.field = replacement.field
    }
    const vector = new THREE.Vector3()
    const sum = new THREE.Vector3()
    for (let row = 0; row <= rows; row += 1) {
      for (let column = 0; column <= columns; column += 1) {
        const corners = []
        for (const r of [row - 1, row]) {
          for (const c of [column - 1, column]) {
            if (r < 0 || r >= rows || c < 0 || c >= columns) continue
            const chunk = at(r, c)
            const index = (r < row ? chunk.segments : 0) * (chunk.segments + 1) + (c < column ? chunk.segments : 0)
            corners.push({ normals: chunk.geometry.getAttribute('normal'), index })
          }
        }
        sum.set(0, 0, 0)
        corners.forEach(({ normals, index }) => sum.add(vector.fromBufferAttribute(normals, index)))
        sum.normalize()
        corners.forEach(({ normals, index }) => normals.setXYZ(index, sum.x, sum.y, sum.z))
      }
    }
    const start = new THREE.Vector3()
    const end = new THREE.Vector3()
    for (const chunk of [...chunks].sort((a, b) => a.segments - b.segments)) {
      const normals = chunk.geometry.getAttribute('normal')
      for (const neighbor of neighbors(chunk.row, chunk.column)) {
        const coarse = at(neighbor.row, neighbor.column)
        if (coarse.segments >= chunk.segments) continue
        const source = coarse.geometry.getAttribute('normal')
        const vertical = neighbor.edge === 'west' || neighbor.edge === 'east'
        const targetColumn = neighbor.edge === 'west' ? 0 : chunk.segments
        const sourceColumn = neighbor.edge === 'west' ? coarse.segments : 0
        const targetRow = neighbor.edge === 'north' ? 0 : chunk.segments
        const sourceRow = neighbor.edge === 'north' ? coarse.segments : 0
        for (let i = 0; i <= chunk.segments; i += 1) {
          const coordinate = i * coarse.segments / chunk.segments
          const lower = Math.min(Math.floor(coordinate), coarse.segments - 1)
          const lowerIndex = vertical ? lower * (coarse.segments + 1) + sourceColumn
            : sourceRow * (coarse.segments + 1) + lower
          const upperIndex = vertical ? (lower + 1) * (coarse.segments + 1) + sourceColumn : lowerIndex + 1
          start.fromBufferAttribute(source, lowerIndex)
          end.fromBufferAttribute(source, upperIndex)
          start.lerp(end, coordinate - lower).normalize()
          const index = vertical ? i * (chunk.segments + 1) + targetColumn
            : targetRow * (chunk.segments + 1) + i
          normals.setXYZ(index, start.x, start.y, start.z)
        }
      }
      normals.needsUpdate = true
    }
    return { chunks, rows, columns, size, dispose() { chunks.forEach((chunk) => chunk.geometry.dispose()) } }
  } catch (error) {
    chunks.forEach((chunk) => chunk.geometry.dispose())
    throw error
  }
}
