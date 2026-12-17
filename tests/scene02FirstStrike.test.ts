import { describe, expect, it } from 'vitest'
import {
  createScene02State,
  getScene02Interaction,
  hasExitedOperationsBuilding,
  hasLookedTowardSky,
  hasReachedInjuredSoldierSafePosition,
  hasReturnedToOperations,
  isScene02PositionBlocked,
  getScene02NavigationTarget,
  moveScene02Position,
  reduceScene02State,
  SCENE02_INTERACTION_POSITIONS,
} from '../src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeState'
import { SCENE02_FIRST_STRIKE_DIALOGUE } from '../src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeDialogue'
import {
  CH01_ADMIN_NORTH_DOOR_POSITION,
  CH01_COMMS_DOOR_POSITION,
  CH01_OPERATIONS_BUILDING_CENTER,
  CH01_OPERATIONS_BUILDING_START,
  CH01_SCENE02_START,
  CH01_WORLD_SCALE,
  fromChapter01WorldPoint,
  getChapter01DistanceMeters,
  resolveChapter01WorldMovement,
  toChapter01WorldPoint,
} from '../src/game/chapters/chapter01/chapter01FayidSpace'
import {
  SCENE02_AIRCRAFT_FLIGHT_DURATION,
  SCENE02_AIRCRAFT_TURNAROUND_PAUSE,
  getScene02AircraftFlightState,
} from '../src/game/chapters/chapter01/scenes/scene02-first-strike/scene02AircraftMotion'
import {
  SCENE02_SURVIVAL_CONFIG,
  getScene02BlastDamage,
  getScene02NextHealth,
} from '../src/game/chapters/chapter01/scenes/scene02-first-strike/scene02Survival'

function routeIsClear(
  route: readonly (readonly [number, number])[],
  operationsDoorOpen: boolean,
) {
  for (let segment = 0; segment < route.length - 1; segment += 1) {
    const [startX, startZ] = route[segment]
    const [endX, endZ] = route[segment + 1]
    const steps = Math.ceil(Math.hypot(endX - startX, endZ - startZ) / 0.05)
    for (let step = 0; step <= steps; step += 1) {
      const progress = step / steps
      const x = startX + (endX - startX) * progress
      const z = startZ + (endZ - startZ) * progress
      expect(
        isScene02PositionBlocked(x, z, { operationsDoorOpen }),
        `blocked route segment ${segment} at (${x.toFixed(2)}, ${z.toFixed(2)})`,
      ).toBe(false)
    }
  }
}

function stateAtInjuredSoldier() {
  let state = createScene02State()
  state = reduceScene02State(state, { type: 'building-exited' })
  state = reduceScene02State(state, { type: 'aircraft-heard' })
  state = reduceScene02State(state, { type: 'cinematic-started' })
  state = reduceScene02State(state, { type: 'airfield-impact' })
  state = reduceScene02State(state, { type: 'first-impact' })
  state = reduceScene02State(state, { type: 'cinematic-completed' })
  state = reduceScene02State(state, { type: 'secondary-impact' })
  state = reduceScene02State(state, { type: 'operations-door-opened' })
  return reduceScene02State(state, { type: 'returned-to-building' })
}

