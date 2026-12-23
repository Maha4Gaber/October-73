import { describe, expect, it } from 'vitest'
import { diagnosticSoilWeights } from './soil.jsx'

describe('diagnostic soil weights', () => {
  it('keeps normalized nonnegative weights and favors rock on steep slopes', () => {
    for (const slope of [0, 0.3, 0.8, Math.PI / 2]) {
      for (const moisture of [0, 0.5, 1]) {
        const weights = diagnosticSoilWeights(slope, moisture)
        expect(Object.values(weights).every((value) => value >= 0 && value <= 1)).toBe(true)
        expect(weights.sand + weights.rock + weights.sediment).toBeCloseTo(1, 10)
      }
    }
    expect(diagnosticSoilWeights(1, 0.5).rock).toBeGreaterThan(diagnosticSoilWeights(0, 0.5).rock)
    expect(diagnosticSoilWeights(0, 1).sediment).toBeGreaterThan(diagnosticSoilWeights(0, 0).sediment)
  })

  it('rejects invalid slopes and moisture values', () => {
    expect(() => diagnosticSoilWeights(NaN, 0)).toThrow()
    expect(() => diagnosticSoilWeights(0, 1.1)).toThrow()
    expect(() => diagnosticSoilWeights(-0.1, 0)).toThrow()
  })
})
