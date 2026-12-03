import { SCENE01_FAYID_ANCHOR } from '../../../../../world/sceneSiteAnchors'

export type Scene01Point = [number, number, number]

function point(x: number, y: number, z: number): Scene01Point {
  return [x, y, z]
}

export const SCENE01_POSITIONS = {
  playerStart: point(0, 1.3, 0.35),
  playerExit: point(2, 1.65, 1),
  waitingArea: point(7, 0, 4),
  conversation: point(12, 0, 7),
  mahmoud: point(11, 0, 7),
  fawzy: point(13, 0, 7),
  shelter: point(16, 0, 10),
  waterContainer: point(17.5, 0, 10.8),
  noticeBoard: point(16, 0, 8.35),
  operationsView: point(9, 0, 14),
  returnToJeep: point(3, 0, 8),
  operationsBuilding: point(9, 0, 34),
  equipmentStore: point(-25, 0, 27),
}

export { SCENE01_FAYID_ANCHOR }

export const SCENE01_WAYPOINTS: {
  id: string
  label: string
  position: Scene01Point
  color: string
}[] = [
  { id: 'P0', label: 'Jeep / start', position: point(0, 0, 0), color: '#f0b45b' },
  { id: 'P1', label: 'Exit', position: point(2, 0, 1), color: '#55d6be' },
  { id: 'P2', label: 'Waiting area', position: SCENE01_POSITIONS.waitingArea, color: '#55d6be' },
  { id: 'P3', label: 'Conversation', position: SCENE01_POSITIONS.conversation, color: '#55d6be' },
  { id: 'P4', label: 'Shelter', position: SCENE01_POSITIONS.shelter, color: '#55d6be' },
  { id: 'P5', label: 'Building viewpoint', position: SCENE01_POSITIONS.operationsView, color: '#55d6be' },
  { id: 'P6', label: 'Return to jeep', position: SCENE01_POSITIONS.returnToJeep, color: '#f0b45b' },
]

export const SCENE01_INTERACTION_RANGE = 2.5
export const SCENE01_APPROACH_CONVERSATION_RANGE = 12.5
