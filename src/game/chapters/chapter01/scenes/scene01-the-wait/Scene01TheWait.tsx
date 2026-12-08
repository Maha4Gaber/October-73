import { Line } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Vector3 } from 'three'
import { KTX2Loader } from 'three/addons/loaders/KTX2Loader.js'
import { buildTerrainGeometry } from '../../../../../world/terrain'
import {
  SCENE01_APPROACH_CONVERSATION_RANGE,
  SCENE01_FAYID_ANCHOR,
  SCENE01_INTERACTION_RANGE,
  SCENE01_POSITIONS,
} from './Scene01Config'
import type { Scene01Point } from './Scene01Config'
import { findScene01Path, getScene01RouteTarget } from './Scene01Navigation'
import type { Scene01PlanarPoint, Scene01RouteProgress } from './Scene01Navigation'
import {
  SCENE01_CONVERSATION,
  SCENE01_FAWZY_OPTIONAL,
  SCENE01_MAHMOUD_OPTIONAL,
  SCENE01_OPENING,
  SCENE01_RETURN_MONOLOGUE,
  SCENE01_VIEWPOINT_MONOLOGUE,
} from './Scene01DialogueData'
import type { Scene01DialogueBeat } from './Scene01DialogueData'
import { Scene01PlayerController } from './Scene01PlayerController'
import type { Scene01PlayerMode } from './Scene01PlayerController'
import { FayidNpcAssetsProvider, FayidNpcCharacter } from '../../../../../world/fayid/FayidNpcPopulation'
import { Scene01BuildingModels } from './Scene01BuildingModels'
import { Scene01GroundCover } from './Scene01GroundCover'
import {
  disposeScene01GroundMaps,
  loadScene01GroundMaps,
  Scene01GroundMaterial,
} from './Scene01GroundMaterial'
import type { Scene01GroundMaps } from './Scene01GroundMaterial'
import { loadScene01Terrain, scene01GroundHeightAt } from './Scene01Terrain'
import type { Scene01TerrainData } from './Scene01Terrain'

type Point = Scene01Point
type DialogueSequence =
  | 'opening'
  | 'approachConversation'
  | 'conversation'
  | 'mahmoud'
  | 'fawzy'
  | 'viewpoint'
  | 'ending'
  | null
type InspectionTargetId = 'waterContainer' | 'noticeBoard'

const inspectionTargets: {
  id: InspectionTargetId
  label: string
  prompt: string
  position: Point
}[] = [
  {
    id: 'waterContainer',
    label: 'وعاء المياه',
    prompt: 'E — Inspect water container',
    position: SCENE01_POSITIONS.waterContainer,
  },
  {
    id: 'noticeBoard',
    label: 'لوحة الإعلانات',
    prompt: 'E — Inspect notice board',
    position: SCENE01_POSITIONS.noticeBoard,
  },
]

const dialogueScripts: Record<Exclude<DialogueSequence, null>, Scene01DialogueBeat[]> = {
  opening: SCENE01_OPENING,
  approachConversation: SCENE01_CONVERSATION,
  conversation: SCENE01_FAWZY_OPTIONAL,
  mahmoud: SCENE01_MAHMOUD_OPTIONAL,
  fawzy: SCENE01_FAWZY_OPTIONAL,
  viewpoint: SCENE01_VIEWPOINT_MONOLOGUE,
  ending: SCENE01_RETURN_MONOLOGUE,
}

function distanceXZ(position: { x: number; z: number }, target: Point) {
  return Math.hypot(position.x - target[0], position.z - target[2])
}

