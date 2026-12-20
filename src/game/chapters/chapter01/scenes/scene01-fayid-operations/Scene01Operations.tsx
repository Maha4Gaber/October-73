import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { FayidNpcAssetsProvider, FayidNpcCharacter } from '../../../../../world/fayid/FayidNpcPopulation'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Color, Group, MathUtils, Mesh, MeshStandardMaterial, Vector3 } from 'three'
import type { Material } from 'three'
import { Chapter01FayidEnvironment } from '../../../../../world/fayid/Chapter01FayidEnvironment'
import { FAYID_RENDERER_SETTINGS } from '../../../../../world/fayid/FayidRenderSettings'
import {
  SCENE01_OPERATIONS_DIALOGUE,
  SCENE01_OPERATIONS_INSPECTION_LINES,
} from './scene01OperationsDialogue'
import type { Scene01OperationsDialogueLine } from './scene01OperationsDialogue'
import { createScene01OperationsAudio } from './scene01OperationsAudio'
import type { Scene01OperationsAudio } from './scene01OperationsAudio'
import {
  SCENE01_OPERATIONS_EYE_HEIGHT,
  SCENE01_OPERATIONS_EXIT_Z,
  SCENE01_OPERATIONS_START,
  moveScene01OperationsPosition,
} from './scene01OperationsNavigation'
import {
  createScene01OperationsState,
  getScene01OperationsInteraction,
  reduceScene01OperationsState,
} from './scene01OperationsState'
import type {
  Scene01OperationsEvent,
  Scene01OperationsInteractableId,
  Scene01OperationsState,
} from './scene01OperationsState'
import {
  CH01_ADMIN_NORTH_DOOR_ID,
  CH01_OPERATIONS_BUILDING_ORIGIN,
  CH01_OPERATIONS_BUILDING_START,
  CH01_WORLD_SCALE,
  fromChapter01WorldPoint,
  resolveChapter01WorldMovement,
  toChapter01WorldHeight,
  toChapter01WorldPoint,
} from '../../chapter01FayidSpace'

const SCENE01_OPEN_DOORS = new Set([CH01_ADMIN_NORTH_DOOR_ID])
const SCENE01_WORLD_START = toChapter01WorldPoint(...CH01_OPERATIONS_BUILDING_START)
const SCENE01_WORLD_START_HEIGHT = toChapter01WorldHeight(
  CH01_OPERATIONS_BUILDING_ORIGIN[1] + SCENE01_OPERATIONS_EYE_HEIGHT,
)

function moveScene01WorldPosition(
  worldX: number,
  worldZ: number,
  worldDeltaX: number,
  worldDeltaZ: number,
): readonly [number, number] {
  const [originX, , originZ] = CH01_OPERATIONS_BUILDING_ORIGIN
  return resolveChapter01WorldMovement(
    worldX,
    worldZ,
    worldDeltaX,
    worldDeltaZ,
    (x, z, deltaX, deltaZ) => {
      const [localX, localZ] = moveScene01OperationsPosition(
        x - originX,
        z - originZ,
        deltaX,
        deltaZ,
      )
      return [localX + originX, localZ + originZ]
    },
  )
}

const NPC_POSITIONS = {
  dutyOfficer: [-2.2, 0, -2.45] as const,
  youngAirman: [2.4, 0, -1.55] as const,
}

const scene01EyeHeight = () =>
  toChapter01WorldHeight(CH01_OPERATIONS_BUILDING_ORIGIN[1] + SCENE01_OPERATIONS_EYE_HEIGHT)
const defaultEyeHeightResolver = () => toChapter01WorldHeight(SCENE01_OPERATIONS_EYE_HEIGHT)

export function OperationsRoom({ activeTarget }: { activeTarget: Scene01OperationsInteractableId | null }) {
  return (
    <group>
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[12, 0.24, 8]} />
        <meshStandardMaterial color="#8f8067" roughness={0.92} />
      </mesh>
      <mesh position={[0, -0.1, -5.5]} receiveShadow>
        <boxGeometry args={[2.3, 0.24, 3]} />
        <meshStandardMaterial color="#8f8067" roughness={0.92} />
      </mesh>

      <Wall position={[-6, 1.55, 0]} size={[0.2, 3.1, 8]} />
      <Wall position={[6, 1.55, 0]} size={[0.2, 3.1, 8]} />
      <Wall position={[0, 1.55, 4]} size={[12, 3.1, 0.2]} />
      <Wall position={[-3.55, 1.55, -3.8]} size={[4.9, 3.1, 0.2]} />
      <Wall position={[3.55, 1.55, -3.8]} size={[4.9, 3.1, 0.2]} />
      <Wall position={[0, 2.8, -3.8]} size={[2.2, 0.6, 0.2]} />
      <Wall position={[-1.2, 1.55, -5.4]} size={[0.2, 3.1, 3.2]} />
      <Wall position={[1.2, 1.55, -5.4]} size={[0.2, 3.1, 3.2]} />

      <mesh position={[0, 3.12, 0.1]} receiveShadow>
        <boxGeometry args={[12, 0.16, 7.8]} />
        <meshStandardMaterial color="#c4b79e" roughness={0.95} />
      </mesh>
      <mesh position={[0, 3.12, -5.4]} receiveShadow>
        <boxGeometry args={[2.2, 0.16, 3.2]} />
        <meshStandardMaterial color="#c4b79e" roughness={0.95} />
      </mesh>

      <Window position={[-5.88, 1.95, -1.7]} />
      <Window position={[5.88, 1.95, 1.65]} />
      <CeilingLight position={[-2.8, 2.96, 0.4]} />
      <CeilingLight position={[2.8, 2.96, -2.5]} />
      <DoorFrame />
      <DutyDesk activeTarget={activeTarget} />
      <FilingCabinet position={[5.59, 0, -2.95]} />
      <FilingCabinet position={[5.59, 0, 1.1]} />
      <MapBoard focused={activeTarget === 'map'} />
      <WallClock focused={activeTarget === 'clock'} />
      <CorridorNotice />
      <SmallChair position={[-2.9, 0, 0.65]} rotation={[0, Math.PI, 0]} />
      <SmallChair position={[-1.3, 0, 0.65]} rotation={[0, Math.PI, 0]} />
    </group>
  )
}

