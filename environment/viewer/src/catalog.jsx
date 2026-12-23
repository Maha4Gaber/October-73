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
  {
    id: 'landforms',
    name: 'اختبار التشكيلات الأرضية',
    description: 'تلال وحواف مولّدة للفحص فقط؛ ليست نموذجًا جيولوجيًا أو بيئة إنتاجية.',
    path: 'scenes/landforms-diagnostic.json',
  },
  {
    id: 'water',
    name: 'اختبار الماء والقاع',
    description: 'ماء وقاع مولّدان للفحص فقط؛ ليست أعماقًا مقاسة أو بيئة بحرية مكتملة.',
    path: 'scenes/water-diagnostic.json',
  },
  {
    id: 'road',
    name: 'اختبار الطريق',
    description: 'طريق هندسي يتبع سطحًا تجريبيًا؛ لم تُختبر صلاحيته للمركبات.',
    path: 'scenes/road-diagnostic.json',
  },
  {
    id: 'lod',
    name: 'اختبار وصلات LOD',
    description: 'قطعتا تضاريس مع تبديل دقة تجريبي حسب المسافة؛ ليست بيئة إنتاجية.',
    path: 'scenes/lod-diagnostic.json',
  },
  {
    id: 'lod-grid',
    name: 'اختبار شبكة LOD',
    description: 'تسع قطع بدقات ثابتة مختلفة لفحص الوصلات والزوايا؛ ليست بيئة إنتاجية.',
    path: 'scenes/lod-grid-diagnostic.json',
  },
  {
    id: 'lod-morph',
    name: 'اختبار انتقال LOD',
    description: 'انتقال دوري تجريبي بين دقتين على أربع قطع؛ لا يقلل المثلثات أثناء العرض.',
    path: 'scenes/lod-morph-diagnostic.json',
  },
  {
    id: 'lod-adaptive',
    name: 'اختبار LOD المتكيف',
    description: 'شبكة تجريبية تغير دقة القطع حسب بُعد الكاميرا مع انتقال سلس؛ الأداء غير معتمد.',
    path: 'scenes/lod-adaptive-diagnostic.json',
  },
  {
    id: 'rocks',
    name: 'اختبار الصخور',
    description: 'صخور Rock 07 من Poly Haven برخصة CC0 فوق تضاريس اصطناعية؛ التوزيع توضيحي لا تاريخي.',
    path: 'scenes/rocks-diagnostic.json',
  },
  {
    id: 'sand',
    name: 'اختبار خامة الرمل',
    description: 'رمل مُولّد في Blender على أرض اصطناعية 2048×2048 متر؛ ليس موقعًا أو تضاريس إنتاجية.',
    path: 'scenes/sand-diagnostic.json',
  },
  {
    id: 'dunes',
    name: 'اختبار كثبان اصطناعية',
    description: 'تضاريس كثبان حتمية اصطناعية مع رمل مولّد في Blender؛ ليست تمثيلًا لموقع جغرافي.',
    path: 'scenes/dunes-diagnostic.json',
  },
  {
    id: 'palms',
    name: 'اختبار الرمل والنخيل',
    description: 'نخيل مرخّص على رمل مولّد في Blender؛ توزيع توضيحي لا يثبت نبات موقع تاريخي.',
    path: 'scenes/palm-diagnostic.json',
  },
  {
    id: 'shrubs',
    name: 'اختبار الشجيرات الجافة',
    description: 'شجيرات من جنوب أفريقيا على رمل Blender؛ تجربة عامة وليست نباتًا موثقًا لفايد أو مصر.',
    path: 'scenes/shrub-diagnostic.json',
  },
  {
    id: 'soil-blend',
    name: 'اختبار مزج التربة',
    description: 'مزج خامتين مولّدتين في Blender على أرض اصطناعية 2048×2048 متر؛ التوزيع اصطناعي.',
    path: 'scenes/soil-blend-diagnostic.json',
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
    ['size', 20, 2048],
    ['amplitude', 0, 100],
    ['frequency', 0.0001, 1],
  ]) {
    if (!Number.isFinite(value[key]) || value[key] < min || value[key] > max) {
      throw new Error(`قيمة ${key} غير صالحة.`)
    }
  }
  if (typeof value.color !== 'string' || !/^#[0-9a-f]{6}$/i.test(value.color)) {
    throw new Error('لون المشهد غير صالح.')
  }
  if (value.kind !== undefined && !['landforms', 'water', 'road', 'lod', 'lod-grid', 'lod-morph', 'lod-adaptive', 'rocks', 'sand', 'dunes', 'palms', 'shrubs', 'soil-blend'].includes(value.kind)) {
    throw new Error('نوع سطح المشهد غير مدعوم.')
  }
  if (['landforms', 'water', 'road', 'lod', 'lod-grid', 'lod-morph', 'lod-adaptive', 'rocks', 'sand', 'dunes', 'palms', 'shrubs', 'soil-blend'].includes(value.kind) &&
      (!Number.isInteger(value.seed) || value.seed < 0 || value.seed > 0xffffffff)) {
    throw new Error('بذرة التشكيلات الأرضية غير صالحة.')
  }
  const scene = {
    size: value.size,
    amplitude: value.amplitude,
    frequency: value.frequency,
    color: value.color,
  }
  if (['sand', 'dunes', 'palms', 'shrubs', 'soil-blend'].includes(value.kind)) {
    if (!Number.isFinite(value.extentMeters) || value.extentMeters !== value.size * 2) {
      throw new Error('امتداد مشهد التربة بالمتر غير متسق.')
    }
    scene.extentMeters = value.extentMeters
  }
  if (['landforms', 'water', 'road', 'lod', 'lod-grid', 'lod-morph', 'lod-adaptive', 'rocks', 'sand', 'dunes', 'palms', 'shrubs', 'soil-blend'].includes(value.kind)) {
    scene.kind = value.kind
    scene.seed = value.seed
  }
  if (value.kind === 'water') {
    if (!Number.isFinite(value.waterLevel) || value.waterLevel < -10 || value.waterLevel > 10) {
      throw new Error('مستوى الماء غير صالح.')
    }
    scene.waterLevel = value.waterLevel
  }
  return scene
}

export async function loadSceneData(path, options) {
  const url = resolveSceneUrl(options.base, path, options.origin)
  const response = await (options.fetchImpl ?? fetch)(url, { signal: options.signal })
  if (!response.ok) {
    throw new Error(`تعذر تحميل بيانات المشهد (${response.status}).`)
  }
  return validateScene(await response.json())
}
