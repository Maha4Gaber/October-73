import { useLayoutEffect, useRef } from 'react'
import { Color, Object3D } from 'three'
import type { InstancedMesh } from 'three'
import type { ScrubInstance } from './vegetation'

export function EnvironmentLayer({ instances }: { instances: ScrubInstance[] }) {
  const mesh = useRef<InstancedMesh>(null)
  const transform = useRef(new Object3D())
  const tint = useRef(new Color())

  useLayoutEffect(() => {
    const target = mesh.current
    if (!target) return
    const object = transform.current
    const color = tint.current
    for (let i = 0; i < instances.length; i++) {
      const instance = instances[i]
      object.position.set(instance.position[0], instance.position[1] + instance.scale * 0.75, instance.position[2])
      object.rotation.set(0, instance.rotation, 0)
      object.scale.set(instance.scale * 1.4, instance.scale * 0.85, instance.scale * 1.4)
      object.updateMatrix()
      target.setMatrixAt(i, object.matrix)
      target.setColorAt(i, color.set(instance.color))
    }
    target.instanceMatrix.needsUpdate = true
    if (target.instanceColor) target.instanceColor.needsUpdate = true
  }, [instances])

  if (instances.length === 0) return <group name="EnvironmentLayer" />
  return (
    <group name="EnvironmentLayer">
      <instancedMesh ref={mesh} args={[undefined, undefined, instances.length]} castShadow={false} receiveShadow={false}>
        <icosahedronGeometry args={[1, 0]} />
        <meshStandardMaterial roughness={1} />
      </instancedMesh>
    </group>
  )
}
