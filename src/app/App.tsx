import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Scene01Operations } from '../game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations'
import {
  Scene02FirstStrike,
  CH01_SC03_TRANSITION_TARGET,
} from '../game/chapters/chapter01/scenes/scene02-first-strike/Scene02FirstStrike'
import { createScene02FirstStrikeAudio } from '../game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeAudio'
import type { Scene02Audio } from '../game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeAudio'

const CharacterTestPage = lazy(() => import('../character-test/CharacterTestPage'))
const FayidAirport500Scene = lazy(() => import('../game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Scene')
  .then(({ FayidAirport500Scene: scene }) => ({ default: scene })))

type SceneSelection = 'play-all' | 'scene01' | 'scene02' | 'fayid500'
type ActiveScene = 'scene01' | 'scene02' | 'scene03-handoff' | 'fayid500'

const appStyle = {
  height: '100dvh',
  position: 'relative',
  width: '100vw',
} as const

const selectorStyle = {
  alignItems: 'center',
  background: 'rgba(24, 22, 18, 0.88)',
  border: '1px solid rgba(193, 165, 111, 0.62)',
  color: '#f1eadb',
  display: 'flex',
  gap: 7,
  left: 18,
  padding: '7px 9px',
  position: 'fixed',
  top: 82,
  zIndex: 20,
} as const

const selectorLabelStyle = {
  color: '#d8c49b',
  font: '12px Tahoma, Arial, sans-serif',
} as const

const selectStyle = {
  background: '#25221b',
  border: '1px solid #73664e',
  color: '#f1eadb',
  font: '12px Tahoma, Arial, sans-serif',
  maxWidth: 188,
  padding: '5px 7px',
} as const

const restartStyle = {
  background: 'transparent',
  border: '1px solid #73664e',
  color: '#f1eadb',
  cursor: 'pointer',
  font: '12px Tahoma, Arial, sans-serif',
  padding: '5px 7px',
} as const

const handoffStyle = {
  alignItems: 'center',
  background: '#171612',
  color: '#f1eadb',
  display: 'flex',
  flexDirection: 'column',
  fontFamily: 'Tahoma, Arial, sans-serif',
  height: '100dvh',
  justifyContent: 'center',
  padding: 24,
  textAlign: 'center',
} as const

