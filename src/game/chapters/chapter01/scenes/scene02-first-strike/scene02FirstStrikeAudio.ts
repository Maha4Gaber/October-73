export type Scene02Audio = {
  activate: () => Promise<void>
  playFirstImpact: () => void
  playSecondaryImpact: () => void
  playRoomAmbience: () => void
  playRadioStatic: () => void
  dispose: () => void
}

export function createScene02FirstStrikeAudio(): Scene02Audio {
  let context: AudioContext | null = null
  let master: GainNode | null = null
  let noiseBuffer: AudioBuffer | null = null
  let ambienceGain: GainNode | null = null
  let disposed = false
  const sources = new Set<AudioScheduledSourceNode>()

  const track = (source: AudioScheduledSourceNode) => {
    sources.add(source)
    source.addEventListener('ended', () => sources.delete(source), { once: true })
  }

  const ensureContext = () => {
    if (disposed) throw new Error('Scene 02 audio has already been disposed.')
    if (!window.AudioContext) throw new Error('This browser does not support Web Audio.')
    if (!context) {
      context = new window.AudioContext()
      master = context.createGain()
      master.gain.value = 0.52
      master.connect(context.destination)

      noiseBuffer = context.createBuffer(1, context.sampleRate, context.sampleRate)
      const samples = noiseBuffer.getChannelData(0)
      let seed = 19670605
      for (let index = 0; index < samples.length; index += 1) {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
        samples[index] = (seed / 0x100000000) * 2 - 1
      }
    }
    if (context.state === 'closed') throw new Error('Scene 02 audio context is closed.')
    return context
  }

  const playImpact = (secondary: boolean) => {
    const activeContext = context
    const destination = master
    if (disposed || activeContext?.state !== 'running' || !destination) return

    const startAt = activeContext.currentTime + 0.03
    ambienceGain?.gain.setTargetAtTime(0.0001, startAt, 0.05)
    ambienceGain?.gain.setTargetAtTime(0.004, startAt + 1.3, 0.5)
    const low = activeContext.createOscillator()
    const lowGain = activeContext.createGain()
    low.type = 'triangle'
    low.frequency.setValueAtTime(secondary ? 48 : 56, startAt)
    low.frequency.exponentialRampToValueAtTime(secondary ? 31 : 36, startAt + 0.75)
    lowGain.gain.setValueAtTime(0.0001, startAt)
    lowGain.gain.exponentialRampToValueAtTime(secondary ? 0.045 : 0.06, startAt + 0.08)
    lowGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.15)
    low.connect(lowGain)
    lowGain.connect(destination)
    track(low)
    low.start(startAt)
    low.stop(startAt + 1.2)

    if (!noiseBuffer) return
    const noise = activeContext.createBufferSource()
    const filter = activeContext.createBiquadFilter()
    const noiseGain = activeContext.createGain()
    noise.buffer = noiseBuffer
    filter.type = 'lowpass'
    filter.frequency.value = secondary ? 520 : 680
    noiseGain.gain.setValueAtTime(0.0001, startAt)
    noiseGain.gain.exponentialRampToValueAtTime(secondary ? 0.018 : 0.024, startAt + 0.06)
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.8)
    noise.connect(filter)
    filter.connect(noiseGain)
    noiseGain.connect(destination)
    track(noise)
    noise.start(startAt)
    noise.stop(startAt + 0.85)
  }

  return {
    activate: async () => {
      const activeContext = ensureContext()
      await activeContext.resume()
    },
    playFirstImpact: () => playImpact(false),
    playSecondaryImpact: () => playImpact(true),
    playRoomAmbience: () => {
      const activeContext = context
      const destination = master
      if (disposed || activeContext?.state !== 'running' || !destination || !noiseBuffer || ambienceGain) return

      const source = activeContext.createBufferSource()
      const filter = activeContext.createBiquadFilter()
      const gain = activeContext.createGain()
      source.buffer = noiseBuffer
      source.loop = true
      filter.type = 'lowpass'
      filter.frequency.value = 180
      gain.gain.value = 0.004
      source.connect(filter)
      filter.connect(gain)
      gain.connect(destination)
      ambienceGain = gain
      track(source)
      source.start()
    },
    playRadioStatic: () => {
      const activeContext = context
      const destination = master
      if (disposed || activeContext?.state !== 'running' || !destination || !noiseBuffer) return
      const startAt = activeContext.currentTime + 0.02
      const source = activeContext.createBufferSource()
      const filter = activeContext.createBiquadFilter()
      const gain = activeContext.createGain()
      source.buffer = noiseBuffer
      filter.type = 'bandpass'
      filter.frequency.value = 1350
      filter.Q.value = 0.7
      gain.gain.setValueAtTime(0.0001, startAt)
      gain.gain.exponentialRampToValueAtTime(0.025, startAt + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + 0.62)
      source.connect(filter)
      filter.connect(gain)
      gain.connect(destination)
      track(source)
      source.start(startAt)
      source.stop(startAt + 0.64)
    },
    dispose: () => {
      if (disposed) return
      disposed = true
      sources.forEach((source) => source.stop())
      sources.clear()
      ambienceGain?.disconnect()
      master?.disconnect()
      const activeContext = context
      context = null
      master = null
      noiseBuffer = null
      ambienceGain = null
      if (activeContext && activeContext.state !== 'closed') void activeContext.close()
    },
  }
}