function Wall({ position, size }: { position: readonly [number, number, number]; size: readonly [number, number, number] }) {
  return (
    <mesh position={position}>
      <boxGeometry args={size} />
      <meshStandardMaterial color="#c9b99a" roughness={0.94} />
    </mesh>
  )
}

function Window({ position }: { position: readonly [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.035, 1.15, 1.75]} />
        <meshStandardMaterial color="#87938b" emissive="#6c796f" emissiveIntensity={0.14} roughness={0.42} />
      </mesh>
      <mesh position={[0.03, 0, 0]}>
        <boxGeometry args={[0.08, 0.08, 1.85]} />
        <meshStandardMaterial color="#6e614e" roughness={0.88} />
      </mesh>
      <mesh position={[0.03, 0, 0]}>
        <boxGeometry args={[0.08, 1.25, 0.08]} />
        <meshStandardMaterial color="#6e614e" roughness={0.88} />
      </mesh>
    </group>
  )
}

function CeilingLight({ position }: { position: readonly [number, number, number] }) {
  return (
    <group position={position}>
      <mesh>
        <boxGeometry args={[0.85, 0.06, 0.32]} />
        <meshStandardMaterial color="#ded0ac" emissive="#d5bb82" emissiveIntensity={0.3} />
      </mesh>
      <pointLight color="#f0d7a1" intensity={8} distance={7} decay={2} />
    </group>
  )
}

function DoorFrame() {
  return (
    <group position={[0, 0, -3.68]}>
      <mesh position={[-1.05, 1.45, 0]}>
        <boxGeometry args={[0.14, 2.9, 0.22]} />
        <meshStandardMaterial color="#6f5135" roughness={0.86} />
      </mesh>
      <mesh position={[1.05, 1.45, 0]}>
        <boxGeometry args={[0.14, 2.9, 0.22]} />
        <meshStandardMaterial color="#6f5135" roughness={0.86} />
      </mesh>
      <mesh position={[0, 2.9, 0]}>
        <boxGeometry args={[2.2, 0.14, 0.22]} />
        <meshStandardMaterial color="#6f5135" roughness={0.86} />
      </mesh>
      <group position={[-0.98, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0.48, 1.35, 0]}>
          <boxGeometry args={[0.96, 2.65, 0.08]} />
          <meshStandardMaterial color="#80613e" roughness={0.88} />
        </mesh>
      </group>
    </group>
  )
}

function DutyDesk({ activeTarget }: { activeTarget: Scene01OperationsInteractableId | null }) {
  return (
    <group position={[-2.05, 0, -1.05]}>
      <mesh position={[0, 0.72, 0]} castShadow receiveShadow>
        <boxGeometry args={[3, 0.16, 1.8]} />
        <meshStandardMaterial color="#654a32" roughness={0.88} />
      </mesh>
      {[-1.32, 1.32].map((x) => (
        <mesh key={x} position={[x, 0.35, 0]} castShadow>
          <boxGeometry args={[0.16, 0.72, 1.62]} />
          <meshStandardMaterial color="#74563a" roughness={0.9} />
        </mesh>
      ))}
      <FocusPulse active={activeTarget === 'paperwork'}>
        <group position={[0.05, 0.83, -0.2]}>
          <mesh rotation={[-0.04, 0, -0.08]}>
            <boxGeometry args={[0.52, 0.015, 0.72]} />
            <meshStandardMaterial color="#e2d7bd" roughness={1} />
          </mesh>
          <mesh position={[0.02, 0.015, 0]}>
            <boxGeometry args={[0.015, 0.008, 0.58]} />
            <meshStandardMaterial color="#7c705d" roughness={1} />
          </mesh>
        </group>
      </FocusPulse>
      <FocusPulse active={activeTarget === 'telephone'}>
        <group position={[-0.72, 0.83, -0.15]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.15, 0.15, 0.045, 20]} />
            <meshStandardMaterial color="#413d34" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.07, 0]}>
            <boxGeometry args={[0.38, 0.09, 0.16]} />
            <meshStandardMaterial color="#413d34" roughness={0.82} />
          </mesh>
          <mesh position={[0, 0.15, 0]}>
            <boxGeometry args={[0.3, 0.035, 0.08]} />
            <meshStandardMaterial color="#5b564b" roughness={0.82} />
          </mesh>
        </group>
      </FocusPulse>
    </group>
  )
}

