import { lazy, Suspense } from 'react'
import { Scene01TheWait } from '../game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait'

const CharacterTestPage = lazy(() => import('../character-test/CharacterTestPage'))

export function App() {
  if (new URLSearchParams(window.location.search).has('character-test')) {
    return <Suspense fallback={<p>Loading character test…</p>}><CharacterTestPage /></Suspense>
  }

  return <Scene01TheWait alternative />
}
