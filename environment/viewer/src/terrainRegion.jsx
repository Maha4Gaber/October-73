import * as THREE from 'three'

function clipEdge(polygon, axis, limit, keepGreater) {
  const result = []
  if (!polygon.length) return result
  let previous = polygon[polygon.length - 1]
  let previousDistance = (previous.position[axis] - limit) * (keepGreater ? 1 : -1)
  for (const current of polygon) {
    const distance = (current.position[axis] - limit) * (keepGreater ? 1 : -1)
    if ((previousDistance >= 0) !== (distance >= 0)) {
      const t = previousDistance / (previousDistance - distance)
      const position = previous.position.clone().lerp(current.position, t)
      position[axis] = limit
      result.push({
        position,
        normal: previous.normal.clone().lerp(current.normal, t),
        uv: previous.uv.clone().lerp(current.uv, t),
      })
    }
    if (distance >= 0) result.push(current)
    previous = current
    previousDistance = distance
  }
  return result
}

function validateBounds(bounds, sourceBounds) {
  if (!bounds || !sourceBounds ||
      ![bounds.minX, bounds.maxX, bounds.minZ, bounds.maxZ,
        sourceBounds.minX, sourceBounds.maxX, sourceBounds.minZ, sourceBounds.maxZ].every(Number.isFinite) ||
      bounds.minX >= bounds.maxX || bounds.minZ >= bounds.maxZ ||
      sourceBounds.minX >= sourceBounds.maxX || sourceBounds.minZ >= sourceBounds.maxZ ||
      bounds.minX < sourceBounds.minX || bounds.maxX > sourceBounds.maxX ||
      bounds.minZ < sourceBounds.minZ || bounds.maxZ > sourceBounds.maxZ) {
    throw new Error('حدود المنطقة غير صالحة أو تقع خارج التضاريس.')
  }
}

export function extractTerrainRegion(meshes, bounds, sourceBounds) {
  validateBounds(bounds, sourceBounds)
  if (!Array.isArray(meshes) || !meshes.length || meshes.some((mesh) =>
    !mesh?.isMesh || !mesh.material?.isMeshStandardMaterial ||
    mesh.material !== meshes[0].material || !mesh.geometry?.index ||
    !mesh.geometry.getAttribute('position') || !mesh.geometry.getAttribute('normal') ||
    !mesh.geometry.getAttribute('uv'))) {
    throw new Error('هندسة التضاريس أو خامتها غير مدعومة للاقتطاع.')
  }
  const positions = []
  const normals = []
  const uvs = []
  const ab = new THREE.Vector3()
  const ac = new THREE.Vector3()
  const cross = new THREE.Vector3()
  for (const mesh of meshes) {
    mesh.updateWorldMatrix(true, false)
    if (!Number.isFinite(mesh.matrixWorld.determinant()) || mesh.matrixWorld.determinant() <= 0) {
      throw new Error('تحويل هندسة التضاريس غير مدعوم للاقتطاع.')
    }
    const normalMatrix = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld)
    const geometry = mesh.geometry
    const position = geometry.getAttribute('position')
    const normal = geometry.getAttribute('normal')
    const uv = geometry.getAttribute('uv')
    const index = geometry.index
    if (index.count % 3 !== 0 || normal.count !== position.count || uv.count !== position.count) {
      throw new Error('بيانات رؤوس التضاريس غير متسقة.')
    }
    const vertex = (i) => ({
      position: new THREE.Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld),
      normal: new THREE.Vector3().fromBufferAttribute(normal, i).applyNormalMatrix(normalMatrix),
      uv: new THREE.Vector2().fromBufferAttribute(uv, i),
    })
    for (let i = 0; i < index.count; i += 3) {
      let polygon = [vertex(index.getX(i)), vertex(index.getX(i + 1)), vertex(index.getX(i + 2))]
      if (polygon.some((point) => ![...point.position.toArray(), ...point.normal.toArray(), ...point.uv.toArray()].every(Number.isFinite))) {
        throw new Error('تحتوي التضاريس على بيانات رؤوس غير صالحة.')
      }
      if (Math.max(...polygon.map((point) => point.position.x)) < bounds.minX ||
          Math.min(...polygon.map((point) => point.position.x)) > bounds.maxX ||
          Math.max(...polygon.map((point) => point.position.z)) < bounds.minZ ||
          Math.min(...polygon.map((point) => point.position.z)) > bounds.maxZ) continue
      polygon = clipEdge(polygon, 'x', bounds.minX, true)
      polygon = clipEdge(polygon, 'x', bounds.maxX, false)
      polygon = clipEdge(polygon, 'z', bounds.minZ, true)
      polygon = clipEdge(polygon, 'z', bounds.maxZ, false)
      for (let corner = 1; corner + 1 < polygon.length; corner += 1) {
        const triangle = [polygon[0], polygon[corner], polygon[corner + 1]]
        ab.subVectors(triangle[1].position, triangle[0].position)
        ac.subVectors(triangle[2].position, triangle[0].position)
        if (cross.crossVectors(ab, ac).lengthSq() <= 1e-16) continue
        for (const point of triangle) {
          positions.push(point.position.x - bounds.minX, point.position.y, point.position.z - bounds.minZ)
          point.normal.normalize().toArray(normals, normals.length)
          point.uv.toArray(uvs, uvs.length)
        }
      }
    }
  }
  if (!positions.length) throw new Error('لا توجد تضاريس داخل المنطقة المختارة.')
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()

  const material = meshes[0].material.clone()
  const textures = []
  for (const key of ['map', 'normalMap', 'roughnessMap']) {
    if (material[key]) {
      material[key] = material[key].clone()
      textures.push(material[key])
    }
  }
  const group = new THREE.Group()
  group.name = 'DiagnosticDesertRegion'
  group.userData = {
    schemaVersion: 1,
    source: 'desert-master-diagnostic',
    units: 'metres',
    axes: 'x-z horizontal, y up',
    sourceBounds: { ...bounds },
    origin: { x: bounds.minX, y: 0, z: bounds.minZ },
    contents: 'diagnostic terrain and material only',
  }
  group.add(new THREE.Mesh(geometry, material))
  return {
    group,
    triangleCount: positions.length / 9,
    dispose() {
      geometry.dispose()
      material.dispose()
      textures.forEach((texture) => texture.dispose())
    },
  }
}
