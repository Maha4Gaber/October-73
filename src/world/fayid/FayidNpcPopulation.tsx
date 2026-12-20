import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry,
  CylinderGeometry,
  Frustum,
  Group,
  Matrix4,
  MeshStandardMaterial,
  Sphere,
  Vector3,
} from 'three'
import type {
  FayidNpcDefinition,
  FayidNpcMotion,
  FayidNpcRole,
  FayidNpcTier,
} from './FayidNpcRoster'
import {
  FAYID_NPC_ROSTER,
  getFayidNpcGroundHeight,
  getFayidNpcTier,
} from './FayidNpcRoster'
import { CharacterFactory } from '../../game/characters/CharacterFactory'
import type { CharacterAnimationAction } from '../../game/characters/characterTypes'
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'
import type { FayidWorldOrigin } from './FayidAirBase'

type NpcGeometries = {
  prop: BoxGeometry
  aerial: CylinderGeometry
}

type NpcMaterials = {
  belt: MeshStandardMaterial
  prop: MeshStandardMaterial
  radio: MeshStandardMaterial
}

type NpcAssets = {
  geometries: NpcGeometries
  materials: NpcMaterials
}

const FayidNpcAssetsContext = createContext<NpcAssets | null>(null)

function createNpcAssets(): NpcAssets {
  return {
    geometries: {
      prop: new BoxGeometry(0.18, 0.2, 0.08),
      aerial: new CylinderGeometry(0.009, 0.009, 0.2, 5),
    },
    materials: {
      belt: new MeshStandardMaterial({ color: '#554f3e', roughness: 0.98 }),
      prop: new MeshStandardMaterial({ color: '#75664b', roughness: 0.98 }),
      radio: new MeshStandardMaterial({ color: '#464a40', roughness: 0.9 }),
    },
  }
}

function disposeNpcAssets(assets: NpcAssets) {
  Object.values(assets.geometries).forEach((geometry) => geometry.dispose())
  const { materials } = assets
  const allMaterials = [materials.belt, materials.prop, materials.radio]
  allMaterials.forEach((material) => material.dispose())
}

export function FayidNpcAssetsProvider({ children }: { children: ReactNode }) {
  const assets = useMemo(() => createNpcAssets(), [])
  useEffect(() => () => disposeNpcAssets(assets), [assets])
  return <FayidNpcAssetsContext.Provider value={assets}>{children}</FayidNpcAssetsContext.Provider>
}

function useNpcAssets() {
  const assets = useContext(FayidNpcAssetsContext)
  if (!assets) throw new Error('Fayid NPC models must be rendered inside FayidNpcAssetsProvider.')
  return assets
}

function updateNpcRoot(
  root: Group,
  actor: FayidNpcDefinition,
  elapsed: number,
  groundHeightAt?: FayidSurfaceHeightAt,
  baseGroundY = 0,
) {
  const time = elapsed * 1.3 + actor.variation * 0.73
  root.position.set(actor.position[0], 0, actor.position[1])

  if (actor.path) {
    const progress = 0.5 + Math.sin(time * 0.18) * 0.5
    const [start, end] = actor.path
    root.position.x = start[0] + (end[0] - start[0]) * progress
    root.position.z = start[1] + (end[1] - start[1]) * progress
    const direction = Math.cos(time * 0.18)
    root.rotation.y = Math.atan2((end[0] - start[0]) * direction, (end[1] - start[1]) * direction)
  } else {
    root.rotation.y = actor.facing + (actor.motion === 'turn' ? Math.sin(time * 0.65) * 0.9 : 0)
  }
  root.position.y = getFayidNpcGroundHeight(
    groundHeightAt,
    root.position.x,
    root.position.z,
    baseGroundY,
  )
}

function CarryProp({ actor, assets }: { actor: FayidNpcDefinition; assets: NpcAssets }) {
  if (!actor.carry) return null
  if (actor.carry === 'radio') {
    return (
      <group position={[0.24, 1.29, 0.15]}>
        <mesh geometry={assets.geometries.prop} material={assets.materials.radio} scale={[0.72, 0.95, 0.7]} />
        <mesh
          geometry={assets.geometries.aerial}
          material={assets.materials.belt}
          position={[0.03, 0.2, 0]}
          rotation={[0, 0, -0.08]}
        />
      </group>
    )
  }
  const propScale: Record<Exclude<FayidNpcDefinition['carry'], 'radio' | null>, [number, number, number]> = {
    clipboard: [0.8, 1.15, 0.28],
    toolbox: [1.2, 0.72, 0.82],
    crate: [1.1, 1.1, 1.1],
  }
  return (
    <mesh
      geometry={assets.geometries.prop}
      material={assets.materials.prop}
      position={[0.27, actor.carry === 'clipboard' ? 0.95 : 0.57, 0.16]}
      scale={propScale[actor.carry]}
    />
  )
}

function animationActionForMotion(motion: FayidNpcMotion): CharacterAnimationAction {
  if (motion === 'walk') return 'walk'
  if (motion === 'turn') return 'turn'
  return 'idle'
}