function Scene01InteractionProbe({
  mode,
  openingComplete,
  conversationComplete,
  mahmoudComplete,
  fawzyComplete,
  inspectedTargets,
  viewpointReached,
  viewpointComplete,
  sceneReady,
  activeSequence,
  onPromptChange,
  onConversationApproach,
  onConversationArrive,
  onConversationLeave,
  onViewpointReached,
  onReturnReached,
}: {
  mode: Scene01PlayerMode
  openingComplete: boolean
  conversationComplete: boolean
  mahmoudComplete: boolean
  fawzyComplete: boolean
  inspectedTargets: InspectionTargetId[]
  viewpointReached: boolean
  viewpointComplete: boolean
  sceneReady: boolean
  activeSequence: DialogueSequence
  onPromptChange: (prompt: string | null) => void
  onConversationApproach: () => void
  onConversationArrive: () => void
  onConversationLeave: () => void
  onViewpointReached: () => void
  onReturnReached: () => void
}) {
  const camera = useThree((state) => state.camera)
  const elapsed = useRef(0)
  const lastPrompt = useRef<string | null>(null)
  const leaveHandled = useRef(false)
  const approachHandled = useRef(false)
  const arrivalHandled = useRef(false)
  const viewpointHandled = useRef(false)
  const returnHandled = useRef(false)

  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.15) return
    elapsed.current = 0

    const conversationDistance = distanceXZ(camera.position, SCENE01_POSITIONS.conversation)
    if (activeSequence === 'conversation') {
      if (
        !leaveHandled.current &&
        conversationDistance > SCENE01_INTERACTION_RANGE + 1.5
      ) {
        leaveHandled.current = true
        onConversationLeave()
      }
      return
    }
    leaveHandled.current = false

    if (mode === 'walking' && openingComplete && !conversationComplete) {
      if (
        conversationDistance <= SCENE01_INTERACTION_RANGE &&
        !arrivalHandled.current
      ) {
        arrivalHandled.current = true
        lastPrompt.current = null
        onPromptChange(null)
        onConversationArrive()
        return
      }
      if (
        activeSequence === null &&
        !approachHandled.current &&
        conversationDistance <= SCENE01_APPROACH_CONVERSATION_RANGE
      ) {
        approachHandled.current = true
        onConversationApproach()
        return
      }
    }

    if (viewpointReached) viewpointHandled.current = true
    if (
      !viewpointHandled.current &&
      mode === 'walking' &&
      openingComplete &&
      conversationComplete &&
      inspectedTargets.includes('waterContainer') &&
      inspectedTargets.includes('noticeBoard') &&
      activeSequence === null &&
      distanceXZ(camera.position, SCENE01_POSITIONS.operationsView) <= SCENE01_INTERACTION_RANGE
    ) {
      viewpointHandled.current = true
      onViewpointReached()
    }

    if (
      !returnHandled.current &&
      mode === 'walking' &&
      viewpointComplete &&
      !sceneReady &&
      activeSequence === null &&
      distanceXZ(camera.position, SCENE01_POSITIONS.returnToJeep) <= SCENE01_INTERACTION_RANGE
    ) {
      returnHandled.current = true
      onReturnReached()
      return
    }

    let prompt: string | null = null
    if (mode === 'walking' && openingComplete && activeSequence === null) {
      if (conversationComplete) {
        const talkTargets = [
          {
            available: !mahmoudComplete,
            prompt: 'E — Talk to Mahmoud',
            position: SCENE01_POSITIONS.mahmoud,
          },
          {
            available: !fawzyComplete,
            prompt: 'E — Talk to Fawzy',
            position: SCENE01_POSITIONS.fawzy,
          },
        ].filter((target) => target.available)
        const nearestTalkTarget = talkTargets.reduce<typeof talkTargets[number] | null>(
          (nearest, target) =>
            !nearest ||
            distanceXZ(camera.position, target.position) < distanceXZ(camera.position, nearest.position)
              ? target
              : nearest,
          null,
        )
        if (
          nearestTalkTarget &&
          distanceXZ(camera.position, nearestTalkTarget.position) <= SCENE01_INTERACTION_RANGE
        ) {
          prompt = nearestTalkTarget.prompt
        } else {
          const target = inspectionTargets.find(
            ({ id, position }) =>
              !inspectedTargets.includes(id) &&
              distanceXZ(camera.position, position) <= SCENE01_INTERACTION_RANGE,
          )
          prompt = target?.prompt ?? null
        }
      }
    }

    if (prompt !== lastPrompt.current) {
      lastPrompt.current = prompt
      onPromptChange(prompt)
    }
  })

  return null
}

function JeepBlockout() {
  return (
    <group name="FAYID_JEEP_01_BLOCKOUT" rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.35, 3.8]} />
        <meshStandardMaterial color="#788697" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.82, 0]} castShadow>
        <boxGeometry args={[1.8, 0.16, 2.1]} />
        <meshStandardMaterial color="#96a0aa" roughness={0.9} />
      </mesh>
      {[-1, 1].flatMap((side) => [-1, 1].map((axle) => (
        <mesh key={`cab-${side}-${axle}`} position={[side * 0.82, 1.42, axle * 0.92]} castShadow>
          <boxGeometry args={[0.12, 0.72, 0.12]} />
          <meshStandardMaterial color="#87919d" roughness={0.9} />
        </mesh>
      )))}
      <mesh position={[0, 1.05, -1.2]} castShadow>
        <boxGeometry args={[1.55, 0.28, 0.22]} />
        <meshStandardMaterial color="#626d79" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.78, 0.42]} castShadow>
        <boxGeometry args={[0.7, 0.65, 0.75]} />
        <meshStandardMaterial color="#65717c" roughness={0.9} />
      </mesh>
      <mesh position={[0, 1.03, -1.08]} rotation={[0, 0, 0.08]}>
        <torusGeometry args={[0.18, 0.025, 8, 16]} />
        <meshStandardMaterial color="#53616d" roughness={0.9} />
      </mesh>
      {[-1, 1].flatMap((side) => [-1, 1].map((axle) => (
        <mesh
          key={`${side}-${axle}`}
          position={[side * 1.02, 0.48, axle * 1.2]}
          rotation={[0, 0, Math.PI / 2]}
          castShadow
        >
          <cylinderGeometry args={[0.38, 0.38, 0.2, 8]} />
          <meshStandardMaterial color="#303944" roughness={1} />
        </mesh>
      )))}
    </group>
  )
}

