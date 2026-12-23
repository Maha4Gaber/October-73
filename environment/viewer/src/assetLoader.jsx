import * as THREE from 'three'
import { sha256 } from './digest.jsx'

export function resolveAssetRoot(base, assetPath, origin) {
  if (!/^assets\/[a-z0-9-]+\/$/.test(assetPath)) throw new Error('مسار الأصل غير مسموح.')
  const viewer = new URL(base, origin)
  if (viewer.origin !== origin || !viewer.pathname.endsWith('/')) throw new Error('عنوان العارض غير صالح.')
  const root = new URL(assetPath, viewer)
  if (root.origin !== origin || !root.pathname.startsWith(viewer.pathname)) throw new Error('الأصل خارج مكتبة المعاينة.')
  return root
}

export function validateAssetManifest(value) {
  if (!value || value.schemaVersion !== 1 || typeof value.id !== 'string' || !/^[a-z0-9-]+$/.test(value.id) ||
      typeof value.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(value.version) || typeof value.entrypoint !== 'string' ||
      !Array.isArray(value.files) || value.files.length < 1 || value.files.length > 32) {
    throw new Error('بيانات الأصل غير مدعومة.')
  }
  const paths = new Set()
  let total = 0
  for (const file of value.files) {
    if (!file || typeof file.path !== 'string' ||
        !/^(?:textures\/)?[a-z0-9_]+\.(?:gltf|glb|bin|jpg|png|exr)$/.test(file.path) ||
        paths.has(file.path) || !Number.isInteger(file.bytes) || file.bytes < 1 || file.bytes > 20 * 1024 * 1024 ||
        typeof file.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(file.sha256)) {
      throw new Error('ملفات الأصل أو بصماتها غير صالحة.')
    }
    paths.add(file.path)
    total += file.bytes
  }
  const validEntry = value.kind === 'textures' ? /\.(?:jpg|png)$/.test(value.entrypoint)
    : value.kind === undefined && /\.(?:gltf|glb)$/.test(value.entrypoint)
  if (!paths.has(value.entrypoint) || !validEntry || total > 40 * 1024 * 1024) {
    throw new Error('نقطة دخول الأصل أو حجمه غير صالح.')
  }
  return value
}

export async function readVerifiedAsset(assetPath, { base, origin, signal, fetchImpl = fetch }) {
  const root = resolveAssetRoot(base, assetPath, origin)
  const response = await fetchImpl(new URL('manifest.json', root), { signal })
  if (!response.ok) throw new Error(`تعذر تحميل بيانات الأصل: ${response.status}`)
  const manifest = validateAssetManifest(await response.json())
  const files = new Map()
  for (const file of manifest.files) {
    const url = new URL(file.path, root)
    const result = await fetchImpl(url, { signal })
    if (!result.ok) throw new Error(`ملف الأصل ${file.path} غير متاح: ${result.status}`)
    const data = await result.arrayBuffer()
    if (data.byteLength !== file.bytes || await sha256(data) !== file.sha256) {
      throw new Error(`بصمة ملف الأصل ${file.path} غير مطابقة.`)
    }
    files.set(url.href, data)
  }
  return { root, manifest, files }
}

export async function loadVerifiedGltf(assetPath, options) {
  const { root, manifest, files } = await readVerifiedAsset(assetPath, options)
  if (manifest.kind === 'textures') throw new Error('الأصل ليس نموذج glTF.')
  const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
  const manager = new THREE.LoadingManager()
  const urls = new Map()
  try {
    const isGlb = manifest.entrypoint.endsWith('.glb')
    for (const [url, buffer] of files) {
      const type = url.endsWith('.jpg') ? 'image/jpeg'
        : url.endsWith('.png') ? 'image/png' : 'application/octet-stream'
      urls.set(url, URL.createObjectURL(new globalThis.Blob([buffer], { type })))
    }
    manager.setURLModifier((url) => {
      if (isGlb && url.startsWith('blob:')) return url
      const resolved = new URL(url, root).href
      if (!urls.has(resolved)) throw new Error(`مرجع أصل غير مسموح: ${resolved}`)
      return urls.get(resolved)
    })
    const data = files.get(new URL(manifest.entrypoint, root).href)
    const input = isGlb ? data : new globalThis.TextDecoder().decode(data)
    return await new GLTFLoader(manager).parseAsync(input, root.href)
  } finally {
    urls.forEach((url) => URL.revokeObjectURL(url))
  }
}
