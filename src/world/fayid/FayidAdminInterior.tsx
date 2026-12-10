import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'
import {
  FAYID_ADMIN_INTERIOR_LAYOUT,
  getFayidAdminWallSegments,
} from './FayidAdminInteriorLayout'

type InteriorMaterials = {
  floor: MeshStandardMaterial
  wall: MeshStandardMaterial
  trim: MeshStandardMaterial
  wood: MeshStandardMaterial
  darkWood: MeshStandardMaterial
  metal: MeshStandardMaterial
  darkMetal: MeshStandardMaterial
  paper: MeshStandardMaterial
  map: MeshStandardMaterial
  folder: MeshStandardMaterial
  lamp: MeshStandardMaterial
  frame: MeshStandardMaterial
}

function createInteriorMaterials(): InteriorMaterials {
  return {
    floor: new MeshStandardMaterial({ color: '#777367', roughness: 0.97 }),
    wall: new MeshStandardMaterial({ color: '#c4b9a2', roughness: 0.98 }),
    trim: new MeshStandardMaterial({ color: '#857c69', roughness: 0.96 }),
    wood: new MeshStandardMaterial({ color: '#73654f', roughness: 0.94 }),
    darkWood: new MeshStandardMaterial({ color: '#554b3c', roughness: 0.94 }),
    metal: new MeshStandardMaterial({ color: '#555850', roughness: 0.9, metalness: 0.12 }),
    darkMetal: new MeshStandardMaterial({ color: '#353a36', roughness: 0.88, metalness: 0.12 }),
    paper: new MeshStandardMaterial({ color: '#d8cfb4', roughness: 1 }),
    map: new MeshStandardMaterial({ color: '#b7ae91', roughness: 1 }),
    folder: new MeshStandardMaterial({ color: '#999078', roughness: 1 }),
    lamp: new MeshStandardMaterial({
      color: '#f0d7a4',
      emissive: '#ddb568',
      emissiveIntensity: 0.6,
      roughness: 0.5,
    }),
    frame: new MeshStandardMaterial({ color: '#807663', roughness: 0.95 }),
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

  useLayoutEffect(() => {
    if (!mesh.current) return
    positions.forEach((position, index) => {
      transform.position.set(position[0], position[1], position[2])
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

function DoorFrame({ wall, opening, materials }: {
  wall: (typeof FAYID_ADMIN_INTERIOR_LAYOUT.walls)[number]
  opening: (typeof FAYID_ADMIN_INTERIOR_LAYOUT.walls)[number]['openings'][number]
  materials: InteriorMaterials
}) {
  const jambOffset = opening.width / 2 - 0.055
  const jambs = [-1, 1].map((side) => {
    const along = opening.center + side * jambOffset
    return wall.axis === 'z'
      ? [wall.center[0], 1.28, wall.center[1] + along] as [number, number, number]
      : [wall.center[0] + along, 1.28, wall.center[1]] as [number, number, number]
  })
  const lintelPosition: [number, number, number] = [
    wall.center[0],
    2.32,
    wall.center[1] + (wall.axis === 'z' ? opening.center : 0),
  ]
  if (wall.axis === 'x') lintelPosition[0] += opening.center

  return (
    <group name={`ADMIN-01-DOOR-FRAME-${wall.id}-${opening.center}`}>
      {jambs.map((position, index) => (
        <Box
          key={index}
          position={position}
          size={[wall.axis === 'z' ? wall.thickness + 0.02 : 0.09, 2.12, wall.axis === 'z' ? 0.09 : wall.thickness + 0.02]}
          material={materials.frame}
        />
      ))}
      <Box
        position={lintelPosition}
        size={[wall.axis === 'z' ? wall.thickness + 0.02 : opening.width, 0.12, wall.axis === 'z' ? opening.width : wall.thickness + 0.02]}
        material={materials.frame}
      />
    </group>
  )
}

function InteriorWalls({ materials }: { materials: InteriorMaterials }) {
  const walls = FAYID_ADMIN_INTERIOR_LAYOUT.walls
  return (
    <group name="ADMIN-01-INTERIOR-PARTITIONS">
      {walls.map((wall) => (
        <group key={wall.id} name={`ADMIN-01-WALL-${wall.id}`}>
          {getFayidAdminWallSegments(wall).map((segment, index) => {
            const along = segment.center
            const position: [number, number, number] = wall.axis === 'z'
              ? [wall.center[0], 1.79, wall.center[1] + along]
              : [wall.center[0] + along, 1.79, wall.center[1]]
            const size: [number, number, number] = wall.axis === 'z'
              ? [wall.thickness, 3.02, segment.length]
              : [segment.length, 3.02, wall.thickness]
            return (
              <Box
                key={`${wall.id}-${index}`}
                name={`ADMIN-01-WALL-SEGMENT-${wall.id}-${index}`}
                position={position}
                size={size}
                material={materials.wall}
              />
            )
          })}
          {wall.openings.map((opening) => (
            <DoorFrame key={`${wall.id}-${opening.center}`} wall={wall} opening={opening} materials={materials} />
          ))}
        </group>
      ))}
    </group>
  )
}

function Desk({ name, position, size, materials }: {
  name: string
  position: [number, number, number]
  size: [number, number, number]
  materials: InteriorMaterials
}) {
  const [width, depth] = size
  return (
    <group name={name} position={position}>
      <Box position={[0, 0.78, 0]} size={[width, 0.12, depth]} material={materials.wood} />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <Box
          key={`${xSide}-${zSide}`}
          position={[xSide * (width / 2 - 0.08), 0.38, zSide * (depth / 2 - 0.08)]}
          size={[0.08, 0.76, 0.08]}
          material={materials.darkWood}
        />
      )))}
    </group>
  )
}

function Chair({ name, position, materials, rotationY = 0 }: {
  name: string
  position: [number, number, number]
  materials: InteriorMaterials
  rotationY?: number
}) {
  return (
    <group name={name} position={position} rotation={[0, rotationY, 0]}>
      <Box position={[0, 0.48, 0]} size={[0.52, 0.12, 0.5]} material={materials.wood} />
      <Box position={[0, 0.82, -0.2]} size={[0.5, 0.58, 0.1]} material={materials.wood} />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <Box
          key={`${xSide}-${zSide}`}
          position={[xSide * 0.19, 0.24, zSide * 0.17]}
          size={[0.055, 0.48, 0.055]}
          material={materials.darkWood}
        />
      )))}
    </group>
  )
}

