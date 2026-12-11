import { useEffect, useMemo } from 'react'
import {
  DoubleSide,
  ExtrudeGeometry,
  MeshStandardMaterial,
  Shape,
} from 'three'
import type { FayidFacility } from './FayidMasterplan'
import { FayidHangarInterior } from './FayidHangarInterior'

type WallAxis = 'x' | 'z'
type Opening = {
  kind: 'hangar-door' | 'personnel-door' | 'window'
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
  cladding: MeshStandardMaterial
  gable: MeshStandardMaterial
  foundation: MeshStandardMaterial
  roof: MeshStandardMaterial
  roofRib: MeshStandardMaterial
  frame: MeshStandardMaterial
  door: MeshStandardMaterial
  doorPanel: MeshStandardMaterial
  windowFrame: MeshStandardMaterial
  glass: MeshStandardMaterial
  concrete: MeshStandardMaterial
  weathering: MeshStandardMaterial
}

function createMaterials(): Materials {
  return {
    cladding: new MeshStandardMaterial({ color: '#aaa28f', roughness: 0.96, metalness: 0.04 }),
    gable: new MeshStandardMaterial({ color: '#aaa28f', roughness: 0.96, metalness: 0.04, side: DoubleSide }),
    foundation: new MeshStandardMaterial({ color: '#89877d', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#696e68', roughness: 0.92, metalness: 0.1 }),
    roofRib: new MeshStandardMaterial({ color: '#777b73', roughness: 0.9, metalness: 0.12 }),
    frame: new MeshStandardMaterial({ color: '#515750', roughness: 0.88, metalness: 0.12 }),
    door: new MeshStandardMaterial({ color: '#555b55', roughness: 0.92, metalness: 0.08 }),
    doorPanel: new MeshStandardMaterial({ color: '#74766e', roughness: 0.94 }),
    windowFrame: new MeshStandardMaterial({ color: '#535a54', roughness: 0.9 }),
    glass: new MeshStandardMaterial({ color: '#747b76', roughness: 0.84 }),
    concrete: new MeshStandardMaterial({ color: '#9b978a', roughness: 1 }),
    weathering: new MeshStandardMaterial({ color: '#938c7c', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('HANGAR-01 openings must fit inside the exterior walls.')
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

function Box({ name, position, size, material, rotation = [0, 0, 0], castShadow = false }: {
  name?: string
  position: [number, number, number]
  size: [number, number, number]
  material: MeshStandardMaterial
  rotation?: [number, number, number]
  castShadow?: boolean
}) {
  return (
    <mesh
      name={name}
      position={position}
      rotation={rotation}
      material={material}
      castShadow={castShadow}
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
  const frame = 0.09
  const centerY = (opening.bottom + opening.top) / 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail key={side} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={centerY} width={frame} height={height} depth={0.1} normal={normal} wallThickness={wallThickness} material={materials.windowFrame} />
      ))}
      {[-1, 1].map((side) => (
        <FaceDetail key={`rail-${side}`} axis={axis} along={0} y={centerY + side * (height / 2 - frame / 2)} width={opening.width} height={frame} depth={0.1} normal={normal} wallThickness={wallThickness} material={materials.windowFrame} />
      ))}
      <FaceDetail axis={axis} along={0} y={centerY} width={opening.width - frame * 2} height={height - frame * 2} depth={0.045} normal={normal} wallThickness={wallThickness} inset={-0.085} material={materials.glass} />
      <FaceDetail axis={axis} along={0} y={centerY} width={0.06} height={height - frame * 2} depth={0.04} normal={normal} wallThickness={wallThickness} inset={-0.035} material={materials.windowFrame} />
    </group>
  )
}

function PersonnelDoor({ axis, opening, normal, wallThickness, materials, hideLeaf }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
  hideLeaf: boolean
}) {
  const height = opening.top - opening.bottom
  const frame = 0.09
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail key={side} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={opening.bottom + height / 2} width={frame} height={height} depth={0.11} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.11} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      {!hideLeaf && (
        <>
          <FaceDetail axis={axis} along={0} y={opening.bottom + (height - 0.14) / 2} width={opening.width - frame * 2} height={height - 0.14} depth={0.075} normal={normal} wallThickness={wallThickness} inset={0.015} material={materials.door} />
          <FaceDetail axis={axis} along={0} y={opening.bottom + 0.75} width={opening.width - 0.2} height={0.05} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.065} material={materials.doorPanel} />
          <FaceDetail axis={axis} along={opening.width * 0.27} y={opening.bottom + 1.06} width={0.04} height={0.14} depth={0.045} normal={normal} wallThickness={wallThickness} inset={0.065} material={materials.frame} />
        </>
      )}
    </group>
  )
}

