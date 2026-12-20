import { Bounds, Html, OrbitControls } from '@react-three/drei'
import { Canvas, useLoader } from '@react-three/fiber'
import { Component, Suspense, useCallback, useEffect, useMemo, useState } from 'react'
import type { ErrorInfo, ReactNode } from 'react'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { CharacterFactory } from '../game/characters/CharacterFactory'
import {
  CHARACTER_REGISTRY,
  inspectCharacterAsset,
  resolveCharacterClipName,
} from '../game/characters/CharacterRegistry'
import { getCharacterModelTransform } from '../game/characters/CharacterModel'
import type {
  CharacterAnimationAction,
  CharacterAssetReport,
  CharacterModelTransform,
  CharacterVisualCategory,
} from '../game/characters/characterTypes'
import './character-test.css'

type TestView = 'single' | 'multiple'

const categories: CharacterVisualCategory[] = ['soldier', 'officer']
const actions: CharacterAnimationAction[] = ['idle', 'walk', 'run', 'turn', 'gesture', 'hit']

type CharacterPreviewProps = {
  actorId: string
  category: CharacterVisualCategory
  action: CharacterAnimationAction
  clipName?: string
  position: readonly [number, number, number]
  onAssetReport: (category: CharacterVisualCategory, report: CharacterAssetReport) => void
  onModelTransform: (category: CharacterVisualCategory, transform: CharacterModelTransform) => void
}

function CharacterPreview({
  actorId,
  category,
  action,
  clipName,
  position,
  onAssetReport,
  onModelTransform,
}: CharacterPreviewProps) {
  const definition = CHARACTER_REGISTRY[category]
  const gltf = useLoader(GLTFLoader, definition.modelUrl)
  const report = useMemo(
    () => inspectCharacterAsset(gltf.scene, gltf.animations),
    [gltf],
  )
  const transform = useMemo(
    () => getCharacterModelTransform(gltf.scene, definition.targetHeight),
    [definition.targetHeight, gltf.scene],
  )

  useEffect(() => {
    onAssetReport(category, report)
    onModelTransform(category, transform)
  }, [category, onAssetReport, onModelTransform, report, transform])

  return (
    <group position={position}>
      <CharacterFactory
        actorId={actorId}
        category={category}
        action={action}
        clipName={clipName}
        animate
      />
    </group>
  )
}

class CharacterTestErrorBoundary extends Component<
  { children: ReactNode },
  { error: Error | null }
> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Character test viewer failed:', error, info)
  }

  render() {
    if (this.state.error) {
      return (
        <Html center>
          <div role="alert" style={{ background: '#2b1111', color: '#fff', padding: 12 }}>
            تعذر عرض ملف الشخصية: {this.state.error.message}
          </div>
        </Html>
      )
    }
    return this.props.children
  }
}

