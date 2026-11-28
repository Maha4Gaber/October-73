import { terrainGridSize, terrainSpacingMetres } from './terrain'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin, TerrainPoint } from './terrainLines'
import { overviewGrid, worldOrigin } from './worldGrid'

type TerrainRegion = {
  id: 'overview' | 'central'
  parentId: 'overview' | null
  label: string
  description: string
  file: string
  reference: string
  waterMask: string
  grid: TerrainGrid
  origin: TerrainOrigin
  scaleMetres: number
}

export const regionManifest: Record<TerrainRegion['id'], TerrainRegion> = {
  overview: {
    id: 'overview',
    parentId: null,
    label: 'Full region',
    description: 'Low-resolution preview of Sinai, the canal and the Gulf. Gaps are outside the boundary or have no data.',
    file: 'sinai_canal_gulf_overview.f32',
    reference: 'sinai_canal_gulf_hillshade_reference.png',
    waterMask: 'water_overview_mask.png',
    grid: overviewGrid,
    origin: worldOrigin,
    scaleMetres: 25000,
  },
  central: {
    id: 'central',
    parentId: 'overview',
    label: 'Central Suez',
    description: 'A higher-resolution model of a small part of the canal region.',
    file: 'central_suez_prototype.f32',
    reference: 'central_suez_hillshade_reference.png',
    waterMask: 'water_central_mask.png',
    grid: { width: terrainGridSize, height: terrainGridSize, spacingX: terrainSpacingMetres, spacingZ: terrainSpacingMetres },
    origin: { easting: 441147.5289641392, northing: 3358776.3104948606 },
    scaleMetres: 1000,
  },
}

export function regionExtentOutline(region: TerrainRegion): TerrainPoint[] {
  const halfWidth = (region.grid.width - 1) * region.grid.spacingX / 2
  const halfDepth = (region.grid.height - 1) * region.grid.spacingZ / 2
  const west = region.origin.easting - halfWidth
  const east = region.origin.easting + halfWidth
  const north = region.origin.northing + halfDepth
  const south = region.origin.northing - halfDepth
  return [[west, north], [east, north], [east, south], [west, south], [west, north]]
}
