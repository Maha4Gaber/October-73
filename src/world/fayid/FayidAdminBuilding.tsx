import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Group, MathUtils, MeshStandardMaterial } from 'three'
import type { FayidFacility } from './FayidMasterplan'
import { FayidAdminInterior } from './FayidAdminInterior'
import { createFayidExteriorWallMaterial } from './FayidBuildingWallTextures'

type WallAxis = 'x' | 'z'
type Opening = {
  kind: 'door' | 'window'
  center: number
  width: number
  sill: number
  head: number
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
  frame: MeshStandardMaterial
  glass: MeshStandardMaterial
  door: MeshStandardMaterial
  doorPanel: MeshStandardMaterial
  metal: MeshStandardMaterial
  weathering: MeshStandardMaterial
}

function createMaterials(): Materials {
  return {
    plaster: createFayidExteriorWallMaterial({ color: '#d2c8b3', roughness: 0.96 }),
    foundation: new MeshStandardMaterial({ color: '#a69b84', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#a59b87', roughness: 1 }),
    frame: new MeshStandardMaterial({ color: '#56564f', roughness: 0.85 }),
    glass: new MeshStandardMaterial({ color: '#777d7a', roughness: 0.72 }),
    door: new MeshStandardMaterial({ color: '#716d5f', roughness: 0.94 }),
    doorPanel: new MeshStandardMaterial({ color: '#817a68', roughness: 0.95 }),
    metal: new MeshStandardMaterial({ color: '#53544e', roughness: 0.88 }),
    weathering: new MeshStandardMaterial({ color: '#aa9e86', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.sill < bottom || opening.head > top) {
      throw new Error('ADMIN-01 openings must fit inside the exterior walls.')
    }
    if (start > cursor) panels.push({ center: (cursor + start) / 2, length: start - cursor, bottom, top })
    if (opening.sill > bottom) {
      panels.push({ center: opening.center, length: opening.width, bottom, top: opening.sill })
    }
    if (opening.head < top) {
      panels.push({ center: opening.center, length: opening.width, bottom: opening.head, top })
    }
    cursor = end
  }
  if (cursor < length / 2) {
    panels.push({ center: (cursor + length / 2) / 2, length: length / 2 - cursor, bottom, top })
  }
  return panels
}

function getSolidSpans(length: number, openings: readonly Opening[]) {
  const spans: { center: number; length: number }[] = []
  let cursor = -length / 2
  for (const opening of [...openings].filter(({ kind }) => kind === 'door').sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start > cursor) spans.push({ center: (cursor + start) / 2, length: start - cursor })
    cursor = end
  }
  if (cursor < length / 2) spans.push({ center: (cursor + length / 2) / 2, length: length / 2 - cursor })
  return spans
}

function Box({ name, position, size, material, castShadow = false }: {
  name?: string
  position: [number, number, number]
  size: [number, number, number]
  material: MeshStandardMaterial
  castShadow?: boolean
}) {
  return (
    <mesh
      name={name}
      position={position}
      material={material}
      castShadow={castShadow}
      receiveShadow={false}
    >
      <boxGeometry args={size} />
    </mesh>
  )
}

function FacadeBox({ axis, along, y, width, height, depth, normal, wallThickness, inset = 0, material }: {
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
  const faceOffset = normal * (wallThickness / 2 - depth / 2 - inset)
  const position: [number, number, number] = axis === 'x'
    ? [along, y, faceOffset]
    : [faceOffset, y, along]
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
  const height = opening.head - opening.sill
  const frameWidth = 0.08
  const paneWidth = opening.width - frameWidth * 2
  const paneHeight = height - frameWidth * 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FacadeBox axis={axis} along={0} y={opening.sill + height / 2} width={frameWidth} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={-opening.width / 2 + frameWidth / 2} y={opening.sill + height / 2} width={frameWidth} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={opening.width / 2 - frameWidth / 2} y={opening.sill + height / 2} width={frameWidth} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={0} y={opening.sill + frameWidth / 2} width={opening.width} height={frameWidth} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={0} y={opening.head - frameWidth / 2} width={opening.width} height={frameWidth} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={0} y={opening.sill + height / 2} width={paneWidth} height={paneHeight} depth={0.045} normal={normal} wallThickness={wallThickness} inset={0.09} material={materials.glass} />
      <FacadeBox axis={axis} along={0} y={opening.sill + height / 2} width={0.035} height={paneHeight} depth={0.025} normal={normal} wallThickness={wallThickness} inset={0.055} material={materials.frame} />
      <FacadeBox axis={axis} along={0} y={opening.sill + height / 2} width={paneWidth} height={0.035} depth={0.025} normal={normal} wallThickness={wallThickness} inset={0.055} material={materials.frame} />
    </group>
  )
}

function DoorAssembly({ axis, opening, normal, wallThickness, materials, doorOpen }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
  doorOpen: boolean
}) {
  const height = opening.head - opening.sill
  const frameWidth = 0.08
  const leafWidth = opening.width - 0.16
  const leafHeight = height - 0.14
  const leafCenterY = opening.sill + height / 2
  const leafPivot = useRef<Group>(null)
  const openRotation = doorOpen
    ? (axis === 'x' ? normal : -normal) * Math.PI / 2
    : 0

  useFrame((_, delta) => {
    if (!leafPivot.current) return
    leafPivot.current.rotation.y = MathUtils.damp(
      leafPivot.current.rotation.y,
      openRotation,
      8,
      Math.min(delta, 0.05),
    )
  })

  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FacadeBox axis={axis} along={-opening.width / 2 + frameWidth / 2} y={leafCenterY} width={frameWidth} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={opening.width / 2 - frameWidth / 2} y={leafCenterY} width={frameWidth} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FacadeBox axis={axis} along={0} y={opening.head - frameWidth / 2} width={opening.width} height={frameWidth} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <group
        ref={leafPivot}
        position={axis === 'x'
          ? [-opening.width / 2 + frameWidth, 0, 0]
          : [0, 0, -opening.width / 2 + frameWidth]}
      >
        <FacadeBox axis={axis} along={leafWidth / 2} y={opening.sill + leafHeight / 2 + 0.03} width={leafWidth} height={leafHeight} depth={0.07} normal={normal} wallThickness={wallThickness} inset={0.015} material={materials.door} />
        {[-1, 1].map((side) => (
          <FacadeBox
            key={side}
            axis={axis}
            along={leafWidth / 2 + side * leafWidth * 0.23}
            y={opening.sill + leafHeight * 0.58}
            width={leafWidth * 0.34}
            height={leafHeight * 0.24}
            depth={0.025}
            normal={normal}
            wallThickness={wallThickness}
            inset={0.055}
            material={materials.doorPanel}
          />
        ))}
        <FacadeBox axis={axis} along={leafWidth - 0.19} y={opening.sill + 1.02} width={0.035} height={0.12} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.055} material={materials.metal} />
      </group>
    </group>
  )
}

