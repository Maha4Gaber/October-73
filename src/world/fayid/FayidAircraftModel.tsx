import { useMemo } from 'react'
import { useLoader } from '@react-three/fiber'
import { Box3, Vector3 } from 'three'
import type { Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

export type FayidAircraftModelId = 'mig15' | 'mig21'
export type FayidAircraftDimensions = readonly [number, number, number]

export function normalizeFayidAircraft(
  source: Object3D,
  dimensions: FayidAircraftDimensions,
) {
  source.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(source)
  const size = bounds.getSize(new Vector3())
  if (
    bounds.isEmpty() ||
    ![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0)
  ) {
    throw new Error('Invalid Fayid aircraft model bounds.')
  }
  const center = bounds.getCenter(new Vector3())
  const scene = source.clone(true)
  scene.position.set(-center.x, -bounds.min.y, -center.z)
  return {
    scene,
    scale: [
      dimensions[0] / size.x,
      dimensions[1] / size.y,
      dimensions[2] / size.z,
    ] as const,
  }
}

export function FayidAircraftModel({
  model = 'mig21',
  dimensions = [7.15, 4.12, 15.76],
  position,
  rotation = 0,
}: {
  model?: FayidAircraftModelId
  dimensions?: FayidAircraftDimensions
  position: readonly [number, number, number]
  rotation?: number
}) {
  const gltf = useLoader(
    GLTFLoader,
    `${import.meta.env.BASE_URL}assets/models/vehicles/${model}.glb`,
  )
  const aircraft = useMemo(
    () => normalizeFayidAircraft(gltf.scene, dimensions),
    [dimensions, gltf],
  )
  return (
    <group dispose={null} position={position} rotation={[0, rotation, 0]}>
      <group scale={aircraft.scale}>
        <primitive object={aircraft.scene} />
      </group>
    </group>
  )
}
