import { useEffect, useMemo } from 'react'
import {
  DoubleSide,
  ExtrudeGeometry,
  MeshStandardMaterial,
  Shape,
} from 'three'
import type { FayidFacility } from './FayidMasterplan'
import { createFayidExteriorWallMaterial } from './FayidBuildingWallTextures'

type WallAxis = 'x' | 'z'
type Opening = {
  kind: 'door' | 'window'
  center: number
  width: number
  bottom: number
  top: number
}
type WallPanel = {
  center: number
  length: number
  bottom: number
  top: number
}
type Materials = {
  plaster: MeshStandardMaterial
  foundation: MeshStandardMaterial
  roof: MeshStandardMaterial
  roofEdge: MeshStandardMaterial
  frame: MeshStandardMaterial
  glass: MeshStandardMaterial
  door: MeshStandardMaterial
  doorPanel: MeshStandardMaterial
  metal: MeshStandardMaterial
  weathering: MeshStandardMaterial
  gable: MeshStandardMaterial
  concrete: MeshStandardMaterial
}

function createMaterials(): Materials {
  return {
    plaster: createFayidExteriorWallMaterial({ color: '#bdb49f', roughness: 0.97 }),
    foundation: new MeshStandardMaterial({ color: '#918c7e', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#777a72', roughness: 0.95, metalness: 0.08 }),
    roofEdge: new MeshStandardMaterial({ color: '#585d57', roughness: 0.9 }),
    frame: new MeshStandardMaterial({ color: '#545a54', roughness: 0.88 }),
    glass: new MeshStandardMaterial({ color: '#7a807b', roughness: 0.83 }),
    door: new MeshStandardMaterial({ color: '#706d61', roughness: 0.94 }),
    doorPanel: new MeshStandardMaterial({ color: '#807b6e', roughness: 0.94 }),
    metal: new MeshStandardMaterial({ color: '#4f554f', roughness: 0.89, metalness: 0.1 }),
    weathering: new MeshStandardMaterial({ color: '#a79f8d', roughness: 1 }),
    gable: createFayidExteriorWallMaterial({ color: '#bdb49f', roughness: 0.97, side: DoubleSide }),
    concrete: new MeshStandardMaterial({ color: '#9e998c', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('MESS-01 openings must fit inside the exterior walls.')
    }
    if (start > cursor) panels.push({ center: (cursor + start) / 2, length: start - cursor, bottom, top })
    if (opening.bottom > bottom) {
      panels.push({ center: opening.center, length: opening.width, bottom, top: opening.bottom })
    }
    if (opening.top < top) {
      panels.push({ center: opening.center, length: opening.width, bottom: opening.top, top })
    }
    cursor = end
  }
  if (cursor < length / 2) panels.push({ center: (cursor + length / 2) / 2, length: length / 2 - cursor, bottom, top })
  return panels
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

function FaceDetail({ axis, along, y, width, height, depth, normal, wallThickness, inset = 0, material }: {
  axis: WallAxis
  along: number
  y: number
  width: number
  height: number
  depth: number
  normal: number
  wallThickness: number
  inset?: number
  material: MeshStandardMaterial
}) {
  const offset = normal * (wallThickness / 2 + depth / 2 + inset)
  const position: [number, number, number] = axis === 'x'
    ? [along, y, offset]
    : [offset, y, along]
  const size: [number, number, number] = axis === 'x'
    ? [width, height, depth]
    : [depth, height, width]
  return <Box position={position} size={size} material={material} />
}

function WindowAssembly({ axis, opening, normal, wallThickness, materials }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
}) {
  const height = opening.top - opening.bottom
  const frame = 0.07
  const paneWidth = opening.width - frame * 2
  const paneHeight = height - frame * 2
  const midY = (opening.bottom + opening.top) / 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FaceDetail axis={axis} along={-opening.width / 2 + frame / 2} y={midY} width={frame} height={height} depth={0.075} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={opening.width / 2 - frame / 2} y={midY} width={frame} height={height} depth={0.075} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.bottom + frame / 2} width={opening.width} height={frame} depth={0.075} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.075} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={midY} width={paneWidth} height={paneHeight} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.07} material={materials.glass} />
      <FaceDetail axis={axis} along={0} y={midY} width={0.045} height={paneHeight} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.025} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={midY} width={paneWidth} height={0.045} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.025} material={materials.frame} />
    </group>
  )
}

