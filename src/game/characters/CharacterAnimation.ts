import {
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
} from 'three'
import type { AnimationAction, AnimationClip, Object3D } from 'three'
import type {
  CharacterAnimationAction,
  CharacterVisualCategory,
} from './characterTypes'
import { resolveCharacterClipName } from './CharacterRegistry'

const CROSS_FADE_SECONDS = 0.22

export class CharacterAnimationController {
  private readonly mixer: AnimationMixer
  private readonly clipNames: ReadonlySet<string>
  private activeAction: AnimationAction | null = null
  private activeClipName: string | null = null

  constructor(
    private readonly root: Object3D,
    private readonly category: CharacterVisualCategory,
    private readonly clips: readonly AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root)
    this.clipNames = new Set(clips.map((clip) => clip.name))
  }

  setAction(action: CharacterAnimationAction | null, clipOverride?: string) {
    const clipName = clipOverride ?? (
      action ? resolveCharacterClipName(this.category, action, this.clipNames) : null
    )
    if (clipName === this.activeClipName) return

    const clip = clipName
      ? this.clips.find((candidate) => candidate.name === clipName)
      : undefined
    const nextAction = clip ? this.mixer.clipAction(clip) : null
    if (nextAction === this.activeAction) return

    const previousAction = this.activeAction
    if (nextAction) {
      const oneShot = action === 'gesture' || action === 'hit'
      nextAction
        .reset()
        .setLoop(oneShot ? LoopOnce : LoopRepeat, oneShot ? 1 : Infinity)
        .fadeIn(CROSS_FADE_SECONDS)
        .play()
      nextAction.clampWhenFinished = oneShot
    }
    previousAction?.fadeOut(CROSS_FADE_SECONDS)
    this.activeAction = nextAction
    this.activeClipName = clipName
  }

  update(deltaSeconds: number) {
    this.mixer.update(deltaSeconds)
  }

  dispose() {
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.root)
    this.activeAction = null
    this.activeClipName = null
  }
}
