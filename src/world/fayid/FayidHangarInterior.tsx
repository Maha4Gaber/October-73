import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'
import {
  FAYID_HANGAR_INTERIOR_LAYOUT,
  getFayidHangarWallSegments,
} from './FayidHangarInteriorLayout'

type InteriorMaterials = {
  floor: MeshStandardMaterial
  wall: MeshStandardMaterial
  trim: MeshStandardMaterial
  wood: MeshStandardMaterial
  metal: MeshStandardMaterial
  darkMetal: MeshStandardMaterial
  parts: MeshStandardMaterial
  lamp: MeshStandardMaterial
}

type BeamTransform = {
  position: readonly [x: number, y: number, z: number]
  rotation?: readonly [x: number, y: number, z: number]
}

const HANGAR_FRAME_STATIONS = [-22, -11, 0, 11, 22] as const
const HANGAR_POST_STATIONS = [-22, -11, -2, 2, 11, 22] as const
const HANGAR_FLOOR_TOP_Y = 0.44

function createInteriorMaterials(): InteriorMaterials {
  return {
    floor: new MeshStandardMaterial({ color: '#77766f', roughness: 0.98 }),
    wall: new MeshStandardMaterial({ color: '#aaa596', roughness: 0.98 }),
    trim: new MeshStandardMaterial({ color: '#555b55', roughness: 0.92, metalness: 0.1 }),
    wood: new MeshStandardMaterial({ color: '#6f614b', roughness: 0.96 }),
    metal: new MeshStandardMaterial({ color: '#5d625c', roughness: 0.91, metalness: 0.16 }),
    darkMetal: new MeshStandardMaterial({ color: '#383e3a', roughness: 0.89, metalness: 0.16 }),
    parts: new MeshStandardMaterial({ color: '#958b75', roughness: 0.96 }),
    lamp: new MeshStandardMaterial({
      color: '#f0d9a8',
      emissive: '#d9af66',
      emissiveIntensity: 0.45,
      roughness: 0.56,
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
  positions: readonly BeamTransform[]
  size: [number, number, number]
  material: MeshStandardMaterial
}) {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => new BoxGeometry(...size), [size])
  const transform = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    if (!mesh.current) return
    positions.forEach(({ position, rotation = [0, 0, 0] }, index) => {
      transform.position.set(...position)
      transform.rotation.set(...rotation)
      transform.updateMatrix()
      mesh.current?.setMatrixAt(index, transform.matrix)
    })
    mesh.current.computeBoundingSphere()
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

function InteriorWalls({ materials }: { materials: InteriorMaterials }) {
  const walls = FAYID_HANGAR_INTERIOR_LAYOUT.walls
  return (
    <group name="HANGAR-01-INTERIOR-PARTITIONS">
      {walls.map((wall) => (
        <group key={wall.id} name={`HANGAR-01-PARTITION-${wall.id}`}>
          {getFayidHangarWallSegments(wall).map((segment, index) => {
            const position: [number, number, number] = wall.axis === 'z'
              ? [wall.center[0], 2.12, wall.center[1] + segment.center]
              : [wall.center[0] + segment.center, 2.12, wall.center[1]]
            const size: [number, number, number] = wall.axis === 'z'
              ? [wall.thickness, 4.24, segment.length]
              : [segment.length, 4.24, wall.thickness]
            return (
              <Box
                key={`${wall.id}-${index}`}
                name={`HANGAR-01-PARTITION-SEGMENT-${wall.id}-${index}`}
                position={position}
                size={size}
                material={materials.wall}
              />
            )
          })}
          {wall.openings.map((opening) => {
            const jambs = [-1, 1].map((side) => wall.axis === 'z'
              ? [
                wall.center[0],
                1.34,
                wall.center[1] + opening.center + side * (opening.width / 2 - 0.04),
              ] as [number, number, number]
              : [
                wall.center[0] + opening.center + side * (opening.width / 2 - 0.04),
                1.34,
                wall.center[1],
              ] as [number, number, number])
            const frameSize: [number, number, number] = wall.axis === 'z'
              ? [wall.thickness + 0.04, 2.48, 0.08]
              : [0.08, 2.48, wall.thickness + 0.04]
            const lintelPosition: [number, number, number] = wall.axis === 'z'
              ? [wall.center[0], 2.64, wall.center[1] + opening.center]
              : [wall.center[0] + opening.center, 2.64, wall.center[1]]
            const lintelSize: [number, number, number] = wall.axis === 'z'
              ? [wall.thickness + 0.04, 0.12, opening.width]
              : [opening.width, 0.12, wall.thickness + 0.04]
            return (
              <group key={`${wall.id}-${opening.center}`} name={`HANGAR-01-INTERIOR-DOOR-${wall.id}-${opening.center}`}>
                {jambs.map((position, index) => (
                  <Box key={index} position={position} size={frameSize} material={materials.trim} />
                ))}
                <Box position={lintelPosition} size={lintelSize} material={materials.trim} />
              </group>
            )
          })}
        </group>
      ))}
    </group>
  )
}

function RoofStructure({ materials }: { materials: InteriorMaterials }) {
  const slopeLength = Math.hypot(14, 1.62)
  const pitch = Math.atan2(1.62, 14)
  const rafters = useMemo(() => HANGAR_FRAME_STATIONS.flatMap((x) => [-1, 1].map((side) => ({
    position: [x, 10.01, side * 6.94] as const,
    rotation: [side * pitch, 0, 0] as const,
  }))), [pitch])
  const ties = useMemo(() => HANGAR_FRAME_STATIONS.map((x) => ({
    position: [x, 8.86, 0] as const,
  })), [])
  const posts = useMemo(() => HANGAR_POST_STATIONS.flatMap((x) => [-1, 1].map((side) => ({
    position: [x, 4.48, side * 13.18] as const,
  }))), [])

  return (
    <group name="HANGAR-01-INTERIOR-STRUCTURAL-FRAMES">
      <RepeatedBoxes
        name="HANGAR-01-INTERIOR-RAFTERS"
        positions={rafters}
        size={[0.22, 0.22, slopeLength]}
        material={materials.trim}
      />
      <RepeatedBoxes
        name="HANGAR-01-INTERIOR-TIE-BEAMS"
        positions={ties}
        size={[0.18, 0.18, 26.4]}
        material={materials.trim}
      />
      <RepeatedBoxes
        name="HANGAR-01-INTERIOR-SIDE-POSTS"
        positions={posts}
        size={[0.2, 8.16, 0.2]}
        material={materials.trim}
      />
    </group>
  )
}

function Workbench({ name, position, materials }: {
  name: string
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  return (
    <group name={name} position={position}>
      <Box position={[0, 0.86, 0]} size={[4.8, 0.16, 0.8]} material={materials.wood} />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <Box
          key={`${xSide}-${zSide}`}
          position={[xSide * 2.23, 0.42, zSide * 0.31]}
          size={[0.12, 0.84, 0.12]}
          material={materials.darkMetal}
        />
      )))}
      <Box position={[1.45, 1.01, 0.02]} size={[0.42, 0.14, 0.24]} material={materials.metal} />
      <Box position={[1.59, 1.18, 0.02]} size={[0.08, 0.26, 0.08]} material={materials.darkMetal} />
      <Box position={[-0.74, 0.98, -0.08]} size={[0.74, 0.055, 0.07]} material={materials.darkMetal} rotation={[0, 0, 0.16]} />
      <Box position={[-0.65, 0.98, 0.08]} size={[0.62, 0.055, 0.07]} material={materials.darkMetal} rotation={[0, 0, -0.12]} />
    </group>
  )
}

