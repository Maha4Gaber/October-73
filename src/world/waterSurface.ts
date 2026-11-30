import { DataTexture, Float32BufferAttribute, MeshStandardMaterial, NearestFilter, Path, RedFormat, Shape, ShapeGeometry, Vector2 } from 'three'
import type { TerrainGrid } from './terrain'
import type { TerrainOrigin, TerrainPoint } from './terrainLines'

export type WaterSurface = { crs: 'EPSG:32636'; polygons: TerrainPoint[][][]; shoreBlend?: number[][][] }

export function parseWaterSurface(value: unknown): WaterSurface {
  if (!value || typeof value !== 'object' || !('crs' in value) || value.crs !== 'EPSG:32636' ||
      !('polygons' in value) || !Array.isArray(value.polygons) || value.polygons.length === 0) {
    throw new Error('Invalid water surface data.')
  }
  const polygons = value.polygons.map((polygon: unknown): TerrainPoint[][] => {
    if (!Array.isArray(polygon) || polygon.length === 0) throw new Error('Invalid water polygon.')
    return polygon.map((ring: unknown): TerrainPoint[] => {
      if (!Array.isArray(ring) || ring.length < 4) throw new Error('Invalid water polygon ring.')
      const points = ring.map((point: unknown): TerrainPoint => {
        if (!Array.isArray(point) || point.length !== 2 ||
            typeof point[0] !== 'number' || !Number.isFinite(point[0]) ||
            typeof point[1] !== 'number' || !Number.isFinite(point[1])) {
          throw new Error('Invalid water polygon coordinate.')
        }
        return [point[0], point[1]]
      })
      const first = points[0]
      const last = points[points.length - 1]
      if (first[0] !== last[0] || first[1] !== last[1]) throw new Error('Water polygon ring is not closed.')
      return points
    })
  })
  let shoreBlend: number[][][] | undefined
  if ('shoreBlend' in value) {
    const raw = value.shoreBlend
    if (!Array.isArray(raw) || raw.length !== polygons.length) throw new Error('Invalid water shoreline blend.')
    shoreBlend = raw.map((polygon: unknown, polygonIndex: number) => {
      if (!Array.isArray(polygon) || polygon.length !== polygons[polygonIndex].length) throw new Error('Invalid water shoreline blend.')
      return polygon.map((ring: unknown, ringIndex: number) => {
        if (!Array.isArray(ring) || ring.length !== polygons[polygonIndex][ringIndex].length ||
            ring.some((weight: unknown) => typeof weight !== 'number' || !Number.isFinite(weight) || weight < 0 || weight > 1) ||
            ring[0] !== ring[ring.length - 1]) throw new Error('Invalid water shoreline blend.')
        return ring as number[]
      })
    })
  }
  return { crs: 'EPSG:32636', polygons, shoreBlend }
}

export function buildWaterSurfaceGeometry(surface: WaterSurface, origin: TerrainOrigin): ShapeGeometry {
  const weights = new Map<string, number>()
  const key = (x: number, y: number) => `${Math.fround(x)},${Math.fround(y)}`
  surface.polygons.forEach((polygon, polygonIndex) => polygon.forEach((ring, ringIndex) => {
    ring.forEach(([easting, northing], pointIndex) => {
      const position = key(easting - origin.easting, northing - origin.northing)
      const weight = surface.shoreBlend?.[polygonIndex][ringIndex][pointIndex] ?? 1
      weights.set(position, Math.min(weights.get(position) ?? 1, weight))
    })
  }))
  const shapes = surface.polygons.map((polygon) => {
    const points = (ring: TerrainPoint[]) => ring.slice(0, -1).map(
      ([easting, northing]) => new Vector2(easting - origin.easting, northing - origin.northing),
    )
    const shape = new Shape(points(polygon[0]))
    shape.holes = polygon.slice(1).map((ring) => new Path(points(ring)))
    return shape
  })
  const geometry = new ShapeGeometry(shapes)
  if (!geometry.index?.count) {
    geometry.dispose()
    throw new Error('Water surface has no triangles.')
  }
  const positions = geometry.getAttribute('position')
  const blend = new Float32Array(positions.count)
  for (let i = 0; i < positions.count; i++) {
    const weight = weights.get(key(positions.getX(i), positions.getY(i)))
    if (weight === undefined) {
      geometry.dispose()
      throw new Error('Water shoreline vertex has no blend value.')
    }
    blend[i] = weight
  }
  geometry.setAttribute('waterShoreBlend', new Float32BufferAttribute(blend, 1))
  geometry.rotateX(-Math.PI / 2)
  return geometry
}

