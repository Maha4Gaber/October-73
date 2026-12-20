import {
  Bone,
  Mesh,
  PropertyBinding,
  SkinnedMesh,
  Texture,
} from 'three'
import type { AnimationClip, Material, Object3D } from 'three'
import type {
  CharacterAnimationAction,
  CharacterAssetReport,
  CharacterVisualCategory,
} from './characterTypes'

export type CharacterModelDefinition = {
  modelUrl: string
  targetHeight: number
  yawOffset: number
  expectedBoneCount: number
  clips: Partial<Record<CharacterAnimationAction, string>>
}

const modelRoot = `${import.meta.env.BASE_URL}assets/models/Characters/`

export const CHARACTER_REGISTRY: Record<CharacterVisualCategory, CharacterModelDefinition> = {
  soldier: {
    modelUrl: `${modelRoot}egyptian_soldier.glb`,
    targetHeight: 1.75,
    yawOffset: 0,
    expectedBoneCount: 46,
    clips: {
      walk: 'Walking',
      run: 'Running',
      gesture: 'Agree_Gesture',
      hit: 'BeHit_FlyUp',
    },
  },
  officer: {
    modelUrl: `${modelRoot}egyptian_officer.glb`,
    targetHeight: 1.75,
    yawOffset: 0,
    expectedBoneCount: 65,
    clips: {
      idle: 'Idle',
      walk: 'Casual_Walk',
      run: 'Run_02',
      hit: 'Hit_Reaction',
    },
  },
}

const reportCache = new WeakMap<Object3D, CharacterAssetReport>()

export function resolveCharacterClipName(
  category: CharacterVisualCategory,
  action: CharacterAnimationAction,
  availableClipNames: ReadonlySet<string>,
): string | null {
  const definition = CHARACTER_REGISTRY[category]
  const requestedClip = definition.clips[action]
  if (requestedClip && availableClipNames.has(requestedClip)) return requestedClip

  if (action !== 'idle') {
    const idleClip = definition.clips.idle
    if (idleClip && availableClipNames.has(idleClip)) return idleClip
  }
  return null
}

export function inspectCharacterAsset(
  scene: Object3D,
  animations: readonly AnimationClip[],
): CharacterAssetReport {
  const cached = reportCache.get(scene)
  if (cached) return cached

  const meshes = new Set<Mesh>()
  const skinnedMeshes = new Set<SkinnedMesh>()
  const geometries = new Set<Mesh['geometry']>()
  const materials = new Set<Material>()
  const textures = new Set<Texture>()
  const bones = new Map<string, Bone>()

  scene.traverse((object) => {
    if (!(object instanceof Mesh)) return
    meshes.add(object)
    geometries.add(object.geometry)
    if (object instanceof SkinnedMesh) {
      skinnedMeshes.add(object)
      for (const bone of object.skeleton.bones) bones.set(bone.uuid, bone)
    }

    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material)
      for (const value of Object.values(material)) {
        if (value instanceof Texture) textures.add(value)
      }
    }
  })

  const animationMetadata = animations.map((clip) => {
    const unresolvedTracks: string[] = []
    const potentialRootMotionTracks: string[] = []

    for (const track of clip.tracks) {
      const { nodeName, propertyName } = PropertyBinding.parseTrackName(track.name)
      if (!PropertyBinding.findNode(scene, nodeName)) unresolvedTracks.push(track.name)
      if (
        propertyName === 'position' &&
        /(root|hips|pelvis)/i.test(nodeName ?? '')
      ) {
        potentialRootMotionTracks.push(track.name)
      }
    }

    return {
      name: clip.name,
      duration: clip.duration,
      trackCount: clip.tracks.length,
      unresolvedTracks,
      potentialRootMotionTracks,
    }
  })

  const report: CharacterAssetReport = {
    meshCount: meshes.size,
    skinnedMeshCount: skinnedMeshes.size,
    geometryCount: geometries.size,
    materialCount: materials.size,
    textureCount: textures.size,
    boneHierarchy: [...bones.values()].map((bone) => ({
      name: bone.name,
      parentName: bone.parent instanceof Bone ? bone.parent.name : null,
    })),
    animations: animationMetadata,
  }
  reportCache.set(scene, report)
  return report
}
