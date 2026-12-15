import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useThree } from '@react-three/fiber'
import { InstancedMesh, Object3D } from 'three'
import type { FayidFacility, FayidPoint } from './FayidMasterplan'
import {
  FAYID_FACILITIES,
  FAYID_GATE_OPENING,
  FAYID_PERIMETER_BOUNDS,
  FAYID_ROUTES,
  FAYID_TAXIWAY_POINTS,
} from './FayidMasterplan'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import {
  disposeScene01GrassParts,
  loadScene01GrassModel,
} from '../../archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundCover'
import type { Scene01GrassPart } from '../../archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundCover'
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'

export type FayidGroundCoverInstance = {
  position: [x: number, y: number, z: number]
  rotation: number
}

const PERIMETER_MARGIN_MIN = 7
const PERIMETER_MARGIN_MAX = 10
const PERIMETER_SAMPLE_SPACING = 12
const GROUND_CLEARANCE = 0.002
const FACILITY_CLEARANCE = 4
const ROUTE_CLEARANCE = 1.5
const GRASS_TILE_RADIUS = 0.75

function hashCell(edge: number, index: number, salt: number): number {
  let value = Math.imul(edge + 1, 374761393)
    ^ Math.imul(index + 1, 668265263)
    ^ Math.imul(salt + 1, 2246822519)
  value = Math.imul(value ^ (value >>> 15), 1274126177)
  return ((value ^ (value >>> 16)) >>> 0) / 4294967295
}

function sampleSegment(start: number, end: number): number[] {
  const first = start + PERIMETER_SAMPLE_SPACING
  const last = end - PERIMETER_SAMPLE_SPACING
  if (last <= first) return []

  const intervals = Math.ceil((last - first) / PERIMETER_SAMPLE_SPACING)
  return Array.from({ length: intervals + 1 }, (_, index) =>
    first + (last - first) * index / intervals,
  )
}

function distanceToSegment(x: number, z: number, start: FayidPoint, end: FayidPoint): number {
  const deltaX = end[0] - start[0]
  const deltaZ = end[1] - start[1]
  const lengthSquared = deltaX * deltaX + deltaZ * deltaZ
  const projection = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((x - start[0]) * deltaX + (z - start[1]) * deltaZ) / lengthSquared))
  return Math.hypot(
    x - (start[0] + projection * deltaX),
    z - (start[1] + projection * deltaZ),
  )
}

function isNearFacility(x: number, z: number, facility: FayidFacility): boolean {
  const deltaX = x - facility.center[0]
  const deltaZ = z - facility.center[1]
  const cosine = Math.cos(facility.rotation)
  const sine = Math.sin(facility.rotation)
  const localX = cosine * deltaX - sine * deltaZ
  const localZ = sine * deltaX + cosine * deltaZ

  return Math.abs(localX) <= facility.footprint[0] / 2 + FACILITY_CLEARANCE
    && Math.abs(localZ) <= facility.footprint[1] / 2 + FACILITY_CLEARANCE
}

function isNearRoute(
  x: number,
  z: number,
  points: readonly FayidPoint[],
  width: number,
): boolean {
  for (let index = 1; index < points.length; index++) {
    if (
      distanceToSegment(x, z, points[index - 1], points[index])
      <= width / 2 + ROUTE_CLEARANCE + GRASS_TILE_RADIUS
    ) {
      return true
    }
  }
  return false
}

function isClearOfOperationalAreas(x: number, z: number): boolean {
  const { maxZ } = FAYID_PERIMETER_BOUNDS
  const gateApproachHalfWidth = FAYID_GATE_OPENING.width / 2 + 10
  if (
    Math.abs(x - FAYID_GATE_OPENING.centerX) <= gateApproachHalfWidth
    && z >= maxZ - 45
  ) {
    return false
  }

  if (FAYID_FACILITIES.some((facility) => isNearFacility(x, z, facility))) return false
  if (FAYID_ROUTES.some((route) => isNearRoute(x, z, route.points, route.width))) return false
  return !isNearRoute(x, z, FAYID_TAXIWAY_POINTS, 18)
}