function FilingCabinet({ position }: { position: readonly [number, number, number] }) {
  return (
    <group position={position} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 0.67, 0]} castShadow>
        <boxGeometry args={[0.78, 1.34, 0.62]} />
        <meshStandardMaterial color="#77766b" roughness={0.76} metalness={0.12} />
      </mesh>
      {[0.17, 0.47, 0.77, 1.07].map((y) => (
        <group key={y} position={[0, y, 0.321]}>
          <mesh>
            <boxGeometry args={[0.68, 0.255, 0.025]} />
            <meshStandardMaterial color="#8b897d" roughness={0.78} metalness={0.1} />
          </mesh>
          <mesh position={[0, 0.065, 0.018]}>
            <boxGeometry args={[0.14, 0.018, 0.012]} />
            <meshStandardMaterial color="#4d4a41" roughness={0.6} metalness={0.24} />
          </mesh>
          <mesh position={[0, -0.01, 0.018]}>
            <boxGeometry args={[0.22, 0.035, 0.012]} />
            <meshStandardMaterial color="#777367" roughness={0.68} metalness={0.2} />
          </mesh>
        </group>
      ))}
      {[0.02, 1.32].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[0.82, 0.035, 0.66]} />
          <meshStandardMaterial color="#66665d" roughness={0.72} metalness={0.14} />
        </mesh>
      ))}
      {[-0.29, 0.29].flatMap((x) =>
        [-0.22, 0.22].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.035, z]}>
            <boxGeometry args={[0.045, 0.07, 0.045]} />
            <meshStandardMaterial color="#55544c" roughness={0.8} metalness={0.12} />
          </mesh>
        )),
      )}
    </group>
  )
}

function MapBoard({ focused }: { focused: boolean }) {
  return (
    <FocusPulse active={focused}>
      <group position={[5.86, 2.0, -1.2]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <boxGeometry args={[2.45, 1.5, 0.06]} />
          <meshStandardMaterial color="#715d43" roughness={0.94} />
        </mesh>
        <mesh position={[0, 0, 0.04]}>
          <boxGeometry args={[2.25, 1.3, 0.025]} />
          <meshStandardMaterial color="#d6c9a9" roughness={0.98} />
        </mesh>
        <MapStroke
          points={[
            [-0.4, 0.46],
            [0.02, 0.45],
            [0.36, 0.42],
            [0.5, 0.25],
            [0.47, 0.08],
            [0.34, -0.13],
            [0.2, -0.37],
            [0.04, -0.5],
            [-0.08, -0.34],
            [-0.18, -0.1],
            [-0.34, 0.18],
            [-0.4, 0.46],
          ]}
          color="#625845"
          thickness={0.024}
        />
        <MapStroke
          points={[
            [-0.21, 0.28],
            [-0.29, 0.08],
            [-0.2, -0.11],
            [-0.1, -0.3],
          ]}
          color="#8a7656"
          thickness={0.016}
        />
        <MapStroke
          points={[
            [0.38, 0.31],
            [0.34, 0.12],
            [0.43, -0.03],
            [0.34, -0.21],
          ]}
          color="#8a7656"
          thickness={0.016}
        />
        <MapStroke
          points={[
            [-0.07, 0.31],
            [0.11, 0.19],
            [0.26, 0.05],
            [0.31, -0.08],
          ]}
          color="#9b8968"
          thickness={0.012}
        />
      </group>
    </FocusPulse>
  )
}

function MapStroke({
  points,
  color,
  thickness,
}: {
  points: readonly (readonly [number, number])[]
  color: string
  thickness: number
}) {
  return (
    <group position={[0, 0, 0.06]}>
      {points.slice(1).map(([x2, y2], index) => {
        const [x1, y1] = points[index]
        const dx = x2 - x1
        const dy = y2 - y1
        return (
          <mesh
            key={`${index}-${x2}-${y2}`}
            position={[(x1 + x2) / 2, (y1 + y2) / 2, 0]}
            rotation={[0, 0, Math.atan2(dy, dx)]}
          >
            <boxGeometry args={[Math.hypot(dx, dy), thickness, 0.009]} />
            <meshStandardMaterial color={color} roughness={0.98} />
          </mesh>
        )
      })}
    </group>
  )
}

function WallClock({ focused }: { focused: boolean }) {
  return (
    <FocusPulse active={focused}>
      <group position={[4.1, 2.45, -3.64]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.08, 28]} />
          <meshStandardMaterial color="#5c5547" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.05]}>
          <circleGeometry args={[0.25, 28]} />
          <meshStandardMaterial color="#e1d7be" roughness={0.98} />
        </mesh>
      </group>
    </FocusPulse>
  )
}

function CorridorNotice() {
  return (
    <mesh position={[0.96, 2.0, -6.2]} rotation={[0, -Math.PI / 2, 0]}>
      <boxGeometry args={[1.0, 0.55, 0.05]} />
      <meshStandardMaterial color="#a08f6f" roughness={0.98} />
    </mesh>
  )
}

function SmallChair({
  position,
  rotation = [0, 0, 0],
}: {
  position: readonly [number, number, number]
  rotation?: readonly [number, number, number]
}) {
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0.48, 0]}>
        <boxGeometry args={[0.58, 0.1, 0.58]} />
        <meshStandardMaterial color="#72583d" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.88, -0.24]}>
        <boxGeometry args={[0.58, 0.72, 0.1]} />
        <meshStandardMaterial color="#72583d" roughness={0.92} />
      </mesh>
      {[-0.21, 0.21].flatMap((x) =>
        [-0.21, 0.21].map((z) => (
          <mesh key={`${x}-${z}`} position={[x, 0.23, z]}>
            <boxGeometry args={[0.07, 0.46, 0.07]} />
            <meshStandardMaterial color="#604a34" roughness={0.92} />
          </mesh>
        )),
      )}
    </group>
  )
}

