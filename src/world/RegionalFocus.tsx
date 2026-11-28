import { OrbitControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { useRef } from 'react'
import type { ComponentRef, RefObject } from 'react'
import { regionalTileAt, regionalTileKey } from './regionalTiles'
import type { RegionalTileId } from './regionalTiles'

export function RegionalFocus({
  controls, cameraMode, onChange,
}: {
  controls: RefObject<ComponentRef<typeof OrbitControls> | null>
  cameraMode: 'orbit' | 'fly'
  onChange: (id: RegionalTileId) => void
}) {
  const last = useRef('')
  useFrame(({ camera }) => {
    const position = cameraMode === 'orbit' && controls.current ? controls.current.target : camera.position
    const id = regionalTileAt(position.x, position.z)
    const key = regionalTileKey(id)
    if (key !== last.current) {
      last.current = key
      onChange(id)
    }
  })
  return null
}
