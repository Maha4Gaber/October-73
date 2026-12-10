import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import {
  CylinderGeometry,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
} from 'three'
import { FAYID_COMMS_INTERIOR_LAYOUT } from './FayidCommsInteriorLayout'

type InteriorMaterials = {
  floor: MeshStandardMaterial
  wall: MeshStandardMaterial
  trim: MeshStandardMaterial
  wood: MeshStandardMaterial
  metal: MeshStandardMaterial
  darkMetal: MeshStandardMaterial
  paper: MeshStandardMaterial
  radio: MeshStandardMaterial
  battery: MeshStandardMaterial
  bulb: MeshStandardMaterial
  cable: MeshStandardMaterial
}

function createInteriorMaterials(): InteriorMaterials {
  return {
    floor: new MeshStandardMaterial({ color: '#726e62', roughness: 0.96 }),
    wall: new MeshStandardMaterial({ color: '#b8ad96', roughness: 0.98 }),
    trim: new MeshStandardMaterial({ color: '#887f6e', roughness: 0.97 }),
    wood: new MeshStandardMaterial({ color: '#685d4b', roughness: 0.92 }),
    metal: new MeshStandardMaterial({ color: '#535750', roughness: 0.88, metalness: 0.14 }),
    darkMetal: new MeshStandardMaterial({ color: '#303630', roughness: 0.86, metalness: 0.12 }),
    paper: new MeshStandardMaterial({ color: '#d2c8a9', roughness: 1 }),
    radio: new MeshStandardMaterial({ color: '#4e554f', roughness: 0.9, metalness: 0.12 }),
    battery: new MeshStandardMaterial({ color: '#494d48', roughness: 0.94 }),
    bulb: new MeshStandardMaterial({
      color: '#f4d59a',
      emissive: '#e5b967',
      emissiveIntensity: 0.7,
      roughness: 0.42,
    }),
    cable: new MeshStandardMaterial({ color: '#56564d', roughness: 0.91 }),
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

const RADIO_DIAL_POSITIONS: readonly [number, number, number][] = [
  [-2.8, 1.34, -2.48],
  [-2.48, 1.34, -2.48],
  [-2.16, 1.34, -2.48],
  [-1.84, 1.34, -2.48],
  [-1.52, 1.34, -2.48],
  [-2.8, 1.34, -2.23],
  [-2.48, 1.34, -2.23],
  [-2.16, 1.34, -2.23],
  [-1.84, 1.34, -2.23],
  [-1.52, 1.34, -2.23],
]

function RepeatedRadioDials({ material }: { material: MeshStandardMaterial }) {
  const mesh = useRef<InstancedMesh>(null)
  const geometry = useMemo(() => new CylinderGeometry(0.055, 0.055, 0.035, 8), [])
  const transform = useMemo(() => new Object3D(), [])

  useLayoutEffect(() => {
    if (!mesh.current) return
    RADIO_DIAL_POSITIONS.forEach((position, index) => {
      transform.position.set(position[0], position[1], position[2])
      transform.updateMatrix()
      mesh.current?.setMatrixAt(index, transform.matrix)
    })
    mesh.current.instanceMatrix.needsUpdate = true
  }, [transform])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <instancedMesh
      ref={mesh}
      name="COMMS-01-RADIO-DIALS"
      args={[geometry, material, RADIO_DIAL_POSITIONS.length]}
      castShadow={false}
      receiveShadow={false}
    />
  )
}

function RadioOperationsRoom({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="COMMS-01-RADIO-OPERATIONS-ROOM">
      <Box
        name="COMMS-01-RADIO-DESK-TOP"
        position={[-2.15, 0.88, -2.35]}
        size={[2.4, 0.12, 0.72]}
        material={materials.wood}
      />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <Box
          key={`${xSide}-${zSide}`}
          position={[-2.15 + xSide * 1.02, 0.52, -2.35 + zSide * 0.25]}
          size={[0.08, 0.72, 0.08]}
          material={materials.wood}
        />
      )))}
      <Box
        name="COMMS-01-ANALOG-RADIO-CONSOLE"
        position={[-2.15, 1.1, -2.35]}
        size={[1.9, 0.38, 0.48]}
        material={materials.radio}
      />
      <Box
        name="COMMS-01-RADIO-CONSOLE-FACE"
        position={[-2.15, 1.1, -2.102]}
        size={[1.74, 0.25, 0.035]}
        material={materials.darkMetal}
      />
      <RepeatedRadioDials material={materials.metal} />
      <Box
        name="COMMS-01-LOGBOOK"
        position={[-3.02, 0.96, -2.34]}
        size={[0.32, 0.035, 0.42]}
        material={materials.paper}
        rotation={[0, 0.08, -0.04]}
      />
      <Box
        name="COMMS-01-MESSAGE-FORMS"
        position={[-3.02, 1.0, -2.34]}
        size={[0.27, 0.025, 0.34]}
        material={materials.paper}
        rotation={[0, -0.06, -0.02]}
      />
      <Box
        name="COMMS-01-HEADSET-BAND"
        position={[-1.28, 1.02, -2.36]}
        size={[0.28, 0.035, 0.13]}
        material={materials.darkMetal}
      />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          name={`COMMS-01-HEADSET-EARCUP-${side}`}
          position={[-1.28 + side * 0.12, 0.99, -2.36]}
          size={[0.07, 0.11, 0.09]}
          material={materials.wood}
        />
      ))}

      <group name="COMMS-01-OPERATOR-CHAIR" position={[-2.15, 0, -1.48]}>
        <Box position={[0, 0.48, 0]} size={[0.52, 0.12, 0.5]} material={materials.wood} />
        <Box position={[0, 0.82, -0.2]} size={[0.5, 0.58, 0.1]} material={materials.wood} />
        {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
          <Box
            key={`${xSide}-${zSide}`}
            position={[xSide * 0.19, 0.24, zSide * 0.17]}
            size={[0.055, 0.48, 0.055]}
            material={materials.wood}
          />
        )))}
      </group>

      <group name="COMMS-01-MESSAGE-SHELVES">
        {[1.55, 2.2].map((y) => (
          <Box
            key={y}
            position={[-1.8, y, 2.88]}
            size={[2.1, 0.1, 0.38]}
            material={materials.wood}
          />
        ))}
        {[-2.5, -1.9, -1.3].map((x) => (
          <Box
            key={x}
            name={`COMMS-01-LOG-BINDER-${x}`}
            position={[x, 1.82, 2.82]}
            size={[0.28, 0.42, 0.22]}
            material={materials.trim}
          />
        ))}
      </group>
      <Box
        name="COMMS-01-RADIO-CABLE-TRUNKING"
        position={[-0.1, 2.75, -2.92]}
        size={[5.7, 0.07, 0.07]}
        material={materials.cable}
      />
    </group>
  )
}

