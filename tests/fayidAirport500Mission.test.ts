import { describe, expect, it } from 'vitest'
import {
  completeFayid500AdminInteraction,
  completeFayid500HangarInteraction,
  createFayid500MissionState,
  startFayid500Mission,
  startFayid500MissionBriefing,
} from '../src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Mission'

describe('Fayid Airport 500 mission state', () => {
  it('starts at the cinematic introduction and progresses deterministically', () => {
    const initial = createFayid500MissionState()
    expect(initial.phase).toBe('intro')
    expect(initial.completed).toBe(false)
    expect(startFayid500MissionBriefing()).toBe('briefing')
    expect(startFayid500Mission()).toBe('reach-admin')
  })

  it('requires the admin interaction before the hangar objective', () => {
    const initial = { ...createFayid500MissionState(), phase: 'reach-admin' as const }
    expect(completeFayid500AdminInteraction(initial).phase).toBe('reach-admin')

    const interacting = { ...initial, phase: 'interact-admin' as const }
    const progressed = completeFayid500AdminInteraction(interacting)
    expect(progressed.phase).toBe('reach-hangar')
    expect(progressed.objectiveIndex).toBe(2)
  })

  it('completes only from hangar interaction or dialogue', () => {
    const initial = { ...createFayid500MissionState(), phase: 'reach-hangar' as const }
    expect(completeFayid500HangarInteraction(initial).completed).toBe(false)

    const interacting = { ...initial, phase: 'interact-hangar' as const }
    expect(completeFayid500HangarInteraction(interacting)).toMatchObject({
      phase: 'complete',
      completed: true,
      objectiveIndex: 3,
    })

    const dialogue = { ...initial, phase: 'dialogue-hangar' as const }
    expect(completeFayid500HangarInteraction(dialogue).completed).toBe(true)
  })
})