function AssetReport({
  category,
  report,
  transform,
  action,
}: {
  category: CharacterVisualCategory
  report: CharacterAssetReport | undefined
  transform: CharacterModelTransform | undefined
  action: CharacterAnimationAction
}) {
  const definition = CHARACTER_REGISTRY[category]
  const available = new Set(
    report?.animations
      .filter((clip) => clip.unresolvedTracks.length === 0)
      .map((clip) => clip.name) ?? [],
  )
  const resolvedClip = resolveCharacterClipName(category, action, available)

  return (
    <section>
      <h2>{category === 'soldier' ? 'الجندي' : 'الضابط'}</h2>
      <p dir="ltr">{definition.modelUrl}</p>
      {!report ? (
        <p role="status">جارٍ تحميل وفحص GLB…</p>
      ) : (
        <>
          <p>
            Meshes: {report.meshCount}; Skinned meshes: {report.skinnedMeshCount};
            bones: {report.boneHierarchy.length}/{definition.expectedBoneCount};
            materials: {report.materialCount}; textures: {report.textureCount}
          </p>
          <p>
            الارتفاع الخام: {transform?.rawHeight.toFixed(3) ?? '—'} m؛
            أدنى Y: {transform?.rawMinY.toFixed(3) ?? '—'} m؛
            مقياس العرض: {transform?.scale.toFixed(3) ?? '—'}؛
            إزاحة الأرض: {transform?.groundOffset.toFixed(3) ?? '—'} m؛
            ارتفاع التشغيل: {definition.targetHeight.toFixed(2)} m؛
            تصحيح اتجاه Y: {definition.yawOffset.toFixed(3)} rad؛
            الحركة المحددة {action}: {resolvedClip ?? 'غير متاحة؛ وضعية الربط الثابتة'}
          </p>
          <details>
            <summary>هيكل العظام ({report.boneHierarchy.length})</summary>
            <ul dir="ltr">
              {report.boneHierarchy.map((bone) => (
                <li key={`${bone.name}-${bone.parentName ?? 'root'}`}>
                  {bone.name}{bone.parentName ? ` ← ${bone.parentName}` : ' (root)'}
                </li>
              ))}
            </ul>
          </details>
          <details>
            <summary>الحركات المضمنة ({report.animations.length})</summary>
            <ul dir="ltr">
              {report.animations.map((clip) => (
                <li key={clip.name}>
                  {clip.name}: {clip.duration.toFixed(3)}s, {clip.trackCount} tracks
                  {clip.unresolvedTracks.length > 0
                    ? ` — unresolved: ${clip.unresolvedTracks.join(', ')}`
                    : ''}
                  {clip.potentialRootMotionTracks.length > 0
                    ? ` — root translation candidates: ${clip.potentialRootMotionTracks.join(', ')}`
                    : ''}
                </li>
              ))}
            </ul>
          </details>
        </>
      )}
    </section>
  )
}