function FocusPulse({ active, children }: { active: boolean; children: ReactNode }) {
  const group = useRef<Group>(null)
  const focusColor = useRef(new Color('#f1d9a8'))
  const entries = useRef<
    {
      mesh: Mesh
      originalMaterial: Material | Material[]
      focusedMaterials: MeshStandardMaterial[]
      originalColor: Color[]
      originalEmissive: Color[]
      originalIntensity: number[]
    }[]
  >([])

  useEffect(() => {
    const root = group.current
    if (!root) return

    root.traverse((object) => {
      if (!(object instanceof Mesh)) return
      const originalMaterial = object.material
      const sourceList = Array.isArray(originalMaterial) ? originalMaterial : [originalMaterial]
      const materialWasArray = Array.isArray(originalMaterial)
      const focusedMaterials: MeshStandardMaterial[] = []
      const originalColor: Color[] = []
      const originalEmissive: Color[] = []
      const originalIntensity: number[] = []
      const replacementMaterials = sourceList.map((material) => {
        if (!(material instanceof MeshStandardMaterial)) return material
        const clone = material.clone()
        focusedMaterials.push(clone)
        originalColor.push(material.color.clone())
        originalEmissive.push(material.emissive.clone())
        originalIntensity.push(material.emissiveIntensity)
        return clone
      })
      if (focusedMaterials.length === 0) return
      object.material = materialWasArray ? replacementMaterials : replacementMaterials[0]
      entries.current.push({
        mesh: object,
        originalMaterial,
        focusedMaterials,
        originalColor,
        originalEmissive,
        originalIntensity,
      })
    })

    return () => {
      entries.current.forEach((entry) => {
        entry.mesh.material = entry.originalMaterial
        entry.focusedMaterials.forEach((material) => material.dispose())
      })
      entries.current = []
    }
  }, [])

  useFrame(({ clock }) => {
    const pulse = active ? (Math.sin(clock.elapsedTime * 3.2) + 1) / 2 : 0
    entries.current.forEach((entry) => {
      entry.focusedMaterials.forEach((material, index) => {
        material.color.copy(entry.originalColor[index]).lerp(focusColor.current, pulse * 0.04)
        material.emissive.copy(entry.originalEmissive[index]).lerp(focusColor.current, pulse * 0.1)
        material.emissiveIntensity = entry.originalIntensity[index] + pulse * 0.07
      })
    })
  })

  return <group ref={group}>{children}</group>
}

export function RoomLighting({ fogNear = 13, fogFar = 30 }: {
  fogNear?: number
  fogFar?: number
} = {}) {
  return (
    <>
      <color attach="background" args={['#c7b995']} />
      <ambientLight intensity={0.48} color="#f4e3bf" />
      <directionalLight
        position={[-4, 5, 3]}
        intensity={1.6}
        color="#ffe6b7"
        castShadow
        shadow-mapSize={[1024, 1024]}
      />
      <fog attach="fog" args={['#c7b995', fogNear, fogFar]} />
    </>
  )
}

export type ScenePositionResolver = (
  x: number,
  z: number,
  deltaX: number,
  deltaZ: number,
) => readonly [number, number]

