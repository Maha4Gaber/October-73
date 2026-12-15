import { useMemo } from 'react'
import { Box3, Mesh, Vector3 } from 'three'
import type { Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { SCENE01_AIRCRAFT } from './Scene01Config'
import { disposeScene01VehicleModel } from './Scene01VehicleModel'

type AircraftType = (typeof SCENE01_AIRCRAFT)[number]['model']
export type Scene01AircraftModels = Record<AircraftType, Object3D>

async function loadAircraft(type: AircraftType): Promise<Object3D> {
  const { scene } = await new GLTFLoader().loadAsync(
    `${import.meta.env.BASE_URL}assets/models/vehicles/${type}.glb`,
  )
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3())
  if (bounds.isEmpty() || ![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0)) {
    disposeScene01VehicleModel(scene)
    throw new Error(`The ${type} aircraft model has invalid bounds.`)
  }
  const center = bounds.getCenter(new Vector3())
  scene.position.set(-center.x, -bounds.min.y, -center.z)
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true
      object.receiveShadow = true
    }
  })
  return scene
}

export async function loadScene01Aircraft(): Promise<Scene01AircraftModels> {
  const results = await Promise.allSettled([loadAircraft('mig21'), loadAircraft('mig15')])
  const [mig21, mig15] = results
  if (mig21.status === 'rejected' || mig15.status === 'rejected') {
    for (const result of results) {
      if (result.status === 'fulfilled') disposeScene01VehicleModel(result.value)
    }
    const reason = mig21.status === 'rejected' ? mig21.reason : mig15.status === 'rejected' ? mig15.reason : null
    throw new Error(`Unable to load aircraft: ${String(reason)}`)
  }
  return { mig21: mig21.value, mig15: mig15.value }
}

export function disposeScene01Aircraft(models: Scene01AircraftModels) {
  Object.values(models).forEach(disposeScene01VehicleModel)
}

export function Scene01Aircraft({
  models,
  groundHeightAt,
}: {
  models: Scene01AircraftModels
  groundHeightAt: (x: number, z: number) => number
}) {
  const instances = useMemo(() => SCENE01_AIRCRAFT.map((aircraft) => {
    const scene = models[aircraft.model].clone(true)
    const size = new Box3().setFromObject(models[aircraft.model]).getSize(new Vector3())
    const scale: [number, number, number] = [
      aircraft.width / size.x,
      aircraft.height / size.y,
      aircraft.length / size.z,
    ]
    return { ...aircraft, scene, scale }
  }), [models])

  return (
    <group name="SC01-AIRCRAFT" dispose={null}>
      {instances.map(({ id, center: [x, z], scene, scale }) => (
        <group key={id} name={id} position={[x, groundHeightAt(x, z) + 0.02, z]} scale={scale}>
          <primitive object={scene} />
        </group>
      ))}
    </group>
  )
}