export function App() {
  const [selectedMode, setSelectedMode] = useState<SceneSelection>('play-all')
  const [activeScene, setActiveScene] = useState<ActiveScene>('scene01')
  const [scene02Audio, setScene02Audio] = useState<Scene02Audio | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)
  const [runId, setRunId] = useState(0)
  const scene02AudioRef = useRef<Scene02Audio | null>(null)

  const releaseScene02Audio = useCallback(() => {
    const audio = scene02AudioRef.current
    scene02AudioRef.current = null
    if (audio) {
      audio.stopAircraftApproach()
      audio.dispose()
    }
    setScene02Audio(null)
  }, [])

  const startScene01 = useCallback(() => {
    releaseScene02Audio()
    setAudioError(null)
    setRunId((id) => id + 1)
    setActiveScene('scene01')
  }, [releaseScene02Audio])

  const startScene02 = useCallback(() => {
    releaseScene02Audio()
    const audio = createScene02FirstStrikeAudio()
    scene02AudioRef.current = audio
    setScene02Audio(audio)
    setAudioError(null)
    setRunId((id) => id + 1)
    setActiveScene('scene02')
  }, [releaseScene02Audio])

  const startFayid500 = useCallback(() => {
    releaseScene02Audio()
    setAudioError(null)
    setRunId((id) => id + 1)
    setActiveScene('fayid500')
  }, [releaseScene02Audio])

  const launchSelection = useCallback((selection: SceneSelection) => {
    if (selection === 'scene02') {
      startScene02()
    } else if (selection === 'fayid500') {
      startFayid500()
    } else {
      startScene01()
    }
  }, [startFayid500, startScene01, startScene02])

  const onSelectionChange = useCallback((event: ChangeEvent<HTMLSelectElement>) => {
    const selection = event.currentTarget.value
    if (selection !== 'play-all' && selection !== 'scene01' && selection !== 'scene02' && selection !== 'fayid500') return
    setSelectedMode(selection)
    launchSelection(selection)
  }, [launchSelection])

  const finishScene02 = useCallback(() => {
    releaseScene02Audio()
    setActiveScene('scene03-handoff')
  }, [releaseScene02Audio])

  useEffect(() => () => {
    const audio = scene02AudioRef.current
    scene02AudioRef.current = null
    if (audio) {
      audio.stopAircraftApproach()
      audio.dispose()
    }
  }, [])

  if (new URLSearchParams(window.location.search).has('character-test')) {
    return <Suspense fallback={<p>Loading character test…</p>}><CharacterTestPage /></Suspense>
  }

  if (new URLSearchParams(window.location.search).has('fayid-500-preview')) {
    return (
      <main style={{ height: '100dvh', position: 'relative' }}>
        <aside lang="ar" dir="rtl" style={{
          position: 'absolute', top: 10, right: 10, zIndex: 2, maxWidth: 350,
          padding: 12, background: '#fff9ebed', color: '#241f18', font: '14px/1.5 system-ui',
        }}>
          <strong>مطار فايِد 500 — نسخة عمل غير معتمدة</strong>
          <p style={{ margin: '5px 0' }}>اسحبي بالفأرة للدوران واستخدمي العجلة للتقريب.</p>
          <a href="?">العودة إلى اللعبة</a>
        </aside>
        <iframe
          title="معاينة مطار فايِد 500 التجريبية"
          src={`${import.meta.env.BASE_URL}maps/Fayid_Airport_500/Preview/phase7_preview.html?surface-bake2-work=1`}
          style={{ border: 0, display: 'block', height: '100%', width: '100%' }}
        />
      </main>
    )
  }

  if (new URLSearchParams(window.location.search).has('fayid500')) {
    return <Suspense fallback={<p lang="ar" dir="rtl">جارٍ تحميل مطار فايِد 500…</p>}><FayidAirport500Scene /></Suspense>
  }

  return (
    <div style={appStyle}>
      {activeScene === 'fayid500' && (
        <Suspense fallback={<p lang="ar" dir="rtl">جارٍ تحميل مطار فايِد 500…</p>}>
          <FayidAirport500Scene />
        </Suspense>
      )}
      {activeScene === 'scene01' && (
        <Scene01Operations
          key={`scene01-${runId}`}
          onContinueToScene02={startScene02}
          autoAdvanceToScene02={selectedMode === 'play-all'}
        />
      )}
      {activeScene === 'scene02' && scene02Audio && (
        <Scene02FirstStrike
          key={`scene02-${runId}`}
          audio={scene02Audio}
          audioError={audioError}
          onAudioErrorChange={setAudioError}
          onComplete={finishScene02}
          onRestart={startScene02}
        />
      )}
      {activeScene === 'scene03-handoff' && (
        <main lang="ar" dir="rtl" style={handoffStyle}>
          <p dir="ltr" style={{ color: '#d8c49b', letterSpacing: 1.5 }}>
            CH01_SC02_COMPLETE → {CH01_SC03_TRANSITION_TARGET}
          </p>
          <h1>انتهى المشهد الثاني</h1>
          <p>نقطة الانتقال جاهزة إلى المشهد الثالث: «لا أوامر واضحة».</p>
          <p>محتوى المشهد الثالث غير متاح للاختبار حتى يكتمل تنفيذه.</p>
        </main>
      )}
      <div style={selectorStyle}>
        <label htmlFor="chapter01-scene-selector" style={selectorLabelStyle}>
          اختبار المشهد
        </label>
        <select
          id="chapter01-scene-selector"
          value={selectedMode}
          onChange={onSelectionChange}
          style={selectStyle}
        >
          <option value="play-all">تشغيل كل المشاهد — Play All</option>
          <option value="scene01">المشهد 01 — غرفة الانتظار</option>
          <option value="scene02">المشهد 02 — الضربة الأولى</option>
          <option value="fayid500">مطار فايِد 500 — مشهد مستقل</option>
          <option value="scene03" disabled>المشهد 03 — لا أوامر واضحة (غير منفذ)</option>
        </select>
        <button
          type="button"
          style={restartStyle}
          onClick={() => launchSelection(selectedMode)}
          aria-label="إعادة بدء الاختيار الحالي"
        >
          إعادة
        </button>
      </div>
    </div>
  )
}
