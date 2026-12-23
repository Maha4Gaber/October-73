import * as THREE from 'three'

function waveHeight(x, z, time, level) {
  return level + 0.18 * Math.sin(x * 0.13 + time * 0.9) + 0.08 * Math.sin(z * 0.19 - time * 0.7)
}

export function diagnosticWaveHeight(x, z, time, level) {
  if (![x, z, time, level].every(Number.isFinite)) {
    throw new Error('Invalid diagnostic water coordinates')
  }
  return waveHeight(x, z, time, level)
}

export function nextUnderwaterState(underwater, cameraY, surfaceY, hysteresis = 0.15) {
  if (typeof underwater !== 'boolean' || !Number.isFinite(cameraY) ||
      (surfaceY !== null && !Number.isFinite(surfaceY)) ||
      !Number.isFinite(hysteresis) || hysteresis < 0) {
    throw new Error('Invalid underwater transition inputs')
  }
  if (surfaceY === null) return false
  if (underwater) return cameraY <= surfaceY + hysteresis
  return cameraY < surfaceY - hysteresis
}

export function createDiagnosticWater(size, level) {
  if (!Number.isFinite(size) || size <= 0 || !Number.isFinite(level)) {
    throw new Error('Invalid diagnostic water parameters')
  }
  const geometry = new THREE.PlaneGeometry(size, size, 32, 32)
  geometry.rotateX(-Math.PI / 2)
  const positions = geometry.getAttribute('position')
  positions.setUsage(THREE.DynamicDrawUsage)
  const material = new THREE.MeshStandardMaterial({
    color: '#377f8d', roughness: 0.28, metalness: 0.08,
    transparent: true, opacity: 0.64, depthWrite: false, side: THREE.DoubleSide,
  })
  const mesh = new THREE.Mesh(geometry, material)
  const update = (time) => {
    if (!Number.isFinite(time)) throw new Error('Invalid diagnostic water time')
    for (let i = 0; i < positions.count; i += 1) {
      positions.setY(i, waveHeight(positions.getX(i), positions.getZ(i), time, level))
    }
    positions.needsUpdate = true
    geometry.computeVertexNormals()
  }
  update(0)
  geometry.computeBoundingSphere()
  // Wave displacement can change by at most 0.52 m from the initial frame.
  geometry.boundingSphere.radius += 0.52
  return {
    mesh,
    update,
    surfaceHeight(x, z) {
      if (!Number.isFinite(x) || !Number.isFinite(z)) {
        throw new Error('Invalid diagnostic water coordinates')
      }
      if (Math.abs(x) > size / 2 || Math.abs(z) > size / 2) return null
      const gx = Math.min(32, Math.max(0, (x + size / 2) * 32 / size))
      const gz = Math.min(32, Math.max(0, (z + size / 2) * 32 / size))
      const column = Math.min(Math.floor(gx), 31)
      const row = Math.min(Math.floor(gz), 31)
      const u = gx - column
      const v = gz - row
      const a = positions.getY(row * 33 + column)
      const b = positions.getY((row + 1) * 33 + column)
      const c = positions.getY((row + 1) * 33 + column + 1)
      const d = positions.getY(row * 33 + column + 1)
      return u + v <= 1
        ? a + u * (d - a) + v * (b - a)
        : c + (1 - u) * (b - c) + (1 - v) * (d - c)
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
