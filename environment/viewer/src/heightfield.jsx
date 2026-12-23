export function createHeightfield({ size, segments, heightAt, centerX = 0, centerZ = 0 }) {
  if (!Number.isFinite(size) || size <= 0 ||
      !Number.isInteger(segments) || segments < 1 || segments > 1024 ||
      !Number.isFinite(centerX) || !Number.isFinite(centerZ) ||
      typeof heightAt !== 'function') {
    throw new Error('Invalid heightfield parameters')
  }

  const step = size / segments
  const minX = centerX - size / 2
  const minZ = centerZ - size / 2
  const maxX = minX + size
  const maxZ = minZ + size
  if (!Number.isFinite(step) || step <= 0 ||
      !Number.isFinite(minX) || !Number.isFinite(minZ) ||
      !Number.isFinite(maxX) || !Number.isFinite(maxZ) ||
      minX + step <= minX || minZ + step <= minZ ||
      maxX - step >= maxX || maxZ - step >= maxZ) {
    throw new Error('Heightfield bounds or spacing cannot be represented')
  }
  const side = segments + 1
  const heights = new Float32Array(side * side)
  for (let row = 0; row < side; row += 1) {
    for (let column = 0; column < side; column += 1) {
      const height = heightAt(minX + column * step, minZ + row * step)
      if (!Number.isFinite(height) || !Number.isFinite(Math.fround(height))) {
        throw new Error(`Invalid height at ${column}, ${row}`)
      }
      heights[row * side + column] = height
    }
  }

  function vertexHeight(column, row) {
    if (!Number.isInteger(column) || !Number.isInteger(row) ||
        column < 0 || column > segments || row < 0 || row > segments) {
      throw new RangeError('Heightfield vertex outside bounds')
    }
    return heights[row * side + column]
  }

  function sample(x, z) {
    if (!Number.isFinite(x) || !Number.isFinite(z)) {
      throw new Error('Heightfield coordinates must be finite')
    }
    if (x < minX || x > maxX || z < minZ || z > maxZ) return null
    const gx = Math.min(segments, Math.max(0, (x - minX) / step))
    const gz = Math.min(segments, Math.max(0, (z - minZ) / step))
    const column = Math.min(Math.floor(gx), segments - 1)
    const row = Math.min(Math.floor(gz), segments - 1)
    const u = gx - column
    const v = gz - row
    const a = vertexHeight(column, row)
    const b = vertexHeight(column, row + 1)
    const c = vertexHeight(column + 1, row + 1)
    const d = vertexHeight(column + 1, row)
    let height, dx, dz
    if (u + v <= 1) {
      dx = (d - a) / step
      dz = (b - a) / step
      height = a + u * (d - a) + v * (b - a)
    } else {
      dx = (c - b) / step
      dz = (c - d) / step
      height = c + (1 - u) * (b - c) + (1 - v) * (d - c)
    }
    return { height, slopeRadians: Math.atan(Math.hypot(dx, dz)) }
  }

  return { segments, vertexHeight, sample }
}
