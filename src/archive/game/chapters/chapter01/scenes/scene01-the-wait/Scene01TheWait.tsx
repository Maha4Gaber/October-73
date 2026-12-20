import { Line } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Vector3 } from 'three'
import {
  getFayidDoorAt,
  getFayidInteriorFloorAt,
  getFayidInteriorFloorHeight,
  getFayidInteriorFocus,
  isFayidPositionBlocked,
} from '../../../../../../world/fayid/FayidNavigation'
import type { FayidAccessibleBuildingId } from '../../../../../../world/fayid/FayidNavigation'
import { FayidAmbientAudio } from '../../../../../../world/fayid/FayidAmbientAudio'
import { FayidAudioListener } from '../../../../../../world/fayid/FayidAudioListener'
import { DustyDaylight } from '../../../../../../world/fayid/FayidDustyAtmosphere'
import { AmbientDust, EMITTER_PRESETS, ParticleEmitter } from '../../../../../../world/effects/ParticleEffects'
import {
  SCENE01_APPROACH_CONVERSATION_RANGE,
  SCENE01_FAYID_ANCHOR,
  SCENE01_INTERACTION_RANGE,
  SCENE01_POSITIONS as ORIGINAL_POSITIONS,
  SCENE01_ROUTE_TRANSFORM as ORIGINAL_TRANSFORM,
  SCENE01_VEHICLE_ENTER_PROMPT,
} from './Scene01Config'
import type { Scene01Point } from './Scene01Config'
import {
  findScene01Path,
  getScene01RouteTarget,
  isNearScene01Vehicle,
} from './Scene01Navigation'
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
import type { Scene01PlayerMode, Scene01VehicleSoundEvent } from './Scene01PlayerController'
import {
  disposeScene01VehicleModel,
  loadScene01VehicleModel,
  Scene01VehicleExterior,
} from './Scene01VehicleModel'
import type { Scene01VehicleModel } from './Scene01VehicleModel'
import type { Scene01AircraftModels } from './Scene01Aircraft'
import { FayidNpcAssetsProvider, FayidNpcCharacter } from '../../../../../../world/fayid/FayidNpcPopulation'
import {
  disposeScene01GroundMaps,
  loadScene01GroundMaps,
  SCENE01_SAND_TEXTURE_TILE_METRES,
  Scene01GroundMaterial,
} from './Scene01GroundMaterial'
import type { Scene01GroundMaps } from './Scene01GroundMaterial'
import { Scene01HDRIEnvironment } from './Scene01HDRIEnvironment'
import { Scene01ScreenRecorder } from './Scene01ScreenRecorder'
import { loadScene01Terrain } from './Scene01Terrain'
import type { Scene01TerrainData } from './Scene01Terrain'
import { buildScene01GroundGeometry, createScene01GroundField } from './Scene01GroundField'
import type { Scene01GroundField } from './Scene01GroundField'
import { FayidAlternativeWorld, FayidAlternativeWorldBoundary } from '../../../../../../world/fayid/FayidAlternativePreview'
import { ALTERNATIVE_NAVIGATION_LAYOUT } from '../../../../../../world/fayid/FayidAlternativeNavigation'
import { ALTERNATIVE_FACILITIES, ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY } from '../../../../../../world/fayid/FayidAlternativePlan'
import { ALTERNATIVE_SCENE_POSITIONS, ALTERNATIVE_SCENE_TRANSFORM, getAlternativeSceneRouteTarget, isAlternativeScenePositionBlocked, isNearAlternativeSceneVehicle } from './Scene01AlternativeConfig'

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
type InspectionTargetId = 'radioRoom'

const FayidAirBase = lazy(() => import('../../../../../../world/fayid/FayidAirBase').then((module) => ({ default: module.FayidAirBase })))
const Scene01Aircraft = lazy(() => import('./Scene01Aircraft').then((module) => ({ default: module.Scene01Aircraft })))

