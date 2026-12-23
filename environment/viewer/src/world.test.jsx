import { expect, it } from 'vitest'
import { createDiagnosticWorld } from './world.jsx'

it('samples its actual surface, rejects points outside it, and disposes resources', () => {
  const world = createDiagnosticWorld({ size: 64, amplitude: 3, frequency: 0.13, color: '#a58b6a' })
  const disposed = []
  world.mesh.geometry.addEventListener('dispose', () => disposed.push('geometry'))
  world.mesh.material.addEventListener('dispose', () => disposed.push('material'))
  expect(world.sampleHeight(0, 0)).toBeCloseTo(0)
  expect(Number.isFinite(world.sampleHeight(8, 7))).toBe(true)
  expect(world.sampleHeight(33, 0)).toBeNull()
  world.setTerrainVisible(false)
  expect(Number.isFinite(world.sampleHeight(8, 7))).toBe(true)
  world.dispose()
  expect(disposed).toEqual(['geometry', 'material'])
})
