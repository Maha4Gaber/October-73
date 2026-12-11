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
  kind: 'service-door' | 'personnel-door' | 'window' | 'vent'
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
  roofRib: MeshStandardMaterial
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
    plaster: createFayidExteriorWallMaterial({ color: '#b8af9d', roughness: 0.97 }),
    foundation: new MeshStandardMaterial({ color: '#8f897e', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#676c68', roughness: 0.92, metalness: 0.12 }),
    roofRib: new MeshStandardMaterial({ color: '#777b76', roughness: 0.9, metalness: 0.14 }),
    frame: new MeshStandardMaterial({ color: '#555b56', roughness: 0.88 }),
    glass: new MeshStandardMaterial({ color: '#747b77', roughness: 0.82 }),
    door: new MeshStandardMaterial({ color: '#656b67', roughness: 0.92, metalness: 0.08 }),
    doorPanel: new MeshStandardMaterial({ color: '#747872', roughness: 0.92 }),
    metal: new MeshStandardMaterial({ color: '#4e554f', roughness: 0.88, metalness: 0.14 }),
    weathering: new MeshStandardMaterial({ color: '#aaa18e', roughness: 1 }),
    gable: createFayidExteriorWallMaterial({ color: '#b8af9d', roughness: 0.97, side: DoubleSide }),
    concrete: new MeshStandardMaterial({ color: '#999487', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('STORE-01 openings must fit inside the exterior walls.')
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
      <FaceDetail axis={axis} along={-opening.width / 2 + frame / 2} y={midY} width={frame} height={height} depth={0.07} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={opening.width / 2 - frame / 2} y={midY} width={frame} height={height} depth={0.07} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.bottom + frame / 2} width={opening.width} height={frame} depth={0.07} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.07} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={midY} width={paneWidth} height={paneHeight} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.07} material={materials.glass} />
    </group>
  )
}

