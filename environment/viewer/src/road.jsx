import * as THREE from 'three'

function cross(a, b, point) {
  return (b.x - a.x) * (point.z - a.z) - (b.z - a.z) * (point.x - a.x)
}

function clipToTriangle(polygon, triangle) {
  let output = polygon
  for (let edge = 0; edge < 3 && output.length; edge += 1) {
    const a = triangle[edge]
    const b = triangle[(edge + 1) % 3]
    const input = output
    output = []
    let previous = input[input.length - 1]
    let previousDistance = cross(a, b, previous)
    for (const current of input) {
      const currentDistance = cross(a, b, current)
      const previousInside = previousDistance >= -1e-10
      const currentInside = currentDistance >= -1e-10
      if (previousInside !== currentInside) {
        const t = previousDistance / (previousDistance - currentDistance)
        const interpolate = (key) => previous[key] + (current[key] - previous[key]) * t
        output.push({ x: interpolate('x'), z: interpolate('z'), u: interpolate('u'), v: interpolate('v'), shade: interpolate('shade') })
      }
      if (currentInside) output.push(current)
      previous = current
      previousDistance = currentDistance
    }
  }
  return output
}

// sampleHeight must use the same heightfield grid and diagonal as terrain.
export function createDiagnosticRoadGeometry({ points, width, shoulder, sampleHeight, terrain }) {
  if (!Array.isArray(points) || points.length < 2 || points.length > 64 ||
      points.some((point) => !point || !Number.isFinite(point.x) || !Number.isFinite(point.z)) ||
      !Number.isFinite(width) || width <= 0 || width > 20 ||
      !Number.isFinite(shoulder) || shoulder <= 0 || shoulder > 5 ||
      typeof sampleHeight !== 'function' || !terrain ||
      !Number.isFinite(terrain.size) || terrain.size <= 0 ||
      !Number.isInteger(terrain.segments) || terrain.segments < 1 || terrain.segments > 1024 ||
      !Number.isFinite(terrain.centerX) || !Number.isFinite(terrain.centerZ)) {
    throw new Error('Invalid diagnostic road parameters')
  }
  for (let i = 1; i < points.length; i += 1) {
    if (points[i].x === points[i - 1].x && points[i].z === points[i - 1].z) {
      throw new Error('Road points must not repeat consecutively')
    }
  }
  const curve = new THREE.CatmullRomCurve3(points.map((point) => new THREE.Vector3(point.x, 0, point.z)))
  const length = curve.getLength()
  const segments = Math.ceil(length / 0.5)
  if (!Number.isFinite(length) || segments < 1 || segments > 4096) {
    throw new Error('Diagnostic road length exceeds supported bounds')
  }
  const step = terrain.size / terrain.segments
  const minX = terrain.centerX - terrain.size / 2
  const minZ = terrain.centerZ - terrain.size / 2
  const maxX = minX + terrain.size
  const maxZ = minZ + terrain.size
  if (!Number.isFinite(step) || step <= 0 || ![minX, minZ, maxX, maxZ].every(Number.isFinite) ||
      minX + step <= minX || minZ + step <= minZ) {
    throw new Error('Invalid road terrain grid')
  }
  const outer = width / 2 + shoulder
  const offsets = [-outer, -width / 2, 0, width / 2, outer]
  const rows = []
  for (let row = 0; row <= segments; row += 1) {
    const t = row / segments
    const point = curve.getPointAt(t)
    const tangent = curve.getTangentAt(t)
    const tangentLength = Math.hypot(tangent.x, tangent.z)
    if (!Number.isFinite(tangentLength) || tangentLength < 1e-8) throw new Error('Road tangent is undefined')
    rows.push(offsets.map((offset, column) => {
      const x = point.x - tangent.z / tangentLength * offset
      const z = point.z + tangent.x / tangentLength * offset
      if (x < minX || x > maxX || z < minZ || z > maxZ ||
          !Number.isFinite(Math.fround(x)) || !Number.isFinite(Math.fround(z)) ||
          !Number.isFinite(sampleHeight(x, z))) {
        throw new Error(`Missing or invalid road ground at row ${row}, column ${column}`)
      }
      return { x, z, u: column / 4, v: t, shade: column === 0 || column === 4 ? 1 : 0 }
    }))
  }
  const positions = []
  const colors = []
  const uvs = []
  const road = new THREE.Color('#97816a')
  const shoulderColor = new THREE.Color('#b59b77')
  const color = new THREE.Color()
  let testedCells = 0

  function appendClippedTriangle(subject) {
    const firstColumn = Math.max(0, Math.floor((Math.min(...subject.map((p) => p.x)) - minX) / step))
    const lastColumn = Math.min(terrain.segments - 1, Math.floor((Math.max(...subject.map((p) => p.x)) - minX) / step))
    const firstRow = Math.max(0, Math.floor((Math.min(...subject.map((p) => p.z)) - minZ) / step))
    const lastRow = Math.min(terrain.segments - 1, Math.floor((Math.max(...subject.map((p) => p.z)) - minZ) / step))
    for (let row = firstRow; row <= lastRow; row += 1) {
      for (let column = firstColumn; column <= lastColumn; column += 1) {
        testedCells += 1
        if (testedCells > 500000) throw new Error('Road terrain clipping budget exceeded')
        const x = minX + column * step
        const z = minZ + row * step
        const a = { x, z }
        const b = { x: x + step, z }
        const c = { x: x + step, z: z + step }
        const d = { x, z: z + step }
        for (const triangle of [[a, b, d], [c, d, b]]) {
          const polygon = clipToTriangle(subject, triangle)
          for (let i = 1; i + 1 < polygon.length; i += 1) {
            const vertices = [polygon[0], polygon[i], polygon[i + 1]]
            if (Math.abs(cross(...vertices)) < 1e-10) continue
            for (const vertex of vertices) {
              const height = sampleHeight(vertex.x, vertex.z)
              if (!Number.isFinite(height) || !Number.isFinite(Math.fround(height + 0.04))) {
                throw new Error('Missing or invalid road ground inside terrain')
              }
              positions.push(vertex.x, height + 0.04, vertex.z)
              color.copy(road).lerp(shoulderColor, vertex.shade).toArray(colors, colors.length)
              uvs.push(vertex.u, vertex.v)
            }
          }
        }
      }
    }
  }

  for (let row = 0; row < segments; row += 1) {
    for (let column = 0; column < 4; column += 1) {
      const a = rows[row][column]
      const b = rows[row + 1][column]
      const c = rows[row + 1][column + 1]
      const d = rows[row][column + 1]
      appendClippedTriangle([a, d, b])
      appendClippedTriangle([b, d, c])
    }
  }
  if (!positions.length) throw new Error('Road produced no geometry')
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
  return { geometry, length, segments }
}
