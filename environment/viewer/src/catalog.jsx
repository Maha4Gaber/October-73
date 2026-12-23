export const scenes = [
  {
    id: 'mesh',
    name: 'اختبار الهندسة',
    description: 'سطح مولّد للفحص فقط؛ ليس تضاريس إنتاجية أو موقعًا حقيقيًا.',
    path: 'scenes/mesh-diagnostic.json',
  },
  {
    id: 'material',
    name: 'اختبار الخامة',
    description: 'سطح تجريبي ثانٍ لمقارنة الخشونة والارتفاع.',
    path: 'scenes/material-diagnostic.json',
  },
]

export function resolveSceneUrl(base, relativePath, origin) {
  if (!/^scenes\/[a-z0-9-]+\.json$/.test(relativePath)) {
    throw new Error('مسار المشهد غير مسموح.')
  }
  const root = new URL(base, origin)
  if (root.origin !== origin || !root.pathname.endsWith('/')) {
    throw new Error('عنوان المكتبة الأساسي غير صالح.')
  }
  const url = new URL(relativePath, root)
  if (url.origin !== origin || !url.pathname.startsWith(root.pathname)) {
    throw new Error('المشهد خارج مكتبة المعاينة.')
  }
  return url.href
}

export function validateScene(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('بيانات المشهد ليست كائنًا صالحًا.')
  }
  if (value.schemaVersion !== 1) {
    throw new Error('إصدار بيانات المشهد غير مدعوم.')
  }
  for (const [key, min, max] of [
    ['size', 20, 200],
    ['amplitude', 0, 10],
    ['frequency', 0.01, 1],
  ]) {
    if (!Number.isFinite(value[key]) || value[key] < min || value[key] > max) {
      throw new Error(`قيمة ${key} غير صالحة.`)
    }
  }
  if (typeof value.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(value.color)) {
    throw new Error('لون المشهد غير صالح.')
  }
  return {
    size: value.size,
    amplitude: value.amplitude,
    frequency: value.frequency,
    color: value.color,
  }
}

export async function loadSceneData(path, options) {
  const url = resolveSceneUrl(options.base, path, options.origin)
  const response = await (options.fetchImpl ?? fetch)(url, { signal: options.signal })
  if (!response.ok) {
    throw new Error(`تعذر تحميل بيانات المشهد (${response.status}).`)
  }
  return validateScene(await response.json())
}
