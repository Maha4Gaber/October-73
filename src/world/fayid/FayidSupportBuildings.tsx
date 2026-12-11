import { useEffect, useMemo } from 'react'
import { MeshStandardMaterial } from 'three'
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
  wall: MeshStandardMaterial
  foundation: MeshStandardMaterial
  roof: MeshStandardMaterial
  frame: MeshStandardMaterial
  glass: MeshStandardMaterial
  door: MeshStandardMaterial
  metal: MeshStandardMaterial
  tank: MeshStandardMaterial
}

export const FAYID_WATER_TOWER_LAYOUT = {
  tankRadius: 3.25,
  tankHeight: 2.35,
  tankCenterY: 5.375,
  capHeight: 0.12,
  supportOffset: 2.55,
  supportWidth: 0.18,
  supportBaseY: 0.2,
  supportTopY: 4.2,
  footingSize: 0.65,
  footingHeight: 0.2,
  braceWidth: 0.12,
} as const

export const FAYID_GUARD_POST_LAYOUT = {
  wallThickness: 0.22,
  foundationHeight: 0.22,
  wallTop: 2.45,
  roofCenterY: 2.5,
  roofThickness: 0.16,
  parapetHeight: 0.22,
  door: {
    kind: 'door',
    center: 0,
    width: 0.95,
    bottom: 0.22,
    top: 2.25,
  },
  windows: [
    { kind: 'window', center: -1.55, width: 0.9, bottom: 1.28, top: 2.14 },
    { kind: 'window', center: 1.55, width: 0.9, bottom: 1.28, top: 2.14 },
  ],
} as const satisfies {
  wallThickness: number
  foundationHeight: number
  wallTop: number
  roofCenterY: number
  roofThickness: number
  parapetHeight: number
  door: Opening
  windows: readonly Opening[]
}

