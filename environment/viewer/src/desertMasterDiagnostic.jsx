import { createDuneHeight } from './dunes.jsx'
import { createLandformHeight } from './landforms.jsx'

export function createDesertMasterHeight(data) {
  const landform = createLandformHeight(data)
  const dunes = createDuneHeight({
    seed: (data.seed ^ 0x65726473) >>> 0,
    amplitude: Math.min(20, data.amplitude * 0.25),
    frequency: Math.min(1, data.frequency * 3),
  })
  const angle = data.seed / 0xffffffff * Math.PI
  const alongX = Math.cos(angle)
  const alongZ = Math.sin(angle)
  return (x, z) => {
    const base = landform(x, z)
    const along = x * alongX + z * alongZ
    const across = -x * alongZ + z * alongX
    const center = 450 * Math.sin(along / 750) + 160 * Math.sin(along / 260)
    const ridge = Math.exp(-(((across - center) / 360) ** 2))
    const peaks = 0.7 + 0.3 * Math.sin(along / 310) ** 2
    const valley = Math.exp(-(((along + 350 + 180 * Math.sin(across / 500)) / 230) ** 2))
    return base + data.amplitude * (300 / 70 * ridge * peaks - 55 / 70 * valley)
      + dunes(x, z) * (1 - 0.8 * ridge)
  }
}
