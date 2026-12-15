import { describe, expect, it } from 'vitest'
import {
  clampScene01PlayerPosition,
  getScene01MovementInput,
  getScene01MovementSpeed,
} from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController'
import { FAYID_WALK_BOUNDS } from '../src/world/fayid/FayidMasterplan'
import { SCENE01_PLAYER_RADIUS } from '../src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'
import { ALTERNATIVE_NAVIGATION_LAYOUT } from '../src/world/fayid/FayidAlternativeNavigation'

describe('SC01 player movement keys', () => {
  it('maps arrow keys to the same movement as WASD', () => {
    expect(getScene01MovementInput(new Set(['KeyW', 'KeyA']))).toEqual({
      forward: 1,
      strafe: -1,
    })
    expect(getScene01MovementInput(new Set(['ArrowUp', 'ArrowLeft']))).toEqual({
      forward: 1,
      strafe: -1,
    })
  })

  it('does not double movement when both key sets are held', () => {
    expect(getScene01MovementInput(new Set(['KeyW', 'ArrowUp', 'KeyD', 'ArrowRight']))).toEqual({
      forward: 1,
      strafe: 1,
    })
  })

  it('uses a slightly faster walk and only sprints while moving with Shift held', () => {
    expect(getScene01MovementSpeed(new Set(['KeyW']))).toBe(2.8)
    expect(getScene01MovementSpeed(new Set(['KeyW', 'ShiftLeft']))).toBe(5.2)
    expect(getScene01MovementSpeed(new Set(['ArrowUp', 'ShiftRight']))).toBe(5.2)
    expect(getScene01MovementSpeed(new Set(['ShiftLeft']))).toBe(0)
  })

  it('allows travel across the airport while keeping the player inside the perimeter', () => {
    expect(clampScene01PlayerPosition(360, -80)).toEqual([360, -80])
    expect(clampScene01PlayerPosition(-250, -100)).toEqual([-250, -100])
    expect(clampScene01PlayerPosition(-10000, 10000)).toEqual([
      FAYID_WALK_BOUNDS.minX + SCENE01_PLAYER_RADIUS,
      FAYID_WALK_BOUNDS.maxZ - SCENE01_PLAYER_RADIUS,
    ])
  })

  it('uses the alternative perimeter when supplied without changing the original boundary', () => {
    expect(clampScene01PlayerPosition(620, 0, ALTERNATIVE_NAVIGATION_LAYOUT.bounds)).toEqual([620, 0])
    expect(clampScene01PlayerPosition(620, 0)[0]).toBe(FAYID_WALK_BOUNDS.maxX - SCENE01_PLAYER_RADIUS)
    expect(clampScene01PlayerPosition(1000, 1000, ALTERNATIVE_NAVIGATION_LAYOUT.bounds)).toEqual([
      ALTERNATIVE_NAVIGATION_LAYOUT.bounds.maxX - SCENE01_PLAYER_RADIUS,
      ALTERNATIVE_NAVIGATION_LAYOUT.bounds.maxZ - SCENE01_PLAYER_RADIUS,
    ])
  })
})
