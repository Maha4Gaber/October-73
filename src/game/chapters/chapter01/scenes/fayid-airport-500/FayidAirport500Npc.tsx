import { useFrame, useThree } from '@react-three/fiber'
import { useRef, useState } from 'react'
import type { Group } from 'three'
import { CharacterModel } from '../../../../characters/CharacterModel'
import type { CharacterAnimationAction } from '../../../../characters/characterTypes'
import {
  advanceFayid500Npc,
  createFayid500NpcState,
  setFayid500NpcBehavior,
} from './FayidAirport500AI'
import type { Fayid500NpcPlan } from './FayidAirport500AI'

function animationFor(plan: Fayid500NpcPlan, moving: boolean, conversation: boolean): CharacterAnimationAction | null {
  if (conversation) return 'gesture'
  if (moving) return 'walk'
  return plan.category === 'officer' ? 'idle' : null
}

export function FayidAirport500Npc({
  plan,
  conversation = false,
}: {
  plan: Fayid500NpcPlan
  conversation?: boolean
}) {
  const group = useRef<Group>(null)
  const camera = useThree((state) => state.camera)
  const stateRef = useRef(createFayid500NpcState(plan))
  const elapsed = useRef(0)
  const [animationEnabled, setAnimationEnabled] = useState(true)
  const [action, setAction] = useState<CharacterAnimationAction | null>(
    animationFor(plan, plan.behavior === 'walk' || plan.behavior === 'patrol', false),
  )

  useFrame((_frame, delta) => {
    const position = stateRef.current.position
    const distance = Math.hypot(camera.position.x - position[0], camera.position.z - position[1])
    const activeRange = distance <= 85
    elapsed.current += delta
    if (elapsed.current < (activeRange ? 0.1 : 0.35)) return

    const step = elapsed.current
    elapsed.current = 0
    setAnimationEnabled((previous) => previous === activeRange ? previous : activeRange)
    let current = stateRef.current
    if (conversation && current.behavior !== 'conversation') {
      current = setFayid500NpcBehavior(current, 'conversation')
    } else if (!conversation && current.behavior === 'conversation') {
      current = setFayid500NpcBehavior(current, plan.behavior)
    }
    current = advanceFayid500Npc(
      plan,
      current,
      step,
      current.behavior === 'conversation'
        ? [camera.position.x, camera.position.z]
        : plan.lookTarget ?? null,
    )
    stateRef.current = current

    if (group.current) {
      group.current.position.set(current.position[0], 0, current.position[1])
      group.current.rotation.y = current.facingRadians
    }

    const nextAction = animationFor(
      plan,
      current.behavior === 'walk' || current.behavior === 'patrol' || current.behavior === 'return',
      current.behavior === 'conversation',
    )
    setAction((previous) => previous === nextAction ? previous : nextAction)
  })

  const initialPosition = plan.home
  return (
    <group
      ref={group}
      name={plan.id}
      position={[initialPosition[0], 0, initialPosition[1]]}
    >
      <CharacterModel
        actorId={plan.id}
        category={plan.category}
        action={action}
        animate={animationEnabled}
      />
    </group>
  )
}
