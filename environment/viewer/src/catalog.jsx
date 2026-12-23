export const sceneCategories = [
  { id: 'variants', name: 'تشكيلات البيئة' },
  { id: 'materials', name: 'خامات التضاريس' },
  { id: 'soil', name: 'أنواع التربة' },
  { id: 'rocks', name: 'الصخور — عينة نموذج' },
  { id: 'vegetation', name: 'النباتات' },
  { id: 'details', name: 'تفاصيل السطح — غير متاحة' },
  { id: 'roads', name: 'الطرق' },
  { id: 'weather', name: 'الطقس والأجواء — غير متاحة' },
  { id: 'tests', name: 'مشاهد الاختبار' },
]

export const scenes = [
  {
    id: 'mesh',
    category: 'tests',
    name: 'اختبار الهندسة',
    description: 'سطح مولّد للفحص فقط؛ ليس تضاريس إنتاجية أو موقعًا حقيقيًا.',
    path: 'scenes/mesh-diagnostic.json',
  },
  {
    id: 'material',
    category: 'materials',
    name: 'اختبار الخامة',
    description: 'سطح تجريبي ثانٍ لمقارنة الخشونة والارتفاع.',
    path: 'scenes/material-diagnostic.json',
  },
  {
    id: 'landforms',
    category: 'variants',
    name: 'اختبار التشكيلات الأرضية',
    description: 'تلال وحواف مولّدة للفحص فقط؛ ليست نموذجًا جيولوجيًا أو بيئة إنتاجية.',
    path: 'scenes/landforms-diagnostic.json',
  },
  {
    id: 'water',
    category: 'tests',
    name: 'اختبار الماء والقاع',
    description: 'ماء وقاع مولّدان للفحص فقط؛ ليست أعماقًا مقاسة أو بيئة بحرية مكتملة.',
    path: 'scenes/water-diagnostic.json',
  },
  {
    id: 'road',
    category: 'roads',
    name: 'اختبار الطريق',
    description: 'طريق هندسي يتبع سطحًا تجريبيًا؛ لم تُختبر صلاحيته للمركبات.',
    path: 'scenes/road-diagnostic.json',
  },
  {
    id: 'lod',
    category: 'tests',
    name: 'اختبار وصلات LOD',
    description: 'قطعتا تضاريس مع تبديل دقة تجريبي حسب المسافة؛ ليست بيئة إنتاجية.',
    path: 'scenes/lod-diagnostic.json',
  },
  {
    id: 'lod-grid',
    category: 'tests',
    name: 'اختبار شبكة LOD',
    description: 'تسع قطع بدقات ثابتة مختلفة لفحص الوصلات والزوايا؛ ليست بيئة إنتاجية.',
    path: 'scenes/lod-grid-diagnostic.json',
  },
  {
    id: 'lod-morph',
    category: 'tests',
    name: 'اختبار انتقال LOD',
    description: 'انتقال دوري تجريبي بين دقتين على أربع قطع؛ لا يقلل المثلثات أثناء العرض.',
    path: 'scenes/lod-morph-diagnostic.json',
  },
  {
    id: 'lod-adaptive',
    category: 'tests',
    name: 'اختبار LOD المتكيف',
    description: 'شبكة تجريبية تغير دقة القطع حسب بُعد الكاميرا مع انتقال سلس؛ الأداء غير معتمد.',
    path: 'scenes/lod-adaptive-diagnostic.json',
  },
  {
    id: 'rocks',
    category: 'rocks',
    name: 'اختبار الصخور',
    description: 'صخور Rock 07 من Poly Haven برخصة CC0 فوق تضاريس اصطناعية؛ التوزيع توضيحي لا تاريخي.',
    path: 'scenes/rocks-diagnostic.json',
  },
  {
    id: 'sand',
    category: 'materials',
    name: 'اختبار خامة الرمل',
    description: 'رمل مُولّد في Blender على أرض اصطناعية 2048×2048 متر؛ ليس موقعًا أو تضاريس إنتاجية.',
    path: 'scenes/sand-diagnostic.json',
  },
  {
    id: 'dunes',
    category: 'variants',
    name: 'اختبار كثبان اصطناعية',
    description: 'تضاريس كثبان حتمية اصطناعية مع رمل مولّد في Blender؛ ليست تمثيلًا لموقع جغرافي.',
    path: 'scenes/dunes-diagnostic.json',
  },
  {
    id: 'desert-master',
    category: 'variants',
    name: 'صحراء كبيرة تجريبية — 4 كم',
    description: 'تضاريس اصطناعية 4096×4096 متر للتجربة؛ ليست Master Environment إنتاجية.',
    path: 'scenes/desert-master-diagnostic.json',
  },
  {
    id: 'palms',
    category: 'vegetation',
    name: 'اختبار الرمل والنخيل',
    description: 'نخيل مرخّص على رمل مولّد في Blender؛ توزيع توضيحي لا يثبت نبات موقع تاريخي.',
    path: 'scenes/palm-diagnostic.json',
  },
  {
    id: 'shrubs',
    category: 'vegetation',
    name: 'اختبار الشجيرات الجافة',
    description: 'شجيرات من جنوب أفريقيا على رمل Blender؛ تجربة عامة وليست نباتًا موثقًا لفايد أو مصر.',
    path: 'scenes/shrub-diagnostic.json',
  },
  {
    id: 'soil-blend',
    category: 'soil',
    name: 'اختبار مزج التربة',
    description: 'مزج خامتين مولّدتين في Blender على أرض اصطناعية 2048×2048 متر؛ التوزيع اصطناعي.',
    path: 'scenes/soil-blend-diagnostic.json',
  },
]

export function scenesInCategory(category) {
  if (!sceneCategories.some((item) => item.id === category)) {
    throw new Error('فئة المشهد غير معروفة.')
  }
  return scenes.filter((item) => item.category === category)
}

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
  if (value.kind !== undefined && !['landforms', 'water', 'road', 'lod', 'lod-grid', 'lod-morph', 'lod-adaptive', 'rocks', 'sand', 'dunes', 'desert-master', 'palms', 'shrubs', 'soil-blend'].includes(value.kind)) {
    throw new Error('نوع سطح المشهد غير مدعوم.')
  }
  if (['landforms', 'water', 'road', 'lod', 'lod-grid', 'lod-morph', 'lod-adaptive', 'rocks', 'sand', 'dunes', 'desert-master', 'palms', 'shrubs', 'soil-blend'].includes(value.kind) &&
      (!Number.isInteger(value.seed) || value.seed < 0 || value.seed > 0xffffffff)) {
    throw new Error('بذرة التشكيلات الأرضية غير صالحة.')
  }
  const scene = {
    size: value.size,
    amplitude: value.amplitude,
    frequency: value.frequency,
    color: value.color,
  }
  if (['sand', 'dunes', 'desert-master', 'palms', 'shrubs', 'soil-blend'].includes(value.kind)) {
    if (!Number.isFinite(value.extentMeters) || value.extentMeters !== value.size * 2) {
      throw new Error('امتداد مشهد التربة بالمتر غير متسق.')
    }
    scene.extentMeters = value.extentMeters
  }
  if (['landforms', 'water', 'road', 'lod', 'lod-grid', 'lod-morph', 'lod-adaptive', 'rocks', 'sand', 'dunes', 'desert-master', 'palms', 'shrubs', 'soil-blend'].includes(value.kind)) {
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