function FayidNpcFigure({
  actor,
  tier,
  groundHeightAt,
  baseGroundY = 0,
}: {
  actor: FayidNpcDefinition
  tier: FayidNpcTier
  groundHeightAt?: FayidSurfaceHeightAt
  baseGroundY?: number
}) {
  const assets = useNpcAssets()
  const root = useRef<Group>(null)

  useFrame(({ clock }) => {
    const target = root.current
    if (!target || tier === 'L2') return
    updateNpcRoot(target, actor, clock.elapsedTime, groundHeightAt, baseGroundY)
  })

  return (
    <group
      ref={root}
      name={actor.id}
      position={[
        actor.position[0],
        getFayidNpcGroundHeight(groundHeightAt, actor.position[0], actor.position[1], baseGroundY),
        actor.position[1],
      ]}
      rotation={[0, actor.facing, 0]}
      dispose={null}
    >
      <CharacterFactory
        actorId={actor.id}
        category={actor.visualCategory}
        action={tier === 'L2' ? null : animationActionForMotion(actor.motion)}
        animate={tier !== 'L2'}
      />
      {actor.carry && <CarryProp actor={actor} assets={assets} />}
    </group>
  )
}

export function FayidNpcCharacter({
  id,
  role,
  visualCategory,
  position,
  motion = 'idle',
  facing = 0,
  variation = 0,
  carry = null,
  lookUp = false,
}: {
  id: string
  role: FayidNpcRole
  visualCategory: FayidNpcDefinition['visualCategory']
  position: readonly [x: number, y: number, z: number]
  motion?: FayidNpcMotion
  facing?: number
  variation?: number
  carry?: FayidNpcDefinition['carry']
  lookUp?: boolean
}) {
  const actor: FayidNpcDefinition = {
    id,
    role,
    visualCategory,
    area: 'background',
    position: [position[0], position[2]],
    facing,
    motion,
    variation,
    interactive: true,
    carry,
    lookUp,
  }
  return <FayidNpcFigure actor={actor} tier="L0" baseGroundY={position[1]} />
}

export type FayidNpcPerformanceMetrics = {
  totalNpcs: number
  visibleNpcs: number
  maxVisibleNpcs: number
  l0: number
  l1: number
  l2: number
  averageFrameMs: number
  sceneDrawCalls: number
  sceneTriangles: number
}

export function FayidNpcPopulation({
  origin = [0, 0, 0],
  groundHeightAt,
  onMetricsChange,
}: {
  origin?: FayidWorldOrigin
  groundHeightAt?: FayidSurfaceHeightAt
  onMetricsChange?: (metrics: FayidNpcPerformanceMetrics) => void
}) {
  const assets = useMemo(() => createNpcAssets(), [])
  const [tiers, setTiers] = useState<FayidNpcTier[]>(() => FAYID_NPC_ROSTER.map(() => 'L2'))
  const tiersRef = useRef(tiers)
  const maxVisibleRef = useRef(0)
  const elapsedRef = useRef(0)
  const frameCountRef = useRef(0)
  const frameTotalRef = useRef(0)
  const onMetricsChangeRef = useRef(onMetricsChange)
  const frustum = useMemo(() => new Frustum(), [])
  const projection = useMemo(() => new Matrix4(), [])
  const actorPosition = useMemo(() => new Vector3(), [])
  const actorBounds = useMemo(() => new Sphere(new Vector3(), 1), [])

  useEffect(() => () => disposeNpcAssets(assets), [assets])
  useEffect(() => {
    onMetricsChangeRef.current = onMetricsChange
  }, [onMetricsChange])

  useFrame(({ camera, gl }, delta) => {
    camera.updateMatrixWorld()
    projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(projection)

    const nextTiers: FayidNpcTier[] = []
    let visibleNpcs = 0
    let l0 = 0
    let l1 = 0
    let l2 = 0
    FAYID_NPC_ROSTER.forEach((actor, index) => {
      actorPosition.set(
        actor.position[0] + origin[0],
        origin[1] + getFayidNpcGroundHeight(groundHeightAt, actor.position[0], actor.position[1]) + 0.82,
        actor.position[1] + origin[2],
      )
      actorBounds.center.copy(actorPosition)
      const visible = frustum.intersectsSphere(actorBounds)
      const tier = getFayidNpcTier(camera.position.distanceTo(actorPosition), actor.interactive)
      nextTiers[index] = tier
      if (!visible) return
      visibleNpcs++
      if (tier === 'L0') l0++
      else if (tier === 'L1') l1++
      else l2++
    })

    if (nextTiers.some((tier, index) => tier !== tiersRef.current[index])) {
      tiersRef.current = nextTiers
      setTiers(nextTiers)
    }

    maxVisibleRef.current = Math.max(maxVisibleRef.current, visibleNpcs)
    elapsedRef.current += delta
    frameTotalRef.current += delta
    frameCountRef.current++
    if (elapsedRef.current >= 1) {
      onMetricsChangeRef.current?.({
        totalNpcs: FAYID_NPC_ROSTER.length,
        visibleNpcs,
        maxVisibleNpcs: maxVisibleRef.current,
        l0,
        l1,
        l2,
        averageFrameMs: frameCountRef.current > 0
          ? frameTotalRef.current / frameCountRef.current * 1000
          : 0,
        sceneDrawCalls: gl.info.render.calls,
        sceneTriangles: gl.info.render.triangles,
      })
      elapsedRef.current = 0
      frameCountRef.current = 0
      frameTotalRef.current = 0
    }
  })

  return (
    <FayidNpcAssetsContext.Provider value={assets}>
      <group name="FAYID-NPC-POPULATION" position={origin} dispose={null}>
        {FAYID_NPC_ROSTER.map((actor, index) => (
          <FayidNpcFigure
            key={actor.id}
            actor={actor}
            tier={tiers[index]}
            groundHeightAt={groundHeightAt}
          />
        ))}
      </group>
    </FayidNpcAssetsContext.Provider>
  )
}
