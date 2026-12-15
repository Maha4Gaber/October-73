import { Box3, Mesh, Vector3 } from 'three'
import type { Object3D } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { disposeGlbAsset } from '../../../../../../world/assets/glbAsset'

export type Scene01VehicleModel = {
  scene: Object3D
  offset: [number, number, number]
}

const VEHICLE_SCALE = 0.85

export async function loadScene01VehicleModel(): Promise<Scene01VehicleModel> {
  const gltf = await new GLTFLoader().loadAsync(
    `${import.meta.env.BASE_URL}assets/models/vehicles/jeep.glb`,
  )
  const scene = gltf.scene
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3())
  if (bounds.isEmpty() || ![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0)) {
    disposeScene01VehicleModel(scene)
    throw new Error('The SC01 vehicle model has invalid bounds.')
  }
  scene.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true
      object.receiveShadow = true
    }
  })
  const center = bounds.getCenter(new Vector3())
  return {
    scene,
    offset: [-center.z * VEHICLE_SCALE, -bounds.min.y * VEHICLE_SCALE, center.x * VEHICLE_SCALE],
  }
}

export const disposeScene01VehicleModel = disposeGlbAsset

export function Scene01VehicleExterior({ model }: { model: Scene01VehicleModel }) {
  return (
    <group position={model.offset} name="FAYID-UTILITY-VEHICLE-EXTERIOR" dispose={null}>
      <group rotation={[0, Math.PI / 2, 0]} scale={VEHICLE_SCALE}>
        <primitive object={model.scene} />
      </group>
    </group>
  )
}
