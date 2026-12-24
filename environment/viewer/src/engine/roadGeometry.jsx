/**
 * Road geometry and spatial queries (no rendering dependency).
 *
 * Roads arrive as dense polylines [[x, y, z], ...] sampled every few metres
 * with a carriageway width and shoulder.  The same data builds the ribbon
 * meshes, the collision deck and the vehicle surface lookup.
 */

export const CROWN_SLOPE = 0.02
export const SHOULDER_DROP = 0.22

function tangent(points, index) {
  const a = points[Math.max(0, index - 1)]
  const b = points[Math.min(points.length - 1, index + 1)]
  const dx = b[0] - a[0]
  const dz = b[2] - a[2]
  const length = Math.hypot(dx, dz) || 1
  return [dx / length, dz / length]
}

/** Cumulative distance along a road polyline. */
export function chainage(points) {
  const result = new Float64Array(points.length)
  for (let i = 1; i < points.length; i += 1) {
    result[i] = result[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][2] - points[i - 1][2])
  }
  return result
}

/**
 * Ribbon for points [start, end] (inclusive): five vertices per station
 * (outer shoulder, edge, crown, edge, outer shoulder).
 */
export function buildRibbon(road, start, end, tileMeters, stations, { shoulders = true } = {}) {
  const count = end - start + 1
  const positions = new Float32Array(count * 5 * 3)
  const uvs = new Float32Array(count * 5 * 2)
  const colors = new Float32Array(count * 5 * 4)
  const indices = []
  const half = road.width / 2
  const outer = half + road.shoulder
  const shoulderU = road.shoulder / road.width
  const lateral = shoulders ? [-outer, -half, 0, half, outer] : [-half, -half, 0, half, half]
  const lift = shoulders ? [-SHOULDER_DROP, 0, half * CROWN_SLOPE, 0, -SHOULDER_DROP] : [0, 0, half * CROWN_SLOPE, 0, 0]
  const u = shoulders ? [-shoulderU, 0, 0.5, 1, 1 + shoulderU] : [0, 0, 0.5, 1, 1]
  const alpha = shoulders ? [0, 1, 1, 1, 0] : [1, 1, 1, 1, 1]
  for (let i = 0; i < count; i += 1) {
    const point = road.points[start + i]
    const [tx, tz] = tangent(road.points, start + i)
    const v = stations[start + i] / tileMeters
    for (let k = 0; k < 5; k += 1) {
      const vertex = i * 5 + k
      positions[vertex * 3] = point[0] - tz * lateral[k]
      positions[vertex * 3 + 1] = point[1] + lift[k]
      positions[vertex * 3 + 2] = point[2] + tx * lateral[k]
      uvs[vertex * 2] = u[k]
      uvs[vertex * 2 + 1] = v
      colors[vertex * 4] = 1
      colors[vertex * 4 + 1] = 1
      colors[vertex * 4 + 2] = 1
      colors[vertex * 4 + 3] = alpha[k]
    }
    if (i < count - 1) {
      for (let k = 0; k < 4; k += 1) {
        const a = i * 5 + k
        const b = a + 5
        indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }
  }
  return { positions, uvs, colors, indices }
}

/** Raised sidewalks with a kerb face on both sides of a carriageway. */
export function buildSidewalks(road, start, end, tileMeters, stations, kerb = 0.15) {
  const count = end - start + 1
  const positions = new Float32Array(count * 8 * 3)
  const uvs = new Float32Array(count * 8 * 2)
  const indices = []
  const half = road.width / 2
  const outer = half + road.shoulder
  for (let i = 0; i < count; i += 1) {
    const point = road.points[start + i]
    const [tx, tz] = tangent(road.points, start + i)
    const v = stations[start + i] / tileMeters
    for (let side = 0; side < 2; side += 1) {
      const sign = side === 0 ? -1 : 1
      const profile = [[half, 0, 0], [half, kerb, kerb], [outer, kerb, kerb + road.shoulder], [outer, -0.12, kerb * 2 + road.shoulder]]
      for (let k = 0; k < 4; k += 1) {
        const vertex = i * 8 + side * 4 + k
        positions[vertex * 3] = point[0] - tz * profile[k][0] * sign
        positions[vertex * 3 + 1] = point[1] + profile[k][1]
        positions[vertex * 3 + 2] = point[2] + tx * profile[k][0] * sign
        uvs[vertex * 2] = profile[k][2] / tileMeters
        uvs[vertex * 2 + 1] = v
      }
      if (i < count - 1) {
        for (let k = 0; k < 3; k += 1) {
          const a = i * 8 + side * 4 + k
          const b = a + 8
          if (sign > 0) indices.push(a, a + 1, b, a + 1, b + 1, b)
          else indices.push(a, b, a + 1, a + 1, b, b + 1)
        }
      }
    }
  }
  return { positions, uvs, indices }
}

/** Deck slab and parapets under a bridge span (points [from, to]). */
export function buildBridgeDeck(road, from, to) {
  const count = to - from + 1
  const positions = []
  const indices = []
  const half = road.width / 2 + Math.min(road.shoulder, 1.2)
  const profile = [[-half - 0.35, 1.0], [-half - 0.35, -0.9], [half + 0.35, -0.9], [half + 0.35, 1.0], [half, 1.0], [half, -0.02],
    [-half, -0.02], [-half, 1.0]]
  for (let i = 0; i < count; i += 1) {
    const point = road.points[from + i]
    const [tx, tz] = tangent(road.points, from + i)
    for (const [lateral, lift] of profile) {
      positions.push(point[0] - tz * lateral, point[1] + lift, point[2] + tx * lateral)
    }
    if (i < count - 1) {
      for (let k = 0; k < profile.length; k += 1) {
        const a = i * profile.length + k
        const b = i * profile.length + (k + 1) % profile.length
        indices.push(a, a + profile.length, b, b, a + profile.length, b + profile.length)
      }
    }
  }
  return { positions: new Float32Array(positions), indices }
}

/** Flat junction patches and roundabout islands as merged triangle fans. */
export function buildJunctionPatches(junctions, tileMeters, segments = 20) {
  const asphalt = { positions: [], uvs: [], indices: [] }
  const island = { positions: [], uvs: [], indices: [] }
  const kerb = { positions: [], uvs: [], indices: [] }
  const disc = (target, x, y, z, radius) => {
    const base = target.positions.length / 3
    target.positions.push(x, y, z)
    target.uvs.push(x / tileMeters, z / tileMeters)
    for (let i = 0; i < segments; i += 1) {
      const a = i / segments * Math.PI * 2
      const px = x + Math.cos(a) * radius
      const pz = z + Math.sin(a) * radius
      target.positions.push(px, y, pz)
      target.uvs.push(px / tileMeters, pz / tileMeters)
      target.indices.push(base, base + 1 + (i + 1) % segments, base + 1 + i)
    }
  }
  for (const junction of junctions) {
    disc(asphalt, junction.x, junction.y + 0.03, junction.z, junction.radius)
    if (junction.kind === 'roundabout') {
      const inner = 9.5
      disc(island, junction.x, junction.y + 0.3, junction.z, inner)
      const base = kerb.positions.length / 3
      for (let i = 0; i < segments; i += 1) {
        const a = i / segments * Math.PI * 2
        const px = junction.x + Math.cos(a) * inner
        const pz = junction.z + Math.sin(a) * inner
        kerb.positions.push(px, junction.y, pz, px, junction.y + 0.3, pz)
        kerb.uvs.push(i / segments * 12, 0, i / segments * 12, 0.1)
        const n = (i + 1) % segments
        kerb.indices.push(base + i * 2, base + i * 2 + 1, base + n * 2, base + i * 2 + 1, base + n * 2 + 1, base + n * 2)
      }
    }
  }
  return { asphalt, island, kerb }
}

/** Drape a decal strip (e.g. tyre tracks) over a height sampler. */
export function buildDecalStrip(points, width, sampleHeight, tileMeters, offset = 0.05, across = 4) {
  const positions = []
  const uvs = []
  const indices = []
  let distance = 0
  let rows = 0
  for (let i = 0; i < points.length; i += 1) {
    const prev = points[Math.max(0, i - 1)]
    const next = points[Math.min(points.length - 1, i + 1)]
    let dx = next[0] - prev[0]
    let dz = next[1] - prev[1]
    const length = Math.hypot(dx, dz) || 1
    dx /= length
    dz /= length
    if (i > 0) distance += Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1])
    let valid = true
    const row = []
    for (let k = 0; k <= across; k += 1) {
      const t = k / across - 0.5
      const x = points[i][0] - dz * t * width
      const z = points[i][1] + dx * t * width
      const y = sampleHeight(x, z)
      if (y === null || y === undefined) { valid = false; break }
      row.push(x, y + offset, z, k / across, distance / tileMeters)
    }
    if (!valid) break
    for (let k = 0; k <= across; k += 1) {
      positions.push(row[k * 5], row[k * 5 + 1], row[k * 5 + 2])
      uvs.push(row[k * 5 + 3], row[k * 5 + 4])
    }
    if (rows > 0) {
      const base = (rows - 1) * (across + 1)
      for (let k = 0; k < across; k += 1) {
        const a = base + k
        const b = a + across + 1
        indices.push(a, a + 1, b, a + 1, b + 1, b)
      }
    }
    rows += 1
  }
  return { positions: new Float32Array(positions), uvs: new Float32Array(uvs), indices }
}

