type FayidAudioPosition = readonly [x: number, y: number, z: number]

export class FayidAmbientAudio {
  private context: AudioContext | null = null
  private masterGain: GainNode | null = null
  private noiseBuffer: AudioBuffer | null = null
  private radioGain: GainNode | null = null
  private radioTimer: number | null = null
  private readonly sources = new Set<AudioScheduledSourceNode>()
  private footstepIndex = 0

  async start() {
    if (!window.AudioContext) {
      throw new Error('This browser does not support Web Audio.')
    }

    if (!this.context) this.context = new window.AudioContext()
    if (this.context.state === 'closed') {
      throw new Error('The Fayid ambient audio context has been closed.')
    }
    if (!this.masterGain) this.createSoundscape(this.context)

    await this.context.resume()
    const now = this.context.currentTime
    this.masterGain?.gain.cancelScheduledValues(now)
    this.masterGain?.gain.setValueAtTime(0.0001, now)
    this.masterGain?.gain.linearRampToValueAtTime(0.55, now + 0.45)
    this.scheduleRadioBurst()
  }

  async pause() {
    if (this.radioTimer !== null) window.clearTimeout(this.radioTimer)
    this.radioTimer = null
    const context = this.context
    if (!context || context.state !== 'running') return
    const masterGain = this.masterGain
    const now = context.currentTime
    if (masterGain) {
      masterGain.gain.cancelScheduledValues(now)
      masterGain.gain.setValueAtTime(masterGain.gain.value, now)
      masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.2)
    }
    await new Promise<void>((resolve) => window.setTimeout(resolve, 220))
    await context.suspend()
  }

  updateListener(
    position: FayidAudioPosition,
    forward: FayidAudioPosition,
    up: FayidAudioPosition,
  ) {
    const context = this.context
    if (!context || context.state !== 'running') return
    const now = context.currentTime
    const listener = context.listener
    listener.positionX.setTargetAtTime(position[0], now, 0.08)
    listener.positionY.setTargetAtTime(position[1], now, 0.08)
    listener.positionZ.setTargetAtTime(position[2], now, 0.08)
    listener.forwardX.setTargetAtTime(forward[0], now, 0.08)
    listener.forwardY.setTargetAtTime(forward[1], now, 0.08)
    listener.forwardZ.setTargetAtTime(forward[2], now, 0.08)
    listener.upX.setTargetAtTime(up[0], now, 0.08)
    listener.upY.setTargetAtTime(up[1], now, 0.08)
    listener.upZ.setTargetAtTime(up[2], now, 0.08)
  }

  playFootstep() {
    const context = this.context
    const buffer = this.noiseBuffer
    const destination = this.masterGain
    if (!context || context.state !== 'running' || !buffer || !destination) return

    const now = context.currentTime
    const source = context.createBufferSource()
    const filter = context.createBiquadFilter()
    const gain = context.createGain()
    source.buffer = buffer
    filter.type = 'lowpass'
    filter.frequency.value = this.footstepIndex++ % 2 === 0 ? 1350 : 1750
    filter.Q.value = 0.5
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16)
    source.connect(filter)
    filter.connect(gain)
    gain.connect(destination)
    this.track(source)
    source.start(now)
    source.stop(now + 0.17)
  }

  dispose() {
    if (this.radioTimer !== null) window.clearTimeout(this.radioTimer)
    this.radioTimer = null
    const context = this.context
    this.context = null
    this.masterGain = null
    this.noiseBuffer = null
    this.radioGain = null
    this.sources.clear()
    if (context && context.state !== 'closed') {
      void context.close().catch((error: unknown) => {
        console.error('Unable to close the Fayid ambient audio context.', error)
      })
    }
  }

  private createSoundscape(context: AudioContext) {
    const master = context.createGain()
    master.gain.value = 0.0001
    master.connect(context.destination)
    this.masterGain = master
    this.noiseBuffer = this.createNoiseBuffer(context)

    const windFilter = context.createBiquadFilter()
    windFilter.type = 'lowpass'
    windFilter.frequency.value = 620
    const windGain = context.createGain()
    windGain.gain.value = 0.032
    this.createLoopSource(context, windFilter)
    windFilter.connect(windGain)
    windGain.connect(master)
    const windModulator = context.createOscillator()
    const windDepth = context.createGain()
    windModulator.frequency.value = 0.075
    windDepth.gain.value = 0.009
    windModulator.connect(windDepth)
    windDepth.connect(windGain.gain)
    this.track(windModulator)
    windModulator.start()

    const vehiclePosition: FayidAudioPosition = [350, 0, 170]
    const vehicleFilter = context.createBiquadFilter()
    vehicleFilter.type = 'lowpass'
    vehicleFilter.frequency.value = 145
    const vehicleGain = context.createGain()
    vehicleGain.gain.value = 0.009
    const vehiclePanner = this.createPanner(context, vehiclePosition)
    this.createLoopSource(context, vehicleFilter)
    const engine = context.createOscillator()
    const engineGain = context.createGain()
    engine.type = 'sawtooth'
    engine.frequency.value = 47
    engineGain.gain.value = 0.12
    engine.connect(engineGain)
    engineGain.connect(vehicleFilter)
    vehicleFilter.connect(vehicleGain)
    vehicleGain.connect(vehiclePanner)
    vehiclePanner.connect(master)
    this.track(engine)
    engine.start()

    const buildingFilter = context.createBiquadFilter()
    buildingFilter.type = 'bandpass'
    buildingFilter.frequency.value = 260
    buildingFilter.Q.value = 0.45
    const buildingGain = context.createGain()
    buildingGain.gain.value = 0.003
    const buildingPanner = this.createPanner(context, [30, 1, 90])
    this.createLoopSource(context, buildingFilter)
    buildingFilter.connect(buildingGain)
    buildingGain.connect(buildingPanner)
    buildingPanner.connect(master)

    const radioFilter = context.createBiquadFilter()
    radioFilter.type = 'bandpass'
    radioFilter.frequency.value = 1150
    radioFilter.Q.value = 0.85
    const radioGain = context.createGain()
    radioGain.gain.value = 0.0001
    const radioPanner = this.createPanner(context, [80, 1, 125])
    this.createLoopSource(context, radioFilter)
    radioFilter.connect(radioGain)
    radioGain.connect(radioPanner)
    radioPanner.connect(master)
    this.radioGain = radioGain
  }

  private createNoiseBuffer(context: AudioContext) {
    const durationSeconds = 2
    const buffer = context.createBuffer(
      1,
      Math.floor(context.sampleRate * durationSeconds),
      context.sampleRate,
    )
    const samples = buffer.getChannelData(0)
    let seed = 19670605
    for (let index = 0; index < samples.length; index += 1) {
      seed = (seed * 1664525 + 1013904223) >>> 0
      samples[index] = (seed / 0x100000000) * 2 - 1
    }
    return buffer
  }

  private createLoopSource(context: AudioContext, destination: AudioNode) {
    if (!this.noiseBuffer) throw new Error('The Fayid soundscape noise buffer is unavailable.')
    const source = context.createBufferSource()
    source.buffer = this.noiseBuffer
    source.loop = true
    source.connect(destination)
    this.track(source)
    source.start()
  }

  private createPanner(context: AudioContext, position: FayidAudioPosition) {
    const panner = context.createPanner()
    panner.panningModel = 'HRTF'
    panner.distanceModel = 'inverse'
    panner.refDistance = 35
    panner.maxDistance = 1800
    panner.rolloffFactor = 1
    panner.positionX.value = position[0]
    panner.positionY.value = position[1]
    panner.positionZ.value = position[2]
    return panner
  }

  private track(source: AudioScheduledSourceNode) {
    this.sources.add(source)
    source.addEventListener('ended', () => this.sources.delete(source), { once: true })
  }

  private scheduleRadioBurst() {
    if (this.radioTimer !== null) return
    this.radioTimer = window.setTimeout(() => {
      this.radioTimer = null
      const context = this.context
      const gain = this.radioGain
      if (context?.state === 'running' && gain) {
        const now = context.currentTime
        gain.gain.cancelScheduledValues(now)
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.linearRampToValueAtTime(0.0035, now + 0.08)
        gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.8)
      }
      if (this.context && this.context.state !== 'closed') this.scheduleRadioBurst()
    }, 6500 + Math.random() * 8500)
  }
}
