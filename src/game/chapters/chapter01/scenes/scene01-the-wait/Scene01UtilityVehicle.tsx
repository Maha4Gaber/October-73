import { Fragment, useMemo, useRef } from 'react'
import type { Group } from 'three'
import { MathUtils, MeshStandardMaterial } from 'three'
import { useFrame } from '@react-three/fiber'

function UtilityVehicleDoor({ side, open, materials }: {
  side: -1 | 1
  open: boolean
  materials: Record<string, MeshStandardMaterial>
}) {
  const door = useRef<Group>(null)

  useFrame((_, delta) => {
    const target = door.current
    if (!target) return
    const angle = side === 1 && open ? side * 0.9 : 0
    target.rotation.y = MathUtils.damp(target.rotation.y, angle, 9, delta)
  })

  return (
    <group ref={door} position={[side * 0.87, 0, -0.05]}>
      <mesh position={[side * 0.07, 0.79, 0.47]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[0.14, 0.58, 0.92]} />
      </mesh>
      <mesh position={[side * 0.07, 1.18, 0.47]} material={materials.frame} castShadow>
        <boxGeometry args={[0.08, 0.08, 0.96]} />
      </mesh>
      {[-1, 1].map((edge) => (
        <mesh
          key={edge}
          position={[side * 0.07, 1.02, 0.47 + edge * 0.43]}
          material={materials.frame}
          castShadow
        >
          <boxGeometry args={[0.075, 0.34, 0.075]} />
        </mesh>
      ))}
      <mesh
        position={[side * 0.065, 1.01, 0.47]}
        material={materials.glass}
      >
        <boxGeometry args={[0.035, 0.29, 0.78]} />
      </mesh>
      <mesh position={[side * 0.15, 0.91, 0.27]} material={materials.metal}>
        <boxGeometry args={[0.035, 0.035, 0.12]} />
      </mesh>
    </group>
  )
}

