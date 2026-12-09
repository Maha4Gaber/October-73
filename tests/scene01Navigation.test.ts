import { describe, expect, it } from 'vitest'
import {
  SCENE01_POSITIONS,
  SCENE01_ROUTE_TRANSFORM,
  SCENE01_WAYPOINTS,
  transformScene01Point,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config'
import type { Scene01RouteProgress } from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'
import { FAYID_FACILITIES } from '../src/world/fayid/FayidMasterplan'
import { isFayidPositionBlocked } from '../src/world/fayid/FayidNavigation'
import {
  findScene01Path,
  getScene01RouteTarget,
  isNearScene01Vehicle,
  isScene01PositionBlocked,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'

function mappedPlanarPoint(x: number, z: number) {
  const [worldX, , worldZ] = transformScene01Point([x, 0, z])
  return [worldX, worldZ] as const
}

describe('SC01 navigation', () => {
  it('maps the original route rigidly into the approved Fayid staging and plaza area', () => {
    const staging = FAYID_FACILITIES.find(({ id }) => id === 'VEHICLE-01')
    expect(staging).toBeDefined()
    if (!staging) throw new Error('VEHICLE-01 must exist in the approved Fayid layout.')

    const [originX, , originZ] = SCENE01_ROUTE_TRANSFORM.origin
    expect(originX).toBeGreaterThanOrEqual(staging.center[0] - staging.footprint[0] / 2)
    expect(originX).toBeLessThanOrEqual(staging.center[0] + staging.footprint[0] / 2)
    expect(originZ).toBeGreaterThanOrEqual(staging.center[1] - staging.footprint[1] / 2)
    expect(originZ).toBeLessThanOrEqual(staging.center[1] + staging.footprint[1] / 2)
    expect(transformScene01Point([0, 0, 0])).toEqual(SCENE01_ROUTE_TRANSFORM.origin)
    expect(Math.hypot(
      SCENE01_POSITIONS.conversation[0] - SCENE01_POSITIONS.waitingArea[0],
      SCENE01_POSITIONS.conversation[2] - SCENE01_POSITIONS.waitingArea[2],
    )).toBeCloseTo(Math.hypot(5, 3))

    for (const { position } of SCENE01_WAYPOINTS) {
      expect(isFayidPositionBlocked(position[0], position[2])).toBe(false)
    }
    for (const position of [
      SCENE01_POSITIONS.playerExit,
      SCENE01_POSITIONS.waterContainer,
      SCENE01_POSITIONS.noticeBoard,
      SCENE01_POSITIONS.mahmoud,
      SCENE01_POSITIONS.fawzy,
    ]) {
      expect(isFayidPositionBlocked(position[0], position[2])).toBe(false)
    }

    const approachPath = findScene01Path(
      [SCENE01_POSITIONS.playerExit[0], SCENE01_POSITIONS.playerExit[2]],
      [SCENE01_POSITIONS.conversation[0], SCENE01_POSITIONS.conversation[2]],
    )
    expect(approachPath.length).toBeGreaterThan(1)
    for (let segment = 0; segment < approachPath.length - 1; segment++) {
      const [startX, startZ] = approachPath[segment]
      const [endX, endZ] = approachPath[segment + 1]
      const samples = Math.ceil(Math.hypot(endX - startX, endZ - startZ) / 0.1)
      for (let index = 0; index <= samples; index++) {
        const progress = samples === 0 ? 0 : index / samples
        const x = startX + (endX - startX) * progress
        const z = startZ + (endZ - startZ) * progress
        expect(isFayidPositionBlocked(x, z)).toBe(false)
      }
    }
  })

  it('blocks the vehicle and shelter walls while leaving the shelter entrance open', () => {
    expect(isScene01PositionBlocked(...mappedPlanarPoint(0, 0))).toBe(true)
    expect(isScene01PositionBlocked(...mappedPlanarPoint(10.1, 10))).toBe(true)
    expect(isScene01PositionBlocked(...mappedPlanarPoint(16, 6.1))).toBe(true)
    expect(isScene01PositionBlocked(...mappedPlanarPoint(16, 10))).toBe(false)
    expect(isScene01PositionBlocked(...mappedPlanarPoint(16, 14.4))).toBe(false)
  })

  it('routes around shelter walls instead of crossing them', () => {
    const path = findScene01Path(mappedPlanarPoint(7, 4), mappedPlanarPoint(12, 7))
    expect(path.length).toBeGreaterThan(2)

    for (let segment = 0; segment < path.length - 1; segment++) {
      const [startX, startZ] = path[segment]
      const [endX, endZ] = path[segment + 1]
      const samples = Math.ceil(Math.hypot(endX - startX, endZ - startZ) / 0.1)
      for (let index = 0; index <= samples; index++) {
        const progress = samples === 0 ? 0 : index / samples
        const x = startX + (endX - startX) * progress
        const z = startZ + (endZ - startZ) * progress
        expect(isScene01PositionBlocked(x, z)).toBe(false)
      }
    }
  })

  it('guides a seated player out of the jeep without routing through other obstacles', () => {
    const progress = {
      playerMode: 'seated' as const,
      openingComplete: true,
      conversationComplete: false,
      inspectedTargets: [] as ('waterContainer' | 'noticeBoard')[],
      viewpointComplete: false,
      activeSequence: null,
      sceneReady: false,
    }
    const start = mappedPlanarPoint(0, 0.35)
    const target = getScene01RouteTarget(start, progress)
    expect(target).toBe(SCENE01_POSITIONS.playerExit)
    expect(findScene01Path(start, [
      SCENE01_POSITIONS.playerExit[0],
      SCENE01_POSITIONS.playerExit[2],
    ])).toEqual([
      start,
      [SCENE01_POSITIONS.playerExit[0], SCENE01_POSITIONS.playerExit[2]],
    ])
  })

  it('keeps the vehicle collision clear of its entry point and offers entry only nearby', () => {
    expect(isScene01PositionBlocked(...mappedPlanarPoint(0, 0))).toBe(true)
    expect(isScene01PositionBlocked(
      SCENE01_POSITIONS.playerExit[0],
      SCENE01_POSITIONS.playerExit[2],
    )).toBe(false)
    expect(isNearScene01Vehicle(
      SCENE01_POSITIONS.returnToJeep[0],
      SCENE01_POSITIONS.returnToJeep[2],
    )).toBe(true)
    expect(isNearScene01Vehicle(...mappedPlanarPoint(2, 8))).toBe(false)

    const path = findScene01Path(mappedPlanarPoint(9, 14), [
      SCENE01_POSITIONS.returnToJeep[0],
      SCENE01_POSITIONS.returnToJeep[2],
    ])
    expect(path.length).toBeGreaterThan(1)
    for (let segment = 0; segment < path.length - 1; segment++) {
      const [startX, startZ] = path[segment]
      const [endX, endZ] = path[segment + 1]
      const samples = Math.ceil(Math.hypot(endX - startX, endZ - startZ) / 0.1)
      for (let index = 0; index <= samples; index++) {
        const progress = samples === 0 ? 0 : index / samples
        const x = startX + (endX - startX) * progress
        const z = startZ + (endZ - startZ) * progress
        expect(isScene01PositionBlocked(x, z)).toBe(false)
      }
    }
  })

  it('pauses route guidance during the seated entry transition', () => {
    const progress = {
      playerMode: 'entering' as const,
      openingComplete: true,
      conversationComplete: true,
      inspectedTargets: ['waterContainer', 'noticeBoard'] as ('waterContainer' | 'noticeBoard')[],
      viewpointComplete: true,
      activeSequence: null,
      sceneReady: false,
    }
    expect(getScene01RouteTarget(mappedPlanarPoint(-1.95, 0.05), progress)).toBeNull()
  })

  it('advances the guidance target in story order', () => {
    const progress: Scene01RouteProgress = {
      playerMode: 'walking',
      openingComplete: true,
      conversationComplete: false,
      inspectedTargets: [] as ('waterContainer' | 'noticeBoard')[],
      viewpointComplete: false,
      activeSequence: 'approachConversation',
      sceneReady: false,
    }
    expect(getScene01RouteTarget(mappedPlanarPoint(2, 1), progress)).toBe(SCENE01_POSITIONS.waitingArea)
    progress.activeSequence = 'conversation'
    expect(getScene01RouteTarget(mappedPlanarPoint(2, 1), progress)).toBeNull()
    progress.activeSequence = null
    expect(getScene01RouteTarget(mappedPlanarPoint(7, 4), progress)).toBe(SCENE01_POSITIONS.conversation)

    progress.conversationComplete = true
    expect(getScene01RouteTarget(mappedPlanarPoint(12, 7), progress)).toBe(SCENE01_POSITIONS.shelter)
    expect(getScene01RouteTarget(mappedPlanarPoint(16, 10), progress)).toBe(SCENE01_POSITIONS.waterContainer)

    progress.inspectedTargets = ['waterContainer', 'noticeBoard']
    expect(getScene01RouteTarget(mappedPlanarPoint(16, 10), progress)).toBe(SCENE01_POSITIONS.operationsView)
    progress.viewpointComplete = true
    expect(getScene01RouteTarget(mappedPlanarPoint(9, 14), progress)).toBe(SCENE01_POSITIONS.returnToJeep)
  })
})