export default function CharacterTestPage() {
  const [category, setCategory] = useState<CharacterVisualCategory>('soldier')
  const [view, setView] = useState<TestView>('single')
  const [action, setAction] = useState<CharacterAnimationAction>('idle')
  const [clipName, setClipName] = useState('')
  const [reports, setReports] = useState<
    Partial<Record<CharacterVisualCategory, CharacterAssetReport>>
  >({})
  const [transforms, setTransforms] = useState<
    Partial<Record<CharacterVisualCategory, CharacterModelTransform>>
  >({})
  const onAssetReport = useCallback((
    assetCategory: CharacterVisualCategory,
    report: CharacterAssetReport,
  ) => {
    setReports((current) => current[assetCategory] === report
      ? current
      : { ...current, [assetCategory]: report })
  }, [])
  const onModelTransform = useCallback((
    assetCategory: CharacterVisualCategory,
    transform: CharacterModelTransform,
  ) => {
    setTransforms((current) => current[assetCategory]?.scale === transform.scale &&
      current[assetCategory]?.groundOffset === transform.groundOffset
      ? current
      : { ...current, [assetCategory]: transform })
  }, [])
  const selectedReport = reports[category]
  const usableClips = selectedReport?.animations.filter((clip) => clip.unresolvedTracks.length === 0) ?? []

  function changeCategory(value: string) {
    if (value !== 'soldier' && value !== 'officer') return
    setCategory(value)
    setClipName('')
  }

  function changeAction(value: string) {
    if (!actions.includes(value as CharacterAnimationAction)) return
    setAction(value as CharacterAnimationAction)
    setClipName('')
  }

  return (
    <main className="character-test" dir="rtl">
      <header>
        <div>
          <h1>فحص نماذج الشخصيات والحركات</h1>
          <p>اسحبي لتدوير العرض، واستخدمي عجلة الفأرة للتقريب.</p>
        </div>
        <a href={import.meta.env.BASE_URL}>العودة إلى اللعبة</a>
      </header>
      <div className="character-test-layout">
        <aside className="character-test-controls">
          <label htmlFor="character-category">فئة الشخصية</label>
          <select id="character-category" value={category} onChange={(event) => changeCategory(event.target.value)}>
            <option value="soldier">جندي</option>
            <option value="officer">ضابط</option>
          </select>

          <label htmlFor="character-view">طريقة العرض</label>
          <select id="character-view" value={view} onChange={(event) => setView(event.target.value as TestView)}>
            <option value="single">شخصية واحدة</option>
            <option value="multiple">أربع نسخ مستقلة متحركة</option>
          </select>

          <label htmlFor="character-action">حالة الحركة</label>
          <select id="character-action" value={action} onChange={(event) => changeAction(event.target.value)}>
            {actions.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>

          <label htmlFor="character-clip">اختبار مقطع مضمّن</label>
          <select
            id="character-clip"
            value={clipName}
            onChange={(event) => setClipName(event.target.value)}
            disabled={view !== 'single' || !selectedReport}
          >
            <option value="">استخدم خريطة الحالة أعلاه</option>
            {usableClips.map((clip) => (
              <option key={clip.name} value={clip.name}>
                {clip.name} ({clip.duration.toFixed(2)} s)
              </option>
            ))}
          </select>

          <p className="character-test-note">
            {category === 'soldier'
              ? 'لا يحتوي ملف الجندي على مقطع Idle؛ لذلك يستخدم وضعية الربط عند السكون.'
              : 'يتضمن ملف الضابط مقطع Idle مضمّنًا.'}
            {' '}لا تُضاف حركات غير موجودة في GLB.
          </p>
          <AssetReport
            category={category}
            report={selectedReport}
            transform={transforms[category]}
            action={action}
          />
          {view === 'multiple' && categories.map((item) => (
            <AssetReport
              key={item}
              category={item}
              report={reports[item]}
              transform={transforms[item]}
              action="walk"
            />
          ))}
        </aside>

        <section className="character-test-canvas" aria-label="عرض الشخصية ثلاثي الأبعاد">
          <Canvas shadows camera={{ position: [3, 2.2, 4], fov: 40 }} dpr={[1, 2]}>
            <color attach="background" args={['#272c31']} />
            <ambientLight intensity={1.5} />
            <directionalLight position={[4, 8, 5]} intensity={3} castShadow />
            <directionalLight position={[-4, 3, -5]} intensity={1.5} />
            <CharacterTestErrorBoundary key={`${category}-${view}`}>
              <Suspense fallback={null}>
                <Bounds fit clip observe margin={1.35}>
                  {view === 'single' ? (
                    <CharacterPreview
                      actorId={`TEST-${category.toUpperCase()}`}
                      category={category}
                      action={action}
                      clipName={clipName || undefined}
                      position={[0, 0, 0]}
                      onAssetReport={onAssetReport}
                      onModelTransform={onModelTransform}
                    />
                  ) : (
                    <>
                      <CharacterPreview
                        actorId="TEST-SOLDIER-WALK"
                        category="soldier"
                        action="walk"
                        position={[-1.4, 0, 0]}
                        onAssetReport={onAssetReport}
                        onModelTransform={onModelTransform}
                      />
                      <CharacterPreview
                        actorId="TEST-SOLDIER-RUN"
                        category="soldier"
                        action="run"
                        position={[-0.45, 0, 0]}
                        onAssetReport={onAssetReport}
                        onModelTransform={onModelTransform}
                      />
                      <CharacterPreview
                        actorId="TEST-OFFICER-WALK"
                        category="officer"
                        action="walk"
                        position={[0.45, 0, 0]}
                        onAssetReport={onAssetReport}
                        onModelTransform={onModelTransform}
                      />
                      <CharacterPreview
                        actorId="TEST-OFFICER-RUN"
                        category="officer"
                        action="run"
                        position={[1.4, 0, 0]}
                        onAssetReport={onAssetReport}
                        onModelTransform={onModelTransform}
                      />
                    </>
                  )}
                </Bounds>
                <gridHelper args={[10, 10, '#7c858b', '#4b5359']} />
              </Suspense>
            </CharacterTestErrorBoundary>
            <OrbitControls makeDefault />
          </Canvas>
        </section>
      </div>
    </main>
  )
}
