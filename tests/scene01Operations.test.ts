import { describe, expect, it } from 'vitest'
import {
  createScene01OperationsState,
  getScene01OperationsInteraction,
  reduceScene01OperationsState,
} from '../src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsState'
import {
  isScene01OperationsPositionBlocked,
  moveScene01OperationsPosition,
} from '../src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsNavigation'
import { SCENE01_OPERATIONS_DIALOGUE } from '../src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsDialogue'

describe('Scene 01 operations flow', () => {
  it('starts in free exploration without a countdown or mandatory optional inspections', () => {
    const initial = createScene01OperationsState()
    expect(initial.phase).toBe('free-exploration')
    expect(initial.objective).toBe('none')
    expect(initial.disturbancePlayed).toBe(false)
    expect(initial.inspectedObjects).toEqual([])

    const afterInspection = reduceScene01OperationsState(initial, {
      type: 'object-inspected',
      object: 'map',
    })
    expect(afterInspection.phase).toBe('free-exploration')
    expect(getScene01OperationsInteraction(0, -5, afterInspection)).toBeNull()
  })

  it('advances disturbance, telephone, assignment, and ending only once in order', () => {
    const initial = createScene01OperationsState()
    const afterIntroduction = reduceScene01OperationsState(initial, { type: 'introduction-completed' })
    expect(afterIntroduction.phase).toBe('awaiting-telephone')
    expect(afterIntroduction.disturbancePlayed).toBe(true)
    expect(reduceScene01OperationsState(afterIntroduction, { type: 'introduction-completed' })).toBe(afterIntroduction)

    const afterTelephone = reduceScene01OperationsState(afterIntroduction, { type: 'telephone-answered' })
    expect(afterTelephone.objective).toBe('understand-situation')
    expect(reduceScene01OperationsState(afterTelephone, { type: 'telephone-answered' })).toBe(afterTelephone)

    const afterAssignment = reduceScene01OperationsState(afterTelephone, { type: 'assignment-given' })
    expect(afterAssignment.objective).toBe('corridor')
    expect(reduceScene01OperationsState(afterAssignment, { type: 'corridor-reached' }).phase).toBe('complete')
    expect(reduceScene01OperationsState(initial, { type: 'corridor-reached' })).toBe(initial)
  })

  it('keeps object and airman interactions one-time', () => {
    const initial = createScene01OperationsState()
    const inspected = reduceScene01OperationsState(initial, { type: 'object-inspected', object: 'paperwork' })
    expect(reduceScene01OperationsState(inspected, { type: 'object-inspected', object: 'paperwork' })).toBe(inspected)
    const airman = reduceScene01OperationsState(inspected, { type: 'airman-conversation-completed' })
    expect(reduceScene01OperationsState(airman, { type: 'airman-conversation-completed' })).toBe(airman)
  })

  it('places the map interaction on the side wall instead of over the corridor doorway', () => {
    const afterIntroduction = reduceScene01OperationsState(createScene01OperationsState(), {
      type: 'introduction-completed',
    })
    expect(getScene01OperationsInteraction(4.2, -1.2, afterIntroduction)?.id).toBe('map')
    expect(getScene01OperationsInteraction(0, -3.9, afterIntroduction)).toBeNull()
  })

  it('keeps movement inside the room and corridor and blocks furniture', () => {
    expect(isScene01OperationsPositionBlocked(0, 0)).toBe(false)
    expect(isScene01OperationsPositionBlocked(-2, -1)).toBe(true)
    expect(isScene01OperationsPositionBlocked(-2.9, 0.65)).toBe(true)
    expect(isScene01OperationsPositionBlocked(-1.3, 0.65)).toBe(true)
    expect(isScene01OperationsPositionBlocked(5.59, -2.95)).toBe(true)
    expect(isScene01OperationsPositionBlocked(5.59, 1.1)).toBe(true)
    expect(isScene01OperationsPositionBlocked(5.0, 1.1)).toBe(false)
    expect(isScene01OperationsPositionBlocked(0, -5)).toBe(false)
    expect(isScene01OperationsPositionBlocked(0, -8.15)).toBe(false)
    expect(isScene01OperationsPositionBlocked(2, -5)).toBe(true)
    expect(isScene01OperationsPositionBlocked(0, -10)).toBe(true)
    expect(moveScene01OperationsPosition(0, -1, -2, 0)).toEqual([0, -1])
  })

  it('stores dialogue as fictional, one-time subtitle data without voice dependencies', () => {
    const lines = Object.values(SCENE01_OPERATIONS_DIALOGUE).flat()
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length)
    expect(lines.every((line) => line.fictional && line.replay === 'once' && line.voiceAsset === null)).toBe(true)
  })
})
