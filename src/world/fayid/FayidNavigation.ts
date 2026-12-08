import {
  FAYID_FACILITIES,
  FAYID_WALK_BOUNDS,
} from './FayidMasterplan'

export const FAYID_PLAYER_RADIUS = 0.35

export function isFayidPositionBlocked(
  x: number,
  z: number,
  radius = FAYID_PLAYER_RADIUS,
): boolean {
  if (![x, z, radius].every(Number.isFinite) || radius < 0) {
    throw new Error('Invalid Fayid movement position.')
  }
  if (
    x - radius < FAYID_WALK_BOUNDS.minX ||
    x + radius > FAYID_WALK_BOUNDS.maxX ||
    z - radius < FAYID_WALK_BOUNDS.minZ ||
    z + radius > FAYID_WALK_BOUNDS.maxZ
  ) return true

  return FAYID_FACILITIES.some((facility) => {
    if (!facility.collidable) return false
    const dx = x - facility.center[0]
    const dz = z - facility.center[1]
    const cosine = Math.cos(facility.rotation)
    const sine = Math.sin(facility.rotation)
    const localX = dx * cosine + dz * sine
    const localZ = -dx * sine + dz * cosine
    const halfWidth = facility.footprint[0] / 2
    const halfDepth = facility.footprint[1] / 2
    const nearestX = Math.max(-halfWidth, Math.min(halfWidth, localX))
    const nearestZ = Math.max(-halfDepth, Math.min(halfDepth, localZ))
    return (localX - nearestX) ** 2 + (localZ - nearestZ) ** 2 < radius ** 2
  })
}