function Shelving({ name, position, width, depth, rotation = 0, materials }: {
  name: string
  position: [number, number, number]
  width: number
  depth: number
  rotation?: number
  materials: InteriorMaterials
}) {
  return (
    <group name={name} position={position} rotation={[0, rotation, 0]}>
      <Box position={[0, 1.2, 0]} size={[width, 2.4, 0.08]} material={materials.metal} />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          position={[side * (width / 2 - 0.06), 1.2, 0]}
          size={[0.08, 2.4, depth]}
          material={materials.darkMetal}
        />
      ))}
      {[0.16, 0.88, 1.6, 2.32].map((y) => (
        <Box key={y} position={[0, y, 0]} size={[width, 0.08, depth]} material={materials.metal} />
      ))}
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
      <Box position={[0, 1.02, 0]} size={[0.72, 2.04, 1.3]} material={materials.metal} />
      {[0.46, 0.96, 1.46].map((y) => (
        <Box key={y} position={[0, y, 0.665]} size={[0.56, 0.03, 0.03]} material={materials.darkMetal} />
      ))}
    </group>
  )
}

function PartsBoxes({ materials }: { materials: InteriorMaterials }) {
  const positions = useMemo(() => Array.from({ length: 24 }, (_, index) => {
    const level = Math.floor(index / 8)
    const slot = index % 8
    return {
      position: [
        19.35 + (slot % 4) * 1.25,
        HANGAR_FLOOR_TOP_Y + 0.38 + level * 0.72,
        -11.35 + Math.floor(slot / 4) * 0.56,
      ] as const,
    }
  }), [])
  const geometry = useMemo(() => new BoxGeometry(0.78, 0.42, 0.38), [])
  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <group name="HANGAR-01-PARTS-CRATES">
      {positions.map(({ position }, index) => (
        <mesh
          key={index}
          name={`HANGAR-01-PARTS-CRATE-${index + 1}`}
          position={position}
          geometry={geometry}
          material={materials.parts}
          castShadow={false}
          receiveShadow={false}
        />
      ))}
    </group>
  )
}