function PowerAndCableRoom({ materials }: { materials: InteriorMaterials }) {
  return (
    <group name="COMMS-01-POWER-CABLE-ROOM">
      <group name="COMMS-01-BATTERY-BANK" position={[2.2, 0, -2.38]}>
        <Box position={[0, 0.47, 0]} size={[1.18, 0.86, 0.78]} material={materials.battery} />
        {[-0.37, 0, 0.37].map((x) => (
          <Box
            key={x}
            name={`COMMS-01-BATTERY-CASE-${x}`}
            position={[x, 0.94, 0]}
            size={[0.3, 0.08, 0.48]}
            material={materials.trim}
          />
        ))}
      </group>

      <group name="COMMS-01-TRANSFORMER" position={[2.2, 0, 1.28]}>
        <Box position={[0, 0.56, 0]} size={[0.88, 1.08, 0.72]} material={materials.metal} />
        {[-0.22, -0.11, 0, 0.11, 0.22].map((x) => (
          <Box
            key={x}
            position={[x, 0.58, -0.37]}
            size={[0.045, 0.7, 0.04]}
            material={materials.darkMetal}
          />
        ))}
        <Box position={[0, 1.16, 0]} size={[0.98, 0.08, 0.82]} material={materials.trim} />
      </group>

      <group name="COMMS-01-ANALOG-FUSE-PANEL">
        <Box
          name="COMMS-01-FUSE-PANEL-CASE"
          position={[3.94, 1.72, -1.58]}
          size={[0.26, 1.18, 1.16]}
          material={materials.metal}
        />
        <Box
          name="COMMS-01-FUSE-PANEL-FACE"
          position={[3.795, 1.72, -1.58]}
          size={[0.035, 0.92, 0.9]}
          material={materials.darkMetal}
        />
        {[-1, 0, 1].map((row) => [-1, 1].map((column) => (
          <Box
            key={`${row}-${column}`}
            name={`COMMS-01-FUSE-SWITCH-${row}-${column}`}
            position={[3.77, 1.72 + row * 0.24, -1.58 + column * 0.23]}
            size={[0.04, 0.11, 0.06]}
            material={materials.trim}
          />
        )))}
      </group>

      <group name="COMMS-01-CABLE-SHELF">
        {[1.55, 2.18].map((y) => (
          <Box
            key={y}
            position={[2.45, y, 2.72]}
            size={[1.18, 0.1, 0.42]}
            material={materials.wood}
          />
        ))}
        <Box
          name="COMMS-01-CABLE-COIL"
          position={[2.48, 1.82, 2.7]}
          size={[0.54, 0.38, 0.32]}
          material={materials.cable}
        />
      </group>
    </group>
  )
}

