export function distributeVegetation({
  seed, count, maxCandidates, bounds, sampleSurface, isExcluded = () => false,
  maxSlopeRadians, minMoisture, minSpacing = 0, namespace = 'default', existingPoints = [],
}) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isInteger(count) || count < 0 || count > 10000 ||
      !Number.isInteger(maxCandidates) || maxCandidates < count || maxCandidates > 100000 ||
      !bounds || ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ].every(Number.isFinite) ||
      bounds.minX >= bounds.maxX || bounds.minZ >= bounds.maxZ ||
      !Number.isFinite(bounds.maxX - bounds.minX) || !Number.isFinite(bounds.maxZ - bounds.minZ) ||
      typeof sampleSurface !== 'function' || typeof isExcluded !== 'function' ||
      !Array.isArray(existingPoints) || existingPoints.length > 10000 ||
      (existingPoints.length > 0 && minSpacing === 0) ||
      existingPoints.some((point) => !point || !Number.isFinite(point.x) || !Number.isFinite(point.z) ||
        !Number.isSafeInteger(Math.floor((point.x - bounds.minX) / minSpacing)) ||
        !Number.isSafeInteger(Math.floor((point.z - bounds.minZ) / minSpacing))) ||
      typeof namespace !== 'string' || !/^[a-z0-9-]+$/.test(namespace) ||
      !Number.isFinite(minSpacing) || minSpacing < 0 ||
      (minSpacing > 0 && (!Number.isSafeInteger(Math.floor((bounds.maxX - bounds.minX) / minSpacing)) ||
        !Number.isSafeInteger(Math.floor((bounds.maxZ - bounds.minZ) / minSpacing)))) ||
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
  const cells = new Map()
  const addToCell = (x, z, point) => {
    const key = `${x},${z}`
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(point)
  }
  for (const point of existingPoints) {
    addToCell(Math.floor((point.x - bounds.minX) / minSpacing), Math.floor((point.z - bounds.minZ) / minSpacing), point)
  }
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
    let cellX
    let cellZ
    if (minSpacing > 0) {
      cellX = Math.floor((x - bounds.minX) / minSpacing)
      cellZ = Math.floor((z - bounds.minZ) / minSpacing)
      let tooClose = false
      for (let dx = -1; dx <= 1 && !tooClose; dx += 1) {
        for (let dz = -1; dz <= 1 && !tooClose; dz += 1) {
          const nearby = cells.get(`${cellX + dx},${cellZ + dz}`) || []
          tooClose = nearby.some((item) => Math.hypot(item.x - x, item.z - z) < minSpacing)
        }
      }
      if (tooClose) continue
    }
    const instance = {
      id: `${namespace}:${seed}:${attempts}`,
      x, y: surface.height, z, rotation: random() * Math.PI * 2, scale: 0.7 + random() * 0.6,
    }
    instances.push(instance)
    if (minSpacing > 0) {
      addToCell(cellX, cellZ, instance)
    }
  }
  return { instances, attempts, rejected: attempts - instances.length }
}
