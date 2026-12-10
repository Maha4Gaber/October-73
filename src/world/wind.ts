export type WindState = {
  direction: readonly [x: number, z: number]
  speed: number
  gust: number
}

// Wind blows toward +X (east) and +Z (south): a north-westerly, the prevailing Sinai wind.
export const WIND_DIRECTION: readonly [number, number] = (() => {
  const length = Math.hypot(0.78, 0.62)
  return [0.78 / length, 0.62 / length] as const
})()

export const WIND_BASE_SPEED = 5.5

export function getWindAt(timeSeconds: number): WindState {
  const slow = Math.sin(timeSeconds * 0.11) * 0.5 + 0.5
  const fast = Math.sin(timeSeconds * 0.53 + 1.7) * 0.5 + 0.5
  const gust = Math.pow(Math.max(0, slow * 0.65 + fast * 0.35 - 0.35) / 0.65, 1.4)
  return {
    direction: WIND_DIRECTION,
    speed: WIND_BASE_SPEED * (0.75 + gust * 0.9),
    gust,
  }
}
