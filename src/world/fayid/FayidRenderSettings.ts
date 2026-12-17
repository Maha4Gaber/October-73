import { AgXToneMapping, SRGBColorSpace } from 'three'

export const FAYID_RENDERER_SETTINGS = {
  toneMapping: AgXToneMapping,
  toneMappingExposure: 1.08,
  outputColorSpace: SRGBColorSpace,
} as const
