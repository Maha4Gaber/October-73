import { describe, expect, it } from 'vitest'
import { SCENE01_POSITIONS } from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config'
import {
  findScene01Path,
  getScene01RouteTarget,
  isScene01PositionBlocked,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'

describe('SC01 navigation', () => {
  it('blocks building and shelter walls while leaving the shelter entrance open', () => {
    expect(isScene01PositionBlocked(9, 34)).toBe(true)
    expect(isScene01PositionBlocked(-25, 27)).toBe(true)
    expect(isScene01PositionBlocked(10.1, 10)).toBe(true)
    expect(isScene01PositionBlocked(16, 6.1)).toBe(true)
    expect(isScene01PositionBlocked(16, 10)).toBe(false)
    expect(isScene01PositionBlocked(16, 14.4)).toBe(false)
  })

  it('routes around shelter walls instead of crossing them', () => {
    const path = findScene01Path([7, 4], [12, 7])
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
    const target = getScene01RouteTarget([0, 0.35], progress)
    expect(target).toBe(SCENE01_POSITIONS.playerExit)
    expect(findScene01Path([0, 0.35], [
      SCENE01_POSITIONS.playerExit[0],
      SCENE01_POSITIONS.playerExit[2],
    ])).toEqual([
      [0, 0.35],
      [SCENE01_POSITIONS.playerExit[0], SCENE01_POSITIONS.playerExit[2]],
    ])
  })

  it('advances the guidance target in story order', () => {
    const progress = {
      playerMode: 'walking' as const,
      openingComplete: true,
      conversationComplete: false,
      inspectedTargets: [] as ('waterContainer' | 'noticeBoard')[],
      viewpointComplete: false,
      activeSequence: 'approachConversation',
      sceneReady: false,
    }
    expect(getScene01RouteTarget([2, 1], progress)).toBe(SCENE01_POSITIONS.waitingArea)
    progress.activeSequence = 'conversation'
    expect(getScene01RouteTarget([2, 1], progress)).toBeNull()
    progress.activeSequence = null
    expect(getScene01RouteTarget([7, 4], progress)).toBe(SCENE01_POSITIONS.conversation)

    progress.conversationComplete = true
    expect(getScene01RouteTarget([12, 7], progress)).toBe(SCENE01_POSITIONS.shelter)
    expect(getScene01RouteTarget([16, 10], progress)).toBe(SCENE01_POSITIONS.waterContainer)

    progress.inspectedTargets = ['waterContainer', 'noticeBoard']
    expect(getScene01RouteTarget([16, 10], progress)).toBe(SCENE01_POSITIONS.operationsView)
    progress.viewpointComplete = true
    expect(getScene01RouteTarget([9, 14], progress)).toBe(SCENE01_POSITIONS.returnToJeep)
  })
})
