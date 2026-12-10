export type FayidCommsCollider = {
  id: string
  center: readonly [x: number, z: number]
  size: readonly [width: number, depth: number]
}

export const FAYID_COMMS_INTERIOR_LAYOUT = {
  exterior: {
    width: 9,
    depth: 7,
    wallThickness: 0.28,
    doorWidth: 1.05,
  },
  floor: {
    minX: -4.22,
    maxX: 4.22,
    minZ: -3.22,
    maxZ: 3.22,
    topY: 0.25,
  },
  partition: {
    centerX: 1,
    thickness: 0.14,
    openingWidth: 1.2,
  },
  rooms: [
    {
      id: 'radio-operations',
      name: 'Radio operations room',
      center: [-1.645, 0] as const,
      size: [5.15, 6.44] as const,
    },
    {
      id: 'power-cable',
      name: 'Power and cable room',
      center: [2.645, 0] as const,
      size: [3.15, 6.44] as const,
    },
  ],
  furnitureColliders: [
    { id: 'radio-desk', center: [-2.15, -2.35], size: [2.4, 0.72] },
    { id: 'operator-chair', center: [-2.15, -1.48], size: [0.56, 0.56] },
    { id: 'message-shelf', center: [-1.8, 2.84], size: [2.1, 0.46] },
    { id: 'battery-bank', center: [2.2, -2.38], size: [1.18, 0.78] },
    { id: 'transformer', center: [2.2, 1.28], size: [0.88, 0.72] },
    { id: 'fuse-panel', center: [4.09, -1.58], size: [0.26, 1.16] },
    { id: 'cable-shelf', center: [2.45, 2.66], size: [1.18, 0.48] },
  ] satisfies readonly FayidCommsCollider[],
} as const
