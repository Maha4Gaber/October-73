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
    plaster: createFayidExteriorWallMaterial({ color: '#c4bca9', roughness: 0.97 }),
    foundation: new MeshStandardMaterial({ color: '#969084', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#777a72', roughness: 0.95, metalness: 0.08 }),
    roofEdge: new MeshStandardMaterial({ color: '#5d625c', roughness: 0.9 }),
    frame: new MeshStandardMaterial({ color: '#555b55', roughness: 0.88 }),
    glass: new MeshStandardMaterial({ color: '#7c827d', roughness: 0.82 }),
    door: new MeshStandardMaterial({ color: '#777568', roughness: 0.93 }),
    doorPanel: new MeshStandardMaterial({ color: '#858171', roughness: 0.94 }),
    metal: new MeshStandardMaterial({ color: '#505650', roughness: 0.88, metalness: 0.12 }),
    weathering: new MeshStandardMaterial({ color: '#aea592', roughness: 1 }),
    gable: createFayidExteriorWallMaterial({ color: '#c4bca9', roughness: 0.97, side: DoubleSide }),
    concrete: new MeshStandardMaterial({ color: '#a39e91', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('CLINIC-01 openings must fit inside the exterior walls.')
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

export function FayidClinicBuilding({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.28
  const foundationHeight = 0.2
  const eavesY = facility.height - 0.65
  const ridgeY = facility.height - 0.14
  const westDoor: Opening = {
    kind: 'door',
    center: 0,
    width: 1.15,
    bottom: foundationHeight,
    top: 2.32,
  }
  const westWindow: Opening = {
    kind: 'window',
    center: 2.25,
    width: 1.2,
    bottom: 1.22,
    top: 2.2,
  }
  const eastWindows: Opening[] = [
    { kind: 'window', center: -1.65, width: 1.15, bottom: 1.25, top: 2.18 },
    { kind: 'window', center: 1.65, width: 1.15, bottom: 1.25, top: 2.18 },
  ]
  const sideWindows: Opening[] = [-2.7, 2.7].map((center) => ({
    kind: 'window',
    center,
    width: 1.35,
    bottom: 1.08,
    top: 2.14,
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
      name="CLINIC-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="CLINIC-01-FOUNDATION"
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
        openings={[westDoor, westWindow]}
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
        openings={eastWindows}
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
      <group name="CLINIC-01-WEST-ENTRY-DOOR" position={[-width / 2 + wallThickness / 2, 0, westDoor.center]}>
        {[-1, 1].map((side) => (
          <FaceDetail key={`jamb-${side}`} axis="z" along={side * (westDoor.width / 2 - 0.04)} y={(westDoor.bottom + westDoor.top) / 2} width={0.08} height={westDoor.top - westDoor.bottom} depth={0.1} normal={-1} wallThickness={wallThickness} material={materials.frame} />
        ))}
        <FaceDetail axis="z" along={0} y={westDoor.top - 0.04} width={westDoor.width} height={0.08} depth={0.1} normal={-1} wallThickness={wallThickness} material={materials.frame} />
        <FaceDetail axis="z" along={0} y={westDoor.bottom + 1.02} width={westDoor.width - 0.12} height={2.04} depth={0.075} normal={-1} wallThickness={wallThickness} material={materials.door} />
        <FaceDetail axis="z" along={0} y={westDoor.bottom + 1.42} width={westDoor.width - 0.2} height={0.44} depth={0.035} normal={-1} wallThickness={wallThickness} inset={0.045} material={materials.doorPanel} />
        <FaceDetail axis="z" along={0.32} y={1.2} width={0.035} height={0.12} depth={0.04} normal={-1} wallThickness={wallThickness} material={materials.metal} />
      </group>
      <group name="CLINIC-01-ENTRY-PORCH">
        <Box
          name="CLINIC-01-PORCH-CANOPY"
          position={[-width / 2 - 0.54, 2.48, 0]}
          size={[1.12, 0.16, 2.25]}
          material={materials.concrete}
        />
        {[-0.94, 0.94].map((z) => (
          <Box
            key={z}
            name={`CLINIC-01-PORCH-POST-${z < 0 ? 'NORTH' : 'SOUTH'}`}
            position={[-width / 2 - 0.88, 1.26, z]}
            size={[0.14, 2.38, 0.14]}
            material={materials.foundation}
          />
        ))}
        <Box
          name="CLINIC-01-ENTRY-LANDING"
          position={[-width / 2 - 1.9, 0.075, 0]}
          size={[3.8, 0.15, 3.2]}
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
          name={`CLINIC-01-ROOF-SLOPE-${side < 0 ? 'WEST' : 'EAST'}`}
          position={[side * width / 4, roofCenterY, 0]}
          size={[roofSlopeLength, 0.12, depth]}
          rotation={[0, 0, -side * roofPitch]}
          material={materials.roof}
        />
      ))}
      <Box
        name="CLINIC-01-ROOF-RIDGE-CAP"
        position={[0, ridgeY - 0.02, 0]}
        size={[0.18, 0.1, depth]}
        material={materials.roofEdge}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`CLINIC-01-EAVE-BEAM-${side < 0 ? 'WEST' : 'EAST'}`}
          position={[side * (width / 2 - 0.1), eavesY, 0]}
          size={[0.16, 0.14, depth]}
          material={materials.roofEdge}
        />
      ))}
      <Box
        name="CLINIC-01-BASE-WEATHERING"
        position={[width / 2 - 0.34, 0.37, depth / 2 + 0.008]}
        size={[0.42, 0.1, 0.016]}
        material={materials.weathering}
      />
    </group>
  )
}
