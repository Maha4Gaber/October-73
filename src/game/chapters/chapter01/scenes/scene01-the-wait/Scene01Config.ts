import { SCENE01_FAYID_ANCHOR } from '../../../../../world/sceneSiteAnchors'
import { FAYID_FACILITIES } from '../../../../../world/fayid/FayidMasterplan'

export type Scene01Point = [number, number, number]

function point(x: number, y: number, z: number): Scene01Point {
  return [x, y, z]
}

const vehicleStagingArea = FAYID_FACILITIES.find(({ id }) => id === 'VEHICLE-01')
if (!vehicleStagingArea) throw new Error('The approved Fayid vehicle staging area is unavailable.')

const vehicleStart: Scene01Point = [
  vehicleStagingArea.center[0] + vehicleStagingArea.footprint[0] / 2 - 2.5,
  0,
  vehicleStagingArea.center[1] - vehicleStagingArea.footprint[1] / 2 + 2.5,
]

export const SCENE01_ROUTE_TRANSFORM = {
  origin: vehicleStart,
  rotationY: Math.PI / 2,
}

export function transformScene01Point([x, y, z]: Scene01Point): Scene01Point {
  const [originX, originY, originZ] = SCENE01_ROUTE_TRANSFORM.origin
  const cosine = Math.cos(SCENE01_ROUTE_TRANSFORM.rotationY)
  const sine = Math.sin(SCENE01_ROUTE_TRANSFORM.rotationY)
  return point(
    originX + x * cosine + z * sine,
    originY + y,
    originZ - x * sine + z * cosine,
  )
}

function facilityPosition(id: string): Scene01Point {
  const facility = FAYID_FACILITIES.find((candidate) => candidate.id === id)
  if (!facility) throw new Error(`The approved Fayid facility ${id} is unavailable.`)
  return point(facility.center[0], 0, facility.center[1])
}

export const SCENE01_POSITIONS = {
  playerStart: transformScene01Point(point(-0.45, 1.48, -0.15)),
  playerExit: transformScene01Point(point(-1.95, 1.65, 0.05)),
  waitingArea: transformScene01Point(point(7, 0, 4)),
  conversation: transformScene01Point(point(12, 0, 7)),
  mahmoud: transformScene01Point(point(11, 0, 7)),
  fawzy: transformScene01Point(point(13, 0, 7)),
  shelter: transformScene01Point(point(16, 0, 10)),
  waterContainer: transformScene01Point(point(17.5, 0, 10.8)),
  noticeBoard: transformScene01Point(point(16, 0, 8.35)),
  operationsView: transformScene01Point(point(9, 0, 14)),
  returnToJeep: transformScene01Point(point(-1.95, 0, 0.05)),
  adminBuilding: facilityPosition('ADMIN-01'),
  commsBuilding: facilityPosition('COMMS-01'),
}

export { SCENE01_FAYID_ANCHOR }

export const SCENE01_WAYPOINTS: {
  id: string
  label: string
  position: Scene01Point
  color: string
}[] = [
  { id: 'P0', label: 'Vehicle / start', position: transformScene01Point(point(0, 0, 0)), color: '#f0b45b' },
  { id: 'P1', label: 'Exit', position: transformScene01Point(point(2, 0, 1)), color: '#55d6be' },
  { id: 'P2', label: 'Waiting area', position: SCENE01_POSITIONS.waitingArea, color: '#55d6be' },
  { id: 'P3', label: 'Conversation', position: SCENE01_POSITIONS.conversation, color: '#55d6be' },
  { id: 'P4', label: 'Shelter', position: SCENE01_POSITIONS.shelter, color: '#55d6be' },
  { id: 'P5', label: 'Building viewpoint', position: SCENE01_POSITIONS.operationsView, color: '#55d6be' },
  { id: 'P6', label: 'Return to vehicle', position: SCENE01_POSITIONS.returnToJeep, color: '#f0b45b' },
]

export const SCENE01_INTERACTION_RANGE = 2.5
export const SCENE01_APPROACH_CONVERSATION_RANGE = 12.5
export const SCENE01_VEHICLE_ENTER_PROMPT = 'E — Enter vehicle'