/** Spatial index over road segments for surface and collision queries. */
export class RoadIndex {
  constructor(roads, cell = 64) {
    this.roads = roads
    this.cell = cell
    this.cells = new Map()
    this.stations = roads.map((road) => chainage(road.points))
    roads.forEach((road, roadIndex) => {
      const reach = road.width / 2 + road.shoulder
      for (let i = 0; i < road.points.length - 1; i += 1) {
        const a = road.points[i]
        const b = road.points[i + 1]
        const minX = Math.floor((Math.min(a[0], b[0]) - reach) / cell)
        const maxX = Math.floor((Math.max(a[0], b[0]) + reach) / cell)
        const minZ = Math.floor((Math.min(a[2], b[2]) - reach) / cell)
        const maxZ = Math.floor((Math.max(a[2], b[2]) + reach) / cell)
        for (let cz = minZ; cz <= maxZ; cz += 1) {
          for (let cx = minX; cx <= maxX; cx += 1) {
            const key = `${cx},${cz}`
            let list = this.cells.get(key)
            if (!list) { list = []; this.cells.set(key, list) }
            list.push(roadIndex, i)
          }
        }
      }
    })
  }

  /** Nearest road platform at (x, z): null, or surface data including deck height. */
  query(x, z) {
    const list = this.cells.get(`${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`)
    if (!list) return null
    let best = null
    for (let n = 0; n < list.length; n += 2) {
      const road = this.roads[list[n]]
      const i = list[n + 1]
      const a = road.points[i]
      const b = road.points[i + 1]
      const dx = b[0] - a[0]
      const dz = b[2] - a[2]
      const lengthSq = dx * dx + dz * dz || 1
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / lengthSq))
      const px = a[0] + dx * t
      const pz = a[2] + dz * t
      const lateral = Math.hypot(x - px, z - pz)
      const half = road.width / 2
      if (lateral > half + road.shoulder) continue
      if (best && lateral - half >= best.lateral - best.road.width / 2) continue
      const centre = a[1] + (b[1] - a[1]) * t
      const onCarriageway = lateral <= half
      const height = onCarriageway
        ? centre + (half - lateral) * CROWN_SLOPE
        : centre - SHOULDER_DROP * (lateral - half) / Math.max(road.shoulder, 0.01)
      const length = Math.sqrt(lengthSq)
      best = {
        road, roadIndex: list[n], segment: i, t, lateral, onCarriageway, height,
        grade: (b[1] - a[1]) / length,
        station: this.stations[list[n]][i] + length * t,
        bridge: road.bridges.some(([from, to]) => i >= from && i < to),
        friction: road.friction, rollingResistance: road.rollingResistance, surface: road.surface,
      }
    }
    return best
  }

  /** Position, elevation and heading at a distance along a road. */
  pointAt(roadIndex, station) {
    const road = this.roads[roadIndex]
    const stations = this.stations[roadIndex]
    const total = stations[stations.length - 1]
    const s = Math.max(0, Math.min(total, station))
    let lo = 0
    let hi = stations.length - 1
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1
      if (stations[mid] <= s) lo = mid
      else hi = mid
    }
    const a = road.points[lo]
    const b = road.points[hi]
    const span = stations[hi] - stations[lo] || 1
    const t = (s - stations[lo]) / span
    return {
      x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t,
      heading: Math.atan2(b[0] - a[0], b[2] - a[2]), grade: (b[1] - a[1]) / span, total,
    }
  }
}

/** Keep the parts of a road inside a rectangle (used by map extraction). */
export function clipRoad(road, bounds) {
  const pieces = []
  let current = null
  const inside = (p) => p[0] >= bounds.minX && p[0] <= bounds.maxX && p[2] >= bounds.minZ && p[2] <= bounds.maxZ
  road.points.forEach((point, index) => {
    if (inside(point)) {
      if (!current) current = { start: index, points: [] }
      current.points.push(point)
    } else if (current) {
      if (current.points.length > 1) pieces.push(current)
      current = null
    }
  })
  if (current && current.points.length > 1) pieces.push(current)
  return pieces.map((piece, number) => ({
    ...road,
    id: pieces.length > 1 ? `${road.id}#${number + 1}` : road.id,
    sourceRoad: road.id,
    sourceStartIndex: piece.start,
    points: piece.points,
    bridges: road.bridges
      .map(([from, to]) => [Math.max(from, piece.start) - piece.start,
        Math.min(to, piece.start + piece.points.length - 1) - piece.start])
      .filter(([from, to]) => to > from),
  }))
}
