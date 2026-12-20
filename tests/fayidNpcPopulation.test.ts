import { describe, expect, it } from 'vitest'
import { FAYID_WALK_BOUNDS } from '../src/world/fayid/FayidMasterplan'
import { isFayidPositionBlocked } from '../src/world/fayid/FayidNavigation'
import {
  FAYID_NPC_LOD_DISTANCES,
  FAYID_NPC_ROSTER,
  getFayidNpcGroundHeight,
  getFayidNpcTier,
  getFayidNpcVisualCategory,
} from '../src/world/fayid/FayidNpcRoster'

describe('Fayid NPC population', () => {
  it('defines a unique, role-based population within the visual target', () => {
    expect(FAYID_NPC_ROSTER.length).toBeGreaterThanOrEqual(35)
    expect(FAYID_NPC_ROSTER.length).toBeLessThanOrEqual(50)
    expect(new Set(FAYID_NPC_ROSTER.map(({ id }) => id)).size).toBe(FAYID_NPC_ROSTER.length)

    const roles = new Set(FAYID_NPC_ROSTER.map(({ role }) => role))
    expect(roles).toEqual(new Set([
      'officer',
      'soldier',
      'driver',
      'aircraft-technician',
      'radio-operator',
      'storekeeper',
      'medical-staff',
      'guard',
      'mess-staff',
    ]))
    expect(FAYID_NPC_ROSTER.every(({ role, visualCategory }) =>
      visualCategory === getFayidNpcVisualCategory(role),
    )).toBe(true)
    expect(getFayidNpcVisualCategory('officer')).toBe('officer')
    expect(getFayidNpcVisualCategory('soldier')).toBe('soldier')
  })

  it('covers the required ambient actions, carried objects, and interaction-ready roles', () => {
    const actions = new Set(FAYID_NPC_ROSTER.map(({ motion }) => motion))
    expect(actions).toEqual(new Set(['idle', 'walk', 'turn', 'talk', 'work', 'sit', 'radio']))
    expect(FAYID_NPC_ROSTER.some(({ interactive }) => interactive)).toBe(true)
    expect(FAYID_NPC_ROSTER.some(({ carry }) => carry === 'radio')).toBe(true)
    expect(FAYID_NPC_ROSTER.some(({ carry }) => carry === 'toolbox')).toBe(true)
    expect(FAYID_NPC_ROSTER.some(({ carry }) => carry === 'clipboard')).toBe(true)
  })

  it('keeps actors and authored patrol paths within bounds and clear of collidable facilities', () => {
    const positions = FAYID_NPC_ROSTER.flatMap(({ id, position, path }) => [
      { id, point: position },
      ...(path ?? []).map((point) => ({ id, point })),
    ])
    for (const { id, point: [x, z] } of positions) {
      expect(x).toBeGreaterThanOrEqual(FAYID_WALK_BOUNDS.minX)
      expect(x).toBeLessThanOrEqual(FAYID_WALK_BOUNDS.maxX)
      expect(z).toBeGreaterThanOrEqual(FAYID_WALK_BOUNDS.minZ)
      expect(z).toBeLessThanOrEqual(FAYID_WALK_BOUNDS.maxZ)
      expect(isFayidPositionBlocked(x, z), `${id} overlaps a collidable facility at (${x}, ${z})`).toBe(false)
    }

    for (let first = 0; first < FAYID_NPC_ROSTER.length; first++) {
      for (let second = first + 1; second < FAYID_NPC_ROSTER.length; second++) {
        const a = FAYID_NPC_ROSTER[first]
        const b = FAYID_NPC_ROSTER[second]
        const distance = Math.hypot(a.position[0] - b.position[0], a.position[1] - b.position[1])
        expect(distance, `${a.id} is too close to ${b.id}`).toBeGreaterThanOrEqual(3)
      }
    }
  })

  it('selects interactive, nearby, and distant tiers at their authored thresholds', () => {
    expect(FAYID_NPC_LOD_DISTANCES.interactive).toBeLessThan(FAYID_NPC_LOD_DISTANCES.nearby)
    expect(getFayidNpcTier(10, true)).toBe('L0')
    expect(getFayidNpcTier(25, true)).toBe('L1')
    expect(getFayidNpcTier(60, false)).toBe('L1')
    expect(getFayidNpcTier(111, false)).toBe('L2')
    expect(() => getFayidNpcTier(Number.NaN, false)).toThrow()
  })

  it('samples each actor ground position and rejects invalid terrain heights', () => {
    expect(getFayidNpcGroundHeight((x, z) => x + z, 2, 3)).toBe(5)
    expect(getFayidNpcGroundHeight(undefined, 2, 3)).toBe(0)
    expect(() => getFayidNpcGroundHeight(() => Number.NaN, 2, 3)).toThrow(
      'Invalid Fayid NPC ground height.',
    )
  })
})
