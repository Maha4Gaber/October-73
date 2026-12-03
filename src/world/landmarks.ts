import { sampleTerrainHeight } from './terrain'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin } from './terrainLines'
import { SCENE01_FAYID_ANCHOR } from './sceneSiteAnchors'

export type Landmark = { name: string; easting: number; northing: number; source: string; blockout?: boolean }
export type LandmarkPosition = { landmark: Landmark; position: [number, number, number] }

export const modernLandmarks: Landmark[] = [
  { name: 'Port Said', easting: 433881.37, northing: 3458983.55, source: 'https://www.openstreetmap.org/node/27564975' },
  { name: 'Suez', easting: 455341.36, northing: 3316049.67, source: 'https://www.openstreetmap.org/node/27564966' },
  { name: 'El Arish', easting: 576118.17, northing: 3443578.71, source: 'https://www.openstreetmap.org/way/1219433628' },
  { name: 'El Tor', easting: 561178.34, northing: 3124131.08, source: 'https://www.openstreetmap.org/node/768582192' },
  { name: 'Sharm El Sheikh', easting: 627536.82, northing: 3082860.03, source: 'https://www.openstreetmap.org/node/428339450' },
  { name: 'Dahab', easting: 648237.41, northing: 3153123.98, source: 'https://www.openstreetmap.org/node/27043265' },
  { name: 'Nuweiba', easting: 661803.79, northing: 3213002.28, source: 'https://www.openstreetmap.org/node/768799947' },
  { name: 'Taba', easting: 683452.55, northing: 3264079.8, source: 'https://www.openstreetmap.org/node/768798152' },
  { name: 'Ras Sudr', easting: 474886.85, northing: 3274599.1, source: 'https://www.openstreetmap.org/way/167142347' },
  { name: 'Ismailia', easting: 430701.75, northing: 3385980.94, source: 'https://www.openstreetmap.org/node/768595872', blockout: true },
  { name: 'Abu Sultan Air Base vicinity', easting: 436162.09, northing: 3365821.83, source: 'https://en.wikipedia.org/wiki/Abu_Sultan_Air_Base', blockout: true },
  { name: SCENE01_FAYID_ANCHOR.name, easting: SCENE01_FAYID_ANCHOR.easting, northing: SCENE01_FAYID_ANCHOR.northing, source: SCENE01_FAYID_ANCHOR.source },
  { name: 'Great Bitter Lake north shore', easting: 438765.73, northing: 3364749.57, source: 'https://www.openstreetmap.org/node/33708261', blockout: true },
]

export function landmarkPositions(
  landmarks: readonly Landmark[], heights: Float32Array, grid: TerrainGrid, origin: TerrainOrigin, exaggeration: number,
): LandmarkPosition[] {
  const { width, height, spacingX, spacingZ, noData } = grid
  if (!Number.isInteger(width) || width < 2 || !Number.isInteger(height) || height < 2 ||
      heights.length !== width * height || !Number.isFinite(spacingX) || spacingX <= 0 ||
      !Number.isFinite(spacingZ) || spacingZ <= 0 || !Number.isFinite(origin.easting) ||
      !Number.isFinite(origin.northing) || !Number.isFinite(exaggeration) || exaggeration <= 0 ||
      (noData !== undefined && !Number.isFinite(noData))) {
    throw new Error('Invalid terrain parameters for landmarks.')
  }
  const result: LandmarkPosition[] = []
  for (const landmark of landmarks) {
    if (!landmark.name || !Number.isFinite(landmark.easting) || !Number.isFinite(landmark.northing)) {
      throw new Error('Invalid landmark coordinates or name.')
    }
    const x = landmark.easting - origin.easting
    const z = origin.northing - landmark.northing
    const column = x / spacingX + (width - 1) / 2
    const row = z / spacingZ + (height - 1) / 2
    const elevation = sampleTerrainHeight(heights, grid, column, row)
    if (elevation !== null) {
      result.push({ landmark, position: [x, elevation * exaggeration + Math.min(spacingX, spacingZ) * 2, z] })
    }
  }
  return result
}