export function buildFayidGroundCoverInstances(
  groundHeightAt?: FayidSurfaceHeightAt,
): FayidGroundCoverInstance[] {
  const { minX, maxX, minZ, maxZ } = FAYID_PERIMETER_BOUNDS
  const xSamples = sampleSegment(minX, maxX)
  const zSamples = sampleSegment(minZ, maxZ)
  const candidates: { x: number; z: number; edge: number; index: number; inset: number }[] = []

  const addEdgeCandidates = (
    edge: number,
    coordinates: readonly number[],
    getPosition: (coordinate: number, inset: number) => FayidPoint,
  ) => {
    coordinates.forEach((coordinate, index) => {
      if (hashCell(edge, index, 0) >= 0.55) return
      const inset = PERIMETER_MARGIN_MIN
        + hashCell(edge, index, 1) * (PERIMETER_MARGIN_MAX - PERIMETER_MARGIN_MIN)
      const [x, z] = getPosition(coordinate, inset)
      if (isClearOfOperationalAreas(x, z)) candidates.push({ x, z, edge, index, inset })
    })
  }

  addEdgeCandidates(0, xSamples, (x, inset) => [x, minZ + inset])
  addEdgeCandidates(1, xSamples, (x, inset) => [x, maxZ - inset])
  addEdgeCandidates(2, zSamples, (z, inset) => [minX + inset, z])
  addEdgeCandidates(3, zSamples, (z, inset) => [maxX - inset, z])

  return candidates.map(({ x, z, edge, index }) => {
    const height = groundHeightAt ? groundHeightAt(x, z) : 0.004
    if (!Number.isFinite(height)) {
      throw new Error(`Invalid Fayid ground-cover height sample at (${x}, ${z}).`)
    }
    return {
      position: [x, height + GROUND_CLEARANCE, z],
      rotation: hashCell(edge, index, 2) * Math.PI * 2,
    }
  })
}

function FayidGrassPartInstances({
  part,
  instances,
}: {
  part: Scene01GrassPart
  instances: FayidGroundCoverInstance[]
}) {
  const mesh = useRef<InstancedMesh>(null)
  const transform = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return

    instances.forEach((instance, index) => {
      transform.position.set(...instance.position)
      transform.rotation.set(0, instance.rotation, 0)
      transform.scale.set(1, 1, 1)
      transform.updateMatrix()
      target.setMatrixAt(index, transform.matrix)
    })
    target.instanceMatrix.needsUpdate = true
    target.computeBoundingBox()
    target.computeBoundingSphere()
  }, [instances, transform])

  return (
    <instancedMesh
      ref={mesh}
      args={[part.geometry, part.material, instances.length]}
      castShadow={false}
      receiveShadow={false}
      dispose={null}
    />
  )
}

export function FayidGroundCover({
  groundHeightAt,
  instances: suppliedInstances,
  onLoadError,
}: {
  groundHeightAt?: FayidSurfaceHeightAt
  instances?: FayidGroundCoverInstance[]
  onLoadError?: (message: string) => void
}) {
  const renderer = useThree((state) => state.gl)
  const [parts, setParts] = useState<Scene01GrassPart[] | null>(null)
  const defaultInstances = useMemo(
    () => buildFayidGroundCoverInstances(groundHeightAt),
    [groundHeightAt],
  )
  const instances = suppliedInstances ?? defaultInstances

  useEffect(() => {
    if (instances.length === 0) return

    let active = true
    let loadedParts: Scene01GrassPart[] | null = null
    const loader = new KTX2Loader().detectSupport(renderer)

    loadScene01GrassModel(loader).then((modelParts) => {
      if (!active) {
        disposeScene01GrassParts(modelParts)
        return
      }
      loadedParts = modelParts
      setParts(modelParts)
    }).catch((error: unknown) => {
      if (active) {
        console.error('Unable to load the approved Fayid grass model.', error)
        onLoadError?.(error instanceof Error ? error.message : String(error))
      }
    })

    return () => {
      active = false
      if (loadedParts) disposeScene01GrassParts(loadedParts)
      loader.dispose()
    }
  }, [instances.length, renderer, onLoadError])

  if (!parts || instances.length === 0) return null

  return (
    <group name="FAYID-PERIMETER-GROUND-COVER">
      {parts.map((part, index) => (
        <FayidGrassPartInstances key={index} part={part} instances={instances} />
      ))}
    </group>
  )
}