function Facade({ axis, length, thickness, center, normal, openings, wallBottom, wallTop, materials, doorOpen }: {
  axis: WallAxis
  length: number
  thickness: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  wallBottom: number
  wallTop: number
  materials: Materials
  doorOpen: boolean
}) {
  const panels = getWallPanels(length, wallBottom, wallTop, openings)
  const bandSpans = getSolidSpans(length, openings)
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
      {bandSpans.map(({ center: along, length: spanLength }) => (
        <FacadeBox
          key={along}
          axis={axis}
          along={along}
          y={wallBottom + 0.21}
          width={spanLength}
          height={0.42}
          depth={0.045}
          normal={normal}
          wallThickness={thickness}
          inset={-0.01}
          material={materials.foundation}
        />
      ))}
      {openings.map((opening, index) => opening.kind === 'window'
        ? <WindowAssembly key={`window-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
        : <DoorAssembly key={`door-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} doorOpen={doorOpen} />)}
      {[-1, 1].map((side) => {
        const along = side * (length / 2 - 1.05)
        const position = axis === 'x'
          ? [along, wallTop - 0.35, normal * (thickness / 2 + 0.003)] as [number, number, number]
          : [normal * (thickness / 2 + 0.003), wallTop - 0.35, along] as [number, number, number]
        const size = axis === 'x'
          ? [0.09, 0.7, 0.01] as [number, number, number]
          : [0.01, 0.7, 0.09] as [number, number, number]
        return <Box key={side} position={position} size={size} material={materials.weathering} />
      })}
    </group>
  )
}

