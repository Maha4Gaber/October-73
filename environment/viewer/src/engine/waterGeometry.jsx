import * as THREE from 'three'

/** Build the same still-water surface used by the master environment viewer. */
export function createWaterGeometry(body) {
  let geometry
  if (body.polygon) {
    if (!Array.isArray(body.polygon) || body.polygon.length < 3 || !Number.isFinite(body.level) ||
      body.polygon.some((point) => !Array.isArray(point) || point.length < 2 ||
        !Number.isFinite(point[0]) || !Number.isFinite(point[1]))) {
      throw new Error(`Invalid polygon water body: ${body.id ?? body.name ?? ''}`)
    }
    const shape = new THREE.Shape(body.polygon.map(([x, z]) => new THREE.Vector2(x, z)))
    geometry = new THREE.ShapeGeometry(shape)
    const position = geometry.getAttribute('position')
    for (let i = 0; i < position.count; i += 1) {
      position.setXYZ(i, position.getX(i), body.level, position.getY(i))
    }
    geometry.setIndex([...geometry.getIndex().array].reverse())
  } else if (body.points && body.points.length > 1) {
    const points = body.points
    if (!Array.isArray(points) || !Number.isFinite(body.width) || body.width <= 0 ||
      points.some((point) => !Array.isArray(point) || point.length < 3 ||
        point.slice(0, 3).some((value) => !Number.isFinite(value)))) {
      throw new Error(`Invalid channel water body: ${body.id ?? body.name ?? ''}`)
    }
    const half = body.width / 2
    const positions = []
    const indices = []
    for (let i = 0; i < points.length; i += 1) {
      const prev = points[Math.max(0, i - 1)]
      const next = points[Math.min(points.length - 1, i + 1)]
      let dx = next[0] - prev[0]
      let dz = next[2] - prev[2]
      const length = Math.hypot(dx, dz) || 1
      dx /= length
      dz /= length
      positions.push(points[i][0] - dz * half, points[i][1], points[i][2] + dx * half,
        points[i][0] + dz * half, points[i][1], points[i][2] - dx * half)
      if (i < points.length - 1) {
        const a = i * 2
        indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setIndex(indices)
  } else {
    return null
  }
  geometry.computeBoundingSphere()
  return geometry
}

/** Sample the still surface of a water mesh in its local X/Z coordinates. */
export function createWaterSurfaceSampler(geometry) {
  const positions = geometry.getAttribute('position')
  const indices = geometry.getIndex()
  const count = indices ? indices.count : positions.count
  const cellSize = 64
  const cells = new Map()
  const large = []
  for (let i = 0; i < count; i += 3) {
    const points = [0, 1, 2].map((offset) => {
      const index = indices ? indices.getX(i + offset) : i + offset
      return [positions.getX(index), positions.getY(index), positions.getZ(index)]
    })
    const [a, b, c] = points
    const determinant = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2])
    if (Math.abs(determinant) < 1e-10) continue
    const triangle = { a, b, c, determinant }
    const minX = Math.floor(Math.min(a[0], b[0], c[0]) / cellSize)
    const maxX = Math.floor(Math.max(a[0], b[0], c[0]) / cellSize)
    const minZ = Math.floor(Math.min(a[2], b[2], c[2]) / cellSize)
    const maxZ = Math.floor(Math.max(a[2], b[2], c[2]) / cellSize)
    if ((maxX - minX + 1) * (maxZ - minZ + 1) > 1024) {
      large.push(triangle)
      continue
    }
    for (let z = minZ; z <= maxZ; z += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const key = `${x},${z}`
        if (!cells.has(key)) cells.set(key, [])
        cells.get(key).push(triangle)
      }
    }
  }
  return (x, z) => {
    const key = `${Math.floor(x / cellSize)},${Math.floor(z / cellSize)}`
    let height = null
    for (const list of [cells.get(key) ?? [], large]) {
      for (const { a, b, c, determinant } of list) {
        const u = ((b[2] - c[2]) * (x - c[0]) + (c[0] - b[0]) * (z - c[2])) / determinant
        const v = ((c[2] - a[2]) * (x - c[0]) + (a[0] - c[0]) * (z - c[2])) / determinant
        const w = 1 - u - v
        if (u < -1e-7 || v < -1e-7 || w < -1e-7) continue
        const value = u * a[1] + v * b[1] + w * c[1]
        if (height === null || value > height) height = value
      }
    }
    return height
  }
}

/** Clip the actual surface triangles, including channel width, to a region. */
export function clipWaterGeometry(geometry, bounds) {
  const positions = geometry.getAttribute('position')
  const indices = geometry.getIndex()
  const count = indices ? indices.count : positions.count
  const output = []
  const edges = [
    [0, bounds.minX, 1], [0, bounds.maxX, -1],
    [2, bounds.minZ, 1], [2, bounds.maxZ, -1],
  ]
  for (let i = 0; i < count; i += 3) {
    let polygon = [0, 1, 2].map((offset) => {
      const index = indices ? indices.getX(i + offset) : i + offset
      return [positions.getX(index), positions.getY(index), positions.getZ(index)]
    })
    for (const [axis, limit, direction] of edges) {
      const clipped = []
      for (let j = 0; j < polygon.length; j += 1) {
        const a = polygon[j]
        const b = polygon[(j + 1) % polygon.length]
        const insideA = direction * (a[axis] - limit) >= 0
        const insideB = direction * (b[axis] - limit) >= 0
        if (insideA) clipped.push(a)
        if (insideA !== insideB) {
          const t = (limit - a[axis]) / (b[axis] - a[axis])
          clipped.push(a.map((value, k) => value + t * (b[k] - value)))
        }
      }
      polygon = clipped
      if (!polygon.length) break
    }
    for (let j = 1; j + 1 < polygon.length; j += 1) {
      const [a, b, c] = [polygon[0], polygon[j], polygon[j + 1]]
      const area = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0])
      if (Math.abs(area) < 1e-10) continue
      for (const point of [a, b, c]) output.push(point[0] - bounds.minX, point[1], point[2] - bounds.minZ)
    }
  }
  return output
}
