import { describe, expect, it } from 'vitest'
import { resolveAssetMaterialId } from './assets.jsx'
import { modernMaterialId } from './instances.jsx'

describe('asset material overrides', () => {
  it('uses the daylight glass recipe for building facades only', () => {
    expect(resolveAssetMaterialId('facade_glass', 'building')).toBe('facade_glass_daylight')
    expect(resolveAssetMaterialId('facade_glass', 'prop')).toBe('facade_glass')
    expect(resolveAssetMaterialId('facade_stone', 'building')).toBe('facade_stone')
  })

  describe('isolated modern urban materials', () => {
    it('only replaces the modern-city candidate building materials', () => {
      expect(modernMaterialId('modern-urban-master-v4', 'bld_apartment_a', 'glass_window'))
        .toBe('modern_window_daylight_v4')
      expect(modernMaterialId('modern-urban-master-v4', 'bld_apartment_a', 'facade_stone_bay'))
        .toBe('modern_stone_bay_v4')
      expect(modernMaterialId('modern-urban-master-v3', 'bld_apartment_a', 'glass_window')).toBe('glass_window')
      expect(modernMaterialId('modern-urban-master-v4', 'hst_house_a', 'glass_window')).toBe('glass_window')
      expect(modernMaterialId('modern-urban-master-v5', 'bld_res_mid_a', 'facade_concrete'))
        .toBe('modern_concrete_wall_v5')
      expect(modernMaterialId('modern-urban-master-v5', 'bld_res_mid_a', 'glass_window'))
        .toBe('modern_window_daylight_v4')
      expect(modernMaterialId('modern-urban-master-v4', 'bld_res_mid_a', 'facade_concrete'))
        .toBe('facade_concrete')
    })
  })
})
