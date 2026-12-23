export function diagnosticSoilWeights(slopeRadians, moisture) {
  if (!Number.isFinite(slopeRadians) || slopeRadians < 0 || slopeRadians > Math.PI / 2 ||
      !Number.isFinite(moisture) || moisture < 0 || moisture > 1) {
    throw new Error('Invalid diagnostic soil inputs')
  }
  const rock = Math.min(1, Math.max(0, (slopeRadians - 0.15) / 0.85))
  const sediment = (1 - rock) * moisture * 0.7
  return { sand: 1 - rock - sediment, rock, sediment }
}