function ShelterBlockout({ groundY }: { groundY: number }) {
  const width = 12
  const depth = 8
  const height = 3.2
  const benchX = -2.5
  const benchZ = -depth / 2 + 1.1
  const tableX = 2.5
  const tableZ = -1.1
  return (
    <group
      position={[
        SCENE01_POSITIONS.shelter[0],
        groundY + SCENE01_POSITIONS.shelter[1],
        SCENE01_POSITIONS.shelter[2],
      ]}
      name="FAYID_SHELTER_01_BLOCKOUT"
    >
      <mesh position={[0, 0.06, 0]} receiveShadow>
        <boxGeometry args={[width + 0.5, 0.12, depth + 0.5]} />
        <meshStandardMaterial color="#938b79" roughness={1} />
      </mesh>
      <mesh position={[0, height, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, 0.3, depth]} />
        <meshStandardMaterial color="#5a5244" roughness={0.98} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * (width / 2 - 0.14), height / 2, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.28, height, depth]} />
          <meshStandardMaterial color="#9f9178" roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, height / 2, -depth / 2 + 0.14]} castShadow receiveShadow>
        <boxGeometry args={[width, height, 0.28]} />
        <meshStandardMaterial color="#9f9178" roughness={1} />
      </mesh>
      <group name="SHELTER_BENCH_01">
        <mesh position={[benchX, 0.54, benchZ]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.12, 0.55]} />
          <meshStandardMaterial color="#71604a" roughness={0.96} />
        </mesh>
        {[-0.9, 0.9].map((offset) => (
          <mesh key={offset} position={[benchX + offset, 0.3, benchZ]} castShadow>
            <boxGeometry args={[0.12, 0.36, 0.12]} />
            <meshStandardMaterial color="#514b40" roughness={0.9} metalness={0.12} />
          </mesh>
        ))}
        <mesh position={[benchX, 1.02, benchZ - 0.28]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.9, 0.12]} />
          <meshStandardMaterial color="#665640" roughness={0.96} />
        </mesh>
      </group>
      <group name="SHELTER_TABLE_01">
        <mesh position={[tableX, 0.9, tableZ]} castShadow receiveShadow>
          <boxGeometry args={[1.5, 0.12, 0.9]} />
          <meshStandardMaterial color="#75634a" roughness={0.96} />
        </mesh>
        {[-0.58, 0.58].flatMap((x) => [-0.3, 0.3].map((z) => (
          <mesh key={`${x}-${z}`} position={[tableX + x, 0.48, tableZ + z]} castShadow>
            <boxGeometry args={[0.1, 0.72, 0.1]} />
            <meshStandardMaterial color="#514b40" roughness={0.9} metalness={0.12} />
          </mesh>
        )))}
      </group>
    </group>
  )
}

function WaterContainerBlockout({ inspected, groundY }: { inspected: boolean; groundY: number }) {
  return (
    <group
      position={[
        SCENE01_POSITIONS.waterContainer[0],
        groundY + SCENE01_POSITIONS.waterContainer[1],
        SCENE01_POSITIONS.waterContainer[2],
      ]}
      name="WATER_CONTAINER_BLOCKOUT"
    >
      <mesh position={[0, 0.48, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.32, 0.32, 0.85, 12]} />
        <meshStandardMaterial color={inspected ? '#899b91' : '#626e68'} roughness={0.85} metalness={0.35} />
      </mesh>
      <mesh position={[0, 0.93, 0]} castShadow>
        <cylinderGeometry args={[0.34, 0.34, 0.08, 12]} />
        <meshStandardMaterial color="#46534e" roughness={0.8} metalness={0.4} />
      </mesh>
    </group>
  )
}

function NoticeBoardBlockout({ inspected, groundY }: { inspected: boolean; groundY: number }) {
  return (
    <group
      position={[
        SCENE01_POSITIONS.noticeBoard[0],
        groundY + SCENE01_POSITIONS.noticeBoard[1],
        SCENE01_POSITIONS.noticeBoard[2],
      ]}
      name="NOTICE_BOARD_BLOCKOUT"
    >
      <mesh position={[0, 1.45, 0]} castShadow>
        <boxGeometry args={[1.45, 0.95, 0.12]} />
        <meshStandardMaterial color="#574b3c" roughness={1} />
      </mesh>
      <mesh position={[0, 1.45, 0.07]}>
        <boxGeometry args={[1.25, 0.75, 0.025]} />
        <meshStandardMaterial color={inspected ? '#b7b6a6' : '#aaa18e'} roughness={1} />
      </mesh>
    </group>
  )
}

const MAX_ROUTE_ARROWS = 24
const ROUTE_ARROW_SPACING = 1.2
type RouteLinePoint = [number, number, number]