export function FirstPersonController({
  onInteract,
  onPointerLock,
  onPointerLockError,
  activateAudio,
  canMove,
  canLook = true,
  initialPosition = SCENE01_OPERATIONS_START,
  positionResolver = moveScene01OperationsPosition,
  eyeHeightResolver = defaultEyeHeightResolver,
  movementScale = 1,
  cameraShakeToken = 0,
  cameraDipToken = 0,
}: {
  onInteract: (x: number, z: number) => void
  onPointerLock: (locked: boolean) => void
  onPointerLockError: (message: string) => void
  activateAudio: () => Promise<void>
  canMove: boolean
  canLook?: boolean
  initialPosition?: readonly [number, number]
  positionResolver?: ScenePositionResolver
  eyeHeightResolver?: (x: number, z: number) => number
  movementScale?: number
  cameraShakeToken?: number
  cameraDipToken?: number
}) {
  const camera = useThree((state) => state.camera)
  const cameraRef = useRef(camera)
  const canvas = useThree((state) => state.gl.domElement)
  const keys = useRef(new Set<string>())
  const forward = useRef(new Vector3())
  const right = useRef(new Vector3())
  const up = useRef(new Vector3(0, 1, 0))
  const movement = useRef(new Vector3())
  const shakeStartedAt = useRef<number | null>(null)
  const dipStartedAt = useRef<number | null>(null)

  useEffect(() => {
    cameraRef.current = camera
    const activeCamera = cameraRef.current
    activeCamera.rotation.order = 'YXZ'
    activeCamera.rotation.set(0, 0, 0)
    activeCamera.position.set(
      initialPosition[0],
      eyeHeightResolver(initialPosition[0], initialPosition[1]),
      initialPosition[1],
    )
  }, [camera, cameraRef, eyeHeightResolver, initialPosition])

  useEffect(() => {
    if (cameraShakeToken === 0) return
    shakeStartedAt.current = window.performance.now()
  }, [cameraShakeToken])

  useEffect(() => {
    if (cameraDipToken === 0) return
    dipStartedAt.current = window.performance.now()
  }, [cameraDipToken])

  useEffect(() => {
    if (canLook) return
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    onPointerLock(false)
  }, [canLook, canvas, onPointerLock])

  useEffect(() => {
    const requestLock = async () => {
      if (!canLook) return
      try {
        await activateAudio()
        const request = canvas.requestPointerLock()
        if (request instanceof Promise) await request
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : String(reason)
        onPointerLockError(`تعذر تفعيل تحريك النظر: ${message}`)
      }
    }
    const onCanvasClick = () => {
      if (canLook && document.pointerLockElement !== canvas) void requestLock()
    }
    const onPointerLockChange = () => onPointerLock(document.pointerLockElement === canvas)
    const onPointerLockFailure = () => onPointerLockError('رفض المتصفح قفل المؤشر. انقر داخل المشهد للمحاولة مجددًا.')
    const onMouseMove = (event: MouseEvent) => {
      if (!canLook || document.pointerLockElement !== canvas) return
      const activeCamera = cameraRef.current
      activeCamera.rotation.y -= event.movementX * 0.0022
      activeCamera.rotation.x = MathUtils.clamp(
        activeCamera.rotation.x - event.movementY * 0.0022,
        -Math.PI / 2 + 0.03,
        Math.PI / 2 - 0.03,
      )
    }
    const onKeyDown = (event: KeyboardEvent) => {
      keys.current.add(event.code)
      if (event.code === 'KeyE' && !event.repeat) {
        event.preventDefault()
        void activateAudio()
        const activeCamera = cameraRef.current
        onInteract(activeCamera.position.x, activeCamera.position.z)
      }
      if (['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => keys.current.delete(event.code)
    const onBlur = () => keys.current.clear()

    canvas.addEventListener('click', onCanvasClick)
    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('pointerlockerror', onPointerLockFailure)
    document.addEventListener('mousemove', onMouseMove)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    onPointerLock(document.pointerLockElement === canvas)
    return () => {
      canvas.removeEventListener('click', onCanvasClick)
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      document.removeEventListener('pointerlockerror', onPointerLockFailure)
      document.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
    }
  }, [activateAudio, canLook, canvas, onInteract, onPointerLock, onPointerLockError, cameraRef])

  useFrame(({ clock }, delta) => {
    const activeCamera = cameraRef.current
    const forwardVector = forward.current
    const rightVector = right.current
    const movementVector = movement.current
    const targetEyeHeight = eyeHeightResolver(activeCamera.position.x, activeCamera.position.z)
    activeCamera.position.y = MathUtils.damp(
      activeCamera.position.y,
      targetEyeHeight,
      12,
      Math.min(delta, 0.05),
    )
    if (dipStartedAt.current !== null) {
      const elapsed = (window.performance.now() - dipStartedAt.current) / 1000
      const progress = elapsed < 0.45 ? elapsed / 0.45 : 1 - (elapsed - 0.45) / 1.15
      activeCamera.position.y -= 0.28 * MathUtils.clamp(progress, 0, 1)
      if (elapsed >= 1.6) dipStartedAt.current = null
    }
    if (canMove) {
      const speed = (keys.current.has('ShiftLeft') || keys.current.has('ShiftRight') ? 4.4 : 2.7) *
        movementScale
      activeCamera.getWorldDirection(forwardVector)
      forwardVector.y = 0
      if (forwardVector.lengthSq() > 0) forwardVector.normalize()
      rightVector.copy(forwardVector).cross(up.current).normalize()
      movementVector.set(0, 0, 0)
      const forwardInput = Number(keys.current.has('KeyW') || keys.current.has('ArrowUp')) -
        Number(keys.current.has('KeyS') || keys.current.has('ArrowDown'))
      const sideInput = Number(keys.current.has('KeyD') || keys.current.has('ArrowRight')) -
        Number(keys.current.has('KeyA') || keys.current.has('ArrowLeft'))
      if (forwardInput || sideInput) {
        movementVector.addScaledVector(forwardVector, forwardInput)
        movementVector.addScaledVector(rightVector, sideInput)
        movementVector.normalize().multiplyScalar(speed * Math.min(delta, 0.05))
        const [x, z] = positionResolver(
          activeCamera.position.x,
          activeCamera.position.z,
          movementVector.x,
          movementVector.z,
        )
        activeCamera.position.x = x
        activeCamera.position.z = z
      }
    }
    if (shakeStartedAt.current !== null) {
      const elapsed = (window.performance.now() - shakeStartedAt.current) / 1000
      const intensity = Math.max(0, 1 - elapsed / 0.9)
      activeCamera.position.y += Math.sin(clock.elapsedTime * 43) * 0.045 * intensity
      activeCamera.rotation.z = Math.sin(clock.elapsedTime * 37) * 0.0035 * intensity
      if (intensity === 0) shakeStartedAt.current = null
    } else {
      activeCamera.rotation.z = 0
    }
  })

  return null
}

function InteractionAndExitProbe({
  state,
  dialogueActive,
  onPrompt,
  onTarget,
  onCorridorReached,
}: {
  state: Scene01OperationsState
  dialogueActive: boolean
  onPrompt: (prompt: string | null) => void
  onTarget: (target: Scene01OperationsInteractableId | null) => void
  onCorridorReached: () => void
}) {
  const camera = useThree((three) => three.camera)
  const elapsed = useRef(0)
  const currentPrompt = useRef<string | null>(null)
  const currentTarget = useRef<Scene01OperationsInteractableId | null>(null)
  const endingTriggered = useRef(false)

  useFrame((_, delta) => {
    elapsed.current += delta
    if (elapsed.current < 0.12) return
    elapsed.current = 0

    const [logicalX, logicalZ] = fromChapter01WorldPoint(
      camera.position.x,
      camera.position.z,
    )
    const localX = logicalX - CH01_OPERATIONS_BUILDING_ORIGIN[0]
    const localZ = logicalZ - CH01_OPERATIONS_BUILDING_ORIGIN[2]
    if (!endingTriggered.current && state.phase === 'move-to-corridor' &&
      localZ <= SCENE01_OPERATIONS_EXIT_Z) {
      endingTriggered.current = true
      currentPrompt.current = null
      currentTarget.current = null
      onPrompt(null)
      onTarget(null)
      onCorridorReached()
      return
    }

    const next = dialogueActive
      ? null
      : getScene01OperationsInteraction(localX, localZ, state)
    const prompt = next ? `E — ${next.prompt}` : null
    const target = next?.id ?? null
    if (prompt !== currentPrompt.current) {
      currentPrompt.current = prompt
      onPrompt(prompt)
    }
    if (target !== currentTarget.current) {
      currentTarget.current = target
      onTarget(target)
    }
  })

  return null
}

function SceneActors({
  speaker,
  activeTarget,
}: {
  speaker: Scene01OperationsDialogueLine['speaker'] | null
  activeTarget: Scene01OperationsInteractableId | null
}) {
  return (
    <FayidNpcAssetsProvider>
      <FocusPulse active={activeTarget === 'dutyOfficer'}>
        <FayidNpcCharacter
          id="CH01-SC01-DUTY-OFFICER"
          role="officer"
          visualCategory="officer"
          position={NPC_POSITIONS.dutyOfficer}
          facing={0}
          variation={1}
          motion={speaker === 'duty-officer' ? 'talk' : 'idle'}
        />
      </FocusPulse>
      <FocusPulse active={activeTarget === 'youngAirman'}>
        <FayidNpcCharacter
          id="CH01-SC01-YOUNG-AIRMAN"
          role="soldier"
          visualCategory="soldier"
          position={NPC_POSITIONS.youngAirman}
          facing={0}
          variation={3}
          motion={speaker === 'young-airman' ? 'talk' : speaker ? 'turn' : 'work'}
          carry="clipboard"
        />
      </FocusPulse>
    </FayidNpcAssetsProvider>
  )
}

function SceneWorld({
  speaker,
  activeTarget,
  onEnvironmentError,
}: {
  speaker: Scene01OperationsDialogueLine['speaker'] | null
  activeTarget: Scene01OperationsInteractableId | null
  onEnvironmentError: (message: string) => void
}) {
  return (
    <group scale={CH01_WORLD_SCALE}>
      <Chapter01FayidEnvironment
        openDoorIds={SCENE01_OPEN_DOORS}
        onError={onEnvironmentError}
      />
      <group position={CH01_OPERATIONS_BUILDING_ORIGIN}>
        <OperationsRoom activeTarget={activeTarget} />
        <SceneActors speaker={speaker} activeTarget={activeTarget} />
      </group>
    </group>
  )
}

function ObjectiveCard({ objective }: { objective: Scene01OperationsState['objective'] }) {
  if (objective === 'none' || objective === 'complete') return null
  const text = objective === 'understand-situation'
    ? 'تحدث مع ضابط النوبة واعرف آخر المعلومات.'
    : 'اتجه إلى الممر.'
  const title = objective === 'understand-situation' ? 'افهم الموقف' : 'المهمة التالية'
  return (
    <aside style={ui.objective} aria-live="polite">
      <strong>{title}</strong>
      <span>{text}</span>
    </aside>
  )
}

function speakerLabel(speaker: Scene01OperationsDialogueLine['speaker']) {
  if (speaker === 'duty-officer') return 'ضابط النوبة'
  if (speaker === 'young-airman') return 'الجندي الشاب'
  return 'صلاح'
}

const ui: Record<string, CSSProperties> = {
  root: {
    background: '#1b1915',
    color: '#f1eadb',
    fontFamily: 'Tahoma, Arial, sans-serif',
    height: '100dvh',
    overflow: 'hidden',
    position: 'relative',
    width: '100%',
  },
  canvas: { inset: 0, position: 'absolute', zIndex: 0 },
  location: {
    background: 'rgba(24, 22, 18, 0.72)',
    border: '1px solid rgba(220, 207, 176, 0.26)',
    borderRadius: 2,
    fontSize: 12,
    left: 18,
    letterSpacing: 1.5,
    padding: '9px 12px',
    position: 'absolute',
    top: 18,
  },
  locationDate: { display: 'block', marginTop: 4, opacity: 0.78 },
  objective: {
    background: 'rgba(24, 22, 18, 0.82)',
    borderRight: '2px solid #c1a56f',
    display: 'flex',
    flexDirection: 'column',
    gap: 5,
    maxWidth: 310,
    padding: '11px 14px',
    position: 'absolute',
    right: 18,
    top: 18,
  },
  prompt: {
    background: 'rgba(24, 22, 18, 0.85)',
    border: '1px solid rgba(220, 207, 176, 0.25)',
    bottom: 30,
    fontSize: 15,
    left: '50%',
    padding: '10px 18px',
    position: 'absolute',
    transform: 'translateX(-50%)',
    whiteSpace: 'nowrap',
  },
  subtitles: {
    background: 'rgba(14, 13, 11, 0.88)',
    borderTop: '1px solid rgba(220, 207, 176, 0.32)',
    bottom: 0,
    boxSizing: 'border-box',
    left: 0,
    minHeight: 112,
    padding: '16px 8vw 20px',
    position: 'absolute',
    right: 0,
    textAlign: 'center',
  },
  speaker: { color: '#d8c49b', display: 'block', fontSize: 13, marginBottom: 8 },
  subtitleText: { fontSize: 'clamp(18px, 2.1vw, 25px)', lineHeight: 1.65, margin: 0 },
  hint: {
    background: 'rgba(24, 22, 18, 0.75)',
    bottom: 26,
    color: '#f1eadb',
    left: 18,
    padding: '9px 12px',
    position: 'absolute',
  },
  error: {
    background: '#492820',
    bottom: 18,
    color: '#fff2df',
    left: 18,
    maxWidth: 520,
    padding: '10px 14px',
    position: 'absolute',
  },
  endScreen: {
    alignItems: 'center',
    background: 'rgba(15, 14, 12, 0.94)',
    display: 'flex',
    flexDirection: 'column',
    inset: 0,
    justifyContent: 'center',
    pointerEvents: 'auto',
    position: 'absolute',
    textAlign: 'center',
    zIndex: 2,
  },
  restartButton: {
    background: 'transparent',
    border: '1px solid #c1a56f',
    color: '#f1eadb',
    cursor: 'pointer',
    font: 'inherit',
    marginTop: 18,
    padding: '10px 20px',
    position: 'relative',
    pointerEvents: 'auto',
    zIndex: 3,
  },
}

export function Scene01Operations({
  onContinueToScene02,
  autoAdvanceToScene02 = false,
}: {
  onContinueToScene02?: () => void
  autoAdvanceToScene02?: boolean
} = {}) {
  const [flow, setFlow] = useState(createScene01OperationsState)
  const [runId, setRunId] = useState(0)
  const [dialogue, setDialogue] = useState<readonly Scene01OperationsDialogueLine[] | null>(null)
  const [dialogueIndex, setDialogueIndex] = useState(0)
  const [prompt, setPrompt] = useState<string | null>(null)
  const [activeTarget, setActiveTarget] = useState<Scene01OperationsInteractableId | null>(null)
  const [pointerLocked, setPointerLocked] = useState(false)
  const [pointerError, setPointerError] = useState<string | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [environmentError, setEnvironmentError] = useState<string | null>(null)
  const audio = useRef<Scene01OperationsAudio | null>(null)
  const completion = useRef<(() => void) | null>(null)
  const autoAdvanceStarted = useRef(false)
  const activeLine = dialogue?.[dialogueIndex] ?? null
  const dispatch = useCallback((event: Scene01OperationsEvent) => {
    setFlow((current) => reduceScene01OperationsState(current, event))
  }, [])

  useEffect(() => {
    if (
      flow.phase !== 'complete' ||
      !autoAdvanceToScene02 ||
      !onContinueToScene02 ||
      autoAdvanceStarted.current
    ) return
    autoAdvanceStarted.current = true
    onContinueToScene02()
  }, [autoAdvanceToScene02, flow.phase, onContinueToScene02])

  const activateAudio = useCallback(async () => {
    if (audio.current) {
      try {
        await audio.current.activate()
      } catch (reason) {
        const message = reason instanceof Error ? reason.message : String(reason)
        setAudioError(`تعذر تشغيل الصوت: ${message}`)
      }
      return
    }
    try {
      const controller = createScene01OperationsAudio()
      audio.current = controller
      await controller.activate()
      setAudioError(null)
    } catch (reason) {
      audio.current?.dispose()
      audio.current = null
      const message = reason instanceof Error ? reason.message : String(reason)
      setAudioError(`الصوت غير متاح في هذا المتصفح: ${message}`)
    }
  }, [])

  useEffect(() => () => {
    audio.current?.dispose()
    audio.current = null
  }, [])

  const startDialogue = useCallback((
    lines: readonly Scene01OperationsDialogueLine[],
    onComplete?: () => void,
  ) => {
    if (dialogue) return
    completion.current = onComplete ?? null
    setDialogueIndex(0)
    setDialogue(lines)
  }, [dialogue])

  useEffect(() => {
    if (!dialogue || !activeLine) return
    const timeout = window.setTimeout(() => {
      if (dialogueIndex < dialogue.length - 1) {
        setDialogueIndex((index) => index + 1)
        return
      }
      const onComplete = completion.current
      completion.current = null
      autoAdvanceStarted.current = false
      setDialogue(null)
      setDialogueIndex(0)
      onComplete?.()
    }, activeLine.durationMs)
    return () => window.clearTimeout(timeout)
  }, [activeLine, dialogue, dialogueIndex])

  const interact = useCallback((x: number, z: number) => {
    if (dialogue) return
    const [logicalX, logicalZ] = fromChapter01WorldPoint(x, z)
    const target = getScene01OperationsInteraction(
      logicalX - CH01_OPERATIONS_BUILDING_ORIGIN[0],
      logicalZ - CH01_OPERATIONS_BUILDING_ORIGIN[2],
      flow,
    )
    if (!target) return

    if (target.id === 'dutyOfficer') {
      if (flow.phase === 'free-exploration') {
        startDialogue(SCENE01_OPERATIONS_DIALOGUE.introduction, () => {
          dispatch({ type: 'introduction-completed' })
          audio.current?.playDisturbance()
          audio.current?.playTelephoneRing()
        })
      } else if (flow.phase === 'understand-situation') {
        startDialogue(SCENE01_OPERATIONS_DIALOGUE.assignment, () => {
          dispatch({ type: 'assignment-given' })
        })
      }
      return
    }

    if (target.id === 'youngAirman') {
      startDialogue(SCENE01_OPERATIONS_DIALOGUE.airman, () => {
        dispatch({ type: 'airman-conversation-completed' })
      })
      return
    }

    if (target.id === 'telephone') {
      if (flow.phase === 'awaiting-telephone') {
        startDialogue(SCENE01_OPERATIONS_DIALOGUE.telephone, () => {
          dispatch({ type: 'telephone-answered' })
        })
      } else {
        dispatch({ type: 'object-inspected', object: 'telephone' })
      }
      return
    }

    if (target.id === 'paperwork' || target.id === 'map') {
      const object = target.id
      dispatch({ type: 'object-inspected', object })
      startDialogue(SCENE01_OPERATIONS_INSPECTION_LINES[object])
      return
    }

    dispatch({ type: 'object-inspected', object: 'clock' })
  }, [dialogue, dispatch, flow, startDialogue])

  const onCorridorReached = useCallback(() => {
    if (dialogue || flow.phase !== 'move-to-corridor') return
    startDialogue(SCENE01_OPERATIONS_DIALOGUE.ending, () => {
      dispatch({ type: 'corridor-reached' })
    })
  }, [dialogue, dispatch, flow.phase, startDialogue])

  const resetScene = useCallback(() => {
    setFlow(createScene01OperationsState())
    setDialogue(null)
    setDialogueIndex(0)
    completion.current = null
    setRunId((id) => id + 1)
    setPrompt(null)
    setActiveTarget(null)
    setPointerError(null)
    setAudioError(null)
    setEnvironmentError(null)
  }, [])

  const dialogueSpeaker = activeLine?.speaker ?? null
  const canMove = flow.phase !== 'complete'
  const onPrompt = useCallback((next: string | null) => setPrompt(next), [])
  const onTarget = useCallback((next: Scene01OperationsInteractableId | null) => setActiveTarget(next), [])
  const onPointerLock = useCallback((locked: boolean) => {
    setPointerLocked(locked)
    if (locked) setPointerError(null)
  }, [])
  const onPointerLockError = useCallback((message: string) => setPointerError(message), [])
  const onEnvironmentError = useCallback((message: string) => setEnvironmentError(message), [])

  return (
    <main lang="ar" dir="rtl" style={ui.root}>
      <Canvas
        shadows
        camera={{
          fov: 72,
          near: 0.05,
          far: 5000,
          position: [
            SCENE01_WORLD_START[0],
            SCENE01_WORLD_START_HEIGHT,
            SCENE01_WORLD_START[1],
          ],
        }}
        dpr={[1, 1.5]}
        style={{
          ...ui.canvas,
          pointerEvents: flow.phase === 'complete' ? 'none' : 'auto',
        }}
        gl={{ antialias: true, alpha: false, ...FAYID_RENDERER_SETTINGS }}
      >
        <SceneWorld
          speaker={dialogueSpeaker}
          activeTarget={activeTarget}
          onEnvironmentError={onEnvironmentError}
        />
        <FirstPersonController
          key={`controller-${runId}`}
          onInteract={interact}
          onPointerLock={onPointerLock}
          onPointerLockError={onPointerLockError}
          activateAudio={activateAudio}
          canMove={canMove}
          initialPosition={SCENE01_WORLD_START}
          positionResolver={moveScene01WorldPosition}
          eyeHeightResolver={scene01EyeHeight}
        />
        <InteractionAndExitProbe
          key={`probe-${runId}`}
          state={flow}
          dialogueActive={dialogue !== null}
          onPrompt={onPrompt}
          onTarget={onTarget}
          onCorridorReached={onCorridorReached}
        />
      </Canvas>

      <div style={ui.location} aria-label="الموقع والتاريخ">
        <span>FAYID AIR BASE</span>
        <span dir="ltr" style={ui.locationDate}>5 JUNE 1967</span>
      </div>
      <ObjectiveCard objective={flow.objective} />
      {!dialogue && prompt && flow.phase !== 'complete' && <div style={ui.prompt}>{prompt}</div>}
      {!pointerLocked && !dialogue && flow.phase !== 'complete' && (
        <div style={ui.hint}>انقر داخل المشهد لتحريك النظر — الحركة: W A S D — التفاعل: E</div>
      )}
      {activeLine && (
        <section style={ui.subtitles} aria-live="assertive" aria-atomic="true">
          <span style={ui.speaker}>{speakerLabel(activeLine.speaker)}</span>
          <p style={ui.subtitleText}>{activeLine.arabic}</p>
        </section>
      )}
      {(pointerError || audioError || environmentError) && (
        <div style={ui.error} role="status">
          {pointerError ?? audioError ?? environmentError}
        </div>
      )}
      {flow.phase === 'complete' && !dialogue && !autoAdvanceToScene02 && (
        <section style={ui.endScreen} aria-live="polite">
          <h1>انتهى المشهد الأول</h1>
          <p>انتهى المشهد داخل الممر. يمكنك المتابعة إلى المشهد التالي.</p>
          {onContinueToScene02 && (
            <button type="button" style={ui.restartButton} onClick={onContinueToScene02}>
              متابعة — الضربة الأولى
            </button>
          )}
          <button type="button" style={ui.restartButton} onClick={resetScene}>إعادة المشهد</button>
        </section>
      )}
    </main>
  )
}
