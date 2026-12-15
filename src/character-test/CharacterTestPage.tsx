import { Bounds, OrbitControls } from '@react-three/drei'
import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { AnimationMixer } from 'three'
import type { AnimationAction, AnimationClip, Group } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import './character-test.css'

const MODEL_URL = `${import.meta.env.BASE_URL}assets/models/Characters/Meshy_AI_Desert_Sentry_20261215_animate.glb`

function AnimatedModel({ scene, mixer, playing, speed, onTick }: {
  scene: Group
  mixer: AnimationMixer
  playing: boolean
  speed: number
  onTick: () => void
}) {
  useFrame((_, delta) => {
    if (playing) mixer.update(delta * speed)
    onTick()
  })

  return <primitive object={scene} />
}

function Viewer({ model }: { model: GLTF }) {
  const [selected, setSelected] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [speed, setSpeed] = useState(1)
  const mixer = useMemo(() => new AnimationMixer(model.scene), [model.scene])
  const action = useRef<AnimationAction | null>(null)
  const progress = useRef<HTMLInputElement>(null)
  const timeLabel = useRef<HTMLOutputElement>(null)
  const clip: AnimationClip | undefined = model.animations[selected]

  useEffect(() => {
    if (!clip) return
    const current = mixer.clipAction(clip)
    action.current = current
    current.reset().play()
    mixer.update(0)
    return () => {
      current.stop()
      action.current = null
    }
  }, [clip, mixer])

  function seek(value: number) {
    if (!action.current) return
    action.current.time = value
    mixer.update(0)
  }

  function updateProgress() {
    if (action.current && progress.current && timeLabel.current) {
      progress.current.value = String(action.current.time)
      timeLabel.current.value = `${action.current.time.toFixed(2)} / ${action.current.getClip().duration.toFixed(2)} s`
    }
  }

  return (
    <main className="character-test" dir="rtl">
      <header>
        <div>
          <h1>اختبار الشخصية والحركات</h1>
          <p>اسحبي لتدوير العرض، واستخدمي عجلة الفأرة للتقريب.</p>
        </div>
        <a href={import.meta.env.BASE_URL}>العودة إلى اللعبة</a>
      </header>
      <div className="character-test-layout">
        <section className="character-test-canvas" aria-label="عرض الشخصية ثلاثي الأبعاد">
          <Canvas camera={{ position: [3, 2, 3], fov: 40 }} dpr={[1, 2]}>
            <color attach="background" args={['#272c31']} />
            <ambientLight intensity={1.5} />
            <directionalLight position={[4, 8, 5]} intensity={3} />
            <directionalLight position={[-4, 3, -5]} intensity={1.5} />
            <Bounds fit clip observe margin={1.35}>
              <AnimatedModel scene={model.scene} mixer={mixer} playing={playing} speed={speed} onTick={updateProgress} />
            </Bounds>
            <OrbitControls makeDefault />
            <gridHelper args={[10, 10, '#7c858b', '#4b5359']} />
          </Canvas>
        </section>
        <aside className="character-test-controls">
          <h2>الحركات ({model.animations.length})</h2>
          {clip ? (
            <>
              <label htmlFor="clip">اختاري الحركة</label>
              <select id="clip" value={selected} onChange={(event) => setSelected(Number(event.target.value))}>
                {model.animations.map((item, index) => (
                  <option value={index} key={item.uuid}>{index + 1}. {item.name || `Clip ${index + 1}`} ({item.duration.toFixed(2)} s)</option>
                ))}
              </select>
              <div className="character-test-buttons">
                <button type="button" onClick={() => setPlaying(!playing)}>{playing ? 'إيقاف مؤقت' : 'تشغيل'}</button>
                <button type="button" onClick={() => seek(0)}>إعادة للبداية</button>
              </div>
              <label htmlFor="progress">موضع الحركة</label>
              <input ref={progress} id="progress" type="range" min="0" max={clip.duration} step="0.001" defaultValue="0" onChange={(event) => seek(Number(event.target.value))} />
              <output ref={timeLabel} htmlFor="progress" dir="ltr">0.00 / {clip.duration.toFixed(2)} s</output>
              <label htmlFor="speed">السرعة: {speed.toFixed(2)}×</label>
              <input id="speed" type="range" min="0.25" max="2" step="0.25" value={speed} onChange={(event) => setSpeed(Number(event.target.value))} />
              <p>تتكرر الحركة تلقائيًا. يمكن إيقافها مؤقتًا وتحريك شريط الوقت لفحص الوضعيات.</p>
            </>
          ) : <p role="status">لا توجد حركات في الملف.</p>}
          <p className="character-test-note">عرض محلي للاختبار فقط. الترخيص والدقة التاريخية غير متحققين؛ لا يثبت العرض جاهزية النموذج للإنتاج.</p>
        </aside>
      </div>
    </main>
  )
}

export default function CharacterTestPage() {
  const [model, setModel] = useState<GLTF | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    new GLTFLoader().load(
      MODEL_URL,
      (loaded) => { if (active) setModel(loaded) },
      undefined,
      (failure) => {
        console.error('Character GLB failed to load:', failure)
        if (active) setError(failure instanceof Error ? failure.message : String(failure))
      },
    )
    return () => { active = false }
  }, [])

  if (error) return <main className="character-test" dir="rtl"><h1>تعذر تحميل ملف الشخصية</h1><p role="alert">{error}</p><p>{MODEL_URL}</p><a href={import.meta.env.BASE_URL}>العودة إلى اللعبة</a></main>
  if (!model) return <main className="character-test" dir="rtl"><p role="status">جارٍ تحميل ملف الشخصية…</p></main>
  return <Viewer model={model} />
}
