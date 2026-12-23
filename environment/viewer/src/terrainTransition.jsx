import * as THREE from 'three'

function gcd(a, b) {
  while (b) [a, b] = [b, a % b]
  return a
}

function sampleNormal(chunk, size, x, z, target, first, second) {
  const segments = chunk.segments
  const gx = Math.min(segments, Math.max(0, (x - (chunk.centerX - size / 2)) * segments / size))
  const gz = Math.min(segments, Math.max(0, (z - (chunk.centerZ - size / 2)) * segments / size))
  const column = Math.min(Math.floor(gx), segments - 1)
  const row = Math.min(Math.floor(gz), segments - 1)
  const u = gx - column
  const v = gz - row
  const a = row * (segments + 1) + column
  const b = a + segments + 1
  const c = b + 1
  const d = a + 1
  const normals = chunk.geometry.getAttribute('normal')
  if (u + v <= 1) {
    target.fromBufferAttribute(normals, a).multiplyScalar(1 - u - v)
      .add(first.fromBufferAttribute(normals, b).multiplyScalar(v))
      .add(second.fromBufferAttribute(normals, d).multiplyScalar(u))
  } else {
    target.fromBufferAttribute(normals, c).multiplyScalar(u + v - 1)
      .add(first.fromBufferAttribute(normals, b).multiplyScalar(1 - u))
      .add(second.fromBufferAttribute(normals, d).multiplyScalar(1 - v))
  }
  return target.normalize()
}

export function createTerrainGridTransition(from, to) {
  if (!from || !to || from.rows !== to.rows || from.columns !== to.columns || from.size !== to.size ||
      !Array.isArray(from.chunks) || !Array.isArray(to.chunks) || from.chunks.length !== to.chunks.length ||
      from.chunks.length !== from.rows * from.columns || !Number.isFinite(from.size) || from.size <= 0 ||
      from.chunks.some((chunk, index) => !to.chunks[index] ||
        chunk.centerX !== to.chunks[index].centerX || chunk.centerZ !== to.chunks[index].centerZ)) {
    throw new Error('Incompatible terrain transition grids')
  }
  const segmentCounts = [...from.chunks, ...to.chunks].map((chunk) => chunk.segments)
  if (segmentCounts.some((value) => !Number.isInteger(value) || value < 1 || value > 256)) {
    throw new Error('Invalid terrain transition resolution')
  }
  const segments = segmentCounts.reduce((current, value) => current / gcd(current, value) * value, 1)
  if (segments > 256 || from.chunks.length * (segments + 1) ** 2 > 1000000) {
    throw new Error('Terrain transition vertex budget exceeded')
  }
  const chunks = []
  const size = from.size
  const normal = new THREE.Vector3()
  const first = new THREE.Vector3()
  const second = new THREE.Vector3()
  try {
    for (let index = 0; index < from.chunks.length; index += 1) {
      const start = from.chunks[index]
      const end = to.chunks[index]
      const geometry = new THREE.PlaneGeometry(size, size, segments, segments)
      geometry.rotateX(-Math.PI / 2)
      const position = geometry.getAttribute('position')
      const startHeights = new Float32Array(position.count)
      const endHeights = new Float32Array(position.count)
      const startNormals = new Float32Array(position.count * 3)
      const endNormals = new Float32Array(position.count * 3)
      chunks.push({ geometry, centerX: start.centerX, centerZ: start.centerZ,
        startHeights, endHeights, startNormals, endNormals })
      let minimum = Infinity
      let maximum = -Infinity
      for (let i = 0; i < position.count; i += 1) {
        const x = start.centerX - size / 2 + i % (segments + 1) * size / segments
        const z = start.centerZ - size / 2 + Math.floor(i / (segments + 1)) * size / segments
        const a = start.field.sample(x, z)
        const b = end.field.sample(x, z)
        if (!a || !b) throw new Error('Terrain transition sample outside chunk')
        startHeights[i] = a.height
        endHeights[i] = b.height
        minimum = Math.min(minimum, startHeights[i], endHeights[i])
        maximum = Math.max(maximum, startHeights[i], endHeights[i])
        sampleNormal(start, size, x, z, normal, first, second).toArray(startNormals, i * 3)
        sampleNormal(end, size, x, z, normal, first, second).toArray(endNormals, i * 3)
      }
      geometry.boundingBox = new THREE.Box3(
        new THREE.Vector3(-size / 2, minimum, -size / 2),
        new THREE.Vector3(size / 2, maximum, size / 2),
      )
      geometry.boundingSphere = new THREE.Sphere(
        new THREE.Vector3(0, (minimum + maximum) / 2, 0),
        Math.hypot(size / 2, size / 2, (maximum - minimum) / 2),
      )
    }
    const transition = {
      chunks,
      segments,
      setProgress(progress) {
        if (!Number.isFinite(progress) || progress < 0 || progress > 1) {
          throw new Error('Invalid terrain transition progress')
        }
        for (const chunk of chunks) {
          const positions = chunk.geometry.getAttribute('position')
          const normals = chunk.geometry.getAttribute('normal')
          for (let i = 0; i < positions.count; i += 1) {
            positions.setY(i, THREE.MathUtils.lerp(chunk.startHeights[i], chunk.endHeights[i], progress))
            normal.fromArray(chunk.startNormals, i * 3).lerp(first.fromArray(chunk.endNormals, i * 3), progress).normalize()
            normals.setXYZ(i, normal.x, normal.y, normal.z)
          }
          positions.needsUpdate = true
          normals.needsUpdate = true
        }
      },
      dispose() { chunks.forEach((chunk) => chunk.geometry.dispose()) },
    }
    transition.setProgress(0)
    return transition
  } catch (error) {
    chunks.forEach((chunk) => chunk.geometry.dispose())
    throw error
  }
}
