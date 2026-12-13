import { OrbitControls } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import { useEffect, useState } from 'react'
import type { Object3D } from 'three'
import { disposeGlbAsset, loadGlbAsset } from './glbAsset'

const ASSET_URL = `${import.meta.env.BASE_URL}assets/models/sprint10/illustrative-earth-bank.glb`

export function AssetPipelinePreview() {
  const [asset, setAsset] = useState<Object3D | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    let loaded: Object3D | null = null
    loadGlbAsset(ASSET_URL).then((scene) => {
      if (!active) {
        disposeGlbAsset(scene)
        return
      }
      loaded = scene
      setAsset(scene)
    }).catch((reason: unknown) => {
      if (active) setError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => {
      active = false
      if (loaded) disposeGlbAsset(loaded)
    }
  }, [])

  return (
    <main style={{ width: '100%', height: '100%', position: 'relative', background: '#d7c8ac' }}>
      <div dir="rtl" lang="ar" style={{
        position: 'absolute', zIndex: 1, top: 16, right: 16, maxWidth: 420,
        padding: 12, borderRadius: 6, background: '#172334', color: '#fff',
        font: '14px/1.6 system-ui, sans-serif',
      }}>
        نموذج ساتر ترابي توضيحي فقط — ليس معلمًا تاريخيًا أو موقعًا حقيقيًا.
        <br />
        اسحبي بالماوس لتدوير المنظر، واستخدمي العجلة للتقريب.
        {error && <div role="alert">تعذر تحميل النموذج: {error}</div>}
        {!asset && !error && <div role="status">جارٍ تحميل النموذج…</div>}
        <a href="/" style={{ display: 'block', color: '#9bd7ff' }}>العودة</a>
      </div>
      <Canvas camera={{ position: [9, 7, 9], fov: 40 }}>
        <ambientLight intensity={1.2} />
        <directionalLight position={[4, 9, 5]} intensity={2} />
        {asset && <primitive object={asset} dispose={null} />}
        <gridHelper args={[16, 16, '#6d6658', '#aba18f']} />
        <axesHelper args={[2]} />
        <OrbitControls target={[2, 0.4, -2]} makeDefault />
      </Canvas>
    </main>
  )
}
