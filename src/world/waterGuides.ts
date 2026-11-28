import type { TerrainGrid } from './terrain'
import { buildDrapedLinePositions } from './terrainLines'
import type { TerrainOrigin, TerrainPoint } from './terrainLines'

type WaterKind = 'canal' | 'lake' | 'gulf' | 'bank'
type WaterFeature = { kind: WaterKind; lines: TerrainPoint[][] }
export type WaterGuides = { crs: 'EPSG:32636'; features: WaterFeature[] }

export function parseWaterGuides(value: unknown): WaterGuides {
  if (!value || typeof value !== 'object' || !('crs' in value) || value.crs !== 'EPSG:32636' ||
      !('features' in value) || !Array.isArray(value.features) || value.features.length === 0) {
    throw new Error('Invalid water guide data.')
  }
  const features: WaterFeature[] = value.features.map((feature: unknown) => {
    if (!feature || typeof feature !== 'object' || !('kind' in feature) ||
        (feature.kind !== 'canal' && feature.kind !== 'lake' && feature.kind !== 'gulf' && feature.kind !== 'bank') ||
        !('lines' in feature) || !Array.isArray(feature.lines) || feature.lines.length === 0) {
      throw new Error('Invalid water guide feature.')
    }
    const lines: TerrainPoint[][] = feature.lines.map((line: unknown) => {
      if (!Array.isArray(line) || line.length < 2) throw new Error('Invalid water guide line.')
      return line.map((point: unknown): TerrainPoint => {
        if (!Array.isArray(point) || point.length !== 2 ||
            typeof point[0] !== 'number' || !Number.isFinite(point[0]) ||
            typeof point[1] !== 'number' || !Number.isFinite(point[1])) {
          throw new Error('Invalid water guide coordinate.')
        }
        return [point[0], point[1]]
      })
    })
    return { kind: feature.kind, lines }
  })
  return { crs: 'EPSG:32636', features }
}

export function buildWaterGuidePositions(
  guides: WaterGuides,
  heights: Float32Array,
  grid: TerrainGrid,
  origin: TerrainOrigin,
  exaggeration: number,
): { water: Float32Array; banks: Float32Array } {
  return {
    water: buildDrapedLinePositions(guides.features.filter((feature) => feature.kind !== 'bank').flatMap((feature) => feature.lines), heights, grid, origin, exaggeration),
    banks: buildDrapedLinePositions(guides.features.filter((feature) => feature.kind === 'bank').flatMap((feature) => feature.lines), heights, grid, origin, exaggeration),
  }
}