function CeilingLamp({ position, materials }: {
  position: [number, number, number]
  materials: InteriorMaterials
}) {
  return (
    <group position={position}>
      <Box position={[0, 0.12, 0]} size={[0.14, 0.26, 0.14]} material={materials.darkMetal} />
      <mesh position={[0, -0.06, 0]} material={materials.bulb}>
        <sphereGeometry args={[0.1, 8, 6]} />
      </mesh>
      <pointLight color="#f0d7a4" intensity={4} distance={6.5} decay={2} />
    </group>
  )
}

export function FayidCommsInterior({ visible }: { visible: boolean }) {
  const materials = useMemo(() => createInteriorMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  const layout = FAYID_COMMS_INTERIOR_LAYOUT
  const partitionWest = layout.partition.centerX - layout.partition.thickness / 2
  const partitionEast = layout.partition.centerX + layout.partition.thickness / 2
  const doorHalfWidth = layout.partition.openingWidth / 2
  const wallTop = 2.88
  const wallHeight = wallTop - 0.22
  const wallCenterY = (wallTop + 0.22) / 2
  const partitionSideLength = (layout.floor.maxZ - layout.floor.minZ - layout.partition.openingWidth) / 2

  return (
    <group name="COMMS-01-INTERIOR" visible={visible}>
      <Box
        name="COMMS-01-INTERIOR-FLOOR"
        position={[0, layout.floor.topY - 0.015, 0]}
        size={[
          layout.floor.maxX - layout.floor.minX,
          0.03,
          layout.floor.maxZ - layout.floor.minZ,
        ]}
        material={materials.floor}
      />
      <Box
        name="COMMS-01-INTERIOR-PARTITION-NORTH"
        position={[layout.partition.centerX, wallCenterY, layout.floor.minZ + partitionSideLength / 2]}
        size={[layout.partition.thickness, wallHeight, partitionSideLength]}
        material={materials.wall}
      />
      <Box
        name="COMMS-01-INTERIOR-PARTITION-SOUTH"
        position={[layout.partition.centerX, wallCenterY, layout.floor.maxZ - partitionSideLength / 2]}
        size={[layout.partition.thickness, wallHeight, partitionSideLength]}
        material={materials.wall}
      />
      <Box
        name="COMMS-01-INTERIOR-PARTITION-LINTEL"
        position={[layout.partition.centerX, (wallTop + 2.32) / 2, 0]}
        size={[layout.partition.thickness, wallTop - 2.32, layout.partition.openingWidth]}
        material={materials.wall}
      />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          name={`COMMS-01-INTERIOR-DOOR-JAMB-${side}`}
          position={[layout.partition.centerX, (2.32 + 0.22) / 2, side * (doorHalfWidth + 0.045)]}
          size={[0.18, 2.1, 0.09]}
          material={materials.trim}
        />
      ))}
      <Box
        name="COMMS-01-INTERIOR-DOOR-THRESHOLD"
        position={[layout.partition.centerX, 0.26, 0]}
        size={[partitionEast - partitionWest + 0.04, 0.06, layout.partition.openingWidth]}
        material={materials.trim}
      />

      <RadioOperationsRoom materials={materials} />
      <PowerAndCableRoom materials={materials} />
      <CeilingLamp position={[-1.65, 2.6, 0]} materials={materials} />
      <CeilingLamp position={[2.62, 2.6, 0]} materials={materials} />
    </group>
  )
}
