export const SCENE01_OPERATIONS_START = [0, 3.1] as const
export const SCENE01_OPERATIONS_EYE_HEIGHT = 1.65
export const SCENE01_OPERATIONS_EXIT_Z = -8.15

type Rectangle = {
  minX: number
  maxX: number
  minZ: number
  maxZ: number
}

const SOLID_PROPS: readonly Rectangle[] = [
  { minX: -3.55, maxX: -0.45, minZ: -1.95, maxZ: -0.15 },
  { minX: -3.24, maxX: -2.56, minZ: 0.31, maxZ: 0.99 },
  { minX: -1.64, maxX: -0.96, minZ: 0.31, maxZ: 0.99 },
  { minX: 5.28, maxX: 5.9, minZ: -3.34, maxZ: -2.56 },
  { minX: 5.28, maxX: 5.9, minZ: 0.71, maxZ: 1.49 },
  { minX: -2.55, maxX: -2.0, minZ: -2.95, maxZ: -2.55 },
  { minX: 2.1, maxX: 2.65, minZ: -1.85, maxZ: -1.25 },
]

function overlapsCircle(x: number, z: number, rectangle: Rectangle, radius: number) {
  const nearestX = Math.max(rectangle.minX, Math.min(x, rectangle.maxX))
  const nearestZ = Math.max(rectangle.minZ, Math.min(z, rectangle.maxZ))
  return Math.hypot(x - nearestX, z - nearestZ) < radius
}

export function isScene01OperationsPositionBlocked(x: number, z: number, radius = 0.24) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) return true

  const inRoom =
    x >= -5.75 + radius &&
    x <= 5.75 - radius &&
    z >= -3.75 + radius &&
    z <= 3.75 - radius
  const inCorridor =
    x >= -1.15 + radius &&
    x <= 1.15 - radius &&
    z >= -8.8 + radius &&
    z < -3.75 + radius

  if (!inRoom && !inCorridor) return true
  return SOLID_PROPS.some((rectangle) => overlapsCircle(x, z, rectangle, radius))
}

export function moveScene01OperationsPosition(
  x: number,
  z: number,
  deltaX: number,
  deltaZ: number,
): readonly [number, number] {
  const nextX = x + deltaX
  const nextZ = z + deltaZ
  const movedX = isScene01OperationsPositionBlocked(nextX, z) ? x : nextX
  const movedZ = isScene01OperationsPositionBlocked(movedX, nextZ) ? z : nextZ
  return [movedX, movedZ]
}
