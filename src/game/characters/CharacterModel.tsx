import { useEffect, useMemo } from 'react'
import { useFrame, useLoader } from '@react-three/fiber'
import {
  Box3,
  Mesh,
  Vector3,
} from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { clone as cloneSkeleton } from 'three/addons/utils/SkeletonUtils.js'
import type { AnimationClip, Object3D } from 'three'
import { CharacterAnimationController } from './CharacterAnimation'
import { CHARACTER_REGISTRY, inspectCharacterAsset } from './CharacterRegistry'
import type {
  CharacterAnimationAction,
  CharacterModelTransform,
  CharacterVisualCategory,
} from './characterTypes'

export function cloneCharacterScene(source: Object3D) {
  return cloneSkeleton(source)
}

export function getCharacterModelTransform(
  scene: Object3D,
  targetHeight: number,
): CharacterModelTransform {
  scene.updateMatrixWorld(true)
  const bounds = new Box3().setFromObject(scene)
  const size = bounds.getSize(new Vector3())
  if (bounds.isEmpty() || !Number.isFinite(size.y) || size.y <= 0) {
    throw new Error('Character model has invalid or empty bounds.')
  }
  const scale = targetHeight / size.y
  return {
    scale,
    groundOffset: -bounds.min.y * scale,
    rawHeight: size.y,
    rawMinY: bounds.min.y,
  }
}

function CharacterAnimationRunner({
  root,
  category,
  clips,
  action,
  clipName,
}: {
  root: Object3D
  category: CharacterVisualCategory
  clips: readonly AnimationClip[]
  action: CharacterAnimationAction | null
  clipName?: string
}) {
  const controller = useMemo(
    () => new CharacterAnimationController(root, category, clips),
    [category, clips, root],
  )

  useEffect(() => () => controller.dispose(), [controller])
  useEffect(() => {
    controller.setAction(action, clipName)
  }, [action, clipName, controller])
  useFrame((_, delta) => controller.update(delta))
  return null
}

export function CharacterModel({
  actorId,
  category,
  action = 'idle',
  clipName,
  animate = true,
  onAssetReport,
}: {
  actorId: string
  category: CharacterVisualCategory
  action?: CharacterAnimationAction | null
  clipName?: string
  animate?: boolean
  onAssetReport?: (report: ReturnType<typeof inspectCharacterAsset>) => void
}) {
  const definition = CHARACTER_REGISTRY[category]
  const gltf = useLoader(GLTFLoader, definition.modelUrl)
  const report = useMemo(() => {
    const assetReport = inspectCharacterAsset(gltf.scene, gltf.animations)
    if (assetReport.meshCount === 0) {
      throw new Error(`Character asset "${category}" has no renderable mesh.`)
    }
    if (assetReport.skinnedMeshCount === 0 || assetReport.boneHierarchy.length === 0) {
      throw new Error(`Character asset "${category}" does not contain a valid skinned skeleton.`)
    }
    return assetReport
  }, [category, gltf])
  const model = useMemo(() => {
    const clone = cloneCharacterScene(gltf.scene)
    clone.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true
        object.receiveShadow = true
      }
    })
    return clone
  }, [gltf.scene])
  const transform = useMemo(
    () => getCharacterModelTransform(model, definition.targetHeight),
    [definition.targetHeight, model],
  )
  const validClips = useMemo(
    () => gltf.animations.filter((clip) => {
      const metadata = report.animations.find((entry) => entry.name === clip.name)
      return metadata !== undefined && metadata.unresolvedTracks.length === 0
    }),
    [gltf.animations, report.animations],
  )

  useEffect(() => {
    onAssetReport?.(report)
  }, [onAssetReport, report])

  return (
    <group name={actorId} dispose={null}>
      <group
        position={[0, transform.groundOffset, 0]}
        rotation={[0, definition.yawOffset, 0]}
        scale={transform.scale}
        dispose={null}
      >
        <primitive object={model} dispose={null} />
      </group>
      {animate && (
        <CharacterAnimationRunner
          root={model}
          category={category}
          clips={validClips}
          action={action}
          clipName={clipName}
        />
      )}
    </group>
  )
}
