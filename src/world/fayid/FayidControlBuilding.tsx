import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import type { FayidFacility } from './FayidMasterplan'
import { createFayidExteriorWallMaterial } from './FayidBuildingWallTextures'

type FaceAxis = 'x' | 'z'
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
  plinth: MeshStandardMaterial
  roof: MeshStandardMaterial
  frame: MeshStandardMaterial
  glass: MeshStandardMaterial
  door: MeshStandardMaterial
  doorPanel: MeshStandardMaterial
  metal: MeshStandardMaterial
  weathering: MeshStandardMaterial
  lintel: MeshStandardMaterial
}

function createMaterials(): Materials {
  return {
    plaster: createFayidExteriorWallMaterial({ color: '#cec3ac', roughness: 0.96 }),
    plinth: new MeshStandardMaterial({ color: '#a69b84', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#a59b87', roughness: 1 }),
    frame: new MeshStandardMaterial({ color: '#56564f', roughness: 0.85 }),
    glass: new MeshStandardMaterial({ color: '#777d7a', roughness: 0.72 }),
    door: new MeshStandardMaterial({ color: '#716d5f', roughness: 0.94 }),
    doorPanel: new MeshStandardMaterial({ color: '#817a68', roughness: 0.95 }),
    metal: new MeshStandardMaterial({ color: '#53544e', roughness: 0.88 }),
    weathering: new MeshStandardMaterial({ color: '#b0a58e', roughness: 1 }),
    lintel: new MeshStandardMaterial({ color: '#b6ab95', roughness: 1 }),
  }
}

function splitWall(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.sill < bottom || opening.head > top) {
      throw new Error('CONTROL-01 openings must fit inside the exterior walls.')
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

function solidSpans(length: number, openings: readonly Opening[]) {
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

function Box({ name, position, size, material }: {
  name?: string
  position: [number, number, number]
  size: [number, number, number]
  material: MeshStandardMaterial
}) {
  return (
    <mesh
      name={name}
      position={position}
      material={material}
      castShadow={false}
      receiveShadow={false}
    >
      <boxGeometry args={size} />
    </mesh>
  )
}

function FaceDetail({ axis, along, y, width, height, depth, normal, wallThickness, inset = 0, material }: {
  axis: FaceAxis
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
  axis: FaceAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
}) {
  const height = opening.head - opening.sill
  const frame = 0.075
  const paneWidth = opening.width - frame * 2
  const paneHeight = height - frame * 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FaceDetail axis={axis} along={-opening.width / 2 + frame / 2} y={opening.sill + height / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={opening.width / 2 - frame / 2} y={opening.sill + height / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.sill + frame / 2} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.head - frame / 2} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.sill + height / 2} width={paneWidth} height={paneHeight} depth={0.045} normal={normal} wallThickness={wallThickness} inset={0.09} material={materials.glass} />
      <FaceDetail axis={axis} along={0} y={opening.sill + height / 2} width={0.035} height={paneHeight} depth={0.025} normal={normal} wallThickness={wallThickness} inset={0.055} material={materials.frame} />
    </group>
  )
}

function DoorAssembly({ axis, opening, normal, wallThickness, materials }: {
  axis: FaceAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
}) {
  const height = opening.head - opening.sill
  const frame = 0.08
  const leafWidth = opening.width - frame * 2
  const leafHeight = height - 0.14
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      <FaceDetail axis={axis} along={-opening.width / 2 + frame / 2} y={opening.sill + height / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={opening.width / 2 - frame / 2} y={opening.sill + height / 2} width={frame} height={height} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.head - frame / 2} width={opening.width} height={frame} depth={0.08} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      <FaceDetail axis={axis} along={0} y={opening.sill + height / 2} width={leafWidth} height={leafHeight} depth={0.07} normal={normal} wallThickness={wallThickness} inset={0.015} material={materials.door} />
      {[-1, 1].map((side) => (
        <FaceDetail
          key={side}
          axis={axis}
          along={side * leafWidth * 0.23}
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
      <FaceDetail axis={axis} along={opening.width / 2 - 0.17} y={opening.sill + 1.02} width={0.035} height={0.12} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.055} material={materials.metal} />
    </group>
  )
}

function ExteriorWall({ axis, length, thickness, center, normal, openings, bottom, top, materials }: {
  axis: FaceAxis
  length: number
  thickness: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  bottom: number
  top: number
  materials: Materials
}) {
  const panels = splitWall(length, bottom, top, openings)
  const bands = solidSpans(length, openings)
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
      {bands.map(({ center: along, length: span }) => (
        <FaceDetail
          key={along}
          axis={axis}
          along={along}
          y={bottom + 0.19}
          width={span}
          height={0.38}
          depth={0.045}
          normal={normal}
          wallThickness={thickness}
          inset={-0.01}
          material={materials.plinth}
        />
      ))}
      {openings.map((opening, index) => opening.kind === 'window'
        ? <WindowAssembly key={`window-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />
        : <DoorAssembly key={`door-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} />)}
      {[-1, 1].map((side) => {
        const along = side * (length / 2 - 0.75)
        const position: [number, number, number] = axis === 'x'
          ? [along, top - 0.34, normal * (thickness / 2 + 0.003)]
          : [normal * (thickness / 2 + 0.003), top - 0.34, along]
        const size: [number, number, number] = axis === 'x'
          ? [0.075, 0.68, 0.01]
          : [0.01, 0.68, 0.075]
        return <Box key={side} position={position} size={size} material={materials.weathering} />
      })}
    </group>
  )
}

function Roof({ width, depth, thickness, wallTop, height, materials }: {
  width: number
  depth: number
  thickness: number
  wallTop: number
  height: number
  materials: Materials
}) {
  const parapetHeight = height - wallTop + 0.02
  const parapetY = wallTop - 0.02 + parapetHeight / 2
  return (
    <group>
      <Box
        name="CONTROL-01-ROOF-SLAB"
        position={[0, wallTop - 0.02, 0]}
        size={[width - thickness * 2, 0.16, depth - thickness * 2]}
        material={materials.roof}
      />
      <Box
        name="CONTROL-01-PARAPET-NORTH"
        position={[0, parapetY, -depth / 2 + thickness / 2]}
        size={[width, parapetHeight, thickness]}
        material={materials.plaster}
      />
      <Box
        name="CONTROL-01-PARAPET-SOUTH"
        position={[0, parapetY, depth / 2 - thickness / 2]}
        size={[width, parapetHeight, thickness]}
        material={materials.plaster}
      />
      <Box
        name="CONTROL-01-PARAPET-EAST"
        position={[width / 2 - thickness / 2, parapetY, 0]}
        size={[thickness, parapetHeight, depth - thickness * 2]}
        material={materials.plaster}
      />
      <Box
        name="CONTROL-01-PARAPET-WEST"
        position={[-width / 2 + thickness / 2, parapetY, 0]}
        size={[thickness, parapetHeight, depth - thickness * 2]}
        material={materials.plaster}
      />
    </group>
  )
}

export function FayidControlBuilding({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const thickness = 0.3
  const bottom = 0.18
  const top = facility.height - 0.42
  const frontWindows: Opening[] = [-4.15, -1.38, 1.38, 4.15].map((center) => ({
    kind: 'window',
    center,
    width: 1.55,
    sill: 1.5,
    head: 2.9,
  }))
  const sideWindow: Opening = {
    kind: 'window',
    center: -1.55,
    width: 1.35,
    sill: 1.5,
    head: 2.9,
  }
  const northOpenings = frontWindows
  const southOpenings: Opening[] = [
    { kind: 'door', center: 0, width: 1.2, sill: bottom, head: 2.35 },
  ]
  const eastOpenings = [sideWindow]
  const westOpenings: Opening[] = [
    sideWindow,
    { kind: 'door', center: 2.2, width: 1.0, sill: bottom, head: 2.25 },
  ]

  return (
    <group
      name="CONTROL-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="CONTROL-01-FOUNDATION"
        position={[0, bottom / 2, 0]}
        size={[width, bottom, depth]}
        material={materials.plinth}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={thickness}
        center={[0, -depth / 2 + thickness / 2]}
        normal={-1}
        openings={northOpenings}
        bottom={bottom}
        top={top}
        materials={materials}
      />
      <ExteriorWall
        axis="x"
        length={width}
        thickness={thickness}
        center={[0, depth / 2 - thickness / 2]}
        normal={1}
        openings={southOpenings}
        bottom={bottom}
        top={top}
        materials={materials}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={thickness}
        center={[width / 2 - thickness / 2, 0]}
        normal={1}
        openings={eastOpenings}
        bottom={bottom}
        top={top}
        materials={materials}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={thickness}
        center={[-width / 2 + thickness / 2, 0]}
        normal={-1}
        openings={westOpenings}
        bottom={bottom}
        top={top}
        materials={materials}
      />
      <Box
        name="CONTROL-01-AIRFIELD-WINDOW-LINTEL"
        position={[0, 3.04, -depth / 2 + 0.06]}
        size={[9.6, 0.2, 0.12]}
        material={materials.lintel}
      />
      <Roof
        width={width}
        depth={depth}
        thickness={thickness}
        wallTop={top}
        height={facility.height}
        materials={materials}
      />
      <Box
        name="CONTROL-01-ENTRY-STEP"
        position={[0, 0.09, depth / 2 + 0.2]}
        size={[1.8, 0.18, 0.4]}
        material={materials.plinth}
      />
    </group>
  )
}
