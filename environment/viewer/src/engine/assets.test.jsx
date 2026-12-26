import { describe, expect, it } from 'vitest'
import { resolveAssetMaterialId } from './assets.jsx'

describe('asset material overrides', () => {
  it('uses the daylight glass recipe for building facades only', () => {
    expect(resolveAssetMaterialId('facade_glass', 'building')).toBe('facade_glass_daylight')
    expect(resolveAssetMaterialId('facade_glass', 'prop')).toBe('facade_glass')
    expect(resolveAssetMaterialId('facade_stone', 'building')).toBe('facade_stone')
  })
})
