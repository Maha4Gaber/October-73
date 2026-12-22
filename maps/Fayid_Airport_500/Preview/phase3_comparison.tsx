import { Canvas, useThree } from '@react-three/fiber'
import { useGLTF } from '@react-three/drei'
import { Suspense, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { Mesh, MeshStandardMaterial } from 'three'
import type { Vector3Tuple } from 'three'

const positions: Record<string, { position: Vector3Tuple; target: Vector3Tuple; near: number }> = {
  overview: { position: [420, 420, 520], target: [0, 0, -80], near: 5 },
  tracks: { position: [-211, 2.4133852, 23], target: [-197, 0.3479176, 3], near: 0.1 },
  sand: { position: [-172, 2.4533596, 70], target: [-155, 0.0108778, 52], near: 0.1 },
}
const view = positions[new URLSearchParams(location.search).get('view') ?? 'overview'] ?? positions.overview
const url = '/maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb'

function MapModel() {
  const { scene } = useGLTF(url)
  const { camera } = useThree()
  useEffect(() => {
    camera.lookAt(...view.target)
    camera.updateProjectionMatrix()
    scene.traverse((object) => {
      if (!(object instanceof Mesh)) return
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      for (const material of materials) {
        if (!(material instanceof MeshStandardMaterial) || material.name !== 'MAT_MAPS_PHASE3_GROUND_REVISION_V4') continue
        document.body.dataset.material = JSON.stringify({
          name: material.name,
          baseColorSpace: material.map?.colorSpace,
          normalColorSpace: material.normalMap?.colorSpace,
          roughnessColorSpace: material.roughnessMap?.colorSpace,
          normalRepeat: material.normalMap?.repeat.toArray(),
          roughness: material.roughness,
          uvCount: object.geometry.attributes.uv?.count,
        })
      }
    })
    document.body.dataset.ready = 'true'
  }, [camera, scene])
  return <primitive object={scene} />
}

const root = document.getElementById('root')
if (!root) throw new Error('Missing comparison root')
const reactRoot = createRoot(root)
reactRoot.render(
  <Canvas shadows dpr={1} camera={{ position: view.position, fov: 42, near: view.near, far: 1400 }}>
    <color attach="background" args={['#b6aa8b']} />
    <hemisphereLight args={['#e2e8ef', '#a9aaa2', 2.2]} />
    <directionalLight position={[180, 420, -180]} intensity={3.2} castShadow />
    <Suspense fallback={null}><MapModel /></Suspense>
  </Canvas>,
)
if (import.meta.hot) import.meta.hot.dispose(() => reactRoot.unmount())
