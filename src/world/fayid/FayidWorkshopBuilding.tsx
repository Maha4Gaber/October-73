import { useEffect, useMemo } from 'react'
import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  MeshStandardMaterial,
} from 'three'
import type { FayidFacility } from './FayidMasterplan'
import { FayidWorkshopInterior } from './FayidWorkshopInterior'
import { createFayidExteriorWallMaterial } from './FayidBuildingWallTextures'

type WallAxis = 'x' | 'z'
type Opening = {
  kind: 'door' | 'service-door' | 'window' | 'vent'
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
    plaster: createFayidExteriorWallMaterial({ color: '#bdb49f', roughness: 0.96 }),
    foundation: new MeshStandardMaterial({ color: '#928b7b', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#686d69', roughness: 0.9, metalness: 0.16 }),
    roofRib: new MeshStandardMaterial({ color: '#777b76', roughness: 0.86, metalness: 0.2 }),
    frame: new MeshStandardMaterial({ color: '#515650', roughness: 0.86 }),
    glass: new MeshStandardMaterial({ color: '#777e7a', roughness: 0.78 }),
    door: new MeshStandardMaterial({ color: '#77786f', roughness: 0.94 }),
    doorPanel: new MeshStandardMaterial({ color: '#686c66', roughness: 0.92 }),
    metal: new MeshStandardMaterial({ color: '#4d514c', roughness: 0.88, metalness: 0.18 }),
    weathering: new MeshStandardMaterial({ color: '#aaa18e', roughness: 1 }),
    gable: createFayidExteriorWallMaterial({ color: '#bdb49f', roughness: 0.96, side: DoubleSide }),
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
      throw new Error('WORKSHOP-01 openings must fit inside the exterior walls.')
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
  const offset = normal * (wallThickness / 2 - depth / 2 - inset)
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
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FaceDetail axis={axis} along={-opening.width / 2 + frame / 2} y={(opening.bottom + opening.top) / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={opening.width / 2 - frame / 2} y={(opening.bottom + opening.top) / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.bottom + frame / 2} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={(opening.bottom + opening.top) / 2} width={paneWidth} height={paneHeight} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.09} material={materials.glass} />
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
  const frame = 0.075
  const leafWidth = opening.width - frame * 2
  const leafHeight = height - 0.12
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FaceDetail axis={axis} along={-opening.width / 2 + frame / 2} y={(opening.bottom + opening.top) / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={opening.width / 2 - frame / 2} y={(opening.bottom + opening.top) / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      {!hideLeaf && (
        <>
          <FaceDetail axis={axis} along={0} y={opening.bottom + leafHeight / 2} width={leafWidth} height={leafHeight} depth={0.07} normal={normal} wallThickness={wallThickness} inset={-0.02} material={materials.door} />
          <FaceDetail axis={axis} along={0} y={opening.bottom + leafHeight * 0.58} width={leafWidth * 0.72} height={leafHeight * 0.25} depth={0.025} normal={normal} wallThickness={wallThickness} inset={-0.065} material={materials.doorPanel} />
          <FaceDetail axis={axis} along={opening.width / 2 - 0.17} y={opening.bottom + 1.02} width={0.035} height={0.12} depth={0.04} normal={normal} wallThickness={wallThickness} inset={-0.06} material={materials.metal} />
        </>
      )}
    </group>
  )
}

function ServiceDoor({ width, bottom, top, wallThickness, normal, materials, doorOpen }: {
  width: number
  bottom: number
  top: number
  wallThickness: number
  normal: number
  materials: Materials
  doorOpen: boolean
}) {
  const height = top - bottom
  const leafHeight = height - 0.18
  const leafWidth = width / 2 + 0.08
  return (
    <group name="WORKSHOP-01-SERVICE-DOOR">
      {[-1, 1].map((side) => (
        <group
          key={side}
          position={[side * (doorOpen ? width / 2 + leafWidth / 2 : width / 4), 0, 0]}
        >
          <FaceDetail axis="x" along={0} y={bottom + leafHeight / 2} width={leafWidth} height={leafHeight} depth={0.09} normal={normal} wallThickness={wallThickness} material={materials.door} />
          {[-1, 1].map((ribSide) => (
            <FaceDetail key={ribSide} axis="x" along={ribSide * leafWidth * 0.36} y={bottom + leafHeight / 2} width={0.055} height={leafHeight - 0.12} depth={0.035} normal={normal} wallThickness={wallThickness} material={materials.frame} />
          ))}
          {[0.7, 1.45, 2.2].map((y) => y < leafHeight
            ? <FaceDetail key={y} axis="x" along={0} y={bottom + y} width={leafWidth - 0.08} height={0.045} depth={0.035} normal={normal} wallThickness={wallThickness} material={materials.frame} />
            : null)}
        </group>
      ))}
      {[-1, 1].map((side) => (
        <FaceDetail key={side} axis="x" along={side * (width / 2 + 0.13)} y={(bottom + top) / 2} width={0.16} height={height + 0.14} depth={0.14} normal={normal} wallThickness={wallThickness} inset={-0.015} material={materials.metal} />
      ))}
      <FaceDetail axis="x" along={0} y={top + 0.07} width={width + 0.4} height={0.14} depth={0.14} normal={normal} wallThickness={wallThickness} material={materials.metal} />
      <FaceDetail axis="x" along={0} y={bottom + 0.08} width={width - 0.08} height={0.12} depth={0.06} normal={normal} wallThickness={wallThickness} material={materials.metal} />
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
      <FaceDetail axis={axis} along={0} y={(opening.bottom + opening.top) / 2} width={opening.width - 0.12} height={height - 0.12} depth={0.035} normal={normal} wallThickness={wallThickness} inset={0.08} material={materials.frame} />
      {[-1, 0, 1].map((index) => (
        <FaceDetail
          key={index}
          axis={axis}
          along={0}
          y={(opening.bottom + opening.top) / 2 + index * (height / 4)}
          width={opening.width - 0.22}
          height={0.055}
          depth={0.045}
          normal={normal}
          wallThickness={wallThickness}
          inset={0.025}
          material={materials.metal}
        />
      ))}
    </group>
  )
}

function ExteriorWall({ axis, length, thickness, center, normal, openings, bottom, top, materials, hideDoorLeaves }: {
  axis: WallAxis
  length: number
  thickness: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  bottom: number
  top: number
  materials: Materials
  hideDoorLeaves: boolean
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
        return <Box key={`${panel.center}-${index}`} position={position} size={size} material={materials.plaster} castShadow />
      })}
      {openings.map((opening, index) => {
        if (opening.kind === 'door') {
          return (
            <PersonnelDoor
              key={`door-${index}`}
              axis={axis}
              opening={opening}
              normal={normal}
              wallThickness={thickness}
              materials={materials}
              hideLeaf={hideDoorLeaves}
            />
          )
        }
        if (opening.kind === 'service-door') return null
        return opening.kind === 'window'
          ? <WindowAssembly key={`window-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
          : <VentAssembly key={`vent-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
      })}
      {openings.filter(({ kind }) => kind === 'vent').map((opening) => (
        <FaceDetail
          key={`weathering-${opening.center}`}
          axis={axis}
          along={opening.center}
          y={opening.bottom - 0.12}
          width={0.12}
          height={0.16}
          depth={0.012}
          normal={normal}
          wallThickness={thickness}
          inset={-0.004}
          material={materials.weathering}
        />
      ))}
    </group>
  )
}

function createGableGeometry(width: number, eavesY: number, ridgeY: number, thickness: number): BufferGeometry {
  const halfWidth = width / 2
  const halfThickness = thickness / 2
  const frontLeft: [number, number, number] = [-halfWidth, eavesY, halfThickness]
  const frontRight: [number, number, number] = [halfWidth, eavesY, halfThickness]
  const frontRidge: [number, number, number] = [0, ridgeY, halfThickness]
  const backLeft: [number, number, number] = [-halfWidth, eavesY, -halfThickness]
  const backRight: [number, number, number] = [halfWidth, eavesY, -halfThickness]
  const backRidge: [number, number, number] = [0, ridgeY, -halfThickness]
  const vertices: number[] = []
  const triangle = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    vertices.push(...a, ...b, ...c)
  }
  const quad = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number],
    d: [number, number, number],
  ) => {
    triangle(a, b, c)
    triangle(a, c, d)
  }

  triangle(frontLeft, frontRight, frontRidge)
  triangle(backLeft, backRidge, backRight)
  quad(frontLeft, backLeft, backRidge, frontRidge)
  quad(frontRidge, backRidge, backRight, frontRight)
  quad(frontLeft, frontRidge, frontRight, backLeft)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(vertices, 3))
  geometry.computeVertexNormals()
  return geometry
}

