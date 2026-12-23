export function distributeVegetation({
  seed, count, maxCandidates, bounds, sampleSurface, isExcluded = () => false,
  maxSlopeRadians, minMoisture,
}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isInteger(count) || count < 0 || count > 10000 ||
      !Number.isInteger(maxCandidates) || maxCandidates < count || maxCandidates > 100000 ||
      !bounds || ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ].every(Number.isFinite) ||
      bounds.minX >= bounds.maxX || bounds.minZ >= bounds.maxZ ||
      !Number.isFinite(bounds.maxX - bounds.minX) || !Number.isFinite(bounds.maxZ - bounds.minZ) ||
      typeof sampleSurface !== 'function' || typeof isExcluded !== 'function' ||
      !Number.isFinite(maxSlopeRadians) || maxSlopeRadians < 0 || maxSlopeRadians > Math.PI / 2 ||
      !Number.isFinite(minMoisture) || minMoisture < 0 || minMoisture > 1) {
    throw new Error('Invalid vegetation distribution parameters')
  }
  let state = seed >>> 0
  const random = () => {
    state = (state + 0x6d2b79f5) >>> 0
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
  const instances = []
  let attempts = 0
  while (instances.length < count && attempts < maxCandidates) {
    attempts += 1
    const x = bounds.minX + random() * (bounds.maxX - bounds.minX)
    const z = bounds.minZ + random() * (bounds.maxZ - bounds.minZ)
    if (isExcluded(x, z)) continue
    const surface = sampleSurface(x, z)
    if (!surface || !Number.isFinite(surface.height) ||
        !Number.isFinite(surface.slopeRadians) || surface.slopeRadians < 0 ||
        surface.slopeRadians > Math.PI / 2 || !Number.isFinite(surface.moisture) ||
        surface.moisture < 0 || surface.moisture > 1) {
      throw new Error('Missing or invalid vegetation surface sample')
    }
    if (surface.slopeRadians > maxSlopeRadians || surface.moisture < minMoisture) continue
    instances.push({ x, y: surface.height, z, rotation: random() * Math.PI * 2, scale: 0.7 + random() * 0.6 })
  }
  return { instances, attempts, rejected: attempts - instances.length }
}
