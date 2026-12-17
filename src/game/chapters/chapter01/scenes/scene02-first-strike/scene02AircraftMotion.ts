export const SCENE02_AIRCRAFT_FLIGHT_DURATION = 6.2
export const SCENE02_AIRCRAFT_TURNAROUND_PAUSE = 3.8

export function getScene02AircraftFlightState(elapsedSeconds: number, delaySeconds: number) {
  if (
    !Number.isFinite(elapsedSeconds) ||
    !Number.isFinite(delaySeconds) ||
    elapsedSeconds < 0 ||
    delaySeconds < 0
  ) {
    throw new Error('Invalid Scene 02 aircraft animation time.')
  }
  const timeSinceStart = elapsedSeconds - delaySeconds
  if (timeSinceStart < 0) return { visible: false, progress: 0 }

  const cycleDuration = SCENE02_AIRCRAFT_FLIGHT_DURATION + SCENE02_AIRCRAFT_TURNAROUND_PAUSE
  const cycleTime = timeSinceStart % cycleDuration
  if (cycleTime >= SCENE02_AIRCRAFT_FLIGHT_DURATION) {
    return { visible: false, progress: 0 }
  }
  return {
    visible: true,
    progress: cycleTime / SCENE02_AIRCRAFT_FLIGHT_DURATION,
  }
}