function getInspectionTargets(alternative: boolean): {
  id: InspectionTargetId
  label: string
  prompt: string
  position: Point
}[] {
  return [
    {
      id: 'radioRoom',
      label: alternative ? 'جهاز الاتصالات في الإدارة' : 'غرفة الاتصالات',
      prompt: alternative ? 'E — تفقد جهاز الاتصالات' : 'E — Check communications room',
      position: alternative ? ALTERNATIVE_SCENE_POSITIONS.radioDevice : ORIGINAL_POSITIONS.radioRoom,
    },
  ]
}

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
  alternative,
  mode,
  openingComplete,
  conversationComplete,
  mahmoudComplete,
  fawzyComplete,
  inspectedTargets,
  viewpointReached,
  sceneReady,
  activeSequence,
  openDoorIds,
  onPromptChange,
  onConversationApproach,
  onConversationArrive,
  onConversationLeave,
  onViewpointReached,
}: {
  alternative: boolean
  mode: Scene01PlayerMode
  openingComplete: boolean
  conversationComplete: boolean
  mahmoudComplete: boolean
  fawzyComplete: boolean
  inspectedTargets: InspectionTargetId[]
  viewpointReached: boolean
  sceneReady: boolean
  activeSequence: DialogueSequence
  openDoorIds: ReadonlySet<string>
  onPromptChange: (prompt: string | null) => void
  onConversationApproach: () => void
  onConversationArrive: () => void
  onConversationLeave: () => void
  onViewpointReached: () => void
}) {
  const SCENE01_POSITIONS = alternative ? ALTERNATIVE_SCENE_POSITIONS : ORIGINAL_POSITIONS
  const layout = alternative ? ALTERNATIVE_NAVIGATION_LAYOUT : undefined
  const camera = useThree((state) => state.camera)
  const elapsed = useRef(0)
  const lastPrompt = useRef<string | null>(null)
  const leaveHandled = useRef(false)
  const approachHandled = useRef(false)
  const arrivalHandled = useRef(false)
  const viewpointHandled = useRef(false)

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
        getFayidInteriorFloorAt(camera.position.x, camera.position.z, layout)?.id === 'ADMIN-01' &&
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
      inspectedTargets.includes('radioRoom') &&
      activeSequence === null &&
      distanceXZ(camera.position, SCENE01_POSITIONS.operationsView) <= SCENE01_INTERACTION_RANGE
    ) {
      viewpointHandled.current = true
      onViewpointReached()
    }

    let prompt: string | null = null
    if (mode === 'walking' && openingComplete && activeSequence === null && !sceneReady) {
      const doorway = getFayidDoorAt(camera.position.x, camera.position.z, layout)
      if (doorway) {
        prompt = openDoorIds.has(doorway.id)
          ? `E — اضغط لإغلاق باب ${doorway.label}`
          : `E — اضغط لفتح باب ${doorway.label}`
      } else if ((alternative ? isNearAlternativeSceneVehicle : isNearScene01Vehicle)(camera.position.x, camera.position.z)) {
        prompt = SCENE01_VEHICLE_ENTER_PROMPT
      } else if (conversationComplete) {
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
          const target = getInspectionTargets(alternative).find(
            ({ id, position }) =>
              !inspectedTargets.includes(id) &&
              getFayidInteriorFloorAt(camera.position.x, camera.position.z, layout)?.id === (alternative ? 'ADMIN-01' : 'COMMS-01') &&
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
  alternative,
  progress,
  groundHeightAt,
}: {
  alternative: boolean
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
    const target = alternative ? getAlternativeSceneRouteTarget(playerPosition, progress) : getScene01RouteTarget(playerPosition, progress)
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

    path.current = alternative ? [playerPosition, targetPosition] : findScene01Path(playerPosition, targetPosition)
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
      const [x, z] = sample.position
      const layout = alternative ? ALTERNATIVE_NAVIGATION_LAYOUT : undefined
      if (isFayidPositionBlocked(x, z, undefined, getFayidInteriorFocus(x, z, layout), undefined, layout)) continue
      const floorHeight = getFayidInteriorFloorHeight(x, z, groundHeightAt, layout)
      const height = floorHeight === null
        ? groundHeightAt(x, z) + (alternative ? 0.25 : 0.08)
        : floorHeight + 0.08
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
  alternative,
  routeProgress,
  groundField,
  groundMaps,
  groundHeightAt,
  activeInteriorId,
  openDoorIds,
  vehicleModel,
  aircraftModels,
  onWallTextureError,
  onWorldReady,
}: {
  alternative: boolean
  routeProgress: Scene01RouteProgress
  groundField: Scene01GroundField
  groundMaps: Scene01GroundMaps
  groundHeightAt: (x: number, z: number) => number
  activeInteriorId: FayidAccessibleBuildingId | null
  openDoorIds: ReadonlySet<string>
  vehicleModel: Scene01VehicleModel
  aircraftModels: Scene01AircraftModels | null
  onWallTextureError: (message: string) => void
  onWorldReady: () => void
}) {
  const SCENE01_POSITIONS = alternative ? ALTERNATIVE_SCENE_POSITIONS : ORIGINAL_POSITIONS
  const SCENE01_ROUTE_TRANSFORM = alternative ? ALTERNATIVE_SCENE_TRANSFORM : ORIGINAL_TRANSFORM
  const layout = alternative ? ALTERNATIVE_NAVIGATION_LAYOUT : undefined
  const terrainGeometry = useMemo(() => buildScene01GroundGeometry(groundField), [groundField])
  useEffect(() => () => terrainGeometry.dispose(), [terrainGeometry])
  const groundRepeatX = groundField.halfExtent[0] * 2 / SCENE01_SAND_TEXTURE_TILE_METRES
  const groundRepeatY = groundField.halfExtent[1] * 2 / SCENE01_SAND_TEXTURE_TILE_METRES
  const messSmokePosition = useMemo<Point>(
    () => [-220, groundHeightAt(-220, 270) + 4.4, 270],
    [groundHeightAt],
  )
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

  return (
    <>
      <mesh geometry={terrainGeometry} receiveShadow>
        <Scene01GroundMaterial maps={groundMaps} repeatX={groundRepeatX} repeatY={groundRepeatY} />
      </mesh>
      {alternative ? (
        <FayidAlternativeWorldBoundary onError={onWallTextureError}>
          <Suspense fallback={null}>
            <FayidAlternativeWorld groundHeightAt={groundHeightAt} activeInteriorId={activeInteriorId} openDoorIds={openDoorIds} onError={onWallTextureError} onReady={onWorldReady} showLabels={false} showWallTextures={false} />
          </Suspense>
        </FayidAlternativeWorldBoundary>
      ) : <Suspense fallback={null}><FayidAirBase
        origin={[
          0,
          groundHeightAt(SCENE01_ROUTE_TRANSFORM.origin[0], SCENE01_ROUTE_TRANSFORM.origin[2]),
          0,
        ]}
        showBaseGround={false}
        showPlanningHelpers={false}
        groundHeightAt={groundHeightAt}
        activeInteriorId={activeInteriorId}
        openDoorIds={openDoorIds}
        onWallTextureError={onWallTextureError}
      /></Suspense>}
      {!alternative && aircraftModels && <Suspense fallback={null}><Scene01Aircraft models={aircraftModels} groundHeightAt={groundHeightAt} /></Suspense>}
      {!alternative && <ParticleEmitter position={messSmokePosition} preset={EMITTER_PRESETS.smoke} />}
      {alternative && (
        <group position={[ALTERNATIVE_SCENE_POSITIONS.radioDevice[0], groundHeightAt(10, 240) + 1.22, ALTERNATIVE_SCENE_POSITIONS.radioDevice[2]]}>
          <mesh><boxGeometry args={[0.7, 0.4, 0.32]} /><meshStandardMaterial color="#454b40" roughness={0.85} /></mesh>
          <mesh position={[0.18, 0.45, 0]}><cylinderGeometry args={[0.015, 0.015, 0.6, 8]} /><meshStandardMaterial color="#484b44" /></mesh>
        </group>
      )}
      <Scene01RouteGuide alternative={alternative} progress={routeProgress} groundHeightAt={groundHeightAt} />

      <group
        position={onGround(SCENE01_ROUTE_TRANSFORM.origin)}
        rotation={[0, SCENE01_ROUTE_TRANSFORM.rotationY, 0]}
      >
        <Scene01VehicleExterior model={vehicleModel} />
      </group>
      <FayidNpcAssetsProvider>
        <group dispose={null}>
          <FayidNpcCharacter
            id="SCENE01-MAHMOUD"
            role="soldier"
            visualCategory="soldier"
            position={[
              SCENE01_POSITIONS.mahmoud[0],
              getFayidInteriorFloorHeight(SCENE01_POSITIONS.mahmoud[0], SCENE01_POSITIONS.mahmoud[2], groundHeightAt, layout) ?? groundHeightAt(SCENE01_POSITIONS.mahmoud[0], SCENE01_POSITIONS.mahmoud[2]),
              SCENE01_POSITIONS.mahmoud[2],
            ]}
            motion={npcMotion}
            variation={1}
            facing={SCENE01_ROUTE_TRANSFORM.rotationY - 0.18}
          />
          <FayidNpcCharacter
            id="SCENE01-FAWZY"
            role="soldier"
            visualCategory="soldier"
            position={[
              SCENE01_POSITIONS.fawzy[0],
              getFayidInteriorFloorHeight(SCENE01_POSITIONS.fawzy[0], SCENE01_POSITIONS.fawzy[2], groundHeightAt, layout) ?? groundHeightAt(SCENE01_POSITIONS.fawzy[0], SCENE01_POSITIONS.fawzy[2]),
              SCENE01_POSITIONS.fawzy[2],
            ]}
            motion={npcMotion}
            variation={4}
            facing={SCENE01_ROUTE_TRANSFORM.rotationY + 0.18}
          />
        </group>
      </FayidNpcAssetsProvider>
    </>
  )
}

export function Scene01TheWait({ alternative = false }: { alternative?: boolean }) {
  const SCENE01_POSITIONS = alternative ? ALTERNATIVE_SCENE_POSITIONS : ORIGINAL_POSITIONS
  const layout = alternative ? ALTERNATIVE_NAVIGATION_LAYOUT : undefined
  const [playerMode, setPlayerMode] = useState<Scene01PlayerMode>('seated')
  const [activeInteriorId, setActiveInteriorId] = useState<FayidAccessibleBuildingId | null>(null)
  const [openDoorIds, setOpenDoorIds] = useState<ReadonlySet<string>>(() => new Set())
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
  const [pointerLocked, setPointerLocked] = useState(false)
  const [pointerLockError, setPointerLockError] = useState<string | null>(null)
  const [activeSequence, setActiveSequence] = useState<DialogueSequence>('opening')
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [interactionPrompt, setInteractionPrompt] = useState<string | null>(null)
  const [terrain, setTerrain] = useState<Scene01TerrainData | null>(null)
  const [terrainError, setTerrainError] = useState<string | null>(null)
  const [groundMaps, setGroundMaps] = useState<Scene01GroundMaps | null>(null)
  const [groundTextureError, setGroundTextureError] = useState<string | null>(null)
  const [skyTextureError, setSkyTextureError] = useState<string | null>(null)
  const [wallTextureError, setWallTextureError] = useState<string | null>(null)
  const [alternativeWorldReady, setAlternativeWorldReady] = useState(false)
  const [vehicleModel, setVehicleModel] = useState<Scene01VehicleModel | null>(null)
  const [vehicleModelError, setVehicleModelError] = useState<string | null>(null)
  const [aircraftModels, setAircraftModels] = useState<Scene01AircraftModels | null>(null)
  const [aircraftError, setAircraftError] = useState<string | null>(null)
  const [sceneInfoOpen, setSceneInfoOpen] = useState(false)
  const [ambientAudio] = useState(() => new FayidAmbientAudio())
  const [ambientAudioEnabled, setAmbientAudioEnabled] = useState(false)
  const [ambientAudioBusy, setAmbientAudioBusy] = useState(false)
  const [ambientAudioError, setAmbientAudioError] = useState<string | null>(null)
  const handleAlternativeWorldReady = useCallback(() => setAlternativeWorldReady(true), [])
  const worldReady = !alternative || alternativeWorldReady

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

  useEffect(() => {
    let active = true
    let loadedModel: Scene01VehicleModel | null = null
    loadScene01VehicleModel().then((model) => {
      if (!active) {
        disposeScene01VehicleModel(model.scene)
        return
      }
      loadedModel = model
      setVehicleModel(model)
    }).catch((reason: unknown) => {
      if (active) setVehicleModelError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => {
      active = false
      if (loadedModel) disposeScene01VehicleModel(loadedModel.scene)
    }
  }, [])

  useEffect(() => {
    if (alternative) return
    let active = true
    let loadedModels: Scene01AircraftModels | null = null
    let disposeModels: ((models: Scene01AircraftModels) => void) | null = null
    import('./Scene01Aircraft').then(async ({ loadScene01Aircraft, disposeScene01Aircraft }) => {
      disposeModels = disposeScene01Aircraft
      return loadScene01Aircraft()
    }).then((models) => {
      if (!active) {
        disposeModels?.(models)
        return
      }
      loadedModels = models
      setAircraftModels(models)
    }).catch((reason: unknown) => {
      if (active) setAircraftError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => {
      active = false
      if (loadedModels) disposeModels?.(loadedModels)
    }
  }, [alternative])

  const groundField = useMemo(() => terrain ? createScene01GroundField(terrain, alternative ? {
    facilities: ALTERNATIVE_FACILITIES,
    routes: [...ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY],
  } : undefined) : null, [terrain, alternative])
  const groundHeightAt = useCallback((x: number, z: number) => {
    if (!groundField) throw new Error('Fayid scene terrain is not loaded.')
    return groundField.heightAt(x, z)
  }, [groundField])
  const handleFootstep = useCallback(() => ambientAudio.playFootstep(), [ambientAudio])
  const handleAmbientAudioToggle = useCallback(async () => {
    setAmbientAudioBusy(true)
    setAmbientAudioError(null)
    try {
      if (ambientAudioEnabled) {
        await ambientAudio.pause()
        setAmbientAudioEnabled(false)
      } else {
        await ambientAudio.start()
        setAmbientAudioEnabled(true)
      }
    } catch (error) {
      setAmbientAudioError(
        error instanceof Error ? error.message : `Unable to change ambient audio: ${String(error)}`,
      )
    } finally {
      setAmbientAudioBusy(false)
    }
  }, [ambientAudio, ambientAudioEnabled])
  useEffect(() => () => ambientAudio.dispose(), [ambientAudio])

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
    if (!activeSequence || !worldReady) return
    const script = dialogueScripts[activeSequence]
    const beat = script[dialogueIndex]
    if (!beat) return
    const timer = window.setTimeout(() => {
      if (dialogueIndex === script.length - 1) finishSequence(activeSequence)
      else setDialogueIndex((index) => index + 1)
    }, beat.durationMs)
    return () => window.clearTimeout(timer)
  }, [activeSequence, dialogueIndex, finishSequence, worldReady])

  useEffect(() => {
    if (!sceneFeedback) return
    const timer = window.setTimeout(() => setSceneFeedback(null), 2400)
    return () => window.clearTimeout(timer)
  }, [sceneFeedback])

  const handleInteract = useCallback((position: Vector3) => {
    if (!openingComplete || playerMode !== 'walking' || activeSequence) return
    const doorway = getFayidDoorAt(position.x, position.z, layout)
    if (doorway) {
      setOpenDoorIds((current) => {
        const next = new Set(current)
        if (next.has(doorway.id)) next.delete(doorway.id)
        else next.add(doorway.id)
        return next
      })
      return
    }
    if (
      !conversationComplete &&
      getFayidInteriorFloorAt(position.x, position.z, layout)?.id === 'ADMIN-01' &&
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
        const target = getInspectionTargets(alternative).find(
          ({ id, position: targetPosition }) =>
            !inspectedTargets.includes(id) &&
            getFayidInteriorFloorAt(position.x, position.z, layout)?.id === (alternative ? 'ADMIN-01' : 'COMMS-01') &&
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
    alternative,
    layout,
    SCENE01_POSITIONS,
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

  const handleVehicleEntered = useCallback(() => {
    if (viewpointComplete) handleReturnReached()
  }, [handleReturnReached, viewpointComplete])

  const handleVehicleSound = useCallback((event: Scene01VehicleSoundEvent) => {
    window.dispatchEvent(new CustomEvent<Scene01VehicleSoundEvent>('scene01:vehicle-sound', {
      detail: event,
    }))
  }, [])
  const handlePointerLockChange = useCallback((locked: boolean) => {
    setPointerLocked(locked)
    if (locked) setPointerLockError(null)
  }, [])
  const handlePointerLockError = useCallback((message: string) => {
    setPointerLockError(message)
  }, [])

  const currentScript = activeSequence ? dialogueScripts[activeSequence] : null
  const currentBeat = currentScript?.[dialogueIndex] ?? null
  const mouseHint = pointerLocked
    ? 'تحريك الكاميرا بالماوس · Esc لإظهار المؤشر'
    : 'اضغط مرة داخل المشهد لتفعيل الماوس'
  const controlHint = playerMode === 'seated'
    ? openingComplete ? `${mouseHint} · E للخروج من السيارة` : mouseHint
    : playerMode === 'entering'
      ? 'Entering the vehicle...'
    : playerMode === 'exiting'
      ? 'Exiting the vehicle...'
      : `${mouseHint} · W/A/S/D أو الأسهم: حركة · Shift: جري`
  const objective = !conversationComplete
    ? 'ادخل مبنى الإدارة وقابل محمود وفوزي.'
    : !inspectedTargets.includes('radioRoom')
      ? alternative ? 'تفقد جهاز الاتصالات داخل الإدارة.' : 'ادخل مبنى الاتصالات وتفقد غرفة الراديو.'
      : !viewpointComplete
        ? alternative ? 'اتجه لنقطة مراقبة المطار.' : 'اتجه لناحية ساحة الطائرات.'
        : 'ارجع للعربية واستنى التعليمات.'

  return (
    <main style={{ position: 'relative', width: '100%', height: '100%', background: '#d7c8ac' }}>
      <Scene01ScreenRecorder />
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
      <button
        type="button"
        aria-pressed={ambientAudioEnabled}
        aria-describedby="scene01-ambient-audio-note"
        disabled={ambientAudioBusy}
        onClick={handleAmbientAudioToggle}
        style={{
          position: 'absolute',
          zIndex: 3,
          top: 16,
          right: 16,
          padding: '9px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          cursor: ambientAudioBusy ? 'wait' : 'pointer',
          font: '14px system-ui, sans-serif',
        }}
      >
        {ambientAudioBusy
          ? 'Changing sound...'
          : `Ambient sound: ${ambientAudioEnabled ? 'on' : 'off'}`}
      </button>
      <span
        id="scene01-ambient-audio-note"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
        }}
      >
        Original wind, distant vehicle and radio ambience, plus movement-triggered footsteps. No music.
      </span>
      {ambientAudioError && (
        <p
          role="alert"
          style={{
            position: 'absolute',
            zIndex: 3,
            top: 54,
            right: 16,
            maxWidth: 320,
            padding: '8px 10px',
            color: '#fff',
            background: '#7f1d1d',
            borderRadius: 4,
            font: '12px/1.4 system-ui, sans-serif',
          }}
        >
          {ambientAudioError}
        </p>
      )}
      {pointerLockError && (
        <p
          role="alert"
          style={{
            position: 'absolute',
            zIndex: 3,
            top: 58,
            left: 16,
            maxWidth: 360,
            padding: '8px 10px',
            color: '#fff',
            background: '#7f1d1d',
            borderRadius: 4,
            font: '12px/1.4 system-ui, sans-serif',
          }}
        >
          {pointerLockError}
        </p>
      )}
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
          The locality point is not a verified camp coordinate; the approved layout remains a fictional reconstruction.
        </div>
        <div>
          Explore the airport within the perimeter; buildings and selected obstacles have collision.
        </div>
        <div>
          Terrain patch: {terrain
            ? `${((terrain.grid.width - 1) * terrain.grid.spacingX).toFixed(0)} × ${((terrain.grid.height - 1) * terrain.grid.spacingZ).toFixed(0)} m`
            : 'loading'}; modern Copernicus-derived DEM at {terrain ? `${terrain.sourceSpacingX.toFixed(1)} × ${terrain.sourceSpacingZ.toFixed(1)}` : '56.8 × 56.7'} m source spacing. Heights are relative to the approximate locality point.
        </div>
        <div>Ground surface: Poly Haven Sand 01 PBR detail (CC0) over broad Dirt Aerial 03 color variation (CC0); artistic reference only, not evidence of Fayid or 1967 ground. Landsat 1973 remains regional context only.</div>
        <div>{alternative ? 'Route: vehicle → administration and radio → observation point → vehicle.' : 'Route: vehicle → administration → communications → apron → vehicle.'}</div>
        <div>
          Vehicle exterior: <a href="https://poly.pizza/m/Ebryot9iKM" style={{ color: '#9bd7ff' }}>Humvee</a>
          {' '}by madtrollstudio, <a href="https://creativecommons.org/licenses/by/3.0/" style={{ color: '#9bd7ff' }}>CC BY 3.0</a>;
          {' '}scaled and rotated for placement. The seated view now uses this vehicle model around the player; its cabin detail is limited, and it is not period-verified.
        </div>
        <div>
          Aircraft: <a href="https://blendswap.com/blend/20994" style={{ color: '#9bd7ff' }}>MiG-21</a> (CC0)
          {alternative ? ' by DaSergant; rescaled.' : <> and <a href="https://blendswap.com/blend/20816" style={{ color: '#9bd7ff' }}>MiG-15</a> by DaSergant
          (<a href="https://creativecommons.org/licenses/by/3.0/" style={{ color: '#9bd7ff' }}>CC BY 3.0</a>); converted, rescaled and recolored.</>}
        </div>
        <div>Story characters remain fictional; dialogue is unchanged.</div>
        <div>Fictional geometry only · local coordinates are not historical placements.</div>
        <div>All dialogue is fictional dramatization, not a historical quotation.</div>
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
        <strong>{playerMode === 'seated'
          ? 'Inside the parked utility vehicle'
          : playerMode === 'walking'
            ? 'On foot'
            : playerMode === 'entering'
              ? 'Entering vehicle'
              : 'Exiting vehicle'}</strong>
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
      {openingComplete && !sceneReady && (
        <div dir="rtl" lang="ar" style={{
          position: 'absolute',
          zIndex: 1,
          top: 64,
          right: 16,
          padding: '10px 12px',
          border: '1px solid #64748b',
          borderRadius: 6,
          background: 'rgba(15, 23, 42, 0.94)',
          color: '#f8fafc',
          font: '14px/1.45 system-ui, sans-serif',
        }}>
          {objective}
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
      {(skyTextureError || wallTextureError) && (
        <div role="alert" dir="rtl" lang="ar" style={{
          position: 'absolute',
          zIndex: 3,
          top: 16,
          left: 16,
          maxWidth: 'min(680px, calc(100% - 32px))',
          padding: '10px 12px',
          border: '1px solid #d97706',
          borderRadius: 6,
          background: 'rgba(69, 26, 3, 0.94)',
          color: '#fff7ed',
          font: '14px/1.45 system-ui, sans-serif',
        }}>
          {skyTextureError || wallTextureError}
        </div>
      )}
      {alternative && terrain && groundField && groundMaps && vehicleModel && !worldReady && !wallTextureError && (
        <div role="status" dir="rtl" style={{ position: 'absolute', zIndex: 3, top: '45%', left: '40%', padding: 10, background: '#fff9e9', color: '#241f18' }}>
          جاري تحميل المطار الجديد…
        </div>
      )}
      {terrain && groundField && groundMaps && vehicleModel && (alternative || aircraftModels) ? (
        <Canvas
          shadows="percentage"
          gl={{ toneMappingExposure: alternative ? 1.25 : 1 }}
          style={{ touchAction: 'none' }}
          camera={{
            position: [
              SCENE01_POSITIONS.playerStart[0],
              SCENE01_POSITIONS.playerStart[1],
              SCENE01_POSITIONS.playerStart[2],
            ],
            fov: 70,
            near: 0.1,
            far: 7000,
          }}
        >
          <DustyDaylight showSky={false} />
          {alternative && <ambientLight intensity={0.65} />}
          <Scene01HDRIEnvironment onLoadError={setSkyTextureError} />
          <AmbientDust count={90} box={[1400, 0, 1400]} height={[3, 40]} size={[90, 260]} opacity={0.05} seed={11} />
          <AmbientDust count={240} box={[110, 0, 110]} height={[0.2, 3.2]} size={[0.8, 3.2]} opacity={0.1} windScale={1.6} seed={23} />
          <FayidAudioListener soundscape={ambientAudio} />
          <SceneBlockout
            alternative={alternative}
            routeProgress={{
              playerMode,
              openingComplete,
              conversationComplete,
              inspectedTargets,
              viewpointComplete,
              activeSequence,
              sceneReady,
            }}
            groundField={groundField}
            groundMaps={groundMaps}
            groundHeightAt={groundHeightAt}
            activeInteriorId={activeInteriorId}
            openDoorIds={openDoorIds}
            vehicleModel={vehicleModel}
            aircraftModels={aircraftModels}
            onWallTextureError={setWallTextureError}
            onWorldReady={handleAlternativeWorldReady}
          />
          <Scene01PlayerController
            positions={SCENE01_POSITIONS}
            vehicleRotation={alternative ? ALTERNATIVE_SCENE_TRANSFORM.rotationY : ORIGINAL_TRANSFORM.rotationY}
            navigationLayout={layout}
            isSceneObstacleBlocked={alternative ? isAlternativeScenePositionBlocked : undefined}
            onModeChange={setPlayerMode}
            onInteriorFocusChange={setActiveInteriorId}
            canExit={worldReady && openingComplete && activeSequence === null && !sceneReady}
            canEnter={interactionPrompt === SCENE01_VEHICLE_ENTER_PROMPT && !sceneReady}
            canInteract={worldReady && openingComplete && playerMode === 'walking' && activeSequence === null && !sceneReady}
            canMove={worldReady && !sceneReady}
            openDoorIds={openDoorIds}
            groundHeightAt={groundHeightAt}
            onPointerLockChange={handlePointerLockChange}
            onPointerLockError={handlePointerLockError}
            onInteract={handleInteract}
            onVehicleEntered={handleVehicleEntered}
            onVehicleSound={handleVehicleSound}
            onFootstep={handleFootstep}
          />
          <Scene01InteractionProbe
            alternative={alternative}
            mode={playerMode}
            openingComplete={openingComplete}
            conversationComplete={conversationComplete}
            mahmoudComplete={mahmoudComplete}
            fawzyComplete={fawzyComplete}
            inspectedTargets={inspectedTargets}
            viewpointReached={viewpointReached}
            sceneReady={sceneReady}
            activeSequence={activeSequence}
            openDoorIds={openDoorIds}
            onPromptChange={setInteractionPrompt}
            onConversationApproach={handleConversationApproach}
            onConversationArrive={handleConversationArrive}
            onConversationLeave={endConversationEarly}
            onViewpointReached={handleViewpointReached}
          />
        </Canvas>
      ) : (
        <div
          role={terrainError || groundTextureError || vehicleModelError || aircraftError ? 'alert' : 'status'}
          style={{
            position: 'absolute',
            inset: 0,
            display: 'grid',
            placeItems: 'center',
            color: '#3b3426',
            font: '14px system-ui, sans-serif',
            pointerEvents: 'none',
          }}
        >
          {terrainError
            ? `Unable to load Fayid terrain: ${terrainError}`
            : groundTextureError
              ? `Unable to load SC01 ground material: ${groundTextureError}`
              : vehicleModelError
                ? `Unable to load SC01 vehicle: ${vehicleModelError}`
                : aircraftError
                  ? aircraftError
                  : vehicleModel && terrain && groundMaps
                    ? 'Loading the SC01 aircraft models…'
                    : terrain && groundMaps
                  ? 'Loading the SC01 vehicle model…'
                  : terrain
                    ? 'Loading the SC01 PBR ground material…'
                    : 'Loading modern Fayid terrain…'}
        </div>
      )}
    </main>
  )
}
