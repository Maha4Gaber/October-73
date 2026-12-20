export type CharacterVisualCategory = 'soldier' | 'officer'

export type CharacterAnimationAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'turn'
  | 'gesture'
  | 'hit'

export type CharacterAnimationMetadata = {
  name: string
  duration: number
  trackCount: number
  unresolvedTracks: string[]
  potentialRootMotionTracks: string[]
}

export type CharacterAssetReport = {
  meshCount: number
  skinnedMeshCount: number
  geometryCount: number
  materialCount: number
  textureCount: number
  boneHierarchy: Array<{ name: string; parentName: string | null }>
  animations: CharacterAnimationMetadata[]
}

export type CharacterModelTransform = {
  scale: number
  groundOffset: number
  rawHeight: number
  rawMinY: number
}
