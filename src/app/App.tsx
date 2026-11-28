import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import { TerrainPrototype } from '../world/TerrainPrototype'

// Environment smoke test only: confirms React + R3F + Drei render. Not part of the game world.
export function App() {
  const [hash, setHash] = useState(window.location.hash)
  useEffect(() => {
    const onHashChange = () => setHash(window.location.hash)
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  if (hash === '#terrain') return <TerrainPrototype />

  return (
    <>
      <a href="#terrain" style={{ position: 'absolute', top: 12, left: 12, zIndex: 1, color: 'white', background: '#132037', padding: 10 }}>
        Terrain prototype
      </a>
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