function sampleRoute(path: readonly Scene01PlanarPoint[], distance: number) {
  let remaining = distance
  for (let index = 0; index < path.length - 1; index++) {
    const start = path[index]
    const end = path[index + 1]
    const dx = end[0] - start[0]
    const dz = end[1] - start[1]
    const length = Math.hypot(dx, dz)
    if (length === 0) continue
    if (remaining <= length || index === path.length - 2) {
      const progress = Math.min(remaining / length, 1)
      return {
        position: [start[0] + dx * progress, start[1] + dz * progress] as Scene01PlanarPoint,
        direction: [dx / length, dz / length] as Scene01PlanarPoint,
      }
    }
    remaining -= length
  }
  return null
}

function Scene01RouteGuide({
  progress,
  groundHeightAt,
}: {
  progress: Scene01RouteProgress
  groundHeightAt: (x: number, z: number) => number
}) {
  const camera = useThree((state) => state.camera)
  const [arrowLines, setArrowLines] = useState<RouteLinePoint[][]>([])
  const path = useRef<Scene01PlanarPoint[]>([])
  const lastPlayerPosition = useRef<Scene01PlanarPoint | null>(null)
  const lastTarget = useRef<Scene01PlanarPoint | null>(null)

  useFrame(() => {
    const playerPosition: Scene01PlanarPoint = [camera.position.x, camera.position.z]
    const target = getScene01RouteTarget(playerPosition, progress)
    if (!target) {
      setArrowLines((current) => current.length ? [] : current)
      path.current = []
      lastPlayerPosition.current = null
      lastTarget.current = null
      return
    }

    const targetPosition: Scene01PlanarPoint = [target[0], target[2]]
    const targetChanged = !lastTarget.current ||
      targetPosition[0] !== lastTarget.current[0] ||
      targetPosition[1] !== lastTarget.current[1]
    const playerMoved = !lastPlayerPosition.current ||
      Math.hypot(
        playerPosition[0] - lastPlayerPosition.current[0],
        playerPosition[1] - lastPlayerPosition.current[1],
      ) >= 0.35

    if (!targetChanged && !playerMoved) return

    path.current = findScene01Path(playerPosition, targetPosition)
    lastPlayerPosition.current = playerPosition
    lastTarget.current = targetPosition

    if (path.current.length < 2) {
        setArrowLines((current) => current.length ? [] : current)
      return
    }

    let pathLength = 0
    for (let index = 0; index < path.current.length - 1; index++) {
      pathLength += Math.hypot(
        path.current[index + 1][0] - path.current[index][0],
        path.current[index + 1][1] - path.current[index][1],
      )
    }
    if (pathLength < 0.2) {
      setArrowLines((current) => current.length ? [] : current)
      return
    }

    const count = Math.min(MAX_ROUTE_ARROWS, Math.max(1, Math.ceil(pathLength / ROUTE_ARROW_SPACING)))
    const endMargin = Math.min(0.3, pathLength * 0.2)
    const startMargin = Math.min(0.3, pathLength * 0.2)
    const nextLines: RouteLinePoint[][] = []
    for (let index = 0; index < count; index++) {
      const fraction = count === 1 ? 0.5 : index / (count - 1)
      const distance = startMargin + (pathLength - startMargin - endMargin) * fraction
      const sample = sampleRoute(path.current, distance)
      if (!sample) continue
      const [directionX, directionZ] = sample.direction
      const perpendicularX = -directionZ
      const perpendicularZ = directionX
      const height = groundHeightAt(sample.position[0], sample.position[1]) + 0.08
      const pointAt = (forward: number, sideways = 0): RouteLinePoint => [
        sample.position[0] + directionX * forward + perpendicularX * sideways,
        height,
        sample.position[1] + directionZ * forward + perpendicularZ * sideways,
      ]
      const tip = pointAt(0.21)
      nextLines.push([
        pointAt(-0.18),
        tip,
        pointAt(0.04, 0.11),
        tip,
        pointAt(0.04, -0.11),
      ])
    }
    setArrowLines(nextLines)
  })

  return (
    <>
      {arrowLines.map((points, index) => (
        <Line
          key={index}
          points={points}
          color="#002b47"
          lineWidth={3}
          depthTest={progress.playerMode === 'walking'}
        />
      ))}
    </>
  )
}

