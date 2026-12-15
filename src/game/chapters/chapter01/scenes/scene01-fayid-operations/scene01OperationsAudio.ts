export type Scene01OperationsAudio = {
  activate: () => Promise<void>
  playDisturbance: () => void
  playTelephoneRing: () => void
  dispose: () => void
}

export function createScene01OperationsAudio(): Scene01OperationsAudio {
  const context = new AudioContext()
  const ambient = context.createOscillator()
  const ambientGain = context.createGain()
  ambient.type = 'sine'
  ambient.frequency.value = 54
  ambientGain.gain.value = 0.006
  ambient.connect(ambientGain)
  ambientGain.connect(context.destination)
  ambient.start()

  let disposed = false

  const playTone = (
    frequency: number,
    startAt: number,
    duration: number,
    peakGain: number,
    type: OscillatorType = 'sine',
  ) => {
    if (disposed || context.state === 'closed') return
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(frequency, startAt)
    gain.gain.setValueAtTime(0.0001, startAt)
    gain.gain.exponentialRampToValueAtTime(peakGain, startAt + 0.04)
    gain.gain.setValueAtTime(peakGain, startAt + Math.max(0.05, duration - 0.12))
    gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
    oscillator.connect(gain)
    gain.connect(context.destination)
    oscillator.start(startAt)
    oscillator.stop(startAt + duration + 0.02)
  }

  return {
    activate: async () => {
      if (disposed) return
      await context.resume()
    },
    playDisturbance: () => {
      const startAt = context.currentTime + 0.04
      playTone(73, startAt, 0.7, 0.025, 'triangle')
      playTone(58, startAt + 0.08, 0.9, 0.018, 'sine')
    },
    playTelephoneRing: () => {
      const startAt = context.currentTime + 0.7
      for (let burst = 0; burst < 3; burst += 1) {
        const time = startAt + burst * 0.8
        playTone(440, time, 0.36, 0.035)
        playTone(480, time, 0.36, 0.035)
      }
    },
    dispose: () => {
      if (disposed) return
      disposed = true
      ambient.stop()
      ambient.disconnect()
      ambientGain.disconnect()
      void context.close()
    },
  }
}
