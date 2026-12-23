import { describe, expect, it } from 'vitest'
import { createSoilSection, sampleSoilProfile, validateSoilProfile } from './soilProfile.jsx'

const layers = [
  { id: 'sand', category: 'sand', source: 'fixture', thickness: 1, moisture: 0.1, color: '#b89c6d' },
  { id: 'soil', category: 'mixed-soil', source: 'fixture', thickness: 2, moisture: 0.3, color: '#846a4f' },
]

describe('soil profiles and sections', () => {
  it('resolves layer boundaries and rejects invalid data', () => {
    expect(validateSoilProfile(layers)).toBe(3)
    expect(sampleSoilProfile(layers, 0).id).toBe('sand')
    expect(sampleSoilProfile(layers, 1).id).toBe('soil')
    expect(sampleSoilProfile(layers, 3)).toBeNull()
    expect(() => sampleSoilProfile(layers, -0.1)).toThrow()
    expect(() => validateSoilProfile([layers[0], layers[0]])).toThrow()
    expect(() => validateSoilProfile([{ ...layers[0], moisture: 1.1 }])).toThrow()
    expect(() => validateSoilProfile([{ ...layers[0], thickness: 0 }])).toThrow()
  })

  it('constructs separate depth bands following the measured surface', () => {
    const section = createSoilSection({ layers, minX: -1, maxX: 1, z: 2, segments: 2, sampleHeight: (x) => 4 + x })
    try {
      const position = section.getAttribute('position')
      expect(section.groups.map((group) => group.count)).toEqual([12, 12])
      expect(position.getY(0)).toBeCloseTo(3)
      expect(position.getY(1)).toBeCloseTo(2)
      expect(position.getY(6)).toBeCloseTo(2)
      expect(position.getY(7)).toBeCloseTo(0)
    } finally {
      section.dispose()
    }
    expect(() => createSoilSection({ layers, minX: 0, maxX: 1, z: 0, segments: 2, sampleHeight: () => null })).toThrow()
  })
})