function ExteriorWall({ axis, length, thickness, center, normal, openings, bottom, top, materials, hidePersonnelDoorLeaf }: {
  axis: WallAxis
  length: number
  thickness: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  bottom: number
  top: number
  materials: Materials
  hidePersonnelDoorLeaf: boolean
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
        return <Box key={`${panel.center}-${index}`} position={position} size={size} material={materials.cladding} castShadow />
      })}
      {openings.map((opening, index) => opening.kind === 'window'
        ? <WindowAssembly key={`window-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
        : opening.kind === 'personnel-door'
          ? <PersonnelDoor key={`door-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} hideLeaf={hidePersonnelDoorLeaf} />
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

function GablePanel({ geometry, position, rotation, material, visible }: {
  geometry: ExtrudeGeometry
  position: [number, number, number]
  rotation: [number, number, number]
  material: MeshStandardMaterial
  visible: boolean
}) {
  return <mesh position={position} rotation={rotation} geometry={geometry} material={material} visible={visible} castShadow={visible} receiveShadow={false} />
}

function SlidingHangarDoors({ opening, wallThickness, buildingWidth, materials, doorOpen }: {
  opening: Opening
  wallThickness: number
  buildingWidth: number
  materials: Materials
  doorOpen: boolean
}) {
  const leafWidth = opening.width / 2
  const leafHeight = opening.top - opening.bottom - 0.08
  const faceX = -buildingWidth / 2 - 0.11
  const leafCenters = [-leafWidth / 2, leafWidth / 2]
  return (
    <group name="HANGAR-01-SLIDING-DOORS">
      {leafCenters.map((center, leafIndex) => (
        <group
          key={leafIndex}
          position={[0, 0, center + (doorOpen ? (leafIndex === 0 ? -leafWidth : leafWidth) : 0)]}
        >
          <Box
            name={`HANGAR-01-DOOR-LEAF-${leafIndex + 1}`}
            position={[faceX, opening.bottom + leafHeight / 2, 0]}
            size={[0.16, leafHeight, leafWidth]}
            material={materials.door}
          />
          {[-0.38, 0, 0.38].map((fraction) => (
            <Box
              key={`rib-${fraction}`}
              position={[faceX - 0.095, opening.bottom + leafHeight / 2, fraction * leafWidth]}
              size={[0.06, leafHeight - 0.18, 0.075]}
              material={materials.frame}
            />
          ))}
          {[2.1, 4.4, 6.7].map((height) => (
            <Box
              key={`rail-${height}`}
              position={[faceX - 0.095, opening.bottom + height, 0]}
              size={[0.06, 0.12, leafWidth - 0.12]}
              material={materials.doorPanel}
            />
          ))}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <Box
          key={side}
          name={`HANGAR-01-DOOR-JAMB-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[faceX - 0.04, opening.top / 2, side * (opening.width / 2 + 0.34)]}
          size={[0.34, opening.top - opening.bottom, 0.46]}
          material={materials.frame}
        />
      ))}
      <Box
        name="HANGAR-01-DOOR-TRACK"
        position={[faceX - 0.05, opening.top + 0.16, 0]}
        size={[0.28, 0.24, opening.width + 1.4]}
        material={materials.frame}
      />
      {[-1, 1].map((side) => (
        <Box
          key={side}
          name={`HANGAR-01-DOOR-ROLLER-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[faceX - 0.08, opening.top - 0.02, side * (opening.width / 4)]}
          size={[0.38, 0.32, 0.62]}
          material={materials.frame}
        />
      ))}
      <Box
        name="HANGAR-01-DOOR-THRESHOLD"
        position={[-buildingWidth / 2 - 0.07, opening.bottom - 0.08, 0]}
        size={[0.3, 0.16, opening.width + 0.5]}
        material={materials.foundation}
      />
      <Box
        name="HANGAR-01-DOOR-HEADER"
        position={[-buildingWidth / 2 + wallThickness / 2, opening.top + 0.28, 0]}
        size={[wallThickness + 0.1, 0.34, opening.width + 1.2]}
        material={materials.frame}
      />
    </group>
  )
}

export function FayidHangarBuilding({
  facility,
  showInterior = false,
  loadingDoorOpen = false,
  personnelDoorOpen = false,
}: {
  facility: FayidFacility
  showInterior?: boolean
  loadingDoorOpen?: boolean
  personnelDoorOpen?: boolean
}) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.38
  const foundationHeight = 0.4
  const eavesY = facility.height - 1.8
  const ridgeY = facility.height - 0.18
  const hangarDoor: Opening = {
    kind: 'hangar-door',
    center: 0,
    width: 22,
    bottom: foundationHeight,
    top: eavesY - 0.55,
  }
  const sideDoor: Opening = {
    kind: 'personnel-door',
    center: 0,
    width: 1.25,
    bottom: foundationHeight,
    top: 2.65,
  }
  const sideWindows: Opening[] = [-16.5, 16.5].map((center) => ({
    kind: 'window',
    center,
    width: 2.8,
    bottom: 6.6,
    top: 7.9,
  }))
  const rearWindows: Opening[] = [-7, 7].map((center) => ({
    kind: 'window',
    center,
    width: 2.6,
    bottom: 7.55,
    top: 8.55,
  }))
  const gableGeometry = useMemo(
    () => makeGableGeometry(depth - wallThickness, ridgeY - eavesY, wallThickness),
    [depth, wallThickness, ridgeY, eavesY],
  )
  useEffect(() => () => gableGeometry.dispose(), [gableGeometry])

  const roofPitch = Math.atan2(ridgeY - eavesY, depth / 2 + 0.35)
  const roofSlopeLength = Math.hypot(depth / 2 + 0.35, ridgeY - eavesY)
  const roofCenterY = (ridgeY + eavesY) / 2
  const sideDoorFace = depth / 2 - wallThickness / 2

  return (
    <group
      name="HANGAR-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="HANGAR-01-CONCRETE-FOUNDATION"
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
        openings={[hangarDoor]}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
        hidePersonnelDoorLeaf={personnelDoorOpen}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[width / 2 - wallThickness / 2, 0]}
        normal={1}
        openings={rearWindows}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
        hidePersonnelDoorLeaf={personnelDoorOpen}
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
        hidePersonnelDoorLeaf={personnelDoorOpen}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, depth / 2 - wallThickness / 2]}
        normal={1}
        openings={[sideDoor, ...sideWindows]}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
        hidePersonnelDoorLeaf={personnelDoorOpen}
      />
      <SlidingHangarDoors
        opening={hangarDoor}
        wallThickness={wallThickness}
        buildingWidth={width}
        materials={materials}
        doorOpen={loadingDoorOpen}
      />
      <group name="HANGAR-01-SOUTH-PERSONNEL-ENTRY" position={[0, 0, sideDoorFace]}>
        <PersonnelDoor
          axis="x"
          opening={sideDoor}
          normal={1}
          wallThickness={wallThickness}
          materials={materials}
          hideLeaf={personnelDoorOpen}
        />
        <Box
          name="HANGAR-01-SIDE-DOOR-STEP"
          position={[0, 0.09, 0.32]}
          size={[1.8, 0.18, 0.62]}
          material={materials.foundation}
        />
        <Box
          name="HANGAR-01-SIDE-ENTRY-ROAD-CONNECTOR"
          position={[0, 0.07, 5.75]}
          size={[5, 0.14, 11.5]}
          material={materials.concrete}
        />
      </group>

      {[-22, -11, 0, 11, 22].map((x) => (
        <group key={x}>
          {([-1, 1] as const).map((side) => (
            <Box
              key={side}
              name={`HANGAR-01-PORTAL-COLUMN-${x}-${side < 0 ? 'NORTH' : 'SOUTH'}`}
              position={[x, (eavesY + foundationHeight) / 2, side * (depth / 2 + 0.08)]}
              size={[0.34, eavesY - foundationHeight, 0.18]}
              material={materials.frame}
            />
          ))}
        </group>
      ))}

      <Box
        name="HANGAR-01-AIRCRAFT-APRON-CONNECTOR"
        position={[-38.75, 0.06, 0]}
        size={[22.5, 0.12, 34]}
        material={materials.concrete}
      />

      <group name="HANGAR-01-EXTERIOR-ROOF">
      {([-1, 1] as const).map((side) => (
        <GablePanel
          key={side}
          geometry={gableGeometry}
          position={[side * (width / 2 - wallThickness), eavesY, 0]}
          rotation={[0, side < 0 ? -Math.PI / 2 : Math.PI / 2, 0]}
          material={materials.gable}
          visible
        />
      ))}
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`HANGAR-01-ROOF-SLOPE-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[0, roofCenterY, side * depth / 4]}
          size={[width + 0.8, 0.16, roofSlopeLength]}
          rotation={[side * roofPitch, 0, 0]}
          material={materials.roof}
          castShadow
        />
      ))}
      {([-1, 1] as const).map((side) => [-22, -11, 0, 11, 22].map((x) => (
        <Box
          key={`${side}-${x}`}
          name={`HANGAR-01-ROOF-RIB-${side}-${x}`}
          position={[x, roofCenterY + 0.1, side * depth / 4]}
          size={[0.075, 0.075, roofSlopeLength - 0.16]}
          rotation={[side * roofPitch, 0, 0]}
          material={materials.roofRib}
        />
      )))}
      <Box
        name="HANGAR-01-RIDGE-CAP"
        position={[0, ridgeY - 0.06, 0]}
        size={[width + 0.8, 0.16, 0.24]}
        material={materials.frame}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`HANGAR-01-EAVE-BEAM-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[0, eavesY, side * (depth / 2 - 0.08)]}
          size={[width + 0.8, 0.22, 0.22]}
          material={materials.frame}
        />
      ))}
      </group>
      {[-1, 1].map((side) => (
        <Box
          key={side}
          name={`HANGAR-01-BASE-WEATHERING-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[width / 2 - 0.2, 0.58, side * (depth / 2 + 0.01)]}
          size={[0.62, 0.16, 0.025]}
          material={materials.weathering}
        />
      ))}
      <FayidHangarInterior visible={showInterior} />
    </group>
  )
}