export function Scene01UtilityVehicle({ doorOpen }: { doorOpen: boolean }) {
  const materials = useMemo(() => ({
    body: new MeshStandardMaterial({ color: '#77765f', roughness: 0.92, metalness: 0.12 }),
    bodyShade: new MeshStandardMaterial({ color: '#5e604f', roughness: 0.94, metalness: 0.1 }),
    frame: new MeshStandardMaterial({ color: '#666553', roughness: 0.9, metalness: 0.18 }),
    metal: new MeshStandardMaterial({ color: '#47483f', roughness: 0.8, metalness: 0.4 }),
    rubber: new MeshStandardMaterial({ color: '#242521', roughness: 1 }),
    hub: new MeshStandardMaterial({ color: '#77776a', roughness: 0.76, metalness: 0.36 }),
    upholstery: new MeshStandardMaterial({ color: '#5f5b48', roughness: 1 }),
    dashboard: new MeshStandardMaterial({ color: '#383a33', roughness: 0.94 }),
    glass: new MeshStandardMaterial({
      color: '#71817c',
      roughness: 0.28,
      metalness: 0.08,
      transparent: true,
      opacity: 0.38,
      depthWrite: false,
    }),
    lamp: new MeshStandardMaterial({ color: '#c0b994', roughness: 0.52, metalness: 0.12 }),
  }), [])
  return (
    <group name="FAYID-UTILITY-VEHICLE-01" rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.48, 0]} material={materials.bodyShade} castShadow receiveShadow>
        <boxGeometry args={[1.72, 0.3, 3.78]} />
      </mesh>
      <mesh position={[0, 0.77, -0.12]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[1.66, 0.48, 1.5]} />
      </mesh>
      <mesh position={[0, 0.77, 1.36]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[1.62, 0.45, 0.82]} />
      </mesh>
      <mesh position={[0, 0.99, -1.23]} material={materials.body} castShadow receiveShadow>
        <boxGeometry args={[1.54, 0.34, 1.12]} />
      </mesh>

      {[-1, 1].map((side) => (
        <Fragment key={side}>
          <mesh position={[side * 0.91, 0.73, -1.18]} material={materials.bodyShade} castShadow>
            <boxGeometry args={[0.22, 0.2, 1.28]} />
          </mesh>
          <mesh position={[side * 0.91, 0.73, 1.24]} material={materials.bodyShade} castShadow>
            <boxGeometry args={[0.22, 0.2, 1.25]} />
          </mesh>
          <mesh position={[side * 0.9, 0.57, 0.05]} material={materials.frame} castShadow>
            <boxGeometry args={[0.12, 0.14, 0.74]} />
          </mesh>
        </Fragment>
      ))}

      <UtilityVehicleDoor side={1} open={doorOpen} materials={materials} />
      <UtilityVehicleDoor side={-1} open={false} materials={materials} />

      <mesh position={[0, 0.74, -1.94]} material={materials.frame} castShadow>
        <boxGeometry args={[1.82, 0.13, 0.12]} />
      </mesh>
      <mesh position={[0, 0.68, 1.96]} material={materials.frame} castShadow>
        <boxGeometry args={[1.82, 0.13, 0.12]} />
      </mesh>

      <mesh position={[0, 0.99, -1.82]} material={materials.metal}>
        <boxGeometry args={[0.74, 0.5, 0.1]} />
      </mesh>
      {[-1, 1].map((side) => (
        <Fragment key={`front-${side}`}>
          <mesh position={[side * 0.55, 0.99, -1.89]} rotation={[Math.PI / 2, 0, Math.PI / 2]} material={materials.lamp}>
            <cylinderGeometry args={[0.15, 0.15, 0.055, 12]} />
          </mesh>
          <mesh position={[side * 0.37, 0.99, -1.885]} material={materials.bodyShade}>
            <boxGeometry args={[0.035, 0.39, 0.025]} />
          </mesh>
        </Fragment>
      ))}
      {[-0.14, -0.07, 0, 0.07, 0.14].map((offset) => (
        <mesh key={offset} position={[offset, 0.99, -1.89]} material={materials.hub}>
          <boxGeometry args={[0.025, 0.32, 0.02]} />
        </mesh>
      ))}

      {[-1, 1].map((side) => (
        <Fragment key={`windscreen-${side}`}>
          <mesh position={[side * 0.78, 1.49, -0.97]} rotation={[0.22, 0, 0]} material={materials.frame} castShadow>
            <boxGeometry args={[0.08, 0.72, 0.1]} />
          </mesh>
        </Fragment>
      ))}
      <mesh position={[0, 1.49, -0.94]} rotation={[0.22, 0, 0]} material={materials.glass}>
        <boxGeometry args={[1.5, 0.61, 0.025]} />
      </mesh>
      <mesh position={[0, 1.86, -0.87]} material={materials.frame}>
        <boxGeometry args={[1.58, 0.075, 0.1]} />
      </mesh>
      <mesh position={[0, 1.13, -0.89]} material={materials.frame}>
        <boxGeometry args={[1.58, 0.07, 0.1]} />
      </mesh>
      {[-0.48, 0.48].map((side) => (
        <mesh key={`wiper-${side}`} position={[side * 0.35, 1.22, -0.9]} rotation={[0, 0, side * 0.14]} material={materials.metal}>
          <boxGeometry args={[0.48, 0.025, 0.025]} />
        </mesh>
      ))}

      <mesh position={[0, 1.06, -0.55]} material={materials.dashboard} castShadow>
        <boxGeometry args={[1.48, 0.28, 0.3]} />
      </mesh>
      {[-0.15, 0, 0.15].map((offset) => (
        <mesh key={`gauge-${offset}`} position={[0.45 + offset, 1.18, -0.72]} rotation={[Math.PI / 2, 0, 0]} material={materials.hub}>
          <cylinderGeometry args={[0.048, 0.048, 0.025, 12]} />
        </mesh>
      ))}
      <mesh position={[0.45, 1.31, -0.47]} material={materials.metal}>
        <torusGeometry args={[0.22, 0.025, 8, 20]} />
      </mesh>
      <mesh position={[0.45, 1.31, -0.47]} material={materials.metal}>
        <boxGeometry args={[0.025, 0.32, 0.025]} />
      </mesh>
      <mesh position={[0.45, 1.12, -0.47]} material={materials.metal}>
        <boxGeometry args={[0.3, 0.025, 0.025]} />
      </mesh>
      <mesh position={[-0.12, 0.87, -0.16]} material={materials.metal}>
        <cylinderGeometry args={[0.035, 0.045, 0.42, 8]} />
      </mesh>
      <mesh position={[-0.12, 1.08, -0.16]} material={materials.hub}>
        <sphereGeometry args={[0.07, 8, 6]} />
      </mesh>

      {[-0.45, 0.45].map((side) => (
        <Fragment key={`front-seat-${side}`}>
          <mesh position={[side, 0.76, 0.24]} material={materials.upholstery} castShadow>
            <boxGeometry args={[0.56, 0.14, 0.58]} />
          </mesh>
          <mesh position={[side, 1.05, 0.53]} rotation={[-0.08, 0, 0]} material={materials.upholstery} castShadow>
            <boxGeometry args={[0.56, 0.62, 0.14]} />
          </mesh>
          <mesh position={[side, 0.57, -0.73]} material={materials.metal}>
            <boxGeometry args={[0.055, 0.34, 0.055]} />
          </mesh>
          <mesh position={[side, 0.57, 0.12]} material={materials.metal}>
            <boxGeometry args={[0.055, 0.34, 0.055]} />
          </mesh>
        </Fragment>
      ))}
      <mesh position={[0, 0.76, 1.22]} material={materials.upholstery} castShadow>
        <boxGeometry args={[1.18, 0.14, 0.58]} />
      </mesh>
      <mesh position={[0, 1.02, 1.49]} material={materials.upholstery} castShadow>
        <boxGeometry args={[1.18, 0.5, 0.14]} />
      </mesh>

      {[-1, 1].flatMap((side) => [-1, 1].map((axle) => (
        <Fragment key={`wheel-${side}-${axle}`}>
          <mesh position={[side * 1.03, 0.48, axle * 1.2]} rotation={[0, 0, Math.PI / 2]} material={materials.rubber} castShadow>
            <cylinderGeometry args={[0.39, 0.39, 0.22, 14]} />
          </mesh>
          <mesh position={[side * 1.15, 0.48, axle * 1.2]} rotation={[0, 0, Math.PI / 2]} material={materials.hub}>
            <cylinderGeometry args={[0.19, 0.19, 0.025, 12]} />
          </mesh>
        </Fragment>
      )))}
      <mesh position={[0, 0.38, -0.08]} material={materials.bodyShade}>
        <boxGeometry args={[1.42, 0.15, 3.15]} />
      </mesh>
    </group>
  )
}
