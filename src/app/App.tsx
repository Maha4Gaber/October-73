import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { Scene01TheWait } from '../game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait'
import { FayidGreyboxPreview } from '../world/fayid/FayidGreyboxPreview'
import { TerrainPrototype } from '../world/TerrainPrototype'
import { AssetPipelinePreview } from '../world/assets/AssetPipelinePreview'
import { FayidRouteReview } from '../world/fayid/FayidRouteReview'
import { FayidAlternativePreview } from '../world/fayid/FayidAlternativePreview'

// Environment smoke test only: confirms React + R3F + Drei render. Not part of the game world.
export function App() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  if (hash === '#terrain') return <TerrainPrototype />
  if (hash === '#scene-01') return <Scene01TheWait />
  if (hash === '#scene-01-alternative') return <Scene01TheWait alternative />
  if (hash === '#fayid-greybox') return <FayidGreyboxPreview />
  if (hash === '#asset-pipeline') return <AssetPipelinePreview />
  if (hash === '#fayid-routes') return <FayidRouteReview />
  if (hash === '#fayid-alternative') return <FayidAlternativePreview />

  return (
    <>
      <nav style={{ position: 'absolute', top: 12, left: 12, zIndex: 1, display: 'flex', gap: 8 }}>
        <a href="#terrain" style={{ color: 'white', background: '#132037', padding: 10 }}>
          Terrain prototype
        </a>
        <a href="#scene-01" style={{ color: 'white', background: '#132037', padding: 10 }}>
          SC01 original
        </a>
        <a href="#scene-01-alternative" style={{ color: 'white', background: '#132037', padding: 10 }}>
          SC01 new airbase
        </a>
        <a href="#fayid-greybox" style={{ color: 'white', background: '#132037', padding: 10 }}>
          Fayid airbase greybox
        </a>
        <a href="#asset-pipeline" style={{ color: 'white', background: '#132037', padding: 10 }}>
          Asset pipeline review
        </a>
        <a href="#fayid-routes" style={{ color: 'white', background: '#132037', padding: 10 }}>
          Fayid route review
        </a>
        <a href="#fayid-alternative" style={{ color: 'white', background: '#132037', padding: 10 }}>
          Fayid alternative
        </a>
      </nav>
      <Canvas camera={{ position: [6, 5, 8], fov: 50 }}>
        <ambientLight intensity={0.6} />
        <directionalLight position={[5, 10, 5]} intensity={1.2} />
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color="#c2b280" />
        </mesh>
        <gridHelper args={[20, 20]} />
        <axesHelper args={[3]} />
        <OrbitControls makeDefault />
      </Canvas>
    </>
  )
}
