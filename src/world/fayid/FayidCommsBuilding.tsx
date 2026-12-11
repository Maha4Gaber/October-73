import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
import type { FayidFacility } from './FayidMasterplan'
import { FayidCommsInterior } from './FayidCommsInterior'
import { createFayidExteriorWallMaterial } from './FayidBuildingWallTextures'

type WallAxis = 'x' | 'z'
type Opening = {
  kind: 'door' | 'window' | 'vent'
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
  frame: MeshStandardMaterial
  glass: MeshStandardMaterial
  door: MeshStandardMaterial
  metal: MeshStandardMaterial
  vent: MeshStandardMaterial
  conduit: MeshStandardMaterial
  serviceBox: MeshStandardMaterial
  weathering: MeshStandardMaterial
}

function createMaterials(): Materials {
  return {
    plaster: createFayidExteriorWallMaterial({ color: '#c0b49a', roughness: 0.98 }),
    foundation: new MeshStandardMaterial({ color: '#918c7e', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#9b927f', roughness: 1 }),
    frame: new MeshStandardMaterial({ color: '#565951', roughness: 0.9 }),
    glass: new MeshStandardMaterial({ color: '#737b77', roughness: 0.85 }),
    door: new MeshStandardMaterial({ color: '#555b56', roughness: 0.9, metalness: 0.08 }),
    metal: new MeshStandardMaterial({ color: '#4e554f', roughness: 0.88, metalness: 0.12 }),
    vent: new MeshStandardMaterial({ color: '#454a45', roughness: 0.92 }),
    conduit: new MeshStandardMaterial({ color: '#62645d', roughness: 0.9, metalness: 0.08 }),
    serviceBox: new MeshStandardMaterial({ color: '#77766b', roughness: 0.92, metalness: 0.08 }),
    weathering: new MeshStandardMaterial({ color: '#aaa08a', roughness: 1 }),
  }
}

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('COMMS-01 openings must fit inside the exterior walls.')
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

function Box({ name, position, size, material, visible = true, castShadow = false }: {
  name?: string
  position: [number, number, number]
  size: [number, number, number]
  material: MeshStandardMaterial
  visible?: boolean
  castShadow?: boolean
}) {
  return (
    <mesh
      name={name}
      position={position}
      material={material}
      visible={visible}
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

function OpeningDetail({ axis, opening, normal, wallThickness, materials, doorOpen }: {
  axis: WallAxis
  opening: Opening
  normal: number
  wallThickness: number
  materials: Materials
  doorOpen: boolean
}) {
  const height = opening.top - opening.bottom
  const centerY = (opening.bottom + opening.top) / 2

  if (opening.kind === 'vent') {
    return (
      <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
        <FaceDetail axis={axis} along={0} y={centerY} width={opening.width - 0.1} height={height - 0.1} depth={0.06} normal={normal} wallThickness={wallThickness} material={materials.vent} />
        {[-1, 0, 1].map((index) => (
          <FaceDetail
            key={index}
            axis={axis}
            along={0}
            y={centerY + index * 0.12}
            width={opening.width - 0.12}
            height={0.035}
            depth={0.04}
            normal={normal}
            wallThickness={wallThickness}
            inset={0.045}
            material={materials.metal}
          />
        ))}
      </group>
    )
  }

  if (opening.kind === 'door') {
    const frame = 0.075
    const doorLeafRotation = doorOpen
      ? (axis === 'z' ? -normal : normal) * Math.PI / 2
      : 0
    const leafCenter = opening.width / 2
    return (
      <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
        {[-1, 1].map((side) => (
          <FaceDetail key={side} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={centerY} width={frame} height={height} depth={0.09} normal={normal} wallThickness={wallThickness} material={materials.frame} />
        ))}
        <FaceDetail axis={axis} along={0} y={opening.top - frame / 2} width={opening.width} height={frame} depth={0.09} normal={normal} wallThickness={wallThickness} material={materials.frame} />
        <group
          position={axis === 'x' ? [-opening.width / 2, 0, 0] : [0, 0, -opening.width / 2]}
          rotation={[0, doorLeafRotation, 0]}
        >
          <FaceDetail axis={axis} along={leafCenter} y={opening.bottom + (height - 0.14) / 2} width={opening.width - frame * 2} height={height - 0.14} depth={0.07} normal={normal} wallThickness={wallThickness} inset={0.01} material={materials.door} />
          <FaceDetail axis={axis} along={leafCenter} y={opening.bottom + 0.72} width={opening.width - 0.2} height={0.04} depth={0.035} normal={normal} wallThickness={wallThickness} inset={0.06} material={materials.frame} />
          <FaceDetail axis={axis} along={leafCenter + opening.width * 0.24} y={opening.bottom + 1.08} width={0.035} height={0.13} depth={0.04} normal={normal} wallThickness={wallThickness} inset={0.06} material={materials.metal} />
        </group>
      </group>
    )
  }

  const frame = 0.065
  const paneWidth = opening.width - frame * 2
  const paneHeight = height - frame * 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail key={side} axis={axis} along={side * (opening.width / 2 - frame / 2)} y={centerY} width={frame} height={height} depth={0.075} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      {[-1, 1].map((side) => (
        <FaceDetail key={`rail-${side}`} axis={axis} along={0} y={centerY + side * (height / 2 - frame / 2)} width={opening.width} height={frame} depth={0.075} normal={normal} wallThickness={wallThickness} material={materials.frame} />
      ))}
      <FaceDetail axis={axis} along={0} y={centerY} width={paneWidth} height={paneHeight} depth={0.04} normal={normal} wallThickness={wallThickness} inset={-0.07} material={materials.glass} />
      <FaceDetail axis={axis} along={0} y={centerY} width={0.035} height={paneHeight} depth={0.035} normal={normal} wallThickness={wallThickness} inset={-0.025} material={materials.frame} />
    </group>
  )
}

function ExteriorWall({ axis, length, thickness, center, normal, openings, bottom, top, materials, doorOpen = false }: {
  axis: WallAxis
  length: number
  thickness: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  bottom: number
  top: number
  materials: Materials
  doorOpen?: boolean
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
      {openings.map((opening, index) => (
        <OpeningDetail key={`${opening.kind}-${index}`} axis={axis} opening={opening} normal={normal} wallThickness={thickness} materials={materials} doorOpen={doorOpen} />
      ))}
    </group>
  )
}

export function FayidCommsBuilding({ facility, showInterior = false, doorOpen = false }: {
  facility: FayidFacility
  showInterior?: boolean
  doorOpen?: boolean
}) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const wallThickness = 0.28
  const foundationHeight = 0.22
  const wallTop = facility.height - 0.38
  const door: Opening = {
    kind: 'door',
    center: 0,
    width: 1.05,
    bottom: foundationHeight,
    top: 2.34,
  }
  const frontWindows: Opening[] = [-2.25, 2.25].map((center) => ({
    kind: 'window',
    center,
    width: 0.82,
    bottom: 1.64,
    top: 2.3,
  }))
  const backWindow: Opening = {
    kind: 'window',
    center: 0,
    width: 1.15,
    bottom: 1.62,
    top: 2.32,
  }
  const sideOpenings: Opening[] = [
    { kind: 'window', center: -1.65, width: 0.95, bottom: 1.62, top: 2.32 },
    { kind: 'vent', center: 1.65, width: 0.75, bottom: 2.52, top: 2.84 },
  ]

  return (
    <group
      name="COMMS-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="COMMS-01-FOUNDATION"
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
        openings={[door, ...frontWindows]}
        bottom={foundationHeight}
        top={wallTop}
        materials={materials}
        doorOpen={doorOpen}
      />
      <ExteriorWall
        axis="z"
        length={depth}
        thickness={wallThickness}
        center={[width / 2 - wallThickness / 2, 0]}
        normal={1}
        openings={[backWindow]}
        bottom={foundationHeight}
        top={wallTop}
        materials={materials}
      />
      {([-1, 1] as const).map((side) => (
        <ExteriorWall
          key={side}
          axis="x"
          length={width}
          thickness={wallThickness}
          center={[0, side * (depth / 2 - wallThickness / 2)]}
          normal={side}
          openings={sideOpenings}
          bottom={foundationHeight}
          top={wallTop}
          materials={materials}
        />
      ))}
      <Box
        name="COMMS-01-ROOF-SLAB"
        position={[0, wallTop + 0.02, 0]}
        size={[width - wallThickness * 2, 0.12, depth - wallThickness * 2]}
        material={materials.roof}
        castShadow
      />
      {([
        { name: 'NORTH', x: 0, z: -depth / 2 + wallThickness / 2, size: [width, 0.38, wallThickness] },
        { name: 'SOUTH', x: 0, z: depth / 2 - wallThickness / 2, size: [width, 0.38, wallThickness] },
        { name: 'EAST', x: width / 2 - wallThickness / 2, z: 0, size: [wallThickness, 0.38, depth - wallThickness * 2] },
        { name: 'WEST', x: -width / 2 + wallThickness / 2, z: 0, size: [wallThickness, 0.38, depth - wallThickness * 2] },
      ] as const).map(({ name, x, z, size }) => (
        <Box
          key={name}
          name={`COMMS-01-ROOF-PARAPET-${name}`}
          position={[x, facility.height - 0.19, z]}
          size={[...size]}
          material={materials.plaster}
          castShadow
        />
      ))}

      <group name="COMMS-01-ENTRY">
        <Box
          name="COMMS-01-ENTRY-STEP"
          position={[-width / 2 - 0.18, 0.09, 0]}
          size={[0.38, 0.18, 1.45]}
          material={materials.foundation}
        />
      </group>

      <group name="COMMS-01-EXTERNAL-CABLE-RUN">
        <Box
          name="COMMS-01-WEST-CABLE-CONDUIT"
          position={[-width / 2 - 0.045, 2.82, 0]}
          size={[0.07, 0.07, depth - 0.55]}
          material={materials.conduit}
        />
        <Box
          name="COMMS-01-NORTH-CABLE-CONDUIT"
          position={[-0.2, 2.82, -depth / 2 - 0.045]}
          size={[width - 1.2, 0.07, 0.07]}
          material={materials.conduit}
        />
        <Box
          name="COMMS-01-WEST-CABLE-DROP"
          position={[-width / 2 - 0.045, 1.55, -depth / 2 + 0.43]}
          size={[0.07, 2.5, 0.07]}
          material={materials.conduit}
        />
        <Box
          name="COMMS-01-WALL-SERVICE-BOX"
          position={[-width / 2 - 0.105, 1.55, -depth / 2 + 0.43]}
          size={[0.12, 0.52, 0.42]}
          material={materials.serviceBox}
        />
      </group>

      <FayidCommsInterior visible={showInterior} />

      <Box
        name="COMMS-01-BASE-WEATHERING"
        position={[width / 2 + 0.008, 0.36, depth / 2 - 0.65]}
        size={[0.016, 0.12, 0.48]}
        material={materials.weathering}
      />
    </group>
  )
}