describe('Scene 02 first strike flow', () => {
  it('keeps the aircraft reveal after the player exits, hears the aircraft and looks up', () => {
    const initial = createScene02State()
    expect(initial.phase).toBe('leave-building')
    expect(hasLookedTowardSky(Math.PI / 12 - 0.01)).toBe(false)
    expect(hasLookedTowardSky(Math.PI / 12)).toBe(true)
    expect(reduceScene02State(initial, { type: 'first-impact' })).toBe(initial)
    const [operationsX, operationsZ] = CH01_OPERATIONS_BUILDING_CENTER
    expect(hasExitedOperationsBuilding(operationsX, operationsZ - 11.7)).toBe(true)
    expect(hasExitedOperationsBuilding(operationsX, operationsZ - 11.5)).toBe(false)

    const outside = reduceScene02State(initial, { type: 'building-exited' })
    expect(outside.phase).toBe('aircraft-approach')
    expect(outside.operationsDoorOpen).toBe(false)
    expect(reduceScene02State(outside, { type: 'cinematic-started' })).toBe(outside)

    const heard = reduceScene02State(outside, { type: 'aircraft-heard' })
    expect(heard.objective).toBe('look-at-aircraft')
    expect(reduceScene02State(heard, { type: 'cinematic-started' }).phase).toBe('cinematic')
    const inCinematic = reduceScene02State(heard, { type: 'cinematic-started' })
    expect(reduceScene02State(inCinematic, { type: 'cinematic-completed' })).toBe(inCinematic)

    const impact = reduceScene02State(inCinematic, { type: 'first-impact' })
    expect(reduceScene02State(impact, { type: 'airfield-impact' }).airfieldImpactTriggered).toBe(true)
    const returning = reduceScene02State(impact, { type: 'cinematic-completed' })
    expect(returning.phase).toBe('return-to-building')
    expect(getScene02Interaction(...CH01_ADMIN_NORTH_DOOR_POSITION, returning)?.prompt)
      .toBe('افتح باب مبنى العمليات')
  })

  it('requires returning to operations before helping the injured soldier and moving him to safety', () => {
    const initial = createScene02State()
    const doorOpen = reduceScene02State(initial, { type: 'operations-door-opened' })
    expect(doorOpen).toBe(initial)
    const [operationsX, operationsZ] = CH01_OPERATIONS_BUILDING_CENTER
    expect(hasReturnedToOperations(operationsX, operationsZ)).toBe(true)

    const atInjured = stateAtInjuredSoldier()
    expect(atInjured.phase).toBe('help-injured')
    const injuredPosition = SCENE02_INTERACTION_POSITIONS.injuredSoldier
    expect(getScene02Interaction(injuredPosition[0], injuredPosition[1], atInjured)?.id)
      .toBe('injured-soldier')
    expect(reduceScene02State(atInjured, { type: 'injured-soldier-secured' })).toBe(atInjured)

    const assisting = reduceScene02State(atInjured, { type: 'assist-started' })
    expect(hasReachedInjuredSoldierSafePosition(
      operationsX,
      CH01_SCENE02_START[1] + 0.3,
    )).toBe(false)
    expect(hasReachedInjuredSoldierSafePosition(
      operationsX,
      CH01_SCENE02_START[1] + 0.2,
    )).toBe(true)
    expect(reduceScene02State(assisting, { type: 'injured-soldier-secured' }).phase).toBe('communications')
  })

  it('requires the radio interaction before returning, exiting and regrouping', () => {
    let state = reduceScene02State(stateAtInjuredSoldier(), { type: 'assist-started' })
    state = reduceScene02State(state, { type: 'injured-soldier-secured' })
    expect(state.phase).toBe('communications')
    expect(getScene02Interaction(
      SCENE02_INTERACTION_POSITIONS.radio[0],
      SCENE02_INTERACTION_POSITIONS.radio[1],
      state,
    )).toBeNull()

    state = reduceScene02State(state, { type: 'communications-reached' })
    expect(state.radioInspected).toBe(false)
    expect(state.phase).toBe('communications')
    expect(state.objective).toBe('use-radio')
    expect(getScene02Interaction(
      SCENE02_INTERACTION_POSITIONS.radio[0],
      SCENE02_INTERACTION_POSITIONS.radio[1],
      state,
    )?.prompt).toBe('استخدم جهاز اللاسلكي')
    state = reduceScene02State(state, { type: 'radio-inspected' })
    expect(state.radioInspected).toBe(true)
    expect(state.phase).toBe('return-to-operations')

    state = reduceScene02State(state, { type: 'operations-door-opened' })
    state = reduceScene02State(state, { type: 'returned-to-operations' })
    expect(state.phase).toBe('exit-building')
    state = reduceScene02State(state, { type: 'operations-door-closed' })
    expect(getScene02Interaction(
      CH01_ADMIN_NORTH_DOOR_POSITION[0],
      CH01_ADMIN_NORTH_DOOR_POSITION[1],
      state,
    )?.prompt).toBe('افتح باب الخروج')
    state = reduceScene02State(state, { type: 'exit-door-opened' })
    state = reduceScene02State(state, { type: 'exterior-reached' })
    expect(state.phase).toBe('regroup')
    state = reduceScene02State(state, { type: 'regrouped' })
    expect(state.phase).toBe('complete')
  })

  it('keeps the shared Fayid routes traversable and blocks the closed operations door', () => {
    const [operationsX, operationsZ] = CH01_OPERATIONS_BUILDING_CENTER
    const initialExit = [
      CH01_OPERATIONS_BUILDING_START,
      [operationsX, operationsZ - 3.8],
      [operationsX, operationsZ - 7],
      CH01_SCENE02_START,
      [operationsX, operationsZ - 11.7],
    ] as const
    routeIsClear(initialExit, true)

    const outsideToComms = [
      CH01_ADMIN_NORTH_DOOR_POSITION,
      [operationsX, operationsZ - 12],
      [-20, 180],
      [80, 150],
      [400, 90],
      [500, 60],
      [560, 60],
      [560, -220],
      [410, -220],
      [410, -290],
      CH01_COMMS_DOOR_POSITION,
    ] as const
    routeIsClear(outsideToComms, true)

    const returnToOperations = [...outsideToComms].reverse()
    routeIsClear(returnToOperations, true)

    const closedDoor = { operationsDoorOpen: false }
    expect(isScene02PositionBlocked(operationsX, operationsZ - 7, closedDoor)).toBe(true)
    expect(isScene02PositionBlocked(operationsX, operationsZ - 7.5, closedDoor)).toBe(false)
    expect(moveScene02Position(
      operationsX,
      operationsZ - 7.4,
      0,
      0.6,
      closedDoor,
    )).toEqual([operationsX, operationsZ - 7.4])
    routeIsClear([[operationsX, operationsZ - 5.7], CH01_ADMIN_NORTH_DOOR_POSITION], true)
  })

  it('shows only outdoor waypoints and updates their destination with the active task', () => {
    expect(getScene02NavigationTarget('check-communications', false)).toEqual({
      label: 'مبنى الاتصالات',
      position: CH01_COMMS_DOOR_POSITION,
    })
    expect(getScene02NavigationTarget('return-to-building', false)?.label).toBe('مبنى العمليات')
    expect(getScene02NavigationTarget('regroup', false)?.label).toBe('نقطة التجمع')
    expect(getScene02NavigationTarget('regroup', true)).toBeNull()
  })

  it('scales the shared Chapter 01 world and reports scaled physical distance', () => {
    const waypoint = getScene02NavigationTarget('check-communications', false)
    if (!waypoint) throw new Error('Expected the communications waypoint outdoors.')
    expect(waypoint.position).toEqual(CH01_COMMS_DOOR_POSITION)
    const displayedDistance = getChapter01DistanceMeters(
      CH01_SCENE02_START[0],
      CH01_SCENE02_START[1],
      waypoint.position[0],
      waypoint.position[1],
    )
    const originalDistance = Math.hypot(
      waypoint.position[0] - CH01_SCENE02_START[0],
      waypoint.position[1] - CH01_SCENE02_START[1],
    )
    expect(displayedDistance).toBeCloseTo(originalDistance * CH01_WORLD_SCALE)
    expect(displayedDistance).toBeLessThan(originalDistance)
    const scaled = toChapter01WorldPoint(...CH01_SCENE02_START)
    expect(fromChapter01WorldPoint(...scaled)[0]).toBeCloseTo(CH01_SCENE02_START[0])
    expect(fromChapter01WorldPoint(...scaled)[1]).toBeCloseTo(CH01_SCENE02_START[1])
    const moved = resolveChapter01WorldMovement(
      scaled[0],
      scaled[1],
      CH01_WORLD_SCALE,
      -CH01_WORLD_SCALE,
      (x, z, deltaX, deltaZ) => [x + deltaX, z + deltaZ],
    )
    expect(moved[0]).toBeCloseTo(scaled[0] + CH01_WORLD_SCALE)
    expect(moved[1]).toBeCloseTo(scaled[1] - CH01_WORLD_SCALE)
  })

  it('keeps aircraft moving, hides them after a pass, and restarts the flight offscreen', () => {
    const delay = 0.75
    expect(getScene02AircraftFlightState(0, delay).visible).toBe(false)
    expect(getScene02AircraftFlightState(delay, delay)).toEqual({ visible: true, progress: 0 })
    expect(
      getScene02AircraftFlightState(delay + SCENE02_AIRCRAFT_FLIGHT_DURATION / 2, delay).progress,
    ).toBeCloseTo(0.5)
    expect(
      getScene02AircraftFlightState(
        delay + SCENE02_AIRCRAFT_FLIGHT_DURATION + 0.2,
        delay,
      ).visible,
    ).toBe(false)
    expect(
      getScene02AircraftFlightState(
        delay + SCENE02_AIRCRAFT_FLIGHT_DURATION +
          SCENE02_AIRCRAFT_TURNAROUND_PAUSE,
        delay,
      ),
    ).toEqual({ visible: true, progress: 0 })
  })

  it('applies one-shot blast damage with distance falloff and a per-event ceiling', () => {
    expect(getScene02BlastDamage(0)).toBe(SCENE02_SURVIVAL_CONFIG.maxBlastDamage)
    expect(getScene02BlastDamage(SCENE02_SURVIVAL_CONFIG.blastRadiusMeters / 2))
      .toBe(Math.round(SCENE02_SURVIVAL_CONFIG.maxBlastDamage / 2))
    expect(getScene02BlastDamage(SCENE02_SURVIVAL_CONFIG.blastRadiusMeters)).toBe(0)
    expect(getScene02BlastDamage(SCENE02_SURVIVAL_CONFIG.blastRadiusMeters + 1)).toBe(0)
    expect(() => getScene02BlastDamage(2, 0)).toThrow('Invalid Scene 02 blast damage inputs.')
    expect(SCENE02_SURVIVAL_CONFIG.maxBlastDamage).toBeLessThan(
      SCENE02_SURVIVAL_CONFIG.initialHealth,
    )
    expect(getScene02NextHealth(100, 42)).toBe(58)
    expect(getScene02NextHealth(42, 42)).toBe(0)
    expect(() => getScene02NextHealth(101, 2)).toThrow('Invalid Scene 02 health update.')
  })

  it('labels every scene line as fictional and keeps subtitle identifiers unique', () => {
    const lines = Object.values(SCENE02_FIRST_STRIKE_DIALOGUE).flat()
    expect(new Set(lines.map((line) => line.id)).size).toBe(lines.length)
    expect(lines.every((line) => line.fictional)).toBe(true)
  })
})