function GablePanel({ width, eavesY, ridgeY, thickness, position, material, visible }: {
  width: number
  eavesY: number
  ridgeY: number
  thickness: number
  position: [number, number, number]
  material: MeshStandardMaterial
  visible: boolean
}) {
  const geometry = useMemo(() => createGableGeometry(width, eavesY, ridgeY, thickness), [width, eavesY, ridgeY, thickness])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} position={position} material={material} visible={visible} castShadow={visible} receiveShadow={false} />
}

function PitchedRoof({ width, depth, eavesY, ridgeY, materials, visible }: {
  width: number
  depth: number
  eavesY: number
  ridgeY: number
  materials: Materials
  visible: boolean
}) {
  const halfDepth = depth / 2
  const rise = ridgeY - eavesY
  const pitch = Math.atan2(rise, halfDepth)
  const slopeLength = Math.hypot(halfDepth, rise)
  const centerY = (eavesY + ridgeY) / 2
  return (
    <group name="WORKSHOP-01-PITCHED-ROOF" visible={visible}>
      {([-1, 1] as const).map((side) => {
        const rotation: [number, number, number] = [side * pitch, 0, 0]
        const centerZ = side * halfDepth / 2
        return (
          <group key={side}>
            <Box
              name={`WORKSHOP-01-ROOF-SLOPE-${side < 0 ? 'NORTH' : 'SOUTH'}`}
              position={[0, centerY, centerZ]}
              size={[width, 0.14, slopeLength]}
              rotation={rotation}
              material={materials.roof}
              castShadow
            />
            {[-8, -4, 0, 4, 8].map((x) => (
              <Box
                key={x}
                position={[x, centerY + 0.08, centerZ]}
                size={[0.035, 0.035, slopeLength - 0.2]}
                rotation={rotation}
                material={materials.roofRib}
              />
            ))}
          </group>
        )
      })}
      <Box
        name="WORKSHOP-01-ROOF-RIDGE-CAP"
        position={[0, ridgeY - 0.015, 0]}
        size={[width, 0.1, 0.2]}
        material={materials.metal}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`WORKSHOP-01-EAVE-BEAM-${side < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[0, eavesY, side * (halfDepth - 0.12)]}
          size={[width, 0.14, 0.14]}
          material={materials.frame}
        />
      ))}
    </group>
  )
}

export function FayidWorkshopBuilding({
  facility,
  showInterior = false,
  serviceDoorOpen = false,
  personnelDoorOpen = false,
}: {
  facility: FayidFacility
  showInterior?: boolean
  serviceDoorOpen?: boolean
  personnelDoorOpen?: boolean
}) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.28
  const foundationHeight = 0.2
  const eavesY = facility.height - 1
  const ridgeY = facility.height - 0.12
  const serviceDoor: Opening = {
    kind: 'service-door',
    center: 0,
    width: 5.6,
    bottom: foundationHeight,
    top: 2.82,
  }
  const personnelDoor: Opening = {
    kind: 'door',
    center: -8,
    width: 1.05,
    bottom: foundationHeight,
    top: 2.42,
  }
  const rearWindows: Opening[] = [-5.2, 5.2].map((center) => ({
    kind: 'window',
    center,
    width: 1.3,
    bottom: 1.95,
    top: 2.65,
  }))
  const sideVents: Opening[] = [
    { kind: 'vent', center: -2.4, width: 1.25, bottom: 2.18, top: 2.72 },
    { kind: 'vent', center: 2.4, width: 1.25, bottom: 2.18, top: 2.72 },
  ]

  return (
    <group
      name="WORKSHOP-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="WORKSHOP-01-FOUNDATION"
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
        hideDoorLeaves={personnelDoorOpen}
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
        hideDoorLeaves={false}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[width / 2 - wallThickness / 2, 0]}
        normal={1}
        openings={sideVents}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
        hideDoorLeaves={false}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[-width / 2 + wallThickness / 2, 0]}
        normal={-1}
        openings={sideVents}
        bottom={foundationHeight}
        top={eavesY}
        materials={materials}
        hideDoorLeaves={false}
      />
      <GablePanel
        width={width}
        eavesY={eavesY}
        ridgeY={ridgeY}
        thickness={wallThickness}
        position={[0, 0, -depth / 2 + wallThickness / 2]}
        material={materials.gable}
        visible
      />
      <GablePanel
        width={width}
        eavesY={eavesY}
        ridgeY={ridgeY}
        thickness={wallThickness}
        position={[0, 0, depth / 2 - wallThickness / 2]}
        material={materials.gable}
        visible
      />
      <PitchedRoof width={width} depth={depth} eavesY={eavesY} ridgeY={ridgeY} materials={materials} visible />
      {[-1, 1].map((xSide) => [-1, 1].map((zSide) => (
        <Box
          key={`${xSide}-${zSide}`}
          name={`WORKSHOP-01-FRAME-${xSide < 0 ? 'WEST' : 'EAST'}-${zSide < 0 ? 'NORTH' : 'SOUTH'}`}
          position={[xSide * (width / 2 - 0.12), eavesY / 2, zSide * (depth / 2 - wallThickness)]}
          size={[0.12, eavesY - foundationHeight, 0.12]}
          material={materials.frame}
        />
      )))}
      <group position={[0, 0, depth / 2 - wallThickness / 2]}>
        <ServiceDoor
          width={serviceDoor.width}
          bottom={serviceDoor.bottom}
          top={serviceDoor.top}
          wallThickness={wallThickness}
          normal={1}
          materials={materials}
          doorOpen={serviceDoorOpen}
        />
      </group>
      <Box
        name="WORKSHOP-01-SERVICE-THRESHOLD"
        position={[0, 0.1, depth / 2 + 0.12]}
        size={[serviceDoor.width + 0.5, 0.2, 0.28]}
        material={materials.concrete}
      />
      <Box
        name="WORKSHOP-01-PERSONNEL-THRESHOLD"
        position={[-8, 0.08, depth / 2 + 0.13]}
        size={[1.3, 0.16, 0.26]}
        material={materials.concrete}
      />
      <Box
        name="WORKSHOP-01-SERVICE-APRON"
        position={[0, 0.075, depth / 2 + 3]}
        size={[8, 0.15, 6]}
        material={materials.concrete}
      />
      <FayidWorkshopInterior visible={showInterior} />
    </group>
  )
}
