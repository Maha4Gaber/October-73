import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import {
  Color,
  EquirectangularReflectionMapping,
  LinearSRGBColorSpace,
} from 'three'
import type { Scene, Texture } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const SCENE01_HDRI_FILE = 'qwantani_sunset_puresky_2k.hdr'

function setSceneBackground(scene: Scene, background: Scene['background']) {
  scene.background = background
}

function applyHDRIEnvironment(scene: Scene, texture: Texture) {
  scene.background = texture
  scene.environment = texture
  scene.backgroundIntensity = 0.8
  scene.environmentIntensity = 0.3
}

function restoreSceneEnvironment(
  scene: Scene,
  loadedEnvironment: Texture | null,
  previousBackground: Scene['background'],
  previousEnvironment: Scene['environment'],
  previousBackgroundIntensity: number,
  previousEnvironmentIntensity: number,
) {
  if (scene.background === loadedEnvironment || scene.background instanceof Color) {
    setSceneBackground(scene, previousBackground)
  }
  if (scene.environment === loadedEnvironment) {
    scene.environment = previousEnvironment
  }
  scene.backgroundIntensity = previousBackgroundIntensity
  scene.environmentIntensity = previousEnvironmentIntensity
}

export function Scene01HDRIEnvironment({
  onLoadError,
}: {
  onLoadError: (message: string) => void
}) {
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    let active = true
    let loadedEnvironment: Texture | null = null
    const previousBackground = scene.background
    const previousEnvironment = scene.environment
    const previousBackgroundIntensity = scene.backgroundIntensity
    const previousEnvironmentIntensity = scene.environmentIntensity

    setSceneBackground(scene, new Color('#d7c8ac'))

    new HDRLoader().loadAsync(
      `${import.meta.env.BASE_URL}assets/hdri/scene01/${SCENE01_HDRI_FILE}`,
    ).then((texture) => {
      if (!active) {
        texture.dispose()
        return
      }

      texture.mapping = EquirectangularReflectionMapping
      texture.colorSpace = LinearSRGBColorSpace
      loadedEnvironment = texture
      applyHDRIEnvironment(scene, texture)
    }).catch((reason: unknown) => {
      if (!active) return
      const detail = reason instanceof Error ? reason.message : String(reason)
      onLoadError(`Unable to load SC01 sky HDRI ${SCENE01_HDRI_FILE}: ${detail}`)
    })

    return () => {
      active = false
      restoreSceneEnvironment(
        scene,
        loadedEnvironment,
        previousBackground,
        previousEnvironment,
        previousBackgroundIntensity,
        previousEnvironmentIntensity,
      )
      loadedEnvironment?.dispose()
    }
  }, [onLoadError, scene])

  return null
}
