import { describe, expect, it } from 'vitest'
import {
  advanceFayid500Mission,
  completeFayid500AdminInteraction,
  completeFayid500HangarInteraction,
  createFayid500MissionState,
  FAYID_500_STORE_INSPECTION_POINT,
  getFayid500AvailableInteractionIds,
  restartFayid500Mission,
  restoreFayid500MissionCheckpoint,
  selectFayid500Mission,
  startSelectedFayid500Mission,
  showFayid500MissionSelection,
} from '../src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Mission'
import { isFayid500BuildingCollision } from '../src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Player'
import {
  advanceFayid500Npc,
  createFayid500NpcState,
  FAYID_500_NPC_PLANS,
  FAYID_500_PATROL_ROUTE,
  setFayid500NpcBehavior,
} from '../src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500AI'
import type { Fayid500NpcState } from '../src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500AI'
import { getFayid500InteractionTargets } from '../src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Interactions'
import { fayid500Facility } from '../src/world/fayid/Fayid500Plan'

describe('Fayid Airport 500 mission state', () => {
  it('starts at the cinematic introduction and progresses deterministically', () => {
    const initial = createFayid500MissionState()
    expect(initial.phase).toBe('intro')
    expect(initial.completed).toBe(false)
  })

  it('requires the admin interaction before the hangar objective', () => {
    const initial = {
      ...createFayid500MissionState(),
      missionId: 'initial-recon' as const,
      phase: 'reach-admin' as const,
    }
    expect(completeFayid500AdminInteraction(initial).phase).toBe('reach-admin')

    const interacting = { ...initial, phase: 'interact-admin' as const }
    const progressed = completeFayid500AdminInteraction(interacting)
    expect(progressed.phase).toBe('reach-hangar')
    expect(progressed.objectiveIndex).toBe(2)
  })

  it('requires the hangar dialogue confirmation before completion', () => {
    const initial = {
      ...createFayid500MissionState(),
      missionId: 'initial-recon' as const,
      phase: 'reach-hangar' as const,
    }
    expect(completeFayid500HangarInteraction(initial).completed).toBe(false)

    const interacting = { ...initial, phase: 'interact-hangar' as const }
    expect(completeFayid500HangarInteraction(interacting).phase).toBe('dialogue-hangar')

    const dialogue = { ...initial, phase: 'dialogue-hangar' as const }
    expect(completeFayid500HangarInteraction(dialogue)).toMatchObject({
      phase: 'complete',
      completed: true,
      objectiveIndex: 5,
      completedMissionIds: ['initial-recon'],
    })
  })

  describe('Fayid Airport 500 world activity', () => {
    it('keeps every configured NPC home and route segment outside collidable facilities', () => {
      for (const plan of FAYID_500_NPC_PLANS) {
        expect(isFayid500BuildingCollision(plan.home[0], plan.home[1])).toBe(false)
        const points = [plan.home, ...(plan.route ?? [])]
        for (let segment = 0; segment < points.length - 1; segment += 1) {
          const start = points[segment]
          const end = points[segment + 1]
          const steps = Math.ceil(Math.hypot(end[0] - start[0], end[1] - start[1]))
          for (let step = 0; step <= steps; step += 1) {
            const ratio = steps === 0 ? 0 : step / steps
            const x = start[0] + (end[0] - start[0]) * ratio
            const z = start[1] + (end[1] - start[1]) * ratio
            expect(isFayid500BuildingCollision(x, z)).toBe(false)
          }
        }
      }
    })

    it('advances patrols deterministically and returns walking personnel to their post', () => {
      const patrol = FAYID_500_NPC_PLANS.find(({ behavior }) => behavior === 'patrol')
      const walker = FAYID_500_NPC_PLANS.find(({ behavior }) => behavior === 'walk')
      if (!patrol || !walker) throw new Error('Expected configured patrol and walking personnel.')

      const initialPatrol = createFayid500NpcState(patrol)
      let firstRun = initialPatrol
      let secondRun = initialPatrol
      for (let step = 0; step < 20; step += 1) {
        firstRun = advanceFayid500Npc(patrol, firstRun, 0.1)
        secondRun = advanceFayid500Npc(patrol, secondRun, 0.1)
      }
      expect(firstRun).toEqual(secondRun)
      expect(firstRun.position[0]).toBeCloseTo(-98.454)
      expect(firstRun.position[1]).toBeCloseTo(183.454)
      expect(firstRun.routeIndex).toBe(1)
      expect(firstRun.behavior).toBe('patrol')

      let walking = createFayid500NpcState(walker)
      walking = setFayid500NpcBehavior(walking, 'walk')
      for (let step = 0; step < 300; step += 1) {
        walking = advanceFayid500Npc(walker, walking, 0.1)
      }
      expect(walking.position).toEqual(walker.home)
      expect(walking.behavior).toBe('idle')

      expect(createFayid500NpcState(walker)).toEqual({
        position: walker.home,
        behavior: 'walk',
        routeIndex: 0,
        facingRadians: 0,
      })
    })

    it('supports guard look-at, conversation, and return-to-post states without random movement', () => {
      const guard = FAYID_500_NPC_PLANS.find(({ behavior }) => behavior === 'guard')
      const patrol = FAYID_500_NPC_PLANS.find(({ behavior }) => behavior === 'patrol')
      if (!guard || !patrol) throw new Error('Expected configured guard and patrol personnel.')

      const guarding = advanceFayid500Npc(guard, createFayid500NpcState(guard), 1)
      expect(guarding.position).toEqual(guard.home)
      expect(guarding.facingRadians).not.toBe(0)

      const talking = advanceFayid500Npc(
        guard,
        setFayid500NpcBehavior(guarding, 'conversation'),
        0.1,
        [-55, 190],
      )
      expect(talking.position).toEqual(guard.home)
      expect(talking.facingRadians).not.toBe(guarding.facingRadians)

      let returning: Fayid500NpcState = {
        ...createFayid500NpcState(patrol),
        position: FAYID_500_PATROL_ROUTE[2],
        behavior: 'return',
        routeIndex: 2,
      }
      for (let step = 0; step < 1200; step += 1) {
        returning = advanceFayid500Npc(patrol, returning, 0.1)
        if (returning.behavior === 'patrol' &&
          returning.position[0] === patrol.home[0] &&
          returning.position[1] === patrol.home[1]) break
      }
      expect(returning.position).toEqual(patrol.home)
      expect(returning.behavior).toBe('patrol')
    })
  })

  describe('Fayid Airport 500 facility interactions', () => {
    it('enables only contextual mission interactions and unlocks the guard after briefing', () => {
      const initial = createFayid500MissionState()
      expect(getFayid500InteractionTargets(initial)).toEqual([])

      const briefing = selectFayid500Mission(initial, 'initial-recon')
      expect(getFayid500InteractionTargets(briefing)).toEqual([])

      const active = startSelectedFayid500Mission(briefing)
      expect(getFayid500InteractionTargets(active).map(({ id }) => id)).toEqual(['GUARD-01'])

      const adminInteraction = advanceFayid500Mission(
        active,
        { kind: 'location', position: [0, 98] },
      )
      expect(getFayid500InteractionTargets(adminInteraction).map(({ id }) => id))
        .toEqual(['GUARD-01', 'ADMIN-01'])
      expect(getFayid500InteractionTargets(adminInteraction)
        .find(({ id }) => id === 'ADMIN-01')?.position).toEqual([0, 90])
    })

    it('places supply inspection at the approved service-road access point', () => {
      const first = selectFayid500Mission(createFayid500MissionState(), 'initial-recon')
      const completed = {
        ...first,
        completedMissionIds: ['initial-recon'] as const,
      }
      const supply = startSelectedFayid500Mission(
        selectFayid500Mission(completed, 'supply-readiness'),
      )
      expect(getFayid500InteractionTargets(supply).map(({ id }) => id)).toEqual(['GUARD-01'])

      const readyToInspect = advanceFayid500Mission(
        supply,
        { kind: 'location', position: FAYID_500_STORE_INSPECTION_POINT },
      )
      const target = getFayid500InteractionTargets(readyToInspect)
        .find(({ id }) => id === 'STORE-01')
      if (!target) throw new Error('Expected the store inspection interaction target.')
      expect(target).toMatchObject({
        label: 'نقطة فحص الإمداد',
        radius: 7,
      })
      expect(target.position).toEqual(FAYID_500_STORE_INSPECTION_POINT)

      const store = fayid500Facility('STORE-01')
      expect(Math.hypot(
        target.position[0] - store.center[0],
        target.position[1] - store.center[1],
      )).toBeLessThan(18)
      expect(isFayid500BuildingCollision(
        FAYID_500_STORE_INSPECTION_POINT[0],
        FAYID_500_STORE_INSPECTION_POINT[1],
      )).toBe(false)
    })
  })

  it('unlocks the supply mission only after the first mission is recorded complete', () => {
    const selection = showFayid500MissionSelection(createFayid500MissionState())
    const locked = selectFayid500Mission(selection, 'supply-readiness')
    expect(locked.phase).toBe('mission-select')

    const firstBriefing = selectFayid500Mission(selection, 'initial-recon')
    let active = startSelectedFayid500Mission(firstBriefing)
    expect(isFayid500BuildingCollision(0, 98)).toBe(false)
    active = advanceFayid500Mission(active, { kind: 'location', position: [0, 98] })
    expect(active.phase).toBe('interact-admin')
    expect(getFayid500AvailableInteractionIds(active)).toContain('ADMIN-01')
    active = advanceFayid500Mission(active, { kind: 'interaction', interactionId: 'ADMIN-01' })
    expect(isFayid500BuildingCollision(55, -110)).toBe(false)
    active = advanceFayid500Mission(active, { kind: 'location', position: [55, -110] })
    active = advanceFayid500Mission(active, { kind: 'interaction', interactionId: 'HANGAR-01' })
    active = advanceFayid500Mission(active, { kind: 'confirmation', interactionId: 'HANGAR-DIALOGUE' })
    expect(active.completedMissionIds).toEqual(['initial-recon'])

    const unlocked = selectFayid500Mission(showFayid500MissionSelection(active), 'supply-readiness')
    expect(unlocked.phase).toBe('briefing')
    expect(startSelectedFayid500Mission(unlocked).phase).toBe('reach-store')
  })

  it('completes, records, and restarts the operational supply check without stale progress', () => {
    const selection = showFayid500MissionSelection(createFayid500MissionState())
    const first = selectFayid500Mission(selection, 'initial-recon')
    const recorded = {
      ...first,
      completedMissionIds: ['initial-recon'] as const,
    }
    let supply = startSelectedFayid500Mission(
      selectFayid500Mission(showFayid500MissionSelection(recorded), 'supply-readiness'),
    )
    supply = advanceFayid500Mission(supply, {
      kind: 'location',
      position: FAYID_500_STORE_INSPECTION_POINT,
    })
    expect(supply.phase).toBe('interact-store')
    expect(getFayid500AvailableInteractionIds(supply)).toEqual(['GUARD-01', 'STORE-01'])
    supply = advanceFayid500Mission(supply, { kind: 'interaction', interactionId: 'STORE-01' })
    expect(supply).toMatchObject({
      phase: 'complete',
      completed: true,
      completedMissionIds: ['initial-recon', 'supply-readiness'],
    })
    expect(getFayid500AvailableInteractionIds(supply)).toEqual([])

    const restarted = restartFayid500Mission(supply)
    expect(restarted).toMatchObject({
      phase: 'intro',
      missionId: 'supply-readiness',
      objectiveIndex: 0,
      completed: false,
      completedMissionIds: ['initial-recon', 'supply-readiness'],
    })
    expect(getFayid500AvailableInteractionIds(restarted)).toEqual([])
  })

  it('restores the saved objective stage and removes interactions from the stale stage', () => {
    const stale = {
      ...createFayid500MissionState(),
      missionId: 'initial-recon' as const,
      phase: 'reach-admin' as const,
      checkpoint: 'reach-hangar' as const,
      objectiveIndex: 2,
    }
    const restored = restoreFayid500MissionCheckpoint(stale)
    expect(restored.phase).toBe('reach-hangar')
    expect(getFayid500AvailableInteractionIds(restored)).toEqual(['GUARD-01'])
  })

  it('rejects events from a different stage or target and refuses locked starts', () => {
    const selection = showFayid500MissionSelection(createFayid500MissionState())
    const lockedMission = selectFayid500Mission(selection, 'supply-readiness')
    expect(startSelectedFayid500Mission(lockedMission)).toEqual(lockedMission)

    const active = startSelectedFayid500Mission(
      selectFayid500Mission(selection, 'initial-recon'),
    )
    expect(advanceFayid500Mission(active, {
      kind: 'location',
      position: [40, 120],
    })).toBe(active)
    expect(advanceFayid500Mission(active, {
      kind: 'interaction',
      interactionId: 'ADMIN-01',
    })).toBe(active)
    expect(completeFayid500AdminInteraction({
      ...active,
      missionId: null,
      phase: 'interact-admin',
    })).toMatchObject({
      missionId: null,
      phase: 'interact-admin',
    })
  })
})
