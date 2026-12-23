import * as THREE from 'three'

const evidenceStatuses = ['VERIFIED', 'INTERPRETED', 'UNVERIFIED']

function isCalendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function validateEvidence(evidence) {
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence) ||
      !evidenceStatuses.includes(evidence.status) ||
      typeof evidence.source !== 'string' || !evidence.source.trim() ||
      !(evidence.sourceDate === null || isCalendarDate(evidence.sourceDate)) ||
      !(evidence.reference === null || (typeof evidence.reference === 'string' && evidence.reference.trim())) ||
      typeof evidence.note !== 'string' || !evidence.note.trim()) {
    throw new Error('Invalid soil profile evidence')
  }
  if (evidence.status !== 'UNVERIFIED' &&
      (!isCalendarDate(evidence.sourceDate) || typeof evidence.reference !== 'string' || !evidence.reference.trim())) {
    throw new Error('Verified or interpreted soil data requires a dated reference')
  }
}

export function validateSoilProfile(layers) {
  if (!Array.isArray(layers) || layers.length < 1 || layers.length > 16) throw new Error('Invalid soil profile')
  const ids = new Set()
  let total = 0
  for (const layer of layers) {
    if (!layer || typeof layer.id !== 'string' || !/^[a-z0-9-]+$/.test(layer.id) || ids.has(layer.id) ||
        typeof layer.category !== 'string' || !/^[a-z0-9-]+$/.test(layer.category) ||
        !Number.isFinite(layer.thickness) || layer.thickness <= 0 ||
        !Number.isFinite(layer.moisture) || layer.moisture < 0 || layer.moisture > 1 ||
        typeof layer.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(layer.color)) {
      throw new Error('Invalid soil profile layer')
    }
    validateEvidence(layer.evidence)
    ids.add(layer.id)
    total += layer.thickness
    if (!Number.isFinite(total) || total > 1000) throw new Error('Invalid soil profile depth')
  }
  return total
}

export function sampleSoilProfile(layers, depth) {
  const total = validateSoilProfile(layers)
  if (!Number.isFinite(depth) || depth < 0) throw new Error('Invalid soil sample depth')
  if (depth >= total) return null
  let bottom = 0
  for (const layer of layers) {
    bottom += layer.thickness
    if (depth < bottom) return layer
  }
  throw new Error('Soil profile depth could not be resolved')
}

export function createSoilSection({ layers, minX, maxX, z, segments, sampleHeight }) {
  validateSoilProfile(layers)
  if (!Number.isFinite(minX) || !Number.isFinite(maxX) || maxX <= minX || !Number.isFinite(z) ||
      !Number.isInteger(segments) || segments < 1 || segments > 4096 || typeof sampleHeight !== 'function') {
    throw new Error('Invalid soil section parameters')
  }
  const positions = []
  const indices = []
  const groups = []
  const heights = []
  for (let i = 0; i <= segments; i += 1) {
    const height = sampleHeight(minX + (maxX - minX) * i / segments, z)
    if (!Number.isFinite(height)) throw new Error(`Missing soil surface sample: ${i}`)
    heights.push(height)
  }
  let depth = 0
  for (const layer of layers) {
    const start = indices.length
    const base = positions.length / 3
    for (let i = 0; i <= segments; i += 1) {
      const x = minX + (maxX - minX) * i / segments
      positions.push(x, heights[i] - depth, z, x, heights[i] - depth - layer.thickness, z)
      if (i < segments) {
        const index = base + i * 2
        indices.push(index, index + 1, index + 2, index + 1, index + 3, index + 2)
      }
    }
    groups.push({ start, count: indices.length - start })
    depth += layer.thickness
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setIndex(indices)
  groups.forEach((group, index) => geometry.addGroup(group.start, group.count, index))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return geometry
}
