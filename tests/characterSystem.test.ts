import { describe, expect, it } from 'vitest'
import {
  AnimationClip,
  Bone,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  MeshBasicMaterial,
  SkinnedMesh,
  Skeleton,
  VectorKeyframeTrack,
} from 'three'
import { inspectCharacterAsset, resolveCharacterClipName } from '../src/game/characters/CharacterRegistry'
import { cloneCharacterScene } from '../src/game/characters/CharacterModel'

function createSkinnedScene() {
  const root = new Group()
  const bone = new Bone()
  bone.name = 'root'
  root.add(bone)

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0], 3))
  const material = new MeshBasicMaterial()
  const mesh = new SkinnedMesh(geometry, material)
  mesh.name = 'body'
  mesh.bind(new Skeleton([bone]))
  root.add(mesh)
  return { root, mesh, bone, geometry, material }
}

describe('shared character system', () => {
  it('resolves only authored clips and falls back to an available idle clip', () => {
    expect(resolveCharacterClipName('soldier', 'idle', new Set(['Walking']))).toBeNull()
    expect(resolveCharacterClipName('soldier', 'turn', new Set(['Walking']))).toBeNull()
    expect(resolveCharacterClipName('soldier', 'walk', new Set(['Walking']))).toBe('Walking')
    expect(resolveCharacterClipName('officer', 'walk', new Set(['Idle']))).toBe('Idle')
  })

  it('clones rigged instances independently while sharing geometry and materials', () => {
    const source = createSkinnedScene()
    const clone = cloneCharacterScene(source.root)
    const cloneMeshes: SkinnedMesh[] = []
    clone.traverse((object) => {
      if (object instanceof SkinnedMesh) cloneMeshes.push(object)
    })
    const cloneMesh = cloneMeshes[0]
    if (!cloneMesh) throw new Error('Expected cloned skinned mesh.')
    const clonedBone = cloneMesh.skeleton.bones[0]
    if (!clonedBone) throw new Error('Expected cloned skeleton bone.')

    expect(cloneMesh.skeleton).not.toBe(source.mesh.skeleton)
    expect(clonedBone).not.toBe(source.bone)
    expect(cloneMesh.geometry).toBe(source.geometry)
    expect(cloneMesh.material).toBe(source.material)

    clonedBone.position.x = 2
    expect(source.bone.position.x).toBe(0)
  })

  it('reports skin structure and animation tracks that do not bind to the model hierarchy', () => {
    const { root } = createSkinnedScene()
    const badTrack = new VectorKeyframeTrack(
      'missingBone.position',
      [0, 1],
      [0, 0, 0, 1, 0, 0],
    )
    const clip = new AnimationClip('BrokenTarget', 1, [badTrack])
    const report = inspectCharacterAsset(root, [clip])

    expect(report.skinnedMeshCount).toBe(1)
    expect(report.boneHierarchy.map(({ name }) => name)).toContain('root')
    expect(report.animations).toHaveLength(1)
    expect(report.animations[0]?.unresolvedTracks).toContain('missingBone.position')
  })
})
