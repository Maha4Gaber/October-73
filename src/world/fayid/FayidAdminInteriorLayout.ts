export type FayidAdminOpening = {
  center: number
  width: number
}

export type FayidAdminWall = {
  id: string
  axis: 'x' | 'z'
  center: readonly [x: number, z: number]
  length: number
  thickness: number
  openings: readonly FayidAdminOpening[]
}

export type FayidAdminCollider = {
  id: string
  center: readonly [x: number, z: number]
  size: readonly [width: number, depth: number]
}

export function getFayidAdminWallSegments(wall: FayidAdminWall) {
  const segments: { center: number; length: number }[] = []
  let cursor = -wall.length / 2
  for (const opening of [...wall.openings].sort((a, b) => a.center - b.center)) {
    const start = opening.center - opening.width / 2
    const end = opening.center + opening.width / 2
    if (opening.width <= 0 || start < cursor || end > wall.length / 2) {
      throw new Error(`ADMIN-01 opening does not fit wall ${wall.id}.`)
    }
    if (start > cursor) segments.push({ center: (cursor + start) / 2, length: start - cursor })
    cursor = end
  }
  if (cursor < wall.length / 2) {
    segments.push({ center: (cursor + wall.length / 2) / 2, length: wall.length / 2 - cursor })
  }
  return segments
}