function createMaterials(): Materials {
  return {
    wall: createFayidExteriorWallMaterial({ color: '#c4baa3', roughness: 0.97 }),
    foundation: new MeshStandardMaterial({ color: '#918c7e', roughness: 1 }),
    roof: new MeshStandardMaterial({ color: '#928b7a', roughness: 0.98 }),
    frame: new MeshStandardMaterial({ color: '#555b55', roughness: 0.88 }),
    glass: new MeshStandardMaterial({ color: '#737a75', roughness: 0.84 }),
    door: new MeshStandardMaterial({ color: '#706d61', roughness: 0.94 }),
    metal: new MeshStandardMaterial({ color: '#4f554f', roughness: 0.9 }),
    tank: new MeshStandardMaterial({ color: '#777a72', roughness: 0.92, metalness: 0.08 }),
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

function getWallPanels(length: number, bottom: number, top: number, openings: readonly Opening[]): WallPanel[] {
  const panels: WallPanel[] = []
  let cursor = -length / 2
  for (const opening of [...openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (start < cursor || end > length / 2 || opening.bottom < bottom || opening.top > top) {
      throw new Error('GUARD-01 openings must fit inside the exterior walls.')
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

function GuardWindow({ axis, opening, normal, materials }: {
  axis: WallAxis
  opening: Opening
  normal: number
  materials: Materials
}) {
  const frame = 0.075
  const height = opening.top - opening.bottom
  const centerY = (opening.bottom + opening.top) / 2
  return (
    <group position={axis === 'x' ? [opening.center, 0, 0] : [0, 0, opening.center]}>
      {[-1, 1].map((side) => (
        <FaceDetail
          key={`side-${side}`}
          axis={axis}
          along={side * (opening.width / 2 - frame / 2)}
          y={centerY}
          width={frame}
          height={height}
          depth={0.08}
          normal={normal}
          wallThickness={FAYID_GUARD_POST_LAYOUT.wallThickness}
          material={materials.frame}
        />
      ))}
      {[-1, 1].map((side) => (
        <FaceDetail
          key={`rail-${side}`}
          axis={axis}
          along={0}
          y={centerY + side * (height / 2 - frame / 2)}
          width={opening.width}
          height={frame}
          depth={0.08}
          normal={normal}
          wallThickness={FAYID_GUARD_POST_LAYOUT.wallThickness}
          material={materials.frame}
        />
      ))}
      <FaceDetail
        axis={axis}
        along={0}
        y={centerY}
        width={opening.width - frame * 2}
        height={height - frame * 2}
        depth={0.04}
        normal={normal}
        wallThickness={FAYID_GUARD_POST_LAYOUT.wallThickness}
        inset={-0.08}
        material={materials.glass}
      />
    </group>
  )
}

function GuardDoor({ normal, materials }: {
  normal: number
  materials: Materials
}) {
  const { door, wallThickness } = FAYID_GUARD_POST_LAYOUT
  const frame = 0.08
  const height = door.top - door.bottom
  return (
    <group position={[door.center, 0, 0]}>
      {[-1, 1].map((side) => (
        <FaceDetail
          key={side}
          axis="x"
          along={side * (door.width / 2 - frame / 2)}
          y={door.bottom + height / 2}
          width={frame}
          height={height}
          depth={0.09}
          normal={normal}
          wallThickness={wallThickness}
          material={materials.frame}
        />
      ))}
      <FaceDetail
        axis="x"
        along={0}
        y={door.top - frame / 2}
        width={door.width}
        height={frame}
        depth={0.09}
        normal={normal}
        wallThickness={wallThickness}
        material={materials.frame}
      />
      <FaceDetail
        axis="x"
        along={0}
        y={door.bottom + height / 2}
        width={door.width - frame * 2}
        height={height - 0.12}
        depth={0.07}
        normal={normal}
        wallThickness={wallThickness}
        material={materials.door}
      />
      <FaceDetail
        axis="x"
        along={0}
        y={door.bottom + 0.72}
        width={door.width - 0.2}
        height={0.045}
        depth={0.04}
        normal={normal}
        wallThickness={wallThickness}
        inset={0.06}
        material={materials.frame}
      />
    </group>
  )
}

function GuardWall({ axis, length, center, normal, openings, materials }: {
  axis: WallAxis
  length: number
  center: [number, number]
  normal: number
  openings: readonly Opening[]
  materials: Materials
}) {
  const { foundationHeight, wallThickness, wallTop } = FAYID_GUARD_POST_LAYOUT
  const panels = getWallPanels(length, foundationHeight, wallTop, openings)
  return (
    <group position={[center[0], 0, center[1]]}>
      {panels.map((panel, index) => {
        const height = panel.top - panel.bottom
        const position: [number, number, number] = axis === 'x'
          ? [panel.center, (panel.bottom + panel.top) / 2, 0]
          : [0, (panel.bottom + panel.top) / 2, panel.center]
        const size: [number, number, number] = axis === 'x'
          ? [panel.length, height, wallThickness]
          : [wallThickness, height, panel.length]
        return <Box key={`${panel.center}-${index}`} position={position} size={size} material={materials.wall} />
      })}
      {openings.map((opening, index) => opening.kind === 'window'
        ? <GuardWindow key={`window-${index}`} axis={axis} opening={opening} normal={normal} materials={materials} />
        : <GuardDoor key={`door-${index}`} normal={normal} materials={materials} />)}
    </group>
  )
}

export function FayidWaterTower({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const layout = FAYID_WATER_TOWER_LAYOUT
  const braceLength = Math.hypot(layout.supportOffset * 2, layout.supportTopY - layout.supportBaseY)
  const braceAngle = Math.atan2(layout.supportOffset * 2, layout.supportTopY - layout.supportBaseY)
  const tankBottom = layout.tankCenterY - layout.tankHeight / 2

  return (
    <group
      name="WATER-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      {[-1, 1].flatMap((xSide) => [-1, 1].map((zSide) => (
        <group key={`${xSide}-${zSide}`}>
          <Box
            name={`WATER-01-FOOTING-${xSide}-${zSide}`}
            position={[
              xSide * layout.supportOffset,
              layout.footingHeight / 2,
              zSide * layout.supportOffset,
            ]}
            size={[layout.footingSize, layout.footingHeight, layout.footingSize]}
            material={materials.foundation}
          />
          <Box
            name={`WATER-01-SUPPORT-${xSide}-${zSide}`}
            position={[
              xSide * layout.supportOffset,
              (layout.supportBaseY + layout.supportTopY) / 2,
              zSide * layout.supportOffset,
            ]}
            size={[
              layout.supportWidth,
              layout.supportTopY - layout.supportBaseY,
              layout.supportWidth,
            ]}
            material={materials.metal}
          />
        </group>
      )))}
      {[-1, 1].map((zSide) => [-1, 1].map((direction) => (
        <Box
          key={`brace-z-${zSide}-${direction}`}
          name={`WATER-01-CROSS-BRACE-Z-${zSide}-${direction}`}
          position={[0, (layout.supportBaseY + layout.supportTopY) / 2, zSide * layout.supportOffset]}
          size={[layout.braceWidth, braceLength, layout.braceWidth]}
          rotation={[0, 0, direction * braceAngle]}
          material={materials.metal}
        />
      )))}
      {[-1, 1].map((xSide) => [-1, 1].map((direction) => (
        <Box
          key={`brace-x-${xSide}-${direction}`}
          name={`WATER-01-CROSS-BRACE-X-${xSide}-${direction}`}
          position={[xSide * layout.supportOffset, (layout.supportBaseY + layout.supportTopY) / 2, 0]}
          size={[layout.braceWidth, braceLength, layout.braceWidth]}
          rotation={[direction * braceAngle, 0, 0]}
          material={materials.metal}
        />
      )))}
      <mesh
        name="WATER-01-RAISED-TANK"
        position={[0, layout.tankCenterY, 0]}
        material={materials.tank}
        castShadow={false}
        receiveShadow={false}
      >
        <cylinderGeometry args={[layout.tankRadius, layout.tankRadius, layout.tankHeight, 16]} />
      </mesh>
      <mesh
        name="WATER-01-TANK-CAP"
        position={[0, tankBottom + layout.tankHeight + layout.capHeight / 2, 0]}
        material={materials.metal}
        castShadow={false}
        receiveShadow={false}
      >
        <cylinderGeometry args={[layout.tankRadius + 0.08, layout.tankRadius + 0.08, layout.capHeight, 16]} />
      </mesh>
    </group>
  )
}

export function FayidGuardPost({ facility }: { facility: FayidFacility }) {
  const materials = useMemo(() => createMaterials(), [])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])

  const [width, depth] = facility.footprint
  const layout = FAYID_GUARD_POST_LAYOUT
  const parapetY = facility.height - layout.parapetHeight / 2
  const frontOpenings = [layout.door, ...layout.windows]

  return (
    <group
      name="GUARD-01"
      position={[facility.center[0], 0, facility.center[1]]}
      rotation={[0, facility.rotation, 0]}
      dispose={null}
    >
      <Box
        name="GUARD-01-FOUNDATION"
        position={[0, layout.foundationHeight / 2, 0]}
        size={[width, layout.foundationHeight, depth]}
        material={materials.foundation}
      />
      {([-1, 1] as const).map((side) => (
        <GuardWall
          key={side}
          axis="x"
          length={width}
          center={[0, side * (depth / 2 - layout.wallThickness / 2)]}
          normal={side}
          openings={side > 0 ? frontOpenings : []}
          materials={materials}
        />
      ))}
      {([-1, 1] as const).map((side) => (
        <GuardWall
          key={`end-${side}`}
          axis="z"
          length={depth}
          center={[side * (width / 2 - layout.wallThickness / 2), 0]}
          normal={side}
          openings={[]}
          materials={materials}
        />
      ))}
      <Box
        name="GUARD-01-ROOF-SLAB"
        position={[0, layout.roofCenterY, 0]}
        size={[width - layout.wallThickness * 2, layout.roofThickness, depth - layout.wallThickness * 2]}
        material={materials.roof}
      />
      <Box
        name="GUARD-01-PARAPET-NORTH"
        position={[0, parapetY, -depth / 2 + layout.wallThickness / 2]}
        size={[width, layout.parapetHeight, layout.wallThickness]}
        material={materials.wall}
      />
      <Box
        name="GUARD-01-PARAPET-SOUTH"
        position={[0, parapetY, depth / 2 - layout.wallThickness / 2]}
        size={[width, layout.parapetHeight, layout.wallThickness]}
        material={materials.wall}
      />
      {([-1, 1] as const).map((side) => (
        <Box
          key={side}
          name={`GUARD-01-PARAPET-${side < 0 ? 'WEST' : 'EAST'}`}
          position={[side * (width / 2 - layout.wallThickness / 2), parapetY, 0]}
          size={[layout.wallThickness, layout.parapetHeight, depth - layout.wallThickness * 2]}
          material={materials.wall}
        />
      ))}
      <Box
        name="GUARD-01-ENTRY-STEP"
        position={[0, layout.foundationHeight / 2, depth / 2 + 0.14]}
        size={[1.3, layout.foundationHeight, 0.28]}
        material={materials.foundation}
      />
    </group>
  )
}