function ExteriorWall({ axis, length, thickness, center, normal, openings, bottom, top, materials }: {
  axis: WallAxis
  length: number
  thickness: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  bottom: number
  top: number
  materials: Materials
}) {
  const panels = getWallPanels(length, bottom, top, openings)
  return (
    <group position={[center[0], 0, center[1]]}>
      {panels.map((panel, index) => {
        const height = panel.top - panel.bottom
        const position: [number, number, number] = axis === 'x'
          ? [panel.center, (panel.bottom + panel.top) / 2, 0]
          : [0, (panel.bottom + panel.top) / 2, panel.center]
        const size: [number, number, number] = axis === 'x'
          ? [panel.length, height, thickness]
          : [thickness, height, panel.length]
        return <Box key={`${panel.center}-${index}`} position={position} size={size} material={materials.plaster} />
      })}
      {openings.map((opening, index) => opening.kind === 'window'
        ? <WindowAssembly key={`window-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
        : null)}
    </group>
  )
}

function DoorAssembly({ axis, opening, normal, wallThickness, doubleLeaf, materials }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  doubleLeaf: boolean
  materials: Materials
}) {
  const frame = 0.09
  const openingHeight = opening.top - opening.bottom
  const leafHeight = openingHeight - 0.14
  const leafWidth = doubleLeaf ? opening.width / 2 - 0.07 : opening.width - 0.16
  const leafCenters = doubleLeaf ? [-leafWidth / 2 - 0.025, leafWidth / 2 + 0.025] : [0]
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail key={`jamb-${side}`} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={(opening.bottom + opening.top) / 2} width={frame} height={openingHeight} depth={0.1} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.1} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      {leafCenters.map((center, index) => (
        <group key={`leaf-${index}`}>
          <FaceDetail axis={axis} along={center} y={opening.bottom + leafHeight / 2} width={leafWidth} height={leafHeight} depth={0.07} normal={normal} wallThickness={wallThickness} material={materials.door} />
          <FaceDetail axis={axis} along={center} y={opening.bottom + leafHeight / 2} width={leafWidth - 0.12} height={0.48} depth={0.035} normal={normal} wallThickness={wallThickness} inset={0.045} material={materials.doorPanel} />
          <FaceDetail axis={axis} along={center} y={opening.bottom + 0.68} width={leafWidth - 0.08} height={0.045} depth={0.035} normal={normal} wallThickness={wallThickness} material={materials.frame} />
          <FaceDetail axis={axis} along={center + (doubleLeaf ? (index === 0 ? 1 : -1) : 0.3) * (leafWidth / 2 - 0.12)} y={opening.bottom + 1.08} width={0.035} height={0.12} depth={0.04} normal={normal} wallThickness={wallThickness} material={materials.metal} />
        </group>
      ))}
    </group>
  )
}

function makeGableGeometry(width: number, rise: number, depth: number): ExtrudeGeometry {
  const shape = new Shape()
  shape.moveTo(-width / 2, 0)
  shape.lineTo(width / 2, 0)
  shape.lineTo(0, rise)
  shape.closePath()
  return new ExtrudeGeometry(shape, { depth, bevelEnabled: false })
}

function GablePanel({ geometry, position, rotation, material }: {
  geometry: ExtrudeGeometry
  position: [number, number, number]
  rotation: [number, number, number]
  material: MeshStandardMaterial
}) {
  return <mesh position={position} rotation={rotation} geometry={geometry} material={material} castShadow={false} receiveShadow={false} />
}

export function FayidMessBuilding({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.3
  const foundationHeight = 0.2
  const eavesY = facility.height - 0.68
  const ridgeY = facility.height - 0.12
  const mainDoor: Opening = {
    kind: 'door',
    center: 0,
    width: 2.6,
    bottom: foundationHeight,
    top: 2.6,
  }
  const rearDoor: Opening = {
    kind: 'door',
    center: 0,
    width: 1.08,
    bottom: foundationHeight,
    top: 2.3,
  }
  const frontWindows: Opening[] = [-3.35, 3.35].map((center) => ({
    kind: 'window',
    center,
    width: 1.4,
    bottom: 1.22,
    top: 2.32,
  }))
  const rearWindows: Opening[] = [
    { kind: 'window', center: -3.5, width: 1.25, bottom: 1.25, top: 2.3 },
    { kind: 'window', center: 3.5, width: 1.25, bottom: 1.25, top: 2.3 },
  ]
  const sideWindows: Opening[] = [-5.25, -1.75, 1.75, 5.25].map((center) => ({
    kind: 'window',
    center,
    width: 1.25,
    bottom: 1.18,
    top: 2.3,
  }))
  const gableGeometry = useMemo(
    () => makeGableGeometry(depth - wallThickness, ridgeY - eavesY, wallThickness),
    [depth, wallThickness, ridgeY, eavesY],
  )
  useEffect(() => () => gableGeometry.dispose(), [gableGeometry])

  const roofPitch = Math.atan2(ridgeY - eavesY, width / 2)
  const roofSlopeLength = Math.hypot(width / 2, ridgeY - eavesY)
  const roofCenterY = (ridgeY + eavesY) / 2

  return (
    <group
      name="MESS-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="MESS-01-FOUNDATION"
        position={[0, foundationHeight / 2, 0]}
        size={[width, foundationHeight, depth]}
        material={materials.foundation}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[-width / 2 + wallThickness / 2, 0]}
        normal={-1}
        openings={[mainDoor, ...frontWindows]}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[width / 2 - wallThickness / 2, 0]}
        normal={1}
        openings={[rearDoor, ...rearWindows]}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, -depth / 2 + wallThickness / 2]}
        normal={-1}
        openings={sideWindows}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, depth / 2 - wallThickness / 2]}
        normal={1}
        openings={sideWindows}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
      />
      <group name="MESS-01-MAIN-DOUBLE-DOOR" position={[-width / 2 + wallThickness / 2, 0, mainDoor.center]}>
        <DoorAssembly axis="z" opening={mainDoor} normal={-1} wallThickness={wallThickness} doubleLeaf materials={materials} />
      </group>
      <group name="MESS-01-REAR-DOOR" position={[width / 2 - wallThickness / 2, 0, rearDoor.center]}>
        <DoorAssembly axis="z" opening={rearDoor} normal={1} wallThickness={wallThickness} doubleLeaf={false} materials={materials} />
      </group>
      <group name="MESS-01-COVERED-ENTRY">
        <Box
          name="MESS-01-ENTRY-CANOPY"
          position={[-width / 2 - 0.72, 2.63, 0]}
          size={[1.48, 0.18, 4.2]}
          material={materials.concrete}
        />
        {[-1.65, 1.65].map((z) => (
          <Box
            key={z}
            name={`MESS-01-ENTRY-POST-${z < 0 ? 'NORTH' : 'SOUTH'}`}
            position={[-width / 2 - 1.28, 1.32, z]}
            size={[0.16, 2.46, 0.16]}
            material={materials.foundation}
          />
        ))}
        <Box
          name="MESS-01-ENTRY-APRON"
          position={[-width / 2 - 2.5, 0.075, 0]}
          size={[5, 0.15, 4.8]}
          material={materials.concrete}
        />
      </group>
      {([-1, 1] as const).map((side) => (
        <GablePanel
          key={side}
          geometry={gableGeometry}
          position={[side * (width / 2 - wallThickness), eavesY, 0]}
          rotation={[0, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
          material={materials.gable}
        />
      ))}
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`MESS-01-ROOF-SLOPE-${side < 0 ? 'WEST' : 'EAST'}`}
          position={[side * width / 4, roofCenterY, 0]}
          size={[roofSlopeLength, 0.14, depth]}
          rotation={[0, 0, -side * roofPitch]}
          material={materials.roof}
        />
      ))}
      <Box
        name="MESS-01-ROOF-RIDGE-CAP"
        position={[0, ridgeY - 0.02, 0]}
        size={[0.2, 0.12, depth]}
        material={materials.roofEdge}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`MESS-01-EAVE-BEAM-${side < 0 ? 'WEST' : 'EAST'}`}
          position={[side * (width / 2 - 0.12), eavesY, 0]}
          size={[0.18, 0.16, depth]}
          material={materials.roofEdge}
        />
      ))}
      <Box
        name="MESS-01-BASE-WEATHERING"
        position={[width / 2 - 0.38, 0.36, depth / 2 + 0.008]}
        size={[0.48, 0.1, 0.016]}
        material={materials.weathering}
      />
    </group>
  )
}
