import { describe, expect, it } from 'vitest'
import {
  SCENE01_POSITIONS,
  SCENE01_ROUTE_TRANSFORM,
  transformScene01Point,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config'
import type { Scene01RouteProgress } from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'
import {
  findScene01Path,
  getScene01RouteTarget,
  isNearScene01Vehicle,
  isScene01PositionBlocked,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'
import { getFayidInteriorFocus, isFayidPositionBlocked } from '../src/world/fayid/FayidNavigation'

const planar = ([x, , z]: [number, number, number]) => [x, z] as const

describe('SC01 navigation', () => {
  it('keeps the vehicle collision and entry point while removing the old shelter walls', () => {
    expect(isScene01PositionBlocked(...planar(SCENE01_ROUTE_TRANSFORM.origin))).toBe(true)
    expect(isScene01PositionBlocked(...planar(SCENE01_POSITIONS.playerExit))).toBe(false)
    expect(isNearScene01Vehicle(...planar(SCENE01_POSITIONS.playerExit))).toBe(true)
    expect(isScene01PositionBlocked(...planar(transformScene01Point([10.1, 0, 10])))).toBe(false)
    expect(findScene01Path(
      planar(SCENE01_POSITIONS.playerStart),
      planar(SCENE01_POSITIONS.playerExit),
    )).toEqual([planar(SCENE01_POSITIONS.playerStart), planar(SCENE01_POSITIONS.playerExit)])
  })

  it('blocks parked aircraft while leaving the apron accessible around them', () => {
    expect(isScene01PositionBlocked(205, -105)).toBe(true)
    expect(isScene01PositionBlocked(208.5, -105)).toBe(true)
    expect(isScene01PositionBlocked(205, -113)).toBe(true)
    expect(isScene01PositionBlocked(212, -105)).toBe(false)
    expect(isScene01PositionBlocked(235, -105)).toBe(true)
    expect(isScene01PositionBlocked(265, -105)).toBe(true)
    const path = findScene01Path([195, -105], [215, -105])
    expect(path.length).toBeGreaterThan(2)
    for (let index = 1; index < path.length; index++) {
      const start = path[index - 1]
      const end = path[index]
      for (let step = 0; step <= 40; step++) {
        const progress = step / 40
        expect(isScene01PositionBlocked(
          start[0] + (end[0] - start[0]) * progress,
          start[1] + (end[1] - start[1]) * progress,
        )).toBe(false)
      }
    }
  })

  it('places the new story destinations on walkable floors and keeps building walls solid', () => {
    for (const position of [
      SCENE01_POSITIONS.conversation,
      SCENE01_POSITIONS.radioRoom,
      SCENE01_POSITIONS.operationsView,
    ]) {
      const [x, z] = planar(position)
      expect(isFayidPositionBlocked(x, z, undefined, getFayidInteriorFocus(x, z))).toBe(false)
    }
    expect(getFayidInteriorFocus(...planar(SCENE01_POSITIONS.conversation))).toBe('ADMIN-01')
    expect(getFayidInteriorFocus(...planar(SCENE01_POSITIONS.radioRoom))).toBe('COMMS-01')
    expect(isFayidPositionBlocked(35, 97)).toBe(true)
  })

  it('keeps the admin and communications entrances traversable to the story objectives', () => {
    const routes: [number, number][][] = [
      [[30, 98.5], [30, 94.3], [31.5, 94.3]],
      [[74, 125], [78, 125]],
    ]
    for (const route of routes) {
      for (let segment = 0; segment < route.length - 1; segment++) {
        const [startX, startZ] = route[segment]
        const [endX, endZ] = route[segment + 1]
        const steps = Math.ceil(Math.hypot(endX - startX, endZ - startZ) / 0.05)
        for (let step = 0; step <= steps; step++) {
          const x = startX + (endX - startX) * step / steps
          const z = startZ + (endZ - startZ) * step / steps
          expect(isFayidPositionBlocked(x, z, undefined, getFayidInteriorFocus(x, z))).toBe(false)
        }
      }
    }
  })

  it('guides the player to the admin, radio room, apron, and vehicle in order', () => {
    const progress: Scene01RouteProgress = {
      playerMode: 'walking',
      openingComplete: true,
      conversationComplete: false,
      inspectedTargets: [],
      viewpointComplete: false,
      activeSequence: null,
      sceneReady: false,
    }
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.playerExit), progress)).toBe(SCENE01_POSITIONS.adminEntrance)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.adminEntrance), progress)).toBe(SCENE01_POSITIONS.adminHall)
    expect(getScene01RouteTarget([30, 97], progress)).toBe(SCENE01_POSITIONS.adminHall)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.conversation), progress)).toBe(SCENE01_POSITIONS.conversation)
    progress.conversationComplete = true
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.conversation), progress)).toBe(SCENE01_POSITIONS.adminHall)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.adminHall), progress)).toBe(SCENE01_POSITIONS.adminEntrance)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.adminEntrance), progress)).toBe(SCENE01_POSITIONS.commsEntrance)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.commsEntrance), progress)).toBe(SCENE01_POSITIONS.radioRoom)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.radioRoom), progress)).toBe(SCENE01_POSITIONS.radioRoom)
    progress.inspectedTargets = ['radioRoom']
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.radioRoom), progress)).toBe(SCENE01_POSITIONS.commsEntrance)
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.commsEntrance), progress)).toBe(SCENE01_POSITIONS.operationsView)
    progress.viewpointComplete = true
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.operationsView), progress)).toBe(SCENE01_POSITIONS.returnToJeep)
    progress.playerMode = 'entering'
    expect(getScene01RouteTarget(planar(SCENE01_POSITIONS.playerExit), progress)).toBeNull()
  })
})
