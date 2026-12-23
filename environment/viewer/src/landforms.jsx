function lattice(x, z, seed) {
  let value = Math.imul(x, 0x1f123bb5) ^ Math.imul(z, 0x5f356495) ^ seed
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
  value = Math.imul(value ^ (value >>> 16), 0x45d9f3b)
  return ((value ^ (value >>> 16)) >>> 0) / 0xffffffff * 2 - 1
}

function noise(x, z, seed) {
  const ix = Math.floor(x)
  const iz = Math.floor(z)
  const tx = x - ix
  const tz = z - iz
  const sx = tx * tx * (3 - 2 * tx)
  const sz = tz * tz * (3 - 2 * tz)
  const a = lattice(ix, iz, seed)
  const b = lattice(ix + 1, iz, seed)
  const c = lattice(ix, iz + 1, seed)
  const d = lattice(ix + 1, iz + 1, seed)
  return (a + (b - a) * sx) * (1 - sz) + (c + (d - c) * sx) * sz
}

export function createLandformHeight({ seed, amplitude, frequency }) {
  if (!Number.isInteger(seed) || seed < 0 || seed > 0xffffffff ||
      !Number.isFinite(amplitude) || amplitude < 0 || amplitude > 100 ||
      !Number.isFinite(frequency) || frequency < 0.0001 || frequency > 1) {
    throw new Error('Invalid diagnostic landform parameters')
  }
  return (x, z) => {
    if (!Number.isFinite(x) || !Number.isFinite(z) ||
        Math.abs(x * frequency) > 0x3fffffff || Math.abs(z * frequency) > 0x3fffffff) {
      throw new Error('Invalid diagnostic landform coordinates')
    }
    const broad = noise(x * frequency * 0.35, z * frequency * 0.35, seed)
    const ridge = 1 - Math.abs(noise(x * frequency * 0.7, z * frequency * 0.7, seed ^ 0x13579bdf))
    const detail = noise(x * frequency * 2, z * frequency * 2, seed ^ 0x2468ace0)
    const valley = Math.max(0, 0.35 - Math.abs(noise(x * frequency * 0.25, z * frequency * 0.25, seed ^ 0x1badb002)))
    return amplitude * (0.65 * broad + 0.9 * ridge * ridge - 0.35 + 0.12 * detail - 0.35 * valley)
  }
}
