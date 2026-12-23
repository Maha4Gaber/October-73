import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export async function exportAndCheckTerrainRegion(region) {
  const buffer = await new GLTFExporter().parseAsync(region.group, { binary: true })
  if (!(buffer instanceof ArrayBuffer) || !buffer.byteLength) {
    throw new Error('لم يُنتج المصدّر ملف GLB صالحًا.')
  }
  const gltf = await new GLTFLoader().parseAsync(buffer, '')
  const importedMeshes = []
  gltf.scene.traverse((object) => {
    if (object.isMesh) importedMeshes.push(object)
  })
  try {
    if (importedMeshes.length !== 1) throw new Error('عدد أسطح GLB المعاد استيراده غير متوقع.')
    const original = region.group.children[0]
    const imported = importedMeshes[0]
    for (const name of ['position', 'normal', 'uv']) {
      const before = original.geometry.getAttribute(name)
      const after = imported.geometry.getAttribute(name)
      if (!after || after.count !== before.count || after.itemSize !== before.itemSize) {
        throw new Error(`بيانات ${name} مفقودة بعد إعادة الاستيراد.`)
      }
      for (let i = 0; i < before.array.length; i += 1) {
        if (Math.abs(before.array[i] - after.array[i]) > 0.0001) {
          throw new Error(`بيانات ${name} تغيرت بعد إعادة الاستيراد.`)
        }
      }
    }
    for (const name of ['map', 'normalMap', 'roughnessMap']) {
      if (original.material[name] && !imported.material[name]?.isTexture) {
        throw new Error(`الخريطة ${name} مفقودة بعد إعادة الاستيراد.`)
      }
    }
    const metadata = gltf.scene.getObjectByName(region.group.name)?.userData
    if (!metadata || Object.entries(region.group.userData).some(([key, value]) =>
      JSON.stringify(metadata[key]) !== JSON.stringify(value))) {
      throw new Error('بيانات الإحداثيات مفقودة أو تغيرت بعد إعادة الاستيراد.')
    }
  } finally {
    const textures = new Set()
    for (const mesh of importedMeshes) {
      mesh.geometry.dispose()
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        for (const value of Object.values(material)) {
          if (value?.isTexture) textures.add(value)
        }
        material.dispose()
      }
    }
    for (const texture of textures) {
      texture.dispose()
      if (typeof texture.image?.close === 'function') texture.image.close()
    }
  }
  return buffer
}
