import { describe, expect, it } from 'vitest'
import { getScene01MovementInput } from '../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController'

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
})