export function waterTextureOffset(origin: TerrainOrigin): Vector2 {
  if (!Number.isFinite(origin.easting) || !Number.isFinite(origin.northing)) throw new Error('Invalid water texture origin.')
  return new Vector2(((origin.easting % 8192) + 8192) % 8192, ((-origin.northing % 8192) + 8192) % 8192)
}

export function createWaterSurfaceMaterial(
  heights: Float32Array, grid: TerrainGrid, origin: TerrainOrigin, showTexture: boolean,
) {
  const { width, height, spacingX, spacingZ, noData } = grid
  if (!Number.isInteger(width) || width < 2 || !Number.isInteger(height) || height < 2 ||
      heights.length !== width * height || !Number.isFinite(spacingX) || spacingX <= 0 ||
      !Number.isFinite(spacingZ) || spacingZ <= 0) {
    throw new Error('Invalid water coverage grid.')
  }
  const patternOffset = waterTextureOffset(origin)
  const coverage = new Uint8Array(heights.length)
  for (let i = 0; i < heights.length; i++) {
    if (!Number.isFinite(heights[i])) throw new Error(`Invalid water coverage height at sample ${i}.`)
    coverage[i] = heights[i] === noData ? 0 : 255
  }
  const texture = new DataTexture(coverage, width, height, RedFormat)
  texture.minFilter = NearestFilter
  texture.magFilter = NearestFilter
  texture.unpackAlignment = 1
  texture.needsUpdate = true
  const material = new MeshStandardMaterial({
    color: '#2988b5', roughness: 0.65, transparent: true, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.waterCoverage = { value: texture }
    shader.uniforms.waterGridSize = { value: new Vector2(width, height) }
    shader.uniforms.waterGridSpacing = { value: new Vector2(spacingX, spacingZ) }
    shader.uniforms.waterTextureOffset = { value: patternOffset }
    shader.uniforms.waterTextureEnabled = { value: showTexture ? 1 : 0 }
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float waterShoreBlend;\nvarying float vWaterShoreBlend;\nvarying vec2 vWaterGridPosition;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vWaterShoreBlend = waterShoreBlend;
        vWaterGridPosition = position.xz;`)
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform sampler2D waterCoverage;
        uniform vec2 waterGridSize;
        uniform vec2 waterGridSpacing;
        uniform vec2 waterTextureOffset;
        uniform float waterTextureEnabled;
        varying float vWaterShoreBlend;
        varying vec2 vWaterGridPosition;
        float waterSample(vec2 samplePosition) {
          return texture2D(waterCoverage, (samplePosition + 0.5) / waterGridSize).r;
        }`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
        vec2 gridPosition = vWaterGridPosition / waterGridSpacing + (waterGridSize - 1.0) * 0.5;
        if (any(lessThan(gridPosition, vec2(-0.0001))) ||
            any(greaterThan(gridPosition, waterGridSize - 1.0 + 0.0001))) discard;
        gridPosition = clamp(gridPosition, vec2(0.0), waterGridSize - 1.0);
        vec2 cell = min(floor(gridPosition), waterGridSize - 2.0);
        vec2 fraction = gridPosition - cell;
        float ne = waterSample(cell + vec2(1.0, 0.0));
        float sw = waterSample(cell + vec2(0.0, 1.0));
        float corner = fraction.x + fraction.y <= 1.0
          ? waterSample(cell) : waterSample(cell + vec2(1.0, 1.0));
        if (min(min(ne, sw), corner) < 0.5) discard;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.a *= mix(0.65, 1.0, smoothstep(0.0, 1.0, vWaterShoreBlend));
        vec2 waterPatternPosition = (vWaterGridPosition + waterTextureOffset) * (6.28318530718 / 8192.0);
        float rippleA = dot(waterPatternPosition, vec2(3.0, 7.0));
        float rippleB = dot(waterPatternPosition, vec2(4.0, -5.0));
        float rippleVisibility = 1.0 - smoothstep(0.7, 1.4, max(fwidth(rippleA), fwidth(rippleB)));
        float ripple = (sin(rippleA) + sin(rippleB)) * 0.5;
        diffuseColor.rgb *= 1.0 + 0.12 * ripple * rippleVisibility * waterTextureEnabled;`)
  }
  return { material, texture }
}
