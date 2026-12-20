import { useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import type { Group } from 'three'
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { FayidGroundCover } from './FayidGroundCover'
import { ALTERNATIVE_ENVIRONMENT_DRESSING } from './FayidAlternativeDressingPlan'
import type { FayidEnvironmentDressing } from './FayidAlternativeDressingPlan'
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'
import { getWindAt, WIND_DIRECTION } from '../wind'

function Crate() {
  return (
    <group>
      <mesh position={[0, 0.55, 0]}>
        <boxGeometry args={[1.2, 1.1, 1.2]} />
        <meshStandardMaterial color="#806b50" roughness={1} />
      </mesh>
      {[-0.42, 0.42].map((x) => (
        <mesh key={x} position={[x, 0.56, 0.605]}>
          <boxGeometry args={[0.12, 1.08, 0.02]} />
          <meshStandardMaterial color="#5f503f" roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

function Drum() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 1, 16]} />
        <meshStandardMaterial color="#676d57" roughness={0.9} metalness={0.15} />
      </mesh>
      {[0.2, 0.8].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <cylinderGeometry args={[0.375, 0.375, 0.045, 16]} />
          <meshStandardMaterial color="#494f43" roughness={0.9} />
        </mesh>
      ))}
    </group>
  )
}

function WaterTank() {
  return (
    <group>
      <mesh position={[0, 1.25, 0]}>
        <cylinderGeometry args={[1.4, 1.4, 2.5, 24]} />
        <meshStandardMaterial color="#898a80" roughness={0.9} metalness={0.12} />
      </mesh>
      <mesh position={[0, 2.54, 0]}>
        <cylinderGeometry args={[1.25, 1.4, 0.12, 24]} />
        <meshStandardMaterial color="#75786f" roughness={0.9} />
      </mesh>
    </group>
  )
}

function Sandbags() {
  return (
    <group>
      {[-0.45, 0.45].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]} scale={[0.58, 0.2, 0.38]}>
          <sphereGeometry args={[1, 12, 8]} />
          <meshStandardMaterial color="#9d9277" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.52, 0]} scale={[0.58, 0.2, 0.38]}>
        <sphereGeometry args={[1, 12, 8]} />
        <meshStandardMaterial color="#a99c7e" roughness={1} />
      </mesh>
    </group>
  )
}

function WindSway({ children, phase }: { children: ReactNode; phase: number }) {
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    const target = group.current
    if (!target) return
    const { gust } = getWindAt(clock.elapsedTime)
    const sway = Math.sin(clock.elapsedTime * 0.9 + phase) * gust * 0.025
    target.rotation.x = WIND_DIRECTION[1] * sway
    target.rotation.z = WIND_DIRECTION[0] * sway
  })
  return <group ref={group}>{children}</group>
}

function Nature({ groundHeightAt, items, windEnabled = false }: {
  groundHeightAt?: FayidSurfaceHeightAt
  items: FayidEnvironmentDressing['nature']
  windEnabled?: boolean
}) {
  const [palm, rock, tree] = useLoader(GLTFLoader, [
    `${import.meta.env.BASE_URL}assets/models/fayid-alternative/date-palm-tree.glb`,
    `${import.meta.env.BASE_URL}assets/models/fayid-alternative/rock-07/rock_07_2k.gltf`,
    `${import.meta.env.BASE_URL}assets/models/fayid-alternative/island-tree-02-preview.glb`,
  ])
  const instances = useMemo(() => items.map((item) => {
    const source = item.kind === 'palm' ? palm.scene : item.kind === 'rock' ? rock.scene : tree.scene
    source.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(source)
    const size = bounds.getSize(new Vector3())
    if (bounds.isEmpty() || ![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error(`Invalid ${item.kind} model bounds.`)
    }
    const scale = item.size / (item.kind === 'rock' ? Math.max(size.x, size.z) : size.y)
    const radius = Math.hypot(size.x, size.z) * scale / 2
    if (radius > item.clearance) throw new Error(`${item.kind} exceeds its planned clearance.`)
    const center = bounds.getCenter(new Vector3())
    const scene = source.clone(true)
    scene.position.set(-center.x, -bounds.min.y, -center.z)
    return { ...item, scene, scale }
  }), [items, palm, rock, tree])
  return (
    <group name="ALTERNATIVE-NATURE" dispose={null}>
      {instances.map(({ kind, position, rotation, scene, scale }, index) => (
        <group key={`${kind}-${index}`} position={[position[0], groundHeightAt?.(position[0], position[1]) ?? 0, position[1]]} rotation={[0, rotation, 0]} scale={scale}>
          {windEnabled && kind === 'palm'
            ? <WindSway phase={index * 1.7}><primitive object={scene} /></WindSway>
            : <primitive object={scene} />}
        </group>
      ))}
    </group>
  )
}

export function FayidAlternativeDressing({ onError, groundHeightAt, dressing = ALTERNATIVE_ENVIRONMENT_DRESSING, windEnabled = false }: {
  onError: (message: string) => void
  groundHeightAt?: FayidSurfaceHeightAt
  dressing?: FayidEnvironmentDressing
  windEnabled?: boolean
}) {
  const grass = useMemo(() => dressing.grassInstances.map((instance) => ({
    ...instance,
    position: [instance.position[0], instance.position[1] + (groundHeightAt?.(instance.position[0], instance.position[2]) ?? 0), instance.position[2]] as [number, number, number],
  })), [dressing, groundHeightAt])
  return (
    <group name="ALTERNATIVE-ENVIRONMENT-DETAILS">
      <Nature groundHeightAt={groundHeightAt} items={dressing.nature} windEnabled={windEnabled} />
      <FayidGroundCover instances={grass} onLoadError={onError} />
      {dressing.equipment.map(({ facility, kind, position }, index) => (
        <group key={`${facility}-${index}`} name={`${facility}-${kind}`} position={[position[0], groundHeightAt?.(position[0], position[1]) ?? 0, position[1]]}>
          {kind === 'crate' && <Crate />}
          {kind === 'drum' && <Drum />}
          {kind === 'water-tank' && <WaterTank />}
          {kind === 'sandbag' && <Sandbags />}
        </group>
      ))}
      {dressing.fuelBund.map(({ start, end }, index) => {
        const horizontal = start[1] === end[1]
        const length = Math.hypot(end[0] - start[0], end[1] - start[1])
        return (
          <mesh key={index} position={[(start[0] + end[0]) / 2, 0.45 + (groundHeightAt?.((start[0] + end[0]) / 2, (start[1] + end[1]) / 2) ?? 0), (start[1] + end[1]) / 2]}>
            <boxGeometry args={horizontal ? [length, 0.9, 0.6] : [0.6, 0.9, length]} />
            <meshStandardMaterial color="#9d937d" roughness={1} />
          </mesh>
        )
      })}
    </group>
  )
}