function ServiceCart({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="HANGAR-01-MAINTENANCE-SERVICE-CART" position={[21.1, HANGAR_FLOOR_TOP_Y, 3.7]}>
      <Box position={[0, 0.58, 0]} size={[1.05, 0.12, 0.66]} material={materials.metal} />
      <Box position={[0, 0.92, 0.3]} size={[0.72, 0.58, 0.06]} material={materials.darkMetal} />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <mesh key={`${xSide}-${zSide}`} position={[xSide * 0.4, 0.2, zSide * 0.25]} material={materials.darkMetal}>
          <cylinderGeometry args={[0.1, 0.1, 0.08, 8]} />
        </mesh>
      )))}
    </group>
  )
}

function WorkLight({ position, materials, intensity, distance }: {
  position: [number, number, number]
  materials: InteriorMaterials
  intensity: number
  distance: number
}) {
  return (
    <group position={position}>
      <Box position={[0, 0.1, 0]} size={[0.5, 0.12, 0.22]} material={materials.darkMetal} />
      <mesh position={[0, 0, 0]} material={materials.lamp}>
        <boxGeometry args={[0.38, 0.05, 0.16]} />
      </mesh>
      <pointLight color="#f0d8a7" intensity={intensity} distance={distance} decay={2} />
    </group>
  )
}

export function FayidHangarInterior({ visible }: { visible: boolean }) {
  const materials = useMemo(() => createInteriorMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  const { floor } = FAYID_HANGAR_INTERIOR_LAYOUT

  return (
    <group name="HANGAR-01-INTERIOR" visible={visible}>
      <Box
        name="HANGAR-01-INTERIOR-CONCRETE-FLOOR"
        position={[0, HANGAR_FLOOR_TOP_Y - 0.02, 0]}
        size={[floor.maxX - floor.minX, 0.04, floor.maxZ - floor.minZ]}
        material={materials.floor}
      />
      <InteriorWalls materials={materials} />
      <RoofStructure materials={materials} />
      <group name="HANGAR-01-MAIN-FLOOR-AREA">
        {[-18, -2, 12].flatMap((x) => [-7, 7].map((z) => (
          <WorkLight
            key={`${x}-${z}`}
            position={[x, 8.45, z]}
            materials={materials}
            intensity={12}
            distance={24}
          />
        )))}
      </group>
      <group name="HANGAR-01-MAINTENANCE-BAY">
        <Workbench name="HANGAR-01-MAINTENANCE-WORKBENCH" position={[20.1, HANGAR_FLOOR_TOP_Y, 11.6]} materials={materials} />
        <ToolCabinet name="HANGAR-01-MAINTENANCE-TOOL-CABINET" position={[26.2, HANGAR_FLOOR_TOP_Y, 4.7]} materials={materials} />
        <group position={[0, HANGAR_FLOOR_TOP_Y, 0]}>
          <Box name="HANGAR-01-MECHANICAL-STAND-BASE" position={[25.25, 0.18, 10.4]} size={[1.1, 0.36, 1.1]} material={materials.darkMetal} />
          <Box name="HANGAR-01-MECHANICAL-STAND-POST" position={[25.25, 1.3, 10.4]} size={[0.16, 2, 0.16]} material={materials.metal} />
          <Box name="HANGAR-01-MECHANICAL-STAND-ARM" position={[25.25, 2.28, 10.4]} size={[0.9, 0.16, 0.16]} material={materials.metal} />
        </group>
        <ServiceCart materials={materials} />
        <WorkLight position={[20.5, 3.8, 6]} materials={materials} intensity={4.5} distance={10} />
      </group>
      <group name="HANGAR-01-TOOL-PARTS-STORE">
        <Shelving name="HANGAR-01-PARTS-SHELVING" position={[22.2, HANGAR_FLOOR_TOP_Y, -11.75]} width={6} depth={0.7} materials={materials} />
        <Shelving name="HANGAR-01-TOOLS-SHELVING" position={[26.35, HANGAR_FLOOR_TOP_Y, -6.2]} width={5.2} depth={0.65} rotation={Math.PI / 2} materials={materials} />
        <PartsBoxes materials={materials} />
        <ToolCabinet name="HANGAR-01-STORE-TOOL-CABINET" position={[18.55, HANGAR_FLOOR_TOP_Y, -3.4]} materials={materials} />
        <WorkLight position={[22.2, 3.8, -6.4]} materials={materials} intensity={4.5} distance={10} />
      </group>
    </group>
  )
}