export const FAYID_ADMIN_INTERIOR_LAYOUT = {
  exterior: {
    width: 24,
    depth: 14,
    wallThickness: 0.32,
    southDoorWidth: 1.4,
    northDoorWidth: 1.15,
  },
  floor: {
    minX: -11.68,
    maxX: 11.68,
    minZ: -6.68,
    maxZ: 6.68,
    topY: 0.25,
  },
  corridor: {
    center: [0, 0] as const,
    size: [1.95, 13.36] as const,
  },
  rooms: [
    { id: 'entrance-reception', name: 'Entrance and reception', center: [3.2, 4.3] as const, size: [4.2, 4.2] as const },
    { id: 'administrative-office', name: 'Administrative office', center: [3.2, 0] as const, size: [4.2, 4] as const },
    { id: 'officers-office', name: "Officer's office", center: [3.2, -4.3] as const, size: [4.2, 4.2] as const },
    { id: 'meeting-room', name: 'Meeting room', center: [-7.3, -2.7] as const, size: [8, 7] as const },
    { id: 'records-storage', name: 'Records and storage', center: [10.1, -4.3] as const, size: [3, 3] as const },
  ],
  walkableAreas: [
    { id: 'main-corridor', center: [0, 0], size: [1.95, 13.36] },
    { id: 'entrance-reception', center: [3.2, 4.3], size: [4.2, 4.2] },
    { id: 'administrative-office', center: [3.2, 0], size: [4.2, 4] },
    { id: 'officers-office', center: [3.2, -4.3], size: [4.2, 4.2] },
    { id: 'meeting-room', center: [-7.3, -2.7], size: [8, 7] },
    { id: 'meeting-connector', center: [-2.16, 0], size: [2.32, 1.2] },
    { id: 'records-connector', center: [6.975, -4.3], size: [3.25, 1.4] },
    { id: 'records-storage', center: [10.1, -4.3], size: [3, 3] },
  ] satisfies readonly FayidAdminCollider[],
  walls: [
    {
      id: 'corridor-east',
      axis: 'z',
      center: [1.02, 0],
      length: 13.36,
      thickness: 0.16,
      openings: [
        { center: -4.3, width: 1.1 },
        { center: 0, width: 1.1 },
        { center: 4.3, width: 1.1 },
      ],
    },
    {
      id: 'corridor-west',
      axis: 'z',
      center: [-1.02, 0],
      length: 13.36,
      thickness: 0.16,
      openings: [{ center: 0, width: 1.2 }],
    },
    {
      id: 'east-reception-admin-partition',
      axis: 'x',
      center: [3.2, 2.15],
      length: 4.2,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'east-admin-officer-partition',
      axis: 'x',
      center: [3.2, -2.15],
      length: 4.2,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'officer-records-partition',
      axis: 'z',
      center: [5.3, -4.3],
      length: 4.2,
      thickness: 0.16,
      openings: [{ center: 0, width: 1 }],
    },
    {
      id: 'meeting-room-connector-partition',
      axis: 'z',
      center: [-3.3, -2.7],
      length: 7,
      thickness: 0.16,
      openings: [{ center: 2.7, width: 1.2 }],
    },
    {
      id: 'meeting-room-south-partition',
      axis: 'x',
      center: [-7.3, 0.9],
      length: 8,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'meeting-connector-north-wall',
      axis: 'x',
      center: [-2.16, -0.6],
      length: 2.32,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'meeting-connector-south-wall',
      axis: 'x',
      center: [-2.16, 0.6],
      length: 2.32,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'records-connector-north-wall',
      axis: 'x',
      center: [6.975, -5],
      length: 3.25,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'records-connector-south-wall',
      axis: 'x',
      center: [6.975, -3.6],
      length: 3.25,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'records-room-west-partition',
      axis: 'z',
      center: [8.6, -4.3],
      length: 3,
      thickness: 0.16,
      openings: [{ center: 0, width: 1 }],
    },
    {
      id: 'records-room-north-partition',
      axis: 'x',
      center: [10.1, -5.8],
      length: 3,
      thickness: 0.16,
      openings: [],
    },
    {
      id: 'records-room-south-partition',
      axis: 'x',
      center: [10.1, -2.8],
      length: 3,
      thickness: 0.16,
      openings: [],
    },
  ] satisfies readonly FayidAdminWall[],
  furnitureColliders: [
    { id: 'reception-counter', center: [3.8, 5.3], size: [1.7, 0.7] },
    { id: 'reception-chair', center: [2.1, 5.3], size: [0.55, 0.55] },
    { id: 'admin-desk', center: [3.9, 0.65], size: [1.8, 0.85] },
    { id: 'admin-chair', center: [3.9, 1.7], size: [0.58, 0.58] },
    { id: 'admin-filing-cabinet', center: [4.85, -0.85], size: [0.65, 0.8] },
    { id: 'officer-desk', center: [4.1, -5.55], size: [1.6, 0.8] },
    { id: 'officer-chair', center: [2.9, -5.55], size: [0.58, 0.58] },
    { id: 'officer-cabinet', center: [4.75, -3.05], size: [0.65, 0.72] },
    { id: 'meeting-table', center: [-7.3, -2.7], size: [3.8, 1.3] },
    { id: 'meeting-chair-north', center: [-7.3, -1.55], size: [0.58, 0.58] },
    { id: 'meeting-chair-south', center: [-7.3, -3.85], size: [0.58, 0.58] },
    { id: 'meeting-chair-west', center: [-9.55, -2.7], size: [0.58, 0.58] },
    { id: 'meeting-chair-east', center: [-5.05, -2.7], size: [0.58, 0.58] },
    { id: 'records-shelf', center: [11.05, -4.3], size: [0.55, 1.75] },
  ] satisfies readonly FayidAdminCollider[],
  doors: [
    { from: 'main-corridor', to: 'entrance-reception', center: [1.02, 4.3] as const, width: 1.1 },
    { from: 'main-corridor', to: 'administrative-office', center: [1.02, 0] as const, width: 1.1 },
    { from: 'main-corridor', to: "officers-office", center: [1.02, -4.3] as const, width: 1.1 },
    { from: 'main-corridor', to: 'meeting-room', center: [-1.02, 0] as const, width: 1.2 },
    { from: "officers-office", to: 'records-storage', center: [5.3, -4.3] as const, width: 1 },
    { from: 'records-connector', to: 'records-storage', center: [8.6, -4.3] as const, width: 1 },
  ],
} as const