function SceneBlockout({
  inspectedTargets,
  routeProgress,
  terrain,
  groundMaps,
  onSceneAssetError,
  groundHeightAt,
}: {
  inspectedTargets: InspectionTargetId[]
  routeProgress: Scene01RouteProgress
  terrain: Scene01TerrainData
  groundMaps: Scene01GroundMaps
  onSceneAssetError: (message: string) => void
  groundHeightAt: (x: number, z: number) => number
}) {
  const renderer = useThree((state) => state.gl)
  const ktx2Loader = useMemo(() => new KTX2Loader().detectSupport(renderer), [renderer])
  useEffect(() => () => ktx2Loader.dispose(), [ktx2Loader])
  const terrainGeometry = useMemo(() => buildTerrainGeometry(terrain.heights, terrain.grid, 1), [terrain])
  useEffect(() => () => terrainGeometry.dispose(), [terrainGeometry])
  const groundRepeatX = (terrain.grid.width - 1) * terrain.grid.spacingX / 25
  const groundRepeatY = (terrain.grid.height - 1) * terrain.grid.spacingZ / 25
  const onGround = (position: Point): Point => [
    position[0],
    groundHeightAt(position[0], position[2]) + position[1],
    position[2],
  ]
  const npcMotion = routeProgress.activeSequence === 'conversation' ||
    routeProgress.activeSequence === 'mahmoud' ||
    routeProgress.activeSequence === 'fawzy'
    ? 'talk'
    : 'idle'
  const boundary: Point[] = [
    onGround([-60, 0.03, -45]), onGround([60, 0.03, -45]), onGround([60, 0.03, 45]),
    onGround([-60, 0.03, 45]), onGround([-60, 0.03, -45]),
  ]

  return (
    <>
      <mesh geometry={terrainGeometry} receiveShadow>
        <Scene01GroundMaterial maps={groundMaps} repeatX={groundRepeatX} repeatY={groundRepeatY} />
      </mesh>
      <Scene01GroundCover
        ktx2Loader={ktx2Loader}
        groundHeightAt={groundHeightAt}
        onLoadError={onSceneAssetError}
      />
      <Scene01BuildingModels
        ktx2Loader={ktx2Loader}
        operationsPosition={onGround(SCENE01_POSITIONS.operationsBuilding)}
        storePosition={onGround(SCENE01_POSITIONS.equipmentStore)}
        onLoadError={onSceneAssetError}
      />
      <Line points={boundary} color="#d5c7a8" lineWidth={1} />
      <Scene01RouteGuide progress={routeProgress} groundHeightAt={groundHeightAt} />

      <group position={onGround([0, 0, 0])}>
        <JeepBlockout />
      </group>
      <ShelterBlockout groundY={groundHeightAt(SCENE01_POSITIONS.shelter[0], SCENE01_POSITIONS.shelter[2])} />
      <WaterContainerBlockout
        inspected={inspectedTargets.includes('waterContainer')}
        groundY={groundHeightAt(SCENE01_POSITIONS.waterContainer[0], SCENE01_POSITIONS.waterContainer[2])}
      />
      <NoticeBoardBlockout
        inspected={inspectedTargets.includes('noticeBoard')}
        groundY={groundHeightAt(SCENE01_POSITIONS.noticeBoard[0], SCENE01_POSITIONS.noticeBoard[2])}
      />
      <FayidNpcAssetsProvider>
        <group dispose={null}>
          <FayidNpcCharacter
            id="SCENE01-MAHMOUD"
            role="soldier"
            position={onGround(SCENE01_POSITIONS.mahmoud)}
            motion={npcMotion}
            variation={1}
            facing={-0.18}
          />
          <FayidNpcCharacter
            id="SCENE01-FAWZY"
            role="soldier"
            position={onGround(SCENE01_POSITIONS.fawzy)}
            motion={npcMotion}
            variation={4}
            facing={0.18}
          />
        </group>
      </FayidNpcAssetsProvider>
    </>
  )
}

