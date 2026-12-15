import { lazy, Suspense, useCallback, useState } from 'react'
import { Scene01Operations } from '../game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations'
import {
  Scene02FirstStrike,
  CH01_SC03_TRANSITION_TARGET,
} from '../game/chapters/chapter01/scenes/scene02-first-strike/Scene02FirstStrike'
import { createScene02FirstStrikeAudio } from '../game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeAudio'
import type { Scene02Audio } from '../game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeAudio'

const CharacterTestPage = lazy(() => import('../character-test/CharacterTestPage'))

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

const buttonStyle = {
  background: 'transparent',
  border: '1px solid #c1a56f',
  color: '#f1eadb',
  cursor: 'pointer',
  font: 'inherit',
  marginTop: 24,
  padding: '10px 20px',
} as const

export function App() {
  const [activeScene, setActiveScene] = useState<'scene01' | 'scene02' | 'scene03-handoff'>('scene01')
  const [scene02Audio, setScene02Audio] = useState<Scene02Audio | null>(null)
  const [audioError, setAudioError] = useState<string | null>(null)

  const startScene02 = useCallback(() => {
    const audio = createScene02FirstStrikeAudio()
    setScene02Audio(audio)
    setAudioError(null)
    void audio.activate()
      .then(() => audio.playRoomAmbience())
      .catch((reason: unknown) => {
        const message = reason instanceof Error ? reason.message : String(reason)
        setAudioError(`تعذر تشغيل الصوت: ${message}`)
      })
    setActiveScene('scene02')
  }, [])

  const finishScene02 = useCallback(() => {
    setScene02Audio(null)
    setActiveScene('scene03-handoff')
  }, [])

  if (new URLSearchParams(window.location.search).has('character-test')) {
    return <Suspense fallback={<p>Loading character test…</p>}><CharacterTestPage /></Suspense>
  }
  if (activeScene === 'scene02' && scene02Audio) {
    return (
      <Scene02FirstStrike
        audio={scene02Audio}
        audioError={audioError}
        onAudioErrorChange={setAudioError}
        onComplete={finishScene02}
      />
    )
  }
  if (activeScene === 'scene03-handoff') {
    return (
      <main lang="ar" dir="rtl" style={handoffStyle}>
        <p dir="ltr" style={{ color: '#d8c49b', letterSpacing: 1.5 }}>
          CH01_SC02_COMPLETE → {CH01_SC03_TRANSITION_TARGET}
        </p>
        <h1>انتهى المشهد الثاني</h1>
        <p>نقطة الانتقال جاهزة إلى المشهد الثالث: «لا أوامر واضحة».</p>
        <p>لم يبدأ محتوى المشهد الثالث؛ يحتاج إلى مواصفته الخاصة قبل تنفيذه.</p>
        <button type="button" style={buttonStyle} onClick={startScene02}>إعادة المشهد الثاني</button>
      </main>
    )
  }
  return <Scene01Operations onContinueToScene02={startScene02} />
}