function FlatRoof({ width, depth, wallThickness, wallTop, height, materials }: {
  width: number
  depth: number
  wallThickness: number
  wallTop: number
  height: number
  materials: Materials
}) {
  const parapetHeight = height - wallTop + 0.02
  const parapetCenterY = wallTop - 0.02 + parapetHeight / 2
  return (
    <group>
      <Box
        name="ADMIN-01-ROOF-SLAB"
        position={[0, wallTop - 0.02, 0]}
        size={[width - wallThickness * 2, 0.16, depth - wallThickness * 2]}
        material={materials.roof}
        castShadow
      />
      <Box
        name="ADMIN-01-PARAPET-SOUTH"
        position={[0, parapetCenterY, depth / 2 - wallThickness / 2]}
        size={[width, parapetHeight, wallThickness]}
        material={materials.plaster}
        castShadow
      />
      <Box
        name="ADMIN-01-PARAPET-NORTH"
        position={[0, parapetCenterY, -depth / 2 + wallThickness / 2]}
        size={[width, parapetHeight, wallThickness]}
        material={materials.plaster}
        castShadow
      />
      <Box
        name="ADMIN-01-PARAPET-EAST"
        position={[width / 2 - wallThickness / 2, parapetCenterY, 0]}
        size={[wallThickness, parapetHeight, depth - wallThickness * 2]}
        material={materials.plaster}
        castShadow
      />
      <Box
        name="ADMIN-01-PARAPET-WEST"
        position={[-width / 2 + wallThickness / 2, parapetCenterY, 0]}
        size={[wallThickness, parapetHeight, depth - wallThickness * 2]}
        material={materials.plaster}
        castShadow
      />
    </group>
  )
}

export function FayidAdminBuilding({ facility, showInterior = false, southDoorOpen = false, northDoorOpen = false }: {
  facility: FayidFacility
  showInterior?: boolean
  southDoorOpen?: boolean
  northDoorOpen?: boolean
}) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.32
  const wallBottom = 0.2
  const wallTop = facility.height - 0.38
  const doorHeight = 2.2
  const windows: Opening[] = [-8.2, -4.1, 4.1, 8.2].map((center) => ({
    kind: 'window',
    center,
    width: 1.5,
    sill: 1.15,
    head: 2.35,
  }))
  const southOpenings: Opening[] = [
    { kind: 'door', center: 0, width: 1.4, sill: wallBottom, head: wallBottom + doorHeight },
    ...windows,
  ]
  const northOpenings: Opening[] = [
    { kind: 'door', center: 0, width: 1.15, sill: wallBottom, head: wallBottom + doorHeight },
    ...windows,
  ]
  const sideOpenings: Opening[] = [-3.1, 3.1].map((center) => ({
    kind: 'window',
    center,
    width: 1.5,
    sill: 1.15,
    head: 2.35,
  }))

  return (
    <group
      name="ADMIN-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="ADMIN-01-FOUNDATION"
        position={[0, wallBottom / 2, 0]}
        size={[width, wallBottom, depth]}
        material={materials.foundation}
      />
      <Facade
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, depth / 2 - wallThickness / 2]}
        normal={1}
        openings={southOpenings}
        wallBottom={wallBottom}
        wallTop={wallTop}
        materials={materials}
        doorOpen={southDoorOpen}
      />
      <Facade
        axis="x"
        length={width}
        thickness={wallThickness}
        center={[0, -depth / 2 + wallThickness / 2]}
        normal={-1}
        openings={northOpenings}
        wallBottom={wallBottom}
        wallTop={wallTop}
        materials={materials}
        doorOpen={northDoorOpen}
      />
      <Facade
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[width / 2 - wallThickness / 2, 0]}
        normal={1}
        openings={sideOpenings}
        wallBottom={wallBottom}
        wallTop={wallTop}
        materials={materials}
        doorOpen={false}
      />
      <Facade
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[-width / 2 + wallThickness / 2, 0]}
        normal={-1}
        openings={sideOpenings}
        wallBottom={wallBottom}
        wallTop={wallTop}
        materials={materials}
        doorOpen={false}
      />
      <FlatRoof
        width={width}
        depth={depth}
        wallThickness={wallThickness}
        wallTop={wallTop}
        height={facility.height}
        materials={materials}
      />
      <Box
        name="ADMIN-01-ENTRANCE-UPPER-STEP"
        position={[0, 0.1, depth / 2 + 0.14]}
        size={[2.2, 0.2, 0.28]}
        material={materials.foundation}
      />
      <Box
        name="ADMIN-01-ENTRANCE-LOWER-STEP"
        position={[0, 0.05, depth / 2 + 0.455]}
        size={[2.4, 0.1, 0.35]}
        material={materials.foundation}
      />
      {[-1, 1].map((side) => (
        <mesh
          key={side}
          name={`ADMIN-01-DRAIN-${side === -1 ? 'WEST' : 'EAST'}`}
          position={[side * (width / 2 - 0.1), 1.95, depth / 2 - 0.07]}
          castShadow={false}
          receiveShadow={false}
          material={materials.metal}
        >
          <cylinderGeometry args={[0.045, 0.045, 2.7, 6]} />
        </mesh>
      ))}
      <FayidAdminInterior visible={showInterior} />
    </group>
  )
}
