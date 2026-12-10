import { useEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'
import { FAYID_WORKSHOP_INTERIOR_LAYOUT } from './FayidWorkshopInteriorLayout'

type InteriorMaterials = {
  floor: MeshStandardMaterial
  wall: MeshStandardMaterial
  trim: MeshStandardMaterial
  wood: MeshStandardMaterial
  darkWood: MeshStandardMaterial
  metal: MeshStandardMaterial
  darkMetal: MeshStandardMaterial
  parts: MeshStandardMaterial
  lamp: MeshStandardMaterial
}

function createInteriorMaterials(): InteriorMaterials {
  return {
    floor: new MeshStandardMaterial({ color: '#77766e', roughness: 0.98 }),
    wall: new MeshStandardMaterial({ color: '#bdb5a3', roughness: 0.98 }),
    trim: new MeshStandardMaterial({ color: '#807b70', roughness: 0.96 }),
    wood: new MeshStandardMaterial({ color: '#6e604a', roughness: 0.95 }),
    darkWood: new MeshStandardMaterial({ color: '#51483a', roughness: 0.94 }),
    metal: new MeshStandardMaterial({ color: '#595d57', roughness: 0.9, metalness: 0.14 }),
    darkMetal: new MeshStandardMaterial({ color: '#383d39', roughness: 0.88, metalness: 0.16 }),
    parts: new MeshStandardMaterial({ color: '#978c73', roughness: 0.96 }),
    lamp: new MeshStandardMaterial({
      color: '#f1dda9',
      emissive: '#d9ac5e',
      emissiveIntensity: 0.48,
      roughness: 0.58,
    }),
  }
}

function Box({ name, position, size, material, rotation = [0, 0, 0] }: {
  name?: string
  position: [number, number, number]
  size: [number, number, number]
  material: MeshStandardMaterial
  rotation?: [number, number, number]
}) {
  return (
    <mesh
      name={name}
      position={position}
      rotation={rotation}
      material={material}
      castShadow={false}
      receiveShadow={false}
    >
      <boxGeometry args={size} />
    </mesh>
  )
}

function RepeatedBoxes({ name, positions, size, material }: {
  name: string
  positions: readonly [number, number, number][]
  size: [number, number, number]
  material: MeshStandardMaterial
}) {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => new BoxGeometry(...size), [size])
  const transform = useMemo(() => new Object3D(), [])

  useEffect(() => {
    if (!mesh.current) return
    positions.forEach((position, index) => {
      transform.position.set(...position)
      transform.updateMatrix()
      mesh.current?.setMatrixAt(index, transform.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [positions, transform])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <instancedMesh
      ref={mesh}
      name={name}
      args={[geometry, material, positions.length]}
      castShadow={false}
      receiveShadow={false}
    />
  )
}

function Shelving({ name, position, width, depth, materials, rotation = 0 }: {
  name: string
  position: [number, number, number]
  width: number
  depth: number
  materials: InteriorMaterials
  rotation?: number
}) {
  return (
    <group name={name} position={position} rotation={[0, rotation, 0]}>
      <Box position={[0, 1.08, 0]} size={[width, 2.16, 0.08]} material={materials.metal} />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          position={[side * (width / 2 - 0.06), 1.08, 0]}
          size={[0.08, 2.16, depth]}
          material={materials.darkMetal}
        />
      ))}
      {[0.16, 0.82, 1.48, 2.12].map((y) => (
        <Box key={y} position={[0, y, 0]} size={[width, 0.07, depth]} material={materials.metal} />
      ))}
    </group>
  )
}

function Workbench({ name, position, rotation = 0, materials }: {
  name: string
  position: [number, number, number]
  rotation?: number
  materials: InteriorMaterials
}) {
  return (
    <group name={name} position={position} rotation={[0, rotation, 0]}>
      <Box position={[0, 0.84, 0]} size={[3.2, 0.14, 0.78]} material={materials.wood} />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <Box
          key={`${xSide}-${zSide}`}
          position={[xSide * 1.47, 0.41, zSide * 0.31]}
          size={[0.1, 0.82, 0.1]}
          material={materials.darkWood}
        />
      )))}
      <Box position={[0.86, 0.98, 0.05]} size={[0.42, 0.14, 0.22]} material={materials.metal} />
      <Box position={[1.02, 1.15, 0.05]} size={[0.08, 0.26, 0.08]} material={materials.darkMetal} />
      <Box position={[-0.6, 0.94, -0.08]} size={[0.68, 0.06, 0.07]} material={materials.darkMetal} rotation={[0, 0, 0.18]} />
      <Box position={[-0.55, 0.94, 0.08]} size={[0.58, 0.06, 0.07]} material={materials.darkMetal} rotation={[0, 0, -0.14]} />
    </group>
  )
}

