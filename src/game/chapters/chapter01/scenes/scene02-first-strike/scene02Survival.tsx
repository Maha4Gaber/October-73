import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MeshBasicMaterial } from 'three'
import {
  CH01_WORLD_SCALE,
  toChapter01WorldPoint,
} from '../../chapter01FayidSpace'
import { ParticleEmitter, EMITTER_PRESETS } from '../../../../../world/effects/ParticleEffects'
import { isScene02PositionBlocked } from './scene02FirstStrikeState'

export const SCENE02_SURVIVAL_CONFIG = {
  initialHealth: 100,
  warningRadiusMeters: 36,
  fuseSeconds: 3.2,
  blastRadiusMeters: 15,
  maxBlastDamage: 42,
} as const

export const SCENE02_DANGER_ZONES = [
  { id: 'taxiway-impact', position: [190, 130] as const, seed: 71 },
  { id: 'apron-impact', position: [335, 100] as const, seed: 83 },
  { id: 'comms-approach-impact', position: [475, -220] as const, seed: 97 },
] as const

type HazardState = {
  armed: boolean
  fired: boolean
  warningPlayed: boolean
  elapsed: number
}

export function getScene02BlastDamage(
  distanceMeters: number,
  radiusMeters: number = SCENE02_SURVIVAL_CONFIG.blastRadiusMeters,
  maximumDamage: number = SCENE02_SURVIVAL_CONFIG.maxBlastDamage,
) {
  if (
    !Number.isFinite(distanceMeters) ||
    !Number.isFinite(radiusMeters) ||
    !Number.isFinite(maximumDamage) ||
    radiusMeters <= 0 ||
    maximumDamage < 0
  ) {
    throw new Error('Invalid Scene 02 blast damage inputs.')
  }
  if (distanceMeters < 0 || distanceMeters >= radiusMeters || maximumDamage === 0) return 0
  return Math.max(1, Math.round(maximumDamage * (1 - distanceMeters / radiusMeters)))
}

export function getScene02NextHealth(currentHealth: number, damage: number) {
  if (
    !Number.isFinite(currentHealth) ||
    !Number.isFinite(damage) ||
    currentHealth < 0 ||
    currentHealth > SCENE02_SURVIVAL_CONFIG.initialHealth ||
    damage < 0
  ) {
    throw new Error('Invalid Scene 02 health update.')
  }
  return Math.max(0, currentHealth - damage)
}

export function isScene02BlastOccluded(
  playerX: number,
  playerZ: number,
  blastX: number,
  blastZ: number,
  operationsDoorOpen: boolean,
) {
  if (![playerX, playerZ, blastX, blastZ].every(Number.isFinite)) {
    throw new Error('Invalid Scene 02 blast visibility positions.')
  }
  const distance = Math.hypot(blastX - playerX, blastZ - playerZ)
  const steps = Math.ceil(distance / 0.25)
  for (let step = 1; step < steps; step += 1) {
    const progress = step / steps
    const x = playerX + (blastX - playerX) * progress
    const z = playerZ + (blastZ - playerZ) * progress
    if (isScene02PositionBlocked(x, z, { operationsDoorOpen })) return true
  }
  return false
}

export function Scene02HazardSystem({
  enabled,
  operationsDoorOpen,
  onWarning,
  onExplosion,
  onPlayerDamage,
}: {
  enabled: boolean
  operationsDoorOpen: boolean
  onWarning: () => void
  onExplosion: () => void
  onPlayerDamage: (damage: number) => void
}) {
  const camera = useThree((three) => three.camera)
  const materials = useRef<Array<MeshBasicMaterial | null>>([])
  const hazards = useRef<HazardState[]>(
    SCENE02_DANGER_ZONES.map(() => ({
      armed: false,
      fired: false,
      warningPlayed: false,
      elapsed: 0,
    })),
  )
  const [explodedIds, setExplodedIds] = useState<ReadonlySet<string>>(() => new Set())
  const callbacks = useRef({ onWarning, onExplosion, onPlayerDamage })

  useEffect(() => {
    callbacks.current = { onWarning, onExplosion, onPlayerDamage }
  }, [onExplosion, onPlayerDamage, onWarning])

  useFrame((_, delta) => {
    const frameDelta = Math.min(delta, 0.05)
    SCENE02_DANGER_ZONES.forEach((zone, index) => {
      const hazard = hazards.current[index]
      const material = materials.current[index]
      if (!hazard || !material) return
      if (!enabled || hazard.fired) {
        hazard.armed = false
        material.opacity = 0
        return
      }

      const [x, z] = toChapter01WorldPoint(zone.position[0], zone.position[1])
      const distance = Math.hypot(camera.position.x - x, camera.position.z - z)
      if (distance > SCENE02_SURVIVAL_CONFIG.warningRadiusMeters) {
        hazard.armed = false
        hazard.elapsed = 0
        material.opacity = 0
        return
      }

      if (!hazard.armed) {
        hazard.armed = true
        if (!hazard.warningPlayed) {
          hazard.warningPlayed = true
          callbacks.current.onWarning()
        }
      }
      hazard.elapsed += frameDelta
      material.opacity = 0.2 + (Math.sin(hazard.elapsed * 7) + 1) * 0.14
      if (hazard.elapsed < SCENE02_SURVIVAL_CONFIG.fuseSeconds) return

      hazard.fired = true
      hazard.armed = false
      material.opacity = 0
      const blastDistance = Math.hypot(camera.position.x - x, camera.position.z - z)
      callbacks.current.onExplosion()
      const logicalPlayer = [
        camera.position.x / CH01_WORLD_SCALE,
        camera.position.z / CH01_WORLD_SCALE,
      ] as const
      const logicalBlast = zone.position
      const damage = blastDistance <= SCENE02_SURVIVAL_CONFIG.blastRadiusMeters &&
        !isScene02BlastOccluded(
          logicalPlayer[0],
          logicalPlayer[1],
          logicalBlast[0],
          logicalBlast[1],
          operationsDoorOpen,
        )
        ? getScene02BlastDamage(blastDistance)
        : 0
      setExplodedIds((current) => new Set(current).add(zone.id))
      if (damage > 0) callbacks.current.onPlayerDamage(damage)
    })
  })

  return (
    <>
      {SCENE02_DANGER_ZONES.map((zone, index) => (
        <mesh
          key={zone.id}
          position={[zone.position[0], 0.24, zone.position[1]]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[
            SCENE02_SURVIVAL_CONFIG.warningRadiusMeters / CH01_WORLD_SCALE - 1.1,
            SCENE02_SURVIVAL_CONFIG.warningRadiusMeters / CH01_WORLD_SCALE,
            48,
          ]} />
          <meshBasicMaterial
            ref={(material) => { materials.current[index] = material }}
            color="#d58a45"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </mesh>
      ))}
      {SCENE02_DANGER_ZONES.filter((zone) => explodedIds.has(zone.id)).map((zone) => (
        <ParticleEmitter
          key={zone.id}
          position={[zone.position[0], 0.3, zone.position[1]]}
          preset={{
            ...EMITTER_PRESETS.dustTrail,
            count: 52,
            lifetime: 5.2,
            rise: 1.25,
            spread: 3.8,
            size: [1.1, 8],
            opacity: 0.34,
          }}
          seed={zone.seed}
        />
      ))}
    </>
  )
}