function FilingCabinet({ name, position, materials }: {
  name: string
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  const pullPositions: [number, number, number][] = [0.35, 0.68, 1.01].map((y) => [0, y, -0.32])
  return (
    <group name={name} position={position}>
      <Box name={`${name}-BODY`} position={[0, 0.7, 0]} size={[0.58, 1.4, 0.68]} material={materials.metal} />
      {[0.35, 0.68, 1.01].map((y) => (
        <Box
          key={y}
          position={[0, y, -0.35]}
          size={[0.52, 0.025, 0.025]}
          material={materials.darkMetal}
        />
      ))}
      <RepeatedBoxes
        name={`${name}-DRAWER-HANDLES`}
        positions={pullPositions}
        size={[0.1, 0.035, 0.03]}
        material={materials.darkMetal}
      />
    </group>
  )
}

function Typewriter({ position, materials }: {
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  const keys = useMemo(() => Array.from({ length: 10 }, (_, index) => {
    const row = Math.floor(index / 5)
    const column = index % 5
    return [position[0] - 0.2 + column * 0.1, position[1] + 0.09, position[2] + 0.03 + row * 0.1] as [number, number, number]
  }), [position])
  return (
    <group name="ADMIN-01-MECHANICAL-TYPEWRITER">
      <Box position={position} size={[0.62, 0.16, 0.42]} material={materials.metal} />
      <Box
        position={[position[0], position[1] + 0.09, position[2] - 0.17]}
        size={[0.52, 0.035, 0.04]}
        material={materials.darkMetal}
      />
      <RepeatedBoxes name="ADMIN-01-TYPEWRITER-KEYS" positions={keys} size={[0.055, 0.025, 0.045]} material={materials.paper} />
      <Box
        position={[position[0], position[1] + 0.28, position[2] - 0.17]}
        size={[0.46, 0.18, 0.025]}
        material={materials.paper}
      />
    </group>
  )
}

function WallMap({ name, position, horizontal, materials, face = horizontal ? 1 : -1 }: {
  name: string
  position: [number, number, number]
  horizontal: boolean
  materials: InteriorMaterials
  face?: 1 | -1
}) {
  const boardSize: [number, number, number] = horizontal ? [1.8, 1.05, 0.09] : [0.09, 1.05, 1.8]
  const normal = face
  return (
    <group name={name} position={position}>
      <Box name={`${name}-FRAME`} position={[0, 0, 0]} size={boardSize} material={materials.darkWood} />
      <Box
        name={`${name}-MAP`}
        position={horizontal ? [0, 0, normal * 0.055] : [normal * 0.055, 0, 0]}
        size={horizontal ? [1.64, 0.89, 0.025] : [0.025, 0.89, 1.64]}
        material={materials.map}
      />
      {[ -0.36, 0, 0.36 ].map((offset) => (
        <Box
          key={offset}
          position={horizontal ? [offset, 0, normal * 0.072] : [normal * 0.072, 0, offset]}
          size={horizontal ? [0.045, 0.62, 0.018] : [0.018, 0.62, 0.045]}
          material={materials.trim}
        />
      ))}
    </group>
  )
}

function CeilingLamp({ position, materials }: {
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  return (
    <group position={position}>
      <Box position={[0, 0.12, 0]} size={[0.18, 0.24, 0.18]} material={materials.darkMetal} />
      <mesh position={[0, -0.06, 0]} material={materials.lamp}>
        <sphereGeometry args={[0.11, 8, 6]} />
      </mesh>
      <pointLight color="#f0d8a6" intensity={3.2} distance={7} decay={2} />
    </group>
  )
}

function ReceptionRoom({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="ADMIN-01-ENTRANCE-RECEPTION">
      <Box name="ADMIN-01-RECEPTION-COUNTER" position={[3.8, 0.56, 5.3]} size={[1.7, 0.84, 0.7]} material={materials.wood} />
      <Box name="ADMIN-01-RECEPTION-COUNTER-TOP" position={[3.8, 1.02, 5.3]} size={[1.82, 0.08, 0.78]} material={materials.darkWood} />
      <Box name="ADMIN-01-MANUAL-REGISTER" position={[3.35, 1.09, 5.28]} size={[0.32, 0.04, 0.42]} material={materials.paper} rotation={[0, 0.05, -0.02]} />
      <Box name="ADMIN-01-LANDLINE-TELEPHONE" position={[4.2, 1.11, 5.28]} size={[0.28, 0.09, 0.2]} material={materials.darkMetal} />
      <Chair name="ADMIN-01-RECEPTION-CHAIR" position={[2.1, 0, 5.3]} materials={materials} />
      <Box name="ADMIN-01-RECEPTION-NOTICE-BOARD" position={[3.2, 1.95, 6.62]} size={[1.55, 0.92, 0.06]} material={materials.darkWood} />
      <Box name="ADMIN-01-RECEPTION-NOTICES" position={[3.2, 1.95, 6.57]} size={[1.35, 0.72, 0.025]} material={materials.paper} />
    </group>
  )
}

function AdministrativeOffice({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="ADMIN-01-ADMINISTRATIVE-OFFICE">
      <Desk name="ADMIN-01-ADMIN-DESK" position={[3.9, 0, 0.65]} size={[1.8, 0.85, 0.85]} materials={materials} />
      <Chair name="ADMIN-01-ADMIN-CHAIR" position={[3.9, 0, 1.7]} materials={materials} />
      <Typewriter position={[3.9, 0.88, 0.65]} materials={materials} />
      <Box name="ADMIN-01-ADMIN-LEDGER" position={[4.45, 0.89, 0.65]} size={[0.28, 0.035, 0.34]} material={materials.paper} />
      <Box name="ADMIN-01-ADMIN-DESK-LAMP-BASE" position={[3.35, 0.89, 0.4]} size={[0.2, 0.06, 0.2]} material={materials.darkMetal} />
      <FilingCabinet name="ADMIN-01-ADMIN-FILING-CABINET" position={[4.85, 0, -0.85]} materials={materials} />
      <WallMap name="ADMIN-01-ADMIN-WALL-MAP" position={[3.2, 2.25, -2.11]} horizontal materials={materials} />
    </group>
  )
}

function OfficersOffice({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="ADMIN-01-OFFICERS-OFFICE">
      <Desk name="ADMIN-01-OFFICER-DESK" position={[4.1, 0, -5.55]} size={[1.6, 0.8, 0.8]} materials={materials} />
      <Chair name="ADMIN-01-OFFICER-CHAIR" position={[2.9, 0, -5.55]} materials={materials} />
      <Box name="ADMIN-01-OFFICER-DESK-TELEPHONE" position={[4.45, 0.89, -5.55]} size={[0.28, 0.09, 0.2]} material={materials.darkMetal} />
      <Box name="ADMIN-01-OFFICER-MANUAL-REGISTER" position={[3.7, 0.89, -5.55]} size={[0.32, 0.035, 0.4]} material={materials.paper} />
      <FilingCabinet name="ADMIN-01-OFFICER-FILING-CABINET" position={[4.75, 0, -3.05]} materials={materials} />
      <WallMap name="ADMIN-01-OFFICER-WALL-MAP" position={[3.2, 2.25, -2.28]} horizontal face={-1} materials={materials} />
    </group>
  )
}

function MeetingRoom({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="ADMIN-01-MEETING-ROOM">
      <Desk name="ADMIN-01-MEETING-TABLE" position={[-7.3, 0, -2.7]} size={[3.8, 1.3, 1.3]} materials={materials} />
      {[
        { name: 'NORTH', position: [-7.3, 0, -1.55] as [number, number, number], rotationY: Math.PI },
        { name: 'SOUTH', position: [-7.3, 0, -3.85] as [number, number, number], rotationY: 0 },
        { name: 'WEST', position: [-9.55, 0, -2.7] as [number, number, number], rotationY: -Math.PI / 2 },
        { name: 'EAST', position: [-5.05, 0, -2.7] as [number, number, number], rotationY: Math.PI / 2 },
      ].map(({ name, position, rotationY }) => (
        <Chair key={name} name={`ADMIN-01-MEETING-CHAIR-${name}`} position={position} materials={materials} rotationY={rotationY} />
      ))}
      <Box name="ADMIN-01-MEETING-MINUTES" position={[-7.3, 0.89, -2.7]} size={[0.35, 0.035, 0.44]} material={materials.paper} />
      <WallMap name="ADMIN-01-MEETING-WALL-MAP" position={[-3.4, 2.25, -2.7]} horizontal={false} materials={materials} />
      <Box name="ADMIN-01-MEETING-ANALOG-CLOCK" position={[-3.2, 2.55, -4.8]} size={[0.08, 0.35, 0.35]} material={materials.trim} />
    </group>
  )
}

function RecordsRoom({ materials }: { materials: InteriorMaterials }) {
  const folderPositions = useMemo(() => Array.from({ length: 10 }, (_, index) => [
    9.05 + (index % 5) * 0.3,
    index < 5 ? 1.2 : 1.8,
    -3.2,
  ] as [number, number, number]), [])
  return (
    <group name="ADMIN-01-RECORDS-STORAGE">
      <Box name="ADMIN-01-RECORDS-SHELF" position={[11.05, 1.1, -4.3]} size={[0.48, 2.2, 1.7]} material={materials.wood} />
      <Box name="ADMIN-01-RECORDS-SHELF-LOWER" position={[10.8, 0.82, -5.05]} size={[0.8, 0.1, 0.5]} material={materials.darkWood} />
      <RepeatedBoxes
        name="ADMIN-01-RECORD-FOLDERS"
        positions={folderPositions}
        size={[0.2, 0.38, 0.26]}
        material={materials.folder}
      />
      <Box name="ADMIN-01-RECORDS-INDEX-BOOK" position={[9.45, 0.88, -3.45]} size={[0.3, 0.05, 0.38]} material={materials.paper} />
    </group>
  )
}

export function FayidAdminInterior({ visible }: { visible: boolean }) {
  const materials = useMemo(() => createInteriorMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  const { floor } = FAYID_ADMIN_INTERIOR_LAYOUT

  return (
    <group name="ADMIN-01-INTERIOR" visible={visible}>
      <Box
        name="ADMIN-01-INTERIOR-FLOOR"
        position={[0, floor.topY - 0.015, 0]}
        size={[floor.maxX - floor.minX, 0.03, floor.maxZ - floor.minZ]}
        material={materials.floor}
      />
      <InteriorWalls materials={materials} />
      <ReceptionRoom materials={materials} />
      <AdministrativeOffice materials={materials} />
      <OfficersOffice materials={materials} />
      <MeetingRoom materials={materials} />
      <RecordsRoom materials={materials} />
      {[
        [0, 2.9, 0],
        [3.2, 2.9, 4.3],
        [3.2, 2.9, 0],
        [3.2, 2.9, -4.3],
        [-7.3, 2.9, -2.7],
        [10.1, 2.9, -4.3],
      ].map((position, index) => (
        <CeilingLamp key={index} position={position as [number, number, number]} materials={materials} />
      ))}
    </group>
  )
}