export function Scene01TheWait() {
  const [playerMode, setPlayerMode] = useState<Scene01PlayerMode>('seated')
  const [openingComplete, setOpeningComplete] = useState(false)
  const [conversationComplete, setConversationComplete] = useState(false)
  const [mahmoudComplete, setMahmoudComplete] = useState(false)
  const [fawzyComplete, setFawzyComplete] = useState(false)
  const [inspectedTargets, setInspectedTargets] = useState<InspectionTargetId[]>([])
  const [viewpointReached, setViewpointReached] = useState(false)
  const [viewpointComplete, setViewpointComplete] = useState(false)
  const [endingStarted, setEndingStarted] = useState(false)
  const [sceneReady, setSceneReady] = useState(false)
  const [sceneFeedback, setSceneFeedback] = useState<string | null>(null)
  const [activeSequence, setActiveSequence] = useState<DialogueSequence>('opening')
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [interactionPrompt, setInteractionPrompt] = useState<string | null>(null)
  const [terrain, setTerrain] = useState<Scene01TerrainData | null>(null)
  const [terrainError, setTerrainError] = useState<string | null>(null)
  const [groundMaps, setGroundMaps] = useState<Scene01GroundMaps | null>(null)
  const [groundTextureError, setGroundTextureError] = useState<string | null>(null)
  const [sceneAssetError, setSceneAssetError] = useState<string | null>(null)
  const [sceneInfoOpen, setSceneInfoOpen] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    loadScene01Terrain(controller.signal).then(setTerrain).catch((reason: unknown) => {
      if (!controller.signal.aborted) {
        setTerrainError(reason instanceof Error ? reason.message : String(reason))
      }
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    let active = true
    let loadedMaps: Scene01GroundMaps | null = null
    loadScene01GroundMaps().then((maps) => {
      if (!active) {
        disposeScene01GroundMaps(maps)
        return
      }
      loadedMaps = maps
      setGroundMaps(maps)
    }).catch((reason: unknown) => {
      if (active) setGroundTextureError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => {
      active = false
      if (loadedMaps) disposeScene01GroundMaps(loadedMaps)
    }
  }, [])

  const groundHeightAt = useCallback((x: number, z: number) => {
    if (!terrain) throw new Error('Fayid scene terrain is not loaded.')
    return scene01GroundHeightAt(terrain, x, z)
  }, [terrain])
  const handleSceneAssetError = useCallback((message: string) => {
    setSceneAssetError(message)
  }, [])

  const finishSequence = useCallback((sequence: Exclude<DialogueSequence, null>) => {
    setActiveSequence(null)
    setDialogueIndex(0)
    if (sequence === 'opening') setOpeningComplete(true)
    if (sequence === 'conversation') {
      setConversationComplete(true)
      setFawzyComplete(true)
    }
    if (sequence === 'mahmoud') setMahmoudComplete(true)
    if (sequence === 'fawzy') setFawzyComplete(true)
    if (sequence === 'viewpoint') setViewpointComplete(true)
    if (sequence === 'ending') setSceneReady(true)
  }, [])

  const handleConversationApproach = useCallback(() => {
    setDialogueIndex(0)
    setActiveSequence('approachConversation')
  }, [])

  const handleConversationArrive = useCallback(() => {
    setDialogueIndex(0)
    setInteractionPrompt(null)
    setActiveSequence('conversation')
  }, [])

  useEffect(() => {
    if (!activeSequence) return
    const script = dialogueScripts[activeSequence]
    const beat = script[dialogueIndex]
    if (!beat) return
    const timer = window.setTimeout(() => {
      if (dialogueIndex === script.length - 1) finishSequence(activeSequence)
      else setDialogueIndex((index) => index + 1)
    }, beat.durationMs)
    return () => window.clearTimeout(timer)
  }, [activeSequence, dialogueIndex, finishSequence])

  useEffect(() => {
    if (!sceneFeedback) return
    const timer = window.setTimeout(() => setSceneFeedback(null), 2400)
    return () => window.clearTimeout(timer)
  }, [sceneFeedback])

  const handleInteract = useCallback((position: Vector3) => {
    if (!openingComplete || playerMode !== 'walking' || activeSequence) return
    if (
      !conversationComplete &&
      distanceXZ(position, SCENE01_POSITIONS.conversation) <= SCENE01_INTERACTION_RANGE
    ) {
      setDialogueIndex(0)
      setInteractionPrompt(null)
      setActiveSequence('conversation')
    } else if (conversationComplete) {
      const talkTargets = [
        {
          available: !mahmoudComplete,
          sequence: 'mahmoud' as const,
          position: SCENE01_POSITIONS.mahmoud,
        },
        {
          available: !fawzyComplete,
          sequence: 'fawzy' as const,
          position: SCENE01_POSITIONS.fawzy,
        },
      ].filter((target) => target.available)
      const nearestTalkTarget = talkTargets.reduce<typeof talkTargets[number] | null>(
        (nearest, target) =>
          !nearest ||
          distanceXZ(position, target.position) < distanceXZ(position, nearest.position)
            ? target
            : nearest,
        null,
      )
      if (
        nearestTalkTarget &&
        distanceXZ(position, nearestTalkTarget.position) <= SCENE01_INTERACTION_RANGE
      ) {
        setDialogueIndex(0)
        setInteractionPrompt(null)
        setActiveSequence(nearestTalkTarget.sequence)
      } else {
        const target = inspectionTargets.find(
          ({ id, position: targetPosition }) =>
            !inspectedTargets.includes(id) &&
            distanceXZ(position, targetPosition) <= SCENE01_INTERACTION_RANGE,
        )
        if (target) {
          setInspectedTargets((current) =>
            current.includes(target.id) ? current : [...current, target.id],
          )
          setInteractionPrompt(null)
          setSceneFeedback(`تم تفقد ${target.label}`)
        }
      }
    }
  }, [
    activeSequence,
    conversationComplete,
    fawzyComplete,
    inspectedTargets,
    mahmoudComplete,
    openingComplete,
    playerMode,
  ])

  const endConversationEarly = useCallback(() => {
    if (activeSequence !== 'conversation') return
    finishSequence('conversation')
  }, [activeSequence, finishSequence])

  const handleViewpointReached = useCallback(() => {
    setViewpointReached(true)
    setDialogueIndex(0)
    setInteractionPrompt(null)
    setActiveSequence('viewpoint')
  }, [])

  const handleReturnReached = useCallback(() => {
    if (endingStarted || sceneReady) return
    setEndingStarted(true)
    setDialogueIndex(0)
    setInteractionPrompt(null)
    setActiveSequence('ending')
  }, [endingStarted, sceneReady])

  const currentScript = activeSequence ? dialogueScripts[activeSequence] : null
  const currentBeat = currentScript?.[dialogueIndex] ?? null
  const controlHint = playerMode === 'seated'
    ? openingComplete ? 'Drag mouse: look around · E: exit the jeep' : 'Drag mouse: look around'
    : playerMode === 'exiting'
      ? 'Exiting the jeep...'
      : 'W/A/S/D or arrow keys: walk · Drag mouse: look'

  return (
    <main style={{ position: 'relative', width: '100%', height: '100%', background: '#101820' }}>
      <button
        type="button"
        aria-expanded={sceneInfoOpen}
        aria-controls="scene01-info"
        onClick={() => setSceneInfoOpen((open) => !open)}
        style={{
          position: 'absolute',
          zIndex: 3,
          top: 16,
          left: 16,
          padding: '9px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#9bd7ff',
          cursor: 'pointer',
          font: '14px system-ui, sans-serif',
        }}
      >
        {sceneInfoOpen ? 'إخفاء التفاصيل' : 'تفاصيل المشهد'}
      </button>
      {sceneInfoOpen && (
      <header
        id="scene01-info"
        style={{
        position: 'absolute',
        zIndex: 2,
        top: 60,
        left: 16,
        maxWidth: 430,
        padding: '12px 14px',
        border: '1px solid #64748b',
        borderRadius: 6,
        background: 'rgba(15, 23, 42, 0.94)',
        color: '#f8fafc',
        font: '14px/1.45 system-ui, sans-serif',
      }}>
        <strong>SC01 · THE WAIT — terrain &amp; building pass</strong>
        <div>
          Approximate map area: Fayid locality ({SCENE01_FAYID_ANCHOR.latitude.toFixed(5)}, {SCENE01_FAYID_ANCHOR.longitude.toFixed(5)}).
          Camp layout is a fictional reconstruction, not a verified historical footprint.
        </div>
        <div>Local blockout: 120 × 90 m. Waypoints are provisional production coordinates.</div>
        <div>
          Terrain patch: {terrain
            ? `${((terrain.grid.width - 1) * terrain.grid.spacingX).toFixed(0)} × ${((terrain.grid.height - 1) * terrain.grid.spacingZ).toFixed(0)} m`
            : 'loading'}; modern Copernicus-derived DEM at {terrain ? `${terrain.sourceSpacingX.toFixed(1)} × ${terrain.sourceSpacingZ.toFixed(1)}` : '56.8 × 56.7'} m source spacing. Heights are relative to the approximate locality point.
        </div>
        <div>Ground surface: Poly Haven Dirt Aerial 03 PBR (CC0), a generic 25 m dry-soil texture; artistic reference only, not evidence of Fayid or 1967 ground. Landsat 1973 remains regional context only.</div>
        <div>Route: P0 Jeep → P1 Exit → P2 Waiting → P3 Conversation → P4 Shelter → P5 Viewpoint → P6 Return.</div>
        <div>Remaining blockouts: open staff shelter, jeep, water container, notice board, and fictional staff.</div>
        <div>Fictional geometry only · local coordinates are not historical placements.</div>
        <div>All dialogue is fictional dramatization, not a historical quotation.</div>
        <nav style={{ display: 'flex', gap: 12, marginTop: 8 }}>
          <a href="/" style={{ color: '#9bd7ff' }}>Smoke test</a>
          <a href="/#terrain" style={{ color: '#9bd7ff' }}>Terrain preview</a>
        </nav>
      </header>
      )}
      <div aria-live="polite" style={{
        position: 'absolute',
        zIndex: 1,
        bottom: 16,
        left: 16,
        padding: '10px 12px',
        border: '1px solid #64748b',
        borderRadius: 6,
        background: 'rgba(15, 23, 42, 0.94)',
        color: '#f8fafc',
        font: '14px/1.45 system-ui, sans-serif',
      }}>
        <strong>{playerMode === 'seated' ? 'Inside the parked jeep' : playerMode === 'walking' ? 'On foot' : 'Exiting'}</strong>
        <div>{controlHint}</div>
      </div>
      {interactionPrompt && !activeSequence && !sceneFeedback && !sceneReady && (
        <div style={{
          position: 'absolute',
          zIndex: 1,
          right: 16,
          bottom: 16,
          padding: '10px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          font: '14px/1.45 system-ui, sans-serif',
        }}>
          {interactionPrompt}
        </div>
      )}
      {sceneFeedback && (
        <div role="status" dir="rtl" lang="ar" style={{
          position: 'absolute',
          zIndex: 1,
          right: 16,
          bottom: 16,
          padding: '10px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          font: '14px/1.45 system-ui, sans-serif',
        }}>
          {sceneFeedback}
        </div>
      )}
      {viewpointComplete && !sceneReady && (
        <div dir="rtl" lang="ar" style={{
          position: 'absolute',
          zIndex: 1,
          top: 16,
          right: 16,
          padding: '10px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          font: '14px/1.45 system-ui, sans-serif',
        }}>
          ارجع للعربية واستنى التعليمات.
        </div>
      )}
      <div
        aria-hidden={!sceneReady}
        role={sceneReady ? 'status' : undefined}
        dir="rtl"
        lang="ar"
        style={{
          position: 'absolute',
          zIndex: 2,
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          background: `rgba(0, 0, 0, ${sceneReady ? 0.92 : 0})`,
          color: '#f8fafc',
          opacity: sceneReady ? 1 : 0,
          pointerEvents: sceneReady ? 'auto' : 'none',
          transition: 'opacity 1.5s ease, background 1.5s ease',
          font: '20px/1.5 system-ui, sans-serif',
        }}
      >
        {sceneReady ? 'المشهد جاهز للانتقال' : ''}
      </div>
      {currentBeat?.type === 'line' && (
        <section
          aria-live="polite"
          dir="rtl"
          lang="ar"
          style={{
            position: 'absolute',
            zIndex: 1,
            left: '50%',
            bottom: 16,
            width: 'min(680px, calc(100% - 32px))',
            padding: '14px 18px',
            transform: 'translateX(-50%)',
            border: '1px solid #5e88c4',
            borderRadius: 6,
            background: 'rgba(15, 23, 42, 0.94)',
            color: '#f8fafc',
            textAlign: 'right',
            font: '18px/1.6 system-ui, sans-serif',
          }}
        >
          <strong style={{ display: 'block', marginBottom: 4, color: '#b8c5d6', fontSize: 13 }}>
            {currentBeat.speaker}
          </strong>
          {currentBeat.text}
        </section>
      )}
      {terrain && groundMaps ? (
        <Canvas
          shadows="basic"
          camera={{ position: [0, 1.3, 0.35], fov: 70, near: 0.1, far: 1000 }}
          style={{ filter: 'sepia(0.28) saturate(0.72) contrast(0.92) brightness(0.96)' }}
        >
          <color attach="background" args={['#87929a']} />
          <ambientLight intensity={1.25} />
          <directionalLight castShadow position={[20, 45, 8]} intensity={2} />
          <SceneBlockout
            inspectedTargets={inspectedTargets}
            routeProgress={{
              playerMode,
              openingComplete,
              conversationComplete,
              inspectedTargets,
              viewpointComplete,
              activeSequence,
              sceneReady,
            }}
            terrain={terrain}
            groundMaps={groundMaps}
            onSceneAssetError={handleSceneAssetError}
            groundHeightAt={groundHeightAt}
          />
          <Scene01PlayerController
            onModeChange={setPlayerMode}
            canExit={openingComplete}
            canInteract={openingComplete && playerMode === 'walking' && activeSequence === null && !sceneReady}
            canMove={!sceneReady}
            groundHeightAt={groundHeightAt}
            onInteract={handleInteract}
          />
          <Scene01InteractionProbe
            mode={playerMode}
            openingComplete={openingComplete}
            conversationComplete={conversationComplete}
            mahmoudComplete={mahmoudComplete}
            fawzyComplete={fawzyComplete}
            inspectedTargets={inspectedTargets}
            viewpointReached={viewpointReached}
            viewpointComplete={viewpointComplete}
            sceneReady={sceneReady}
            activeSequence={activeSequence}
            onPromptChange={setInteractionPrompt}
            onConversationApproach={handleConversationApproach}
            onConversationArrive={handleConversationArrive}
            onConversationLeave={endConversationEarly}
            onViewpointReached={handleViewpointReached}
            onReturnReached={handleReturnReached}
          />
        </Canvas>
      ) : (
        <div
          role={terrainError || groundTextureError ? 'alert' : 'status'}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: '#f8fafc',
            font: '14px system-ui, sans-serif',
            pointerEvents: 'none',
          }}
        >
          {terrainError
            ? `Unable to load Fayid terrain: ${terrainError}`
            : groundTextureError
              ? `Unable to load SC01 ground material: ${groundTextureError}`
              : terrain
                ? 'Loading the SC01 PBR ground material…'
                : 'Loading modern Fayid terrain…'}
        </div>
      )}
      {sceneAssetError && (
        <div
          role="alert"
          style={{
            position: 'absolute',
            zIndex: 3,
            top: 12,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 12px',
            borderRadius: 6,
            background: 'rgba(15, 23, 42, 0.94)',
            color: '#f8fafc',
            font: '13px/1.45 system-ui, sans-serif',
            pointerEvents: 'none',
          }}
        >
          Unable to load an SC01 model: {sceneAssetError}
        </div>
      )}
    </main>
  )
}
