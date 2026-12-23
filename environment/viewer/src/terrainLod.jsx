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
