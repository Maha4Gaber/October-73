import { sampleTerrainHeight } from './terrain'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin, TerrainPoint } from './terrainLines'
import type { WaterSurface } from './waterSurface'

export type ScrubInstance = {
  position: [number, number, number]
  scale: number
  rotation: number
  color: string
}

type WaterPolygonIndex = {
  outer: TerrainPoint[]
  holes: TerrainPoint[][]
  minEasting: number
  maxEasting: number
  minNorthing: number
  maxNorthing: number
}

const maximumScrubInstances = 2500
const scrubColors = ['#74714c', '#8b805b', '#646a4b'] as const

function hashCell(eastingCell: number, northingCell: number, seed: number, channel: number): number {
  let value = Math.imul(eastingCell | 0, 374761393) ^ Math.imul(northingCell | 0, 668265263)
  value = Math.imul(value ^ seed ^ Math.imul(channel, 1274126177), 1274126177)
  value = (value ^ (value >>> 15)) >>> 0
  return value / 4294967296
}

function ringBounds(ring: TerrainPoint[]) {
  let minEasting = Infinity
  let maxEasting = -Infinity
  let minNorthing = Infinity
  let maxNorthing = -Infinity
  for (const [easting, northing] of ring) {
    minEasting = Math.min(minEasting, easting)
    maxEasting = Math.max(maxEasting, easting)
    minNorthing = Math.min(minNorthing, northing)
    maxNorthing = Math.max(maxNorthing, northing)
  }
  return { minEasting, maxEasting, minNorthing, maxNorthing }
}

function pointInRing(easting: number, northing: number, ring: TerrainPoint[]): boolean {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > northing) !== (yj > northing) &&
        easting < (xj - xi) * (northing - yi) / (yj - yi) + xi) {
      inside = !inside
    }
  }
  return inside
}

function indexWater(surface: WaterSurface): WaterPolygonIndex[] {
  return surface.polygons.map(([outer, ...holes]) => ({
    outer,
    holes,
    ...ringBounds(outer),
  }))
}

function isWaterPoint(easting: number, northing: number, water: WaterPolygonIndex[]): boolean {
  return water.some((polygon) =>
    easting >= polygon.minEasting && easting <= polygon.maxEasting &&
    northing >= polygon.minNorthing && northing <= polygon.maxNorthing &&
    pointInRing(easting, northing, polygon.outer) &&
    !polygon.holes.some((hole) => pointInRing(easting, northing, hole)),
  )
}

export function buildScrubInstances(
  heights: Float32Array,
  grid: TerrainGrid,
  origin: TerrainOrigin,
  exaggeration: number,
  waterSurface: WaterSurface,
  density: number,
  seed = 1973,
): ScrubInstance[] {
  if (!Number.isInteger(grid.width) || grid.width < 2 || !Number.isInteger(grid.height) || grid.height < 2 ||
      heights.length !== grid.width * grid.height || !Number.isFinite(grid.spacingX) || grid.spacingX <= 0 ||
      !Number.isFinite(grid.spacingZ) || grid.spacingZ <= 0 || !Number.isFinite(origin.easting) ||
      !Number.isFinite(origin.northing) || !Number.isFinite(exaggeration) || exaggeration <= 0 ||
      !Number.isFinite(density) || density < 0 || density > 100 || !Number.isInteger(seed) ||
      waterSurface.crs !== 'EPSG:32636' || waterSurface.polygons.length === 0) {
    throw new Error('Invalid scrub placement inputs.')
  }
  if (density === 0) return []

  const halfWidth = (grid.width - 1) * grid.spacingX / 2
  const halfDepth = (grid.height - 1) * grid.spacingZ / 2
  const minEasting = origin.easting - halfWidth
  const maxEasting = origin.easting + halfWidth
  const minNorthing = origin.northing - halfDepth
  const maxNorthing = origin.northing + halfDepth
  const cellSize = Math.max(240, grid.spacingX * 4.5, grid.spacingZ * 4.5)
  const water = indexWater(waterSurface)
  const candidates: { instance: ScrubInstance; priority: number }[] = []

  const minEastCell = Math.floor(minEasting / cellSize)
  const maxEastCell = Math.ceil(maxEasting / cellSize)
  const minNorthCell = Math.floor(minNorthing / cellSize)
  const maxNorthCell = Math.ceil(maxNorthing / cellSize)
  for (let northingCell = minNorthCell; northingCell <= maxNorthCell; northingCell++) {
    for (let eastingCell = minEastCell; eastingCell <= maxEastCell; eastingCell++) {
      const easting = (eastingCell + 0.2 + hashCell(eastingCell, northingCell, seed, 0) * 0.6) * cellSize
      const northing = (northingCell + 0.2 + hashCell(eastingCell, northingCell, seed, 1) * 0.6) * cellSize
      if (easting < minEasting || easting > maxEasting || northing < minNorthing || northing > maxNorthing ||
          isWaterPoint(easting, northing, water)) continue
      const x = easting - origin.easting
      const z = origin.northing - northing
      const column = x / grid.spacingX + (grid.width - 1) / 2
      const row = z / grid.spacingZ + (grid.height - 1) / 2
      const elevation = sampleTerrainHeight(heights, grid, column, row)
      const west = sampleTerrainHeight(heights, grid, column - 1, row)
      const east = sampleTerrainHeight(heights, grid, column + 1, row)
      const north = sampleTerrainHeight(heights, grid, column, row - 1)
      const south = sampleTerrainHeight(heights, grid, column, row + 1)
      if (elevation === null || west === null || east === null || north === null || south === null) continue
      const slopeX = (east - west) / (2 * grid.spacingX)
      const slopeZ = (south - north) / (2 * grid.spacingZ)
      const slope = Math.atan(Math.hypot(slopeX, slopeZ)) * 180 / Math.PI
      if (slope > 32) continue

      const scale = 0.8 + hashCell(eastingCell, northingCell, seed, 2) * 0.8
      const priority = hashCell(eastingCell, northingCell, seed, 3)
      const colorIndex = Math.floor(hashCell(eastingCell, northingCell, seed, 4) * scrubColors.length)
      candidates.push({
        priority,
        instance: {
          position: [x, elevation * exaggeration, z],
          scale,
          rotation: hashCell(eastingCell, northingCell, seed, 5) * Math.PI * 2,
          color: scrubColors[colorIndex],
        },
      })
    }
  }

  candidates.sort((a, b) => a.priority - b.priority)
  const count = Math.min(candidates.length, Math.floor(maximumScrubInstances * density / 100))
  return candidates.slice(0, count).map(({ instance }) => instance)
}
