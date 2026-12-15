import { describe, expect, it } from 'vitest'
import {
  createScene02State,
  getScene02Interaction,
  hasReachedInjuredSoldierSafePosition,
  isScene02PositionBlocked,
  isScene02SafeCorridorPosition,
  moveScene02Position,
  reduceScene02State,
} from '../src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeState'
import { SCENE02_FIRST_STRIKE_DIALOGUE } from '../src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeDialogue'

function routeIsClear(
  route: readonly (readonly [number, number])[],
  exitDoorOpen: boolean,
) {
  for (let segment = 0; segment < route.length - 1; segment += 1) {
    const [startX, startZ] = route[segment]
    const [endX, endZ] = route[segment + 1]
    const steps = Math.ceil(Math.hypot(endX - startX, endZ - startZ) / 0.05)
    for (let step = 0; step <= steps; step += 1) {
      const progress = step / steps
      const x = startX + (endX - startX) * progress
      const z = startZ + (endZ - startZ) * progress
      expect(isScene02PositionBlocked(x, z, { exitDoorOpen })).toBe(false)
    }
  }
}

describe('Scene 02 first strike flow', () => {
  it('requires reacting to the impact before leaving the exposed corridor', () => {
    const initial = createScene02State()
    expect(initial.phase).toBe('react-to-strike')
    expect(isScene02SafeCorridorPosition(0, -8.15)).toBe(false)
    expect(isScene02SafeCorridorPosition(0, -7.2)).toBe(true)
    expect(reduceScene02State(initial, { type: 'safe-position-reached' })).toBe(initial)
    const afterImpact = reduceScene02State(initial, { type: 'first-impact' })
    expect(reduceScene02State(afterImpact, { type: 'safe-position-reached' }).phase).toBe('help-injured')
  })

  it('requires helping the injured soldier and moving him to safety before communications', () => {
    const afterImpact = reduceScene02State(createScene02State(), { type: 'first-impact' })
    const safe = reduceScene02State(afterImpact, { type: 'safe-position-reached' })
    expect(getScene02Interaction(0, -6.25, safe)?.id).toBe('injured-soldier')
    expect(reduceScene02State(safe, { type: 'injured-soldier-secured' })).toBe(safe)
    const assisting = reduceScene02State(safe, { type: 'assist-started' })
    expect(hasReachedInjuredSoldierSafePosition(-7.9)).toBe(false)
    expect(hasReachedInjuredSoldierSafePosition(-8.05)).toBe(true)
    expect(reduceScene02State(assisting, { type: 'injured-soldier-secured' }).phase).toBe('communications')
  })

  it('allows the radio to remain optional without blocking the exit or regroup', () => {
    let state = createScene02State()
    state = reduceScene02State(state, { type: 'first-impact' })
    state = reduceScene02State(state, { type: 'safe-position-reached' })
    state = reduceScene02State(state, { type: 'assist-started' })
    state = reduceScene02State(state, { type: 'injured-soldier-secured' })
    state = reduceScene02State(state, { type: 'communications-reached' })
    expect(state.radioInspected).toBe(false)
    expect(getScene02Interaction(2.4, -0.5, state)?.id).toBe('radio')
    state = reduceScene02State(state, { type: 'exit-door-opened' })
    state = reduceScene02State(state, { type: 'exterior-reached' })
    expect(state.phase).toBe('regroup')
    state = reduceScene02State(state, { type: 'regrouped' })
    expect(state.phase).toBe('complete')
  })

  it('blocks the exit until opened and keeps a traversable route to the regroup point', () => {
    expect(isScene02PositionBlocked(0, -9.05, { exitDoorOpen: false })).toBe(true)
    const safeRoomRoute = [
      [0, -8.15], [0, -7.2], [0, -6.25], [0, -8.05],
      [-0.2, -4.5], [-0.2, -3.1], [1.4, -1.2], [2.4, -0.5],
    ] as const
    routeIsClear(safeRoomRoute, false)

    const exitRoute = [
      [0, -8.05], [0, -8.6], [0, -9.5], [0, -10.2], [0, -13],
      [1.2, -14.5], [2.4, -15.2],
    ] as const
    routeIsClear(exitRoute, true)
    expect(isScene02PositionBlocked(0, -9.05, { exitDoorOpen: true })).toBe(false)
    expect(moveScene02Position(0, -8.6, 0, -0.5, { exitDoorOpen: false })).toEqual([0, -8.6])
  })

  it('labels every scene line as fictional and keeps subtitle identifiers unique', () => {
    const lines = Object.values(SCENE02_FIRST_STRIKE_DIALOGUE).flat()
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length)
    expect(lines.every((line) => line.fictional)).toBe(true)
  })
})
