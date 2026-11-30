import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ComponentRef, RefObject } from 'react'
import { isCoarseAtDistance, regionalFlyHeight, regionalTileAt, regionalTileKey } from './regionalTiles'
import type { RegionalTileId } from './regionalTiles'

export function RegionalFocus({
  controls, cameraMode, onChange, distanceLod, heights, exaggeration, onCoarseChange,
}: {
  controls: RefObject<ComponentRef<typeof OrbitControls> | null>
  cameraMode: 'orbit' | 'fly'
  onChange: (id: RegionalTileId) => void
  distanceLod: boolean
  heights: Float32Array
  exaggeration: number
  onCoarseChange: (coarse: boolean) => void
}) {
  const last = useRef('')
  const coarse = useRef(false)
  useFrame(({ camera }) => {
    const position = cameraMode === 'orbit' && controls.current ? controls.current.target : camera.position
    const id = regionalTileAt(position.x, position.z)
    const key = regionalTileKey(id)
    if (key !== last.current) {
      last.current = key
      onChange(id)
    }
    if (distanceLod && cameraMode === 'orbit' && !controls.current) return
    const distance = !distanceLod ? null : cameraMode === 'orbit' && controls.current
      ? camera.position.distanceTo(controls.current.target)
      : regionalFlyHeight(camera.position.x, camera.position.y, camera.position.z, heights, exaggeration)
    const nextCoarse = distanceLod && isCoarseAtDistance(coarse.current, distance)
    if (nextCoarse !== coarse.current) {
      coarse.current = nextCoarse
      onCoarseChange(nextCoarse)
    }
  })
  return null
}