function ToolCabinet({ name, position, materials }: {
  name: string
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  return (
    <group name={name} position={position}>
      <Box position={[0, 0.94, 0]} size={[0.68, 1.88, 0.82]} material={materials.metal} />
      {[0.42, 0.9, 1.38].map((y) => (
        <Box key={y} position={[0, y, 0.425]} size={[0.52, 0.025, 0.025]} material={materials.darkMetal} />
      ))}
    </group>
  )
}

function PartsBoxes({ materials }: { materials: InteriorMaterials }) {
  const positions = useMemo(() => Array.from({ length: 18 }, (_, index) => {
    const shelf = Math.floor(index / 6)
    const slot = index % 6
    return [-8.05 + (slot % 3) * 1.06, 0.36 + shelf * 0.66, -4.48 + Math.floor(slot / 3) * 0.3] as [number, number, number]
  }), [])
  return <RepeatedBoxes name="WORKSHOP-01-PARTS-BOXES" positions={positions} size={[0.62, 0.36, 0.24]} material={materials.parts} />
}

function MechanicalMachine({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="WORKSHOP-01-MECHANICAL-DRILL">
      <Box name="WORKSHOP-01-DRILL-BASE" position={[6.1, 0.14, -3.2]} size={[0.9, 0.28, 0.9]} material={materials.darkMetal} />
      <Box position={[6.1, 1.05, -3.2]} size={[0.16, 1.7, 0.16]} material={materials.metal} />
      <Box position={[6.1, 1.78, -3.2]} size={[0.68, 0.36, 0.48]} material={materials.metal} />
      <Box position={[6.1, 0.88, -3.2]} size={[0.82, 0.12, 0.66]} material={materials.darkMetal} />
      <Box position={[6.1, 2.05, -3.2]} size={[0.12, 0.48, 0.12]} material={materials.darkMetal} />
    </group>
  )
}

function UtilityLight({ position, materials }: {
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  return (
    <group position={position}>
      <Box position={[0, 0.08, 0]} size={[0.48, 0.08, 0.18]} material={materials.darkMetal} />
      <mesh position={[0, 0, 0]} material={materials.lamp}>
        <boxGeometry args={[0.38, 0.045, 0.13]} />
      </mesh>
      <pointLight color="#f0d7a4" intensity={2.2} distance={7} decay={2} />
    </group>
  )
}

export function FayidWorkshopInterior({ visible }: { visible: boolean }) {
  const materials = useMemo(() => createInteriorMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  const { floor, partition } = FAYID_WORKSHOP_INTERIOR_LAYOUT

  return (
    <group name="WORKSHOP-01-INTERIOR" visible={visible}>
      <Box
        name="WORKSHOP-01-INTERIOR-FLOOR"
        position={[0, floor.topY - 0.02, 0]}
        size={[floor.maxX - floor.minX, 0.04, floor.maxZ - floor.minZ]}
        material={materials.floor}
      />
      <group name="WORKSHOP-01-INTERIOR-PARTITION">
        {partition.segments.map((segment) => (
          <Box
            key={segment.centerZ}
            name={`WORKSHOP-01-PARTITION-${segment.centerZ < 0 ? 'NORTH' : 'SOUTH'}`}
            position={[partition.centerX, 1.7, segment.centerZ]}
            size={[partition.thickness, 2.9, segment.length]}
            material={materials.wall}
          />
        ))}
        {[-1, 1].map((side) => (
          <Box
            key={side}
            position={[partition.centerX, 1.29, side * partition.openingWidth / 2]}
            size={[partition.thickness + 0.02, 2.18, 0.08]}
            material={materials.trim}
          />
        ))}
        <Box position={[partition.centerX, 2.32, 0]} size={[partition.thickness, 0.12, partition.openingWidth]} material={materials.trim} />
      </group>
      <group name="WORKSHOP-01-MAINTENANCE-BAY">
        <Workbench name="WORKSHOP-01-NORTH-WORKBENCH" position={[1.4, 0, -4.85]} materials={materials} />
        <Workbench name="WORKSHOP-01-EAST-WORKBENCH" position={[8.9, 0, 2.8]} rotation={Math.PI / 2} materials={materials} />
        <ToolCabinet name="WORKSHOP-01-BAY-TOOL-CABINET" position={[-4.25, 0, 4.55]} materials={materials} />
        <MechanicalMachine materials={materials} />
        <Box name="WORKSHOP-01-SERVICE-TROLLEY-BASE" position={[3.5, 0.48, 2.4]} size={[0.94, 0.12, 0.58]} material={materials.metal} />
        <Box name="WORKSHOP-01-SERVICE-TROLLEY-HANDLE" position={[3.5, 0.83, 2.72]} size={[0.68, 0.52, 0.06]} material={materials.darkMetal} />
        {[[-0.32, -0.28], [0.32, -0.28], [-0.32, 0.28], [0.32, 0.28]].map(([x, z]) => (
          <mesh key={`${x}-${z}`} position={[3.5 + x, 0.22, 2.4 + z]} material={materials.darkMetal}>
            <cylinderGeometry args={[0.09, 0.09, 0.08, 8]} />
          </mesh>
        ))}
        <UtilityLight position={[2.8, 2.82, -0.4]} materials={materials} />
        <UtilityLight position={[8, 2.82, -1.4]} materials={materials} />
      </group>
      <group name="WORKSHOP-01-TOOL-PARTS-STORE">
        <Shelving name="WORKSHOP-01-PARTS-SHELVING" position={[-8.05, 0, -4.85]} width={3.7} depth={0.48} materials={materials} />
        <Shelving name="WORKSHOP-01-TOOL-SHELVING" position={[-10.2, 0, -1.35]} width={3.1} depth={0.48} rotation={Math.PI / 2} materials={materials} />
        <PartsBoxes materials={materials} />
        <ToolCabinet name="WORKSHOP-01-STORE-TOOL-CABINET" position={[-6.2, 0, 3.75]} materials={materials} />
        <UtilityLight position={[-8.05, 2.82, 1.2]} materials={materials} />
      </group>
    </group>
  )
}
