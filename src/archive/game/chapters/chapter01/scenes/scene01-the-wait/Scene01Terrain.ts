import { loadRegionalTile, regionalTileAt } from '../../../../../../world/regionalTiles'
import type { RegionalTile } from '../../../../../../world/regionalTiles'
import { sampleTerrainHeight } from '../../../../../../world/terrain'
import type { TerrainGrid } from '../../../../../../world/terrain'
import { utmToWorld } from '../../../../../../world/worldGrid'
import { SCENE01_FAYID_ANCHOR } from '../../../../../../world/sceneSiteAnchors'

const TERRAIN_GRID_SIZE = 79
const TERRAIN_NO_DATA = -9999

export type Scene01TerrainData = {
  heights: Float32Array
  grid: TerrainGrid
  anchorElevation: number
  sourceSpacingX: number
  sourceSpacingZ: number
}

function sampleTileAtScenePosition(tile: RegionalTile, x: number, z: number): number | null {
  const column = (SCENE01_FAYID_ANCHOR.easting + x - tile.origin.easting) / tile.grid.spacingX +
    (tile.grid.width - 1) / 2
  const row = (tile.origin.northing - (SCENE01_FAYID_ANCHOR.northing - z)) / tile.grid.spacingZ +
    (tile.grid.height - 1) / 2
  return sampleTerrainHeight(tile.heights, tile.grid, column, row)
}

export function buildScene01Terrain(tile: RegionalTile): Scene01TerrainData {
  if (tile.heights.length !== tile.grid.width * tile.grid.height ||
      !Number.isFinite(tile.grid.spacingX) || tile.grid.spacingX <= 0 ||
      !Number.isFinite(tile.grid.spacingZ) || tile.grid.spacingZ <= 0) {
    throw new Error('Invalid Fayid terrain tile.')
  }

  const anchorElevation = sampleTileAtScenePosition(tile, 0, 0)
  if (anchorElevation === null) throw new Error('The Fayid reference point has no valid terrain sample.')

  const grid: TerrainGrid = {
    width: TERRAIN_GRID_SIZE,
    height: TERRAIN_GRID_SIZE,
    spacingX: tile.grid.spacingX,
    spacingZ: tile.grid.spacingZ,
    noData: TERRAIN_NO_DATA,
  }
  const halfWidth = (grid.width - 1) * grid.spacingX / 2
  const halfDepth = (grid.height - 1) * grid.spacingZ / 2
  const heights = new Float32Array(grid.width * grid.height)
  for (let row = 0; row < grid.height; row++) {
    for (let column = 0; column < grid.width; column++) {
      const x = column * grid.spacingX - halfWidth
      const z = row * grid.spacingZ - halfDepth
      const elevation = sampleTileAtScenePosition(tile, x, z)
      if (elevation === null) {
        heights[row * grid.width + column] = TERRAIN_NO_DATA
        continue
      }
      heights[row * grid.width + column] = elevation - anchorElevation
    }
  }

  return {
    heights,
    grid,
    anchorElevation,
    sourceSpacingX: tile.grid.spacingX,
    sourceSpacingZ: tile.grid.spacingZ,
  }
}

export function scene01GroundHeightAt(terrain: Scene01TerrainData, x: number, z: number): number {
  const column = x / terrain.grid.spacingX + (terrain.grid.width - 1) / 2
  const row = z / terrain.grid.spacingZ + (terrain.grid.height - 1) / 2
  const elevation = sampleTerrainHeight(terrain.heights, terrain.grid, column, row)
  if (elevation === null) throw new Error(`Fayid scene terrain is unavailable at (${x}, ${z}).`)
  return elevation
}

export async function loadScene01Terrain(signal: AbortSignal): Promise<Scene01TerrainData> {
  const site = utmToWorld(SCENE01_FAYID_ANCHOR.easting, SCENE01_FAYID_ANCHOR.northing)
  const tile = await loadRegionalTile(regionalTileAt(site.x, site.z), signal)
  return buildScene01Terrain(tile)
}
