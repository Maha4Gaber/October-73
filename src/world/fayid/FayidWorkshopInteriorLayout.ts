export type FayidWorkshopCollider = {
  id: string
  center: readonly [x: number, z: number]
  size: readonly [width: number, depth: number]
}

export const FAYID_WORKSHOP_INTERIOR_LAYOUT = {
  exterior: {
    width: 22,
    depth: 12,
    wallThickness: 0.28,
    serviceDoorWidth: 5.6,
    personnelDoor: { centerX: -8, width: 1.05 },
  },
  floor: {
    minX: -10.72,
    maxX: 10.72,
    minZ: -5.72,
    maxZ: 5.72,
    topY: 0.225,
  },
  partition: {
    centerX: -5.3,
    thickness: 0.18,
    openingWidth: 1.2,
    segments: [
      { centerZ: -3.16, length: 5.12 },
      { centerZ: 3.16, length: 5.12 },
    ],
  },
  rooms: [
    {
      id: 'maintenance-bay',
      name: 'Maintenance workshop bay',
      center: [2.755, 0] as const,
      size: [15.93, 11.44] as const,
    },
    {
      id: 'tool-parts-store',
      name: 'Tool and parts store',
      center: [-8.055, 0] as const,
      size: [5.33, 11.44] as const,
    },
  ],
  walkableAreas: [
    { id: 'maintenance-bay', center: [2.755, 0], size: [15.93, 11.44] },
    { id: 'tool-parts-store', center: [-8.055, 0], size: [5.33, 11.44] },
    { id: 'partition-doorway', center: [-5.3, 0], size: [0.38, 1.2] },
  ] satisfies readonly FayidWorkshopCollider[],
  furnitureColliders: [
    { id: 'bay-west-tool-cabinet', center: [-4.25, 4.55], size: [0.72, 0.8] },
    { id: 'north-workbench', center: [1.4, -4.85], size: [3.2, 0.7] },
    { id: 'east-workbench', center: [8.9, 2.8], size: [0.75, 3.2] },
    { id: 'workshop-machine', center: [6.1, -3.2], size: [1.05, 1.05] },
    { id: 'service-trolley', center: [3.5, 2.4], size: [1.05, 0.65] },
    { id: 'tool-store-shelf-north', center: [-8.05, -4.85], size: [3.7, 0.48] },
    { id: 'tool-store-shelf-west', center: [-10.2, -1.35], size: [0.48, 3.1] },
    { id: 'tool-store-cabinet', center: [-6.2, 3.75], size: [0.72, 1.1] },
  ] satisfies readonly FayidWorkshopCollider[],
} as const
