import { createLandformHeight } from './landforms.jsx'

export function createDuneHeight({ seed, amplitude, frequency }) {
  const broad = createLandformHeight({
    seed,
    amplitude: amplitude * 0.1,
    frequency: Math.max(0.0001, frequency * 0.35),
  })
  const angle = seed / 0xffffffff * Math.PI
  const directionX = Math.cos(angle)
  const directionZ = Math.sin(angle)
  const wavelength = Math.min(512, Math.max(32, 1 / (frequency * 3)))
  const waveScale = Math.PI * 2 / wavelength

  return (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        Math.abs(x * frequency) > 0x3fffffff || Math.abs(z * frequency) > 0x3fffffff) {
      throw new Error('Invalid diagnostic dune coordinates')
    }
    const along = x * directionX + z * directionZ
    const across = -x * directionZ + z * directionX
    const phase = (across + Math.sin(along * waveScale * 0.25) * wavelength * 0.08) * waveScale
    const wave = Math.sin(phase)
    const asymmetricWave = Math.sign(wave) * Math.pow(Math.abs(wave), 1.4)
    return amplitude * 0.45 * asymmetricWave + broad(x, z)
  }
}
