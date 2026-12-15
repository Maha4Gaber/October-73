import { lazy, Suspense } from 'react'

const CharacterTestPage = lazy(() => import('../character-test/CharacterTestPage'))

export function App() {
  if (new URLSearchParams(window.location.search).has('character-test')) {
    return <Suspense fallback={<p>Loading character test…</p>}><CharacterTestPage /></Suspense>
  }

  return (
    <main
      lang="ar"
      dir="rtl"
      style={{
        alignItems: 'center',
        background: '#171512',
        color: '#eee7d8',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: 'sans-serif',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '2rem',
        textAlign: 'center',
      }}
    >
      <h1>المشهد السابق محفوظ في الأرشيف</h1>
      <p>سيُبنى المشهد الجديد من البداية وفق الخطة المعتمدة.</p>
    </main>
  )
}
