import { alternativeFacility } from '../../../world/fayid/FayidAlternativePlan'
import { FAYID_ADMIN_INTERIOR_LAYOUT } from '../../../world/fayid/FayidAdminInteriorLayout'
import { FAYID_COMMS_INTERIOR_LAYOUT } from '../../../world/fayid/FayidCommsInteriorLayout'

export const CH01_WORLD_SCALE = 0.65

export function toChapter01WorldPoint(x: number, z: number): readonly [number, number] {
  return [x * CH01_WORLD_SCALE, z * CH01_WORLD_SCALE]
}

export function fromChapter01WorldPoint(x: number, z: number): readonly [number, number] {
  return [x / CH01_WORLD_SCALE, z / CH01_WORLD_SCALE]
}

export function toChapter01WorldHeight(height: number): number {
  return height * CH01_WORLD_SCALE
}

export function getChapter01DistanceMeters(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): number {
  return Math.hypot(toX - fromX, toZ - fromZ) * CH01_WORLD_SCALE
}

export function resolveChapter01WorldMovement(
  worldX: number,
  worldZ: number,
  worldDeltaX: number,
  worldDeltaZ: number,
  resolveLogicalPosition: (
    x: number,
    z: number,
    deltaX: number,
    deltaZ: number,
  ) => readonly [number, number],
): readonly [number, number] {
  const [x, z] = fromChapter01WorldPoint(worldX, worldZ)
  const [nextX, nextZ] = resolveLogicalPosition(
    x,
    z,
    worldDeltaX / CH01_WORLD_SCALE,
    worldDeltaZ / CH01_WORLD_SCALE,
  )
  return toChapter01WorldPoint(nextX, nextZ)
}

export const CH01_OPERATIONS_BUILDING_CENTER = alternativeFacility('ADMIN-01').center
export const CH01_OPERATIONS_BUILDING_ORIGIN = [
  CH01_OPERATIONS_BUILDING_CENTER[0],
  0.2,
  CH01_OPERATIONS_BUILDING_CENTER[1],
] as const
export const CH01_OPERATIONS_BUILDING_START = [
  CH01_OPERATIONS_BUILDING_CENTER[0],
  CH01_OPERATIONS_BUILDING_CENTER[1] + 3.1,
] as const
export const CH01_ADMIN_NORTH_DOOR_ID = 'ADMIN-01-NORTH'
export const CH01_ADMIN_NORTH_DOOR_POSITION = [
  CH01_OPERATIONS_BUILDING_CENTER[0],
  CH01_OPERATIONS_BUILDING_CENTER[1] - FAYID_ADMIN_INTERIOR_LAYOUT.exterior.depth / 2,
] as const
export const CH01_SCENE02_START = [
  CH01_OPERATIONS_BUILDING_CENTER[0],
  CH01_OPERATIONS_BUILDING_CENTER[1] - 8.15,
] as const

const commsCenter = alternativeFacility('COMMS-01').center
const commsDoorOffset = FAYID_COMMS_INTERIOR_LAYOUT.exterior.width / 2
export const CH01_COMMS_DOOR_POSITION = [
  commsCenter[0] - commsDoorOffset - 0.1,
  commsCenter[1],
] as const
export const CH01_COMMS_RADIO_POSITION = [
  commsCenter[0] - 2.15,
  commsCenter[1] - 1.48,
] as const
export const CH01_REGROUP_POSITION = [
  CH01_OPERATIONS_BUILDING_CENTER[0] + 5,
  CH01_OPERATIONS_BUILDING_CENTER[1] - 25,
] as const

export const CH01_AIRFIELD_FOCUS = [-215, -125] as const
