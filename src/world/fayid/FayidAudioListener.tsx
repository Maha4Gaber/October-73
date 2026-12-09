import { useFrame } from '@react-three/fiber'
import { useMemo } from 'react'
import { Vector3 } from 'three'
import type { FayidAmbientAudio } from './FayidAmbientAudio'

export function FayidAudioListener({ soundscape }: { soundscape: FayidAmbientAudio }) {
  const forward = useMemo(() => new Vector3(), [])
  useFrame(({ camera }) => {
    camera.getWorldDirection(forward)
    soundscape.updateListener(
      [camera.position.x, camera.position.y, camera.position.z],
      [forward.x, forward.y, forward.z],
      [camera.up.x, camera.up.y, camera.up.z],
    )
  })
  return null
}
