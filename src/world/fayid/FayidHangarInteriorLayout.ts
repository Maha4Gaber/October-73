export type FayidHangarCollider = {
  id: string
  center: readonly [x: number, z: number]
  size: readonly [width: number, depth: number]
}

export type FayidHangarWall = {
  id: string
  axis: 'x' | 'z'
  center: readonly [x: number, z: number]
  length: number
  thickness: number
  openings: readonly { center: number; width: number }[]
}

export function getFayidHangarWallSegments(wall: FayidHangarWall) {
  const segments: { center: number; length: number }[] = []
  let cursor = -wall.length / 2
  for (const opening of [...wall.openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (opening.width <= 0 || start < cursor || end > wall.length / 2) {
      throw new Error(`HANGAR-01 opening does not fit wall ${wall.id}.`)
    }
    if (start > cursor) segments.push({ center: (cursor + start) / 2, length: start - cursor })
    cursor = end
  }
  if (cursor < wall.length / 2) {
    segments.push({ center: (cursor + wall.length / 2) / 2, length: wall.length / 2 - cursor })
  }
  return segments
}

export const FAYID_HANGAR_INTERIOR_LAYOUT = {
  exterior: {
    width: 55,
    depth: 28,
    wallThickness: 0.38,
    loadingDoorWidth: 22,
    personnelDoorWidth: 1.25,
  },
  floor: {
    minX: -27.12,
    maxX: 27.12,
    minZ: -13.62,
    maxZ: 13.62,
    topY: 0.44,
  },
  supportPartition: {
    x: 17.25,
    thickness: 0.18,
    doorWidth: 1.5,
    doorCenters: [-6.6, 6.6] as const,
  },
  roomPartition: {
    z: 0,
    thickness: 0.18,
    doorWidth: 1.2,
  },
  rooms: [
    {
      id: 'main-hangar',
      name: 'Main hangar floor',
      center: [-4.98, 0] as const,
      size: [44.28, 27.24] as const,
    },
    {
      id: 'maintenance-bay',
      name: 'Maintenance bay',
      center: [22.23, 6.855] as const,
      size: [9.78, 13.53] as const,
    },
    {
      id: 'tool-parts-store',
      name: 'Tool and parts store',
      center: [22.23, -6.855] as const,
      size: [9.78, 13.53] as const,
    },
  ],
  walkableAreas: [
    { id: 'main-hangar', center: [-4.98, 0], size: [44.28, 27.24] },
    { id: 'maintenance-bay', center: [22.23, 6.855], size: [9.78, 13.53] },
    { id: 'tool-parts-store', center: [22.23, -6.855], size: [9.78, 13.53] },
    { id: 'maintenance-doorway', center: [17.25, 6.6], size: [0.38, 1.5] },
    { id: 'store-doorway', center: [17.25, -6.6], size: [0.38, 1.5] },
    { id: 'room-connector', center: [22.23, 0], size: [1.2, 0.38] },
  ] satisfies readonly FayidHangarCollider[],
  walls: [
    {
      id: 'support-room-partition',
      axis: 'z',
      center: [17.25, 0],
      length: 27.24,
      thickness: 0.18,
      openings: [
        { center: -6.6, width: 1.5 },
        { center: 6.6, width: 1.5 },
      ],
    },
    {
      id: 'maintenance-store-partition',
      axis: 'x',
      center: [22.23, 0],
      length: 9.78,
      thickness: 0.18,
      openings: [{ center: 0, width: 1.2 }],
    },
  ] satisfies readonly FayidHangarWall[],
  furnitureColliders: [
    { id: 'maintenance-workbench', center: [20.1, 11.6], size: [4.8, 0.8] },
    { id: 'maintenance-machine', center: [25.25, 10.4], size: [1.3, 1.3] },
    { id: 'maintenance-tool-cabinet', center: [26.2, 4.7], size: [0.72, 1.3] },
    { id: 'maintenance-service-cart', center: [21.1, 3.7], size: [1.25, 0.78] },
    { id: 'store-shelf-north', center: [22.2, -11.75], size: [6, 0.7] },
    { id: 'store-shelf-east', center: [26.35, -6.2], size: [0.65, 5.2] },
    { id: 'store-parts-crates', center: [21.225, -11.07], size: [4.53, 0.94] },
    { id: 'store-tool-cabinet', center: [18.55, -3.4], size: [0.72, 1.2] },
  ] satisfies readonly FayidHangarCollider[],
  structuralColliders: [-22, -11, -2, 2, 11, 22].flatMap((x) =>
    ([-1, 1] as const).map((side) => ({
      id: `roof-post-${x}-${side}`,
      center: [x, side * 13.18] as const,
      size: [0.2, 0.2] as const,
    })),
  ) satisfies readonly FayidHangarCollider[],
} as const
