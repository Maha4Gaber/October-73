import type { TerrainGrid } from './terrain'

export type TerrainOrigin = { easting: number; northing: number }
export type TerrainPoint = [number, number]

function clipSegment(a: TerrainPoint, b: TerrainPoint, minE: number, maxE: number, minN: number, maxN: number): [TerrainPoint, TerrainPoint] | null {
  let start = 0
  let end = 1
  for (const [position, delta, min, max] of [
    [a[0], b[0] - a[0], minE, maxE],
    [a[1], b[1] - a[1], minN, maxN],
  ]) {
    if (delta === 0) {
      if (position < min || position > max) return null
    } else {
      const first = (min - position) / delta
      const second = (max - position) / delta
      start = Math.max(start, Math.min(first, second))
      end = Math.min(end, Math.max(first, second))
      if (start > end) return null
    }
  }
  const pointAt = (t: number): TerrainPoint => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
  return [pointAt(start), pointAt(end)]
}

export function buildDrapedLinePositions(
  lines: TerrainPoint[][],
  heights: Float32Array,
  grid: TerrainGrid,
  origin: TerrainOrigin,
  exaggeration: number,
): Float32Array {
  const { width, height, spacingX, spacingZ, noData } = grid
  if (!Number.isInteger(width) || width < 2 || !Number.isInteger(height) || height < 2 ||
      heights.length !== width * height || !Number.isFinite(spacingX) || spacingX <= 0 ||
      !Number.isFinite(spacingZ) || spacingZ <= 0 || !Number.isFinite(origin.easting) ||
      !Number.isFinite(origin.northing) || !Number.isFinite(exaggeration) || exaggeration <= 0) {
    throw new Error('Invalid terrain parameters for draped lines.')
  }
  const halfWidth = (width - 1) * spacingX / 2
  const halfDepth = (height - 1) * spacingZ / 2
  const lift = Math.min(spacingX, spacingZ) * 0.1
  const positions: number[] = []

  function sample(point: TerrainPoint): [number, number, number] | null {
    const x = point[0] - origin.easting
    const z = origin.northing - point[1]
    const column = (x + halfWidth) / spacingX
    const row = (z + halfDepth) / spacingZ
    if (column < 0 || column > width - 1 || row < 0 || row > height - 1) return null
    const col = Math.min(Math.floor(column), width - 2)
    const r = Math.min(Math.floor(row), height - 2)
    const fx = column - col
    const fz = row - r
    const nw = heights[r * width + col]
    const ne = heights[r * width + col + 1]
    const sw = heights[(r + 1) * width + col]
    const se = heights[(r + 1) * width + col + 1]
    const triangle = fx + fz <= 1 ? [nw, ne, sw] : [ne, sw, se]
    if (triangle.some((value) => value === noData || !Number.isFinite(value))) return null
    const elevation = fx + fz <= 1
      ? nw * (1 - fx - fz) + ne * fx + sw * fz
      : ne * (1 - fz) + sw * (1 - fx) + se * (fx + fz - 1)
    return [x, elevation * exaggeration + lift, z]
  }

  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const segment = clipSegment(
        line[i - 1], line[i], origin.easting - halfWidth, origin.easting + halfWidth,
        origin.northing - halfDepth, origin.northing + halfDepth,
      )
      if (!segment) continue
      const [start, end] = segment
      const steps = Math.max(1, Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]) / (Math.min(spacingX, spacingZ) / 2)))
      let previous = sample(start)
      for (let j = 1; j <= steps; j++) {
        const current = sample([start[0] + (end[0] - start[0]) * j / steps, start[1] + (end[1] - start[1]) * j / steps])
        if (previous && current) positions.push(...previous, ...current)
        previous = current
      }
    }
  }
  return new Float32Array(positions)
}
