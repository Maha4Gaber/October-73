import { describe, expect, it } from 'vitest'
import { createSoilSection, sampleSoilProfile, validateSoilProfile } from './soilProfile.jsx'

const layers = [
  {
    id: 'sand', category: 'sand', thickness: 1, moisture: 0.1, color: '#b89c6d',
    evidence: {
      status: 'UNVERIFIED', source: 'synthetic-test-fixture', sourceDate: null, reference: null,
      note: 'Synthetic test data; not a geographic observation.',
    },
  },
  {
    id: 'soil', category: 'mixed-soil', thickness: 2, moisture: 0.3, color: '#846a4f',
    evidence: {
      status: 'INTERPRETED', source: 'test survey', sourceDate: '2024-02-29', reference: 'fixture:survey-1',
      note: 'Test-only interpretation with a dated reference.',
    },
  },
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
    expect(() => validateSoilProfile([{ ...layers[0], evidence: undefined }])).toThrow()
    expect(() => validateSoilProfile([{
      ...layers[1], evidence: { ...layers[1].evidence, sourceDate: '2023-02-29' },
    }])).toThrow()
    expect(() => validateSoilProfile([{
      ...layers[1], evidence: { ...layers[1].evidence, reference: null },
    }])).toThrow('dated reference')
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
