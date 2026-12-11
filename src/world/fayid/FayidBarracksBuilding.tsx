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
    plaster: createFayidExteriorWallMaterial({ color: '#c3b9a2', roughness: 0.97 }),
    foundation: new MeshStandardMaterial({ color: '#928b7c', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#777a72', roughness: 0.95, metalness: 0.08 }),
    roofEdge: new MeshStandardMaterial({ color: '#5d625c', roughness: 0.9 }),
    frame: new MeshStandardMaterial({ color: '#555b55', roughness: 0.88 }),
    glass: new MeshStandardMaterial({ color: '#7a807b', roughness: 0.83 }),
    door: new MeshStandardMaterial({ color: '#706d61', roughness: 0.94 }),
    doorPanel: new MeshStandardMaterial({ color: '#817c6e', roughness: 0.94 }),
    metal: new MeshStandardMaterial({ color: '#4f554f', roughness: 0.89, metalness: 0.1 }),
    weathering: new MeshStandardMaterial({ color: '#aaa18e', roughness: 1 }),
    gable: createFayidExteriorWallMaterial({ color: '#c3b9a2', roughness: 0.97, side: DoubleSide }),
    concrete: new MeshStandardMaterial({ color: '#a09a8d', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('BARRACK-01 openings must fit inside the exterior walls.')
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
  if (cursor < length / 2) {
    panels.push({ center: (cursor + length / 2) / 2, length: length / 2 - cursor, bottom, top })
  }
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
  const frame = 0.075
  const centerY = (opening.bottom + opening.top) / 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail key={side} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={centerY} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      {[-1, 1].map((side) => (
        <FaceDetail key={`rail-${side}`} axis={axis} along={0} y={centerY + side * (height / 2 - frame / 2)} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      <FaceDetail axis={axis} along={0} y={centerY} width={opening.width - frame * 2} height={height - frame * 2} depth={0.04} normal={normal} wallThickness={wallThickness} inset={-0.07} material={materials.glass} />
      <FaceDetail axis={axis} along={0} y={centerY} width={0.04} height={height - frame * 2} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.025} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={centerY} width={opening.width - frame * 2} height={0.04} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.025} material={materials.frame} />
    </group>
  )
}

function DoorAssembly({ axis, opening, normal, wallThickness, materials }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
}) {
  const height = opening.top - opening.bottom
  const frame = 0.09
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail key={side} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={opening.bottom + height / 2} width={frame} height={height} depth={0.1} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.1} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.bottom + (height - 0.14) / 2} width={opening.width - frame * 2} height={height - 0.14} depth={0.075} normal={normal} wallThickness={wallThickness} inset={0.015} material={materials.door} />
      <FaceDetail axis={axis} along={0} y={opening.bottom + 0.72} width={opening.width - 0.2} height={0.05} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.06} material={materials.doorPanel} />
      <FaceDetail axis={axis} along={opening.width * 0.28} y={opening.bottom + 1.08} width={0.035} height={0.14} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.06} material={materials.metal} />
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
        : <DoorAssembly key={`door-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />)}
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

export function FayidBarracksBuilding({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.28
  const foundationHeight = 0.22
  const eavesY = facility.height - 0.58
  const ridgeY = facility.height - 0.1
  const mainDoor: Opening = {
    kind: 'door',
    center: 0,
    width: 1.15,
    bottom: foundationHeight,
    top: 2.42,
  }
  const secondaryDoor: Opening = {
    kind: 'door',
    center: 12.2,
    width: 1.05,
    bottom: foundationHeight,
    top: 2.35,
  }
  const southWindows: Opening[] = [-14.7, -7, 7, 16].map((center) => ({
    kind: 'window',
    center,
    width: 1.25,
    bottom: 1.18,
    top: 2.34,
  }))
  const northWindows: Opening[] = [-14.5, -7, 7, 14.5].map((center) => ({
    kind: 'window',
    center,
    width: 1.3,
    bottom: 1.18,
    top: 2.34,
  }))
  const endWindows: Opening[] = [-4.6, 4.6].map((center) => ({
    kind: 'window',
    center,
    width: 1.35,
    bottom: 1.25,
    top: 2.34,
  }))
  const gableGeometry = useMemo(
    () => makeGableGeometry(depth - wallThickness, ridgeY - eavesY, wallThickness),
    [depth, wallThickness, ridgeY, eavesY],
  )
  useEffect(() => () => gableGeometry.dispose(), [gableGeometry])

  const roofPitch = Math.atan2(ridgeY - eavesY, depth / 2 + 0.25)
  const roofSlopeLength = Math.hypot(depth / 2 + 0.25, ridgeY - eavesY)
  const roofCenterY = (ridgeY + eavesY) / 2
  const southWallCenter = depth / 2 - wallThickness / 2

  return (
    <group
      name="BARRACK-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="BARRACK-01-FOUNDATION"
        position={[0, foundationHeight / 2, 0]}
        size={[width, foundationHeight, depth]}
        material={materials.foundation}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, southWallCenter]}
        normal={1}
        openings={[...southWindows, mainDoor, secondaryDoor]}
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
        openings={northWindows}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
      />
      {([-1, 1] as const).map((side) => (
        <ExteriorWall
          key={side}
          axis="z"
          length={depth}
          thickness={wallThickness}
          center={[side * (width / 2 - wallThickness / 2), 0]}
          normal={side}
          openings={endWindows}
          bottom={foundationHeight}
          top={eavesY}
          materials={materials}
        />
      ))}
      <group name="BARRACK-01-SOUTH-ENTRIES" position={[0, 0, southWallCenter]}>
        {[mainDoor.center, secondaryDoor.center].map((center) => (
          <Box
            key={center}
            name={`BARRACK-01-ENTRY-STEP-${center}`}
            position={[center, 0.09, 0.38]}
            size={[1.8, 0.18, 0.72]}
            material={materials.foundation}
          />
        ))}
        <Box
          name="BARRACK-01-PERSONNEL-PATH-CONNECTOR"
          position={[0, 0.075, depth / 2 + 2 - southWallCenter]}
          size={[4, 0.15, 4]}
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
          name={`BARRACK-01-ROOF-SLOPE-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[0, roofCenterY, side * (depth / 4 + 0.125)]}
          size={[width + 0.5, 0.12, roofSlopeLength]}
          rotation={[side * roofPitch, 0, 0]}
          material={materials.roof}
        />
      ))}
      <Box
        name="BARRACK-01-ROOF-RIDGE-CAP"
        position={[0, ridgeY - 0.03, 0]}
        size={[width + 0.5, 0.1, 0.18]}
        material={materials.roofEdge}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`BARRACK-01-EAVE-BEAM-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[0, eavesY, side * (depth / 2 - 0.1)]}
          size={[width + 0.5, 0.12, 0.16]}
          material={materials.roofEdge}
        />
      ))}
      {[-1, 1].map((side) => (
        <Box
          key={side}
          name={`BARRACK-01-BASE-WEATHERING-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[width / 2 - 0.32, 0.38, side * (depth / 2 + 0.008)]}
          size={[0.42, 0.12, 0.016]}
          material={materials.weathering}
        />
      ))}
    </group>
  )
}
