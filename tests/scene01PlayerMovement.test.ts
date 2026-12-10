import { describe, expect, it } from 'vitest'
import {
  clampScene01PlayerPosition,
  getScene01MovementInput,
} from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController'
import { FAYID_WALK_BOUNDS } from '../src/world/fayid/FayidMasterplan'
import { SCENE01_PLAYER_RADIUS } from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation'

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

  it('allows travel across the airport while keeping the player inside the perimeter', () => {
    expect(clampScene01PlayerPosition(360, -80)).toEqual([360, -80])
    expect(clampScene01PlayerPosition(-250, -100)).toEqual([-250, -100])
    expect(clampScene01PlayerPosition(-10000, 10000)).toEqual([
      FAYID_WALK_BOUNDS.minX + SCENE01_PLAYER_RADIUS,
      FAYID_WALK_BOUNDS.maxZ - SCENE01_PLAYER_RADIUS,
    ])
  })
})
