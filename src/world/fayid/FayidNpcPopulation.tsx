import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useFrame } from '@react-three/fiber'
import {
  BoxGeometry,
  CylinderGeometry,
  Frustum,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Sphere,
  SphereGeometry,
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
import type { FayidSurfaceHeightAt } from './FayidSurfaceMaterials'
import type { FayidWorldOrigin } from './FayidAirBase'

type NpcGeometries = {
  torso: BoxGeometry
  head: SphereGeometry
  arm: BoxGeometry
  thigh: BoxGeometry
  shin: BoxGeometry
  boot: BoxGeometry
  belt: BoxGeometry
  eye: SphereGeometry
  nose: BoxGeometry
  prop: BoxGeometry
  aerial: CylinderGeometry
  distantBody: BoxGeometry
}

type NpcMaterials = {
  uniforms: MeshStandardMaterial[]
  skin: MeshStandardMaterial[]
  belt: MeshStandardMaterial
  eye: MeshStandardMaterial
  prop: MeshStandardMaterial
  radio: MeshStandardMaterial
  distantBody: MeshStandardMaterial
}

type NpcAssets = {
  geometries: NpcGeometries
  materials: NpcMaterials
}

const FayidNpcAssetsContext = createContext<NpcAssets | null>(null)

const uniformColors = ['#706f50', '#797456', '#827960', '#656a4f', '#777c5c', '#89826d']
const skinColors = ['#9b795d', '#a88364', '#b08b6a', '#8e6d55']
const roleUniformOffset: Record<FayidNpcRole, number> = {
  officer: 1,
  soldier: 0,
  driver: 2,
  'aircraft-technician': 3,
  'radio-operator': 1,
  storekeeper: 4,
  'medical-staff': 5,
  guard: 0,
  'mess-staff': 4,
}

function createNpcAssets(): NpcAssets {
  return {
    geometries: {
      torso: new BoxGeometry(0.42, 0.62, 0.25),
      head: new SphereGeometry(0.14, 10, 8),
      arm: new BoxGeometry(0.14, 0.42, 0.14),
      thigh: new BoxGeometry(0.17, 0.38, 0.18),
      shin: new BoxGeometry(0.14, 0.34, 0.15),
      boot: new BoxGeometry(0.17, 0.1, 0.25),
      belt: new BoxGeometry(0.43, 0.08, 0.27),
      eye: new SphereGeometry(0.018, 6, 4),
      nose: new BoxGeometry(0.035, 0.055, 0.055),
      prop: new BoxGeometry(0.18, 0.2, 0.08),
      aerial: new CylinderGeometry(0.009, 0.009, 0.2, 5),
      distantBody: new BoxGeometry(0.32, 1.02, 0.19),
    },
    materials: {
      uniforms: uniformColors.map((color) => new MeshStandardMaterial({ color, roughness: 1 })),
      skin: skinColors.map((color) => new MeshStandardMaterial({ color, roughness: 1 })),
      belt: new MeshStandardMaterial({ color: '#554f3e', roughness: 0.98 }),
      eye: new MeshStandardMaterial({ color: '#28251f', roughness: 1 }),
      prop: new MeshStandardMaterial({ color: '#75664b', roughness: 0.98 }),
      radio: new MeshStandardMaterial({ color: '#464a40', roughness: 0.9 }),
      distantBody: new MeshStandardMaterial({ color: '#ffffff', roughness: 1 }),
    },
  }
}

function disposeNpcAssets(assets: NpcAssets) {
  Object.values(assets.geometries).forEach((geometry) => geometry.dispose())
  const { materials } = assets
  const allMaterials = [
    ...materials.uniforms,
    ...materials.skin,
    materials.belt,
    materials.eye,
    materials.prop,
    materials.radio,
    materials.distantBody,
  ]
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

function uniformFor(assets: NpcAssets, role: FayidNpcRole, variation: number) {
  return assets.materials.uniforms[(variation + roleUniformOffset[role]) % assets.materials.uniforms.length]
}

function poseNpc(
  root: Group,
  torso: Group,
  head: Group,
  leftArm: Group,
  rightArm: Group,
  leftThigh: Group,
  rightThigh: Group,
  leftShin: Group,
  rightShin: Group,
  actor: Pick<FayidNpcDefinition, 'position' | 'motion' | 'path' | 'facing' | 'variation' | 'lookUp'>,
  elapsed: number,
  groundHeightAt?: FayidSurfaceHeightAt,
  baseGroundY = 0,
) {
  const time = elapsed * 1.3 + actor.variation * 0.73
  const walking = actor.motion === 'walk'
  const swing = walking ? Math.sin(time * 5.2) * 0.42 : 0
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
  ) + (walking ? Math.abs(Math.sin(time * 5.2)) * 0.025 : 0)

  const sitting = actor.motion === 'sit'
  const talking = actor.motion === 'talk'
  const working = actor.motion === 'work'
  const usingRadio = actor.motion === 'radio'
  torso.position.y = sitting ? -0.28 : 0
  torso.rotation.x = working ? 0.16 + Math.sin(time * 1.6) * 0.06 : 0
  head.rotation.x = actor.lookUp ? 0.38 : talking ? Math.sin(time * 2.2) * 0.06 : usingRadio ? -0.08 : 0
  head.rotation.y = Math.sin(time * (talking ? 1.4 : 0.35)) * (talking ? 0.12 : 0.04)

  leftArm.rotation.x = walking
    ? swing * 0.7
    : talking
      ? -0.2 - Math.max(0, Math.sin(time * 2)) * 0.42
      : working
        ? -0.3 - Math.sin(time * 2.8) * 0.28
        : usingRadio
          ? 0.25
          : sitting
            ? -0.68
            : 0
  rightArm.rotation.x = walking
    ? -swing * 0.7
    : talking
      ? -0.18 - Math.max(0, Math.sin(time * 1.7 + 1)) * 0.36
      : working
        ? -0.25 + Math.sin(time * 2.8) * 0.28
        : usingRadio
          ? -1.1
          : sitting
            ? -0.68
            : 0
  leftArm.rotation.z = Math.sin(time * 1.4) * (working ? 0.16 : 0)
  rightArm.rotation.z = Math.sin(time * 1.7) * (talking ? 0.12 : 0)

  leftThigh.rotation.x = sitting ? -1.08 : swing
  rightThigh.rotation.x = sitting ? -1.08 : -swing
  leftShin.rotation.x = sitting ? 1.08 : 0
  rightShin.rotation.x = sitting ? 1.08 : 0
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
  const torso = useRef<Group>(null)
  const head = useRef<Group>(null)
  const leftArm = useRef<Group>(null)
  const rightArm = useRef<Group>(null)
  const leftThigh = useRef<Group>(null)
  const rightThigh = useRef<Group>(null)
  const leftShin = useRef<Group>(null)
  const rightShin = useRef<Group>(null)
  const uniform = uniformFor(assets, actor.role, actor.variation)
  const skin = assets.materials.skin[actor.variation % assets.materials.skin.length]
  const detailed = tier === 'L0'

  useFrame(({ clock }) => {
    const target = root.current
    const torsoTarget = torso.current
    const headTarget = head.current
    const leftArmTarget = leftArm.current
    const rightArmTarget = rightArm.current
    const leftThighTarget = leftThigh.current
    const rightThighTarget = rightThigh.current
    const leftShinTarget = leftShin.current
    const rightShinTarget = rightShin.current
    if (
      !target || !torsoTarget || !headTarget || !leftArmTarget || !rightArmTarget ||
      !leftThighTarget || !rightThighTarget || !leftShinTarget || !rightShinTarget
    ) return
    poseNpc(
      target,
      torsoTarget,
      headTarget,
      leftArmTarget,
      rightArmTarget,
      leftThighTarget,
      rightThighTarget,
      leftShinTarget,
      rightShinTarget,
      actor,
      clock.elapsedTime,
      groundHeightAt,
      baseGroundY,
    )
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
      dispose={null}
    >
      <group ref={torso}>
        <mesh geometry={assets.geometries.torso} material={uniform} position={[0, 1.13, 0]} />
        <mesh geometry={assets.geometries.head} material={skin} position={[0, 1.62, 0.015]} />
        <group ref={leftArm} position={[-0.27, 1.39, 0]}>
          <mesh geometry={assets.geometries.arm} material={uniform} position={[0, -0.2, 0]} />
          {detailed && <mesh geometry={assets.geometries.head} material={skin} scale={0.28} position={[0, -0.4, 0]} />}
        </group>
        <group ref={rightArm} position={[0.27, 1.39, 0]}>
          <mesh geometry={assets.geometries.arm} material={uniform} position={[0, -0.2, 0]} />
          {detailed && <mesh geometry={assets.geometries.head} material={skin} scale={0.28} position={[0, -0.4, 0]} />}
        </group>
        {detailed && (
          <>
            <mesh geometry={assets.geometries.belt} material={assets.materials.belt} position={[0, 0.82, 0]} />
            <mesh geometry={assets.geometries.eye} material={assets.materials.eye} position={[-0.05, 1.64, 0.145]} />
            <mesh geometry={assets.geometries.eye} material={assets.materials.eye} position={[0.05, 1.64, 0.145]} />
            <mesh geometry={assets.geometries.nose} material={skin} position={[0, 1.6, 0.15]} />
          </>
        )}
        {actor.carry && <CarryProp actor={actor} assets={assets} />}
      </group>
      <group ref={leftThigh} position={[-0.11, 0.81, 0]}>
        <mesh geometry={assets.geometries.thigh} material={uniform} position={[0, -0.19, 0]} />
        <group ref={leftShin} position={[0, -0.37, 0]}>
          <mesh geometry={assets.geometries.shin} material={uniform} position={[0, -0.17, 0]} />
          <mesh geometry={assets.geometries.boot} material={assets.materials.belt} position={[0, -0.36, 0.055]} />
        </group>
      </group>
      <group ref={rightThigh} position={[0.11, 0.81, 0]}>
        <mesh geometry={assets.geometries.thigh} material={uniform} position={[0, -0.19, 0]} />
        <group ref={rightShin} position={[0, -0.37, 0]}>
          <mesh geometry={assets.geometries.shin} material={uniform} position={[0, -0.17, 0]} />
          <mesh geometry={assets.geometries.boot} material={assets.materials.belt} position={[0, -0.36, 0.055]} />
        </group>
      </group>
    </group>
  )
}

export function FayidNpcCharacter({
  id,
  role,
  position,
  motion = 'idle',
  facing = 0,
  variation = 0,
  carry = null,
  lookUp = false,
}: {
  id: string
  role: FayidNpcRole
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

function DistantNpcInstances({
  actors,
  groundHeightAt,
}: {
  actors: readonly FayidNpcDefinition[]
  groundHeightAt?: FayidSurfaceHeightAt
}) {
  const assets = useNpcAssets()
  const bodyMesh = useRef<InstancedMesh>(null)
  const headMesh = useRef<InstancedMesh>(null)
  const transform = useMemo(() => new Matrix4(), [])
  const bodyPosition = useMemo(() => new Vector3(), [])
  const bodyScale = useMemo(() => new Vector3(), [])
  const rotation = useMemo(() => new Quaternion(), [])
  const yAxis = useMemo(() => new Vector3(0, 1, 0), [])

  useLayoutEffect(() => {
    const body = bodyMesh.current
    const heads = headMesh.current
    if (!body || !heads) return
    actors.forEach((actor, index) => {
      const seated = actor.motion === 'sit'
      const groundY = getFayidNpcGroundHeight(groundHeightAt, actor.position[0], actor.position[1])
      bodyPosition.set(actor.position[0], groundY + (seated ? 0.5 : 0.68), actor.position[1])
      bodyScale.set(1, seated ? 0.7 : 1, 1)
      rotation.setFromAxisAngle(yAxis, actor.facing)
      transform.compose(bodyPosition, rotation, bodyScale)
      body.setMatrixAt(index, transform)
      body.setColorAt(index, uniformFor(assets, actor.role, actor.variation).color)

      bodyPosition.set(actor.position[0], groundY + (seated ? 1.15 : 1.55), actor.position[1])
      bodyScale.set(1, 1, 1)
      transform.compose(bodyPosition, rotation, bodyScale)
      heads.setMatrixAt(index, transform)
      heads.setColorAt(index, assets.materials.skin[actor.variation % assets.materials.skin.length].color)
    })
    body.instanceMatrix.needsUpdate = true
    heads.instanceMatrix.needsUpdate = true
    if (body.instanceColor) body.instanceColor.needsUpdate = true
    if (heads.instanceColor) heads.instanceColor.needsUpdate = true
    body.computeBoundingSphere()
    heads.computeBoundingSphere()
  }, [actors, assets, bodyPosition, bodyScale, groundHeightAt, rotation, transform, yAxis])

  if (actors.length === 0) return null
  return (
    <>
      <instancedMesh
        ref={bodyMesh}
        args={[assets.geometries.distantBody, assets.materials.distantBody, actors.length]}
        castShadow={false}
        receiveShadow={false}
        dispose={null}
      />
      <instancedMesh
        ref={headMesh}
        args={[assets.geometries.head, assets.materials.distantBody, actors.length]}
        castShadow={false}
        receiveShadow={false}
        dispose={null}
      />
    </>
  )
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

  const highDetailActors = useMemo(
    () => FAYID_NPC_ROSTER.filter((_, index) => tiers[index] !== 'L2'),
    [tiers],
  )
  const distantActors = useMemo(() => {
    const visible: FayidNpcDefinition[] = []
    FAYID_NPC_ROSTER.forEach((actor, index) => {
      if (tiers[index] === 'L2') visible.push(actor)
    })
    return visible
  }, [tiers])

  return (
    <FayidNpcAssetsContext.Provider value={assets}>
      <group name="FAYID-NPC-POPULATION" position={origin} dispose={null}>
        {highDetailActors.map((actor) => (
          <FayidNpcFigure
            key={actor.id}
            actor={actor}
            tier={tiers[FAYID_NPC_ROSTER.indexOf(actor)]}
            groundHeightAt={groundHeightAt}
          />
        ))}
        <DistantNpcInstances actors={distantActors} groundHeightAt={groundHeightAt} />
      </group>
    </FayidNpcAssetsContext.Provider>
  )
}