function VentAssembly({ axis, opening, normal, wallThickness, materials }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
}) {
  const height = opening.top - opening.bottom
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FaceDetail axis={axis} along={0} y={(opening.bottom + opening.top) / 2} width={opening.width - 0.1} height={height - 0.1} depth={0.045} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      {[-1, 0, 1].map((index) => (
        <FaceDetail
          key={index}
          axis={axis}
          along={0}
          y={(opening.bottom + opening.top) / 2 + index * (height / 4)}
          width={opening.width - 0.2}
          height={0.045}
          depth={0.04}
          normal={normal}
          wallThickness={wallThickness}
          inset={0.04}
          material={materials.metal}
        />
      ))}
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
        : opening.kind === 'vent'
          ? <VentAssembly key={`vent-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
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

function GablePanel({ geometry, position, material }: {
  geometry: ExtrudeGeometry
  position: [number, number, number]
  material: MeshStandardMaterial
}) {
  return <mesh position={position} geometry={geometry} material={material} castShadow={false} receiveShadow={false} />
}

export function FayidStoreBuilding({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.24
  const foundationHeight = 0.2
  const eavesY = facility.height - 0.8
  const ridgeY = facility.height - 0.15
  const serviceDoor: Opening = {
    kind: 'service-door',
    center: 0,
    width: 3.6,
    bottom: foundationHeight,
    top: 3.12,
  }
  const personnelDoor: Opening = {
    kind: 'personnel-door',
    center: -6,
    width: 1.05,
    bottom: foundationHeight,
    top: 2.36,
  }
  const rearWindows: Opening[] = [-4.8, 0, 4.8].map((center) => ({
    kind: 'window',
    center,
    width: 1.1,
    bottom: 3.02,
    top: 3.58,
  }))
  const sideVents: Opening[] = [-2, 2].map((center) => ({
    kind: 'vent',
    center,
    width: 1.1,
    bottom: 3.03,
    top: 3.53,
  }))
  const gableGeometry = useMemo(
    () => makeGableGeometry(width - wallThickness, ridgeY - eavesY, wallThickness),
    [width, wallThickness, ridgeY, eavesY],
  )
  useEffect(() => () => gableGeometry.dispose(), [gableGeometry])

  const pitch = Math.atan2(ridgeY - eavesY, depth / 2)
  const roofSlopeLength = Math.hypot(depth / 2, ridgeY - eavesY)
  const roofCenterY = (ridgeY + eavesY) / 2

  return (
    <group
      name="STORE-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="STORE-01-CONCRETE-FLOOR-AND-FOUNDATION"
        position={[0, foundationHeight / 2, 0]}
        size={[width, foundationHeight, depth]}
        material={materials.foundation}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, depth / 2 - wallThickness / 2]}
        normal={1}
        openings={[serviceDoor, personnelDoor]}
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
        openings={rearWindows}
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
          openings={sideVents}
          bottom={foundationHeight}
          top={eavesY}
          materials={materials}
        />
      ))}
      <group name="STORE-01-DOUBLE-METAL-SERVICE-DOOR" position={[0, 0, depth / 2 - wallThickness / 2]}>
        {[-1, 1].map((side) => {
          const leafWidth = (serviceDoor.width - 0.1) / 2
          const leafCenter = side * (leafWidth / 2 + 0.025)
          const leafHeight = serviceDoor.top - serviceDoor.bottom - 0.12
          return (
            <group key={side}>
              <FaceDetail axis="x" along={leafCenter} y={serviceDoor.bottom + leafHeight / 2} width={leafWidth} height={leafHeight} depth={0.08} normal={1} wallThickness={wallThickness} material={materials.door} />
              {[-1, 1].map((rib) => (
                <FaceDetail key={`rib-${rib}`} axis="x" along={leafCenter + rib * leafWidth * 0.32} y={serviceDoor.bottom + leafHeight / 2} width={0.045} height={leafHeight - 0.16} depth={0.035} normal={1} wallThickness={wallThickness} material={materials.frame} />
              ))}
              {[0.75, 1.55, 2.35].map((y) => y < leafHeight
                ? <FaceDetail key={`rail-${y}`} axis="x" along={leafCenter} y={serviceDoor.bottom + y} width={leafWidth - 0.06} height={0.045} depth={0.035} normal={1} wallThickness={wallThickness} material={materials.frame} />
                : null)}
            </group>
          )
        })}
        {[-1, 1].map((side) => (
          <FaceDetail key={`jamb-${side}`} axis="x" along={side * (serviceDoor.width / 2 - 0.05)} y={(serviceDoor.bottom + serviceDoor.top) / 2} width={0.1} height={serviceDoor.top - serviceDoor.bottom} depth={0.12} normal={1} wallThickness={wallThickness} material={materials.metal} />
        ))}
        <FaceDetail axis="x" along={0} y={serviceDoor.top - 0.04} width={serviceDoor.width} height={0.09} depth={0.12} normal={1} wallThickness={wallThickness} material={materials.metal} />
        <FaceDetail axis="x" along={0} y={serviceDoor.bottom + 0.08} width={serviceDoor.width - 0.08} height={0.12} depth={0.06} normal={1} wallThickness={wallThickness} material={materials.metal} />
        {[-0.06, 0.06].map((offset) => (
          <FaceDetail key={`handle-${offset}`} axis="x" along={offset} y={1.12} width={0.035} height={0.18} depth={0.04} normal={1} wallThickness={wallThickness} material={materials.metal} />
        ))}
      </group>
      <group name="STORE-01-PERSONNEL-DOOR" position={[0, 0, depth / 2 - wallThickness / 2]}>
        {[-1, 1].map((side) => (
          <FaceDetail key={side} axis="x" along={personnelDoor.center + side * (personnelDoor.width / 2 - 0.04)} y={(personnelDoor.bottom + personnelDoor.top) / 2} width={0.08} height={personnelDoor.top - personnelDoor.bottom} depth={0.1} normal={1} wallThickness={wallThickness} material={materials.frame} />
        ))}
        <FaceDetail axis="x" along={personnelDoor.center} y={personnelDoor.top - 0.04} width={personnelDoor.width} height={0.08} depth={0.1} normal={1} wallThickness={wallThickness} material={materials.frame} />
        <FaceDetail axis="x" along={personnelDoor.center} y={personnelDoor.bottom + 1.02} width={personnelDoor.width - 0.12} height={2.04} depth={0.07} normal={1} wallThickness={wallThickness} material={materials.door} />
        <FaceDetail axis="x" along={personnelDoor.center + 0.32} y={1.22} width={0.035} height={0.12} depth={0.04} normal={1} wallThickness={wallThickness} material={materials.metal} />
      </group>
      <Box
        name="STORE-01-LOADING-PAD"
        position={[0, 0.075, depth / 2 + 1.95]}
        size={[4.8, 0.15, 3.9]}
        material={materials.concrete}
      />
      {[-1, 1].map((side) => (
        <GablePanel
          key={side}
          geometry={gableGeometry}
          position={[0, eavesY, side < 0 ? -depth / 2 : depth / 2 - wallThickness]}
          material={materials.gable}
        />
      ))}
      {([-1, 1] as const).map((side) => {
        const centerZ = side * depth / 4
        return (
          <group key={side}>
            <Box
              name={`STORE-01-ROOF-SLOPE-${side < 0 ? 'NORTH' : 'SOUTH'}`}
              position={[0, roofCenterY, centerZ]}
              size={[width, 0.12, roofSlopeLength]}
              rotation={[side * pitch, 0, 0]}
              material={materials.roof}
            />
            {[-6, -4, -2, 0, 2, 4, 6].map((x) => (
              <Box
                key={x}
                position={[x, roofCenterY + 0.07, centerZ]}
                size={[0.035, 0.035, roofSlopeLength - 0.18]}
                rotation={[side * pitch, 0, 0]}
                material={materials.roofRib}
              />
            ))}
          </group>
        )
      })}
      <Box
        name="STORE-01-ROOF-RIDGE-CAP"
        position={[0, ridgeY - 0.015, 0]}
        size={[width, 0.1, 0.18]}
        material={materials.metal}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`STORE-01-EAVE-BEAM-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[0, eavesY, side * (depth / 2 - 0.12)]}
          size={[width, 0.12, 0.12]}
          material={materials.frame}
        />
      ))}
      <Box
        name="STORE-01-BASE-WEATHERING"
        position={[width / 2 - 0.35, 0.38, depth / 2 + 0.008]}
        size={[0.5, 0.12, 0.016]}
        material={materials.weathering}
      />
    </group>
  )
}
