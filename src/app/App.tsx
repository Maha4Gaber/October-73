import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'

// Environment smoke test only: confirms React + R3F + Drei render. Not part of the game world.
export function App() {
  return (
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
  )
}
