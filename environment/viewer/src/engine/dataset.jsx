import { sha256 } from '../digest.jsx'

const SAFE_PATH = /^(?:[a-z0-9][a-z0-9_.-]*\/)*[a-z0-9][a-z0-9_.-]*\.(?:json|bin|png|glb)$/i

export function resolveLibraryUrl(base, origin, relativePath) {
  if (typeof relativePath !== 'string' || !SAFE_PATH.test(relativePath) || relativePath.includes('..')) {
    throw new Error(`مسار غير مسموح داخل المكتبة: ${relativePath}`)
  }
  const root = new URL(base, origin)
  if (root.origin !== origin || !root.pathname.endsWith('/')) throw new Error('عنوان المكتبة الأساسي غير صالح.')
  const url = new URL(relativePath, root)
  if (url.origin !== origin || !url.pathname.startsWith(root.pathname)) throw new Error('الملف خارج مكتبة البيئات.')
  return url.href
}

export async function fetchJson(url, { signal, fetchImpl = fetch } = {}) {
  const response = await fetchImpl(url, { signal })
  if (!response.ok) throw new Error(`تعذر تحميل ${url} (${response.status}).`)
  return response.json()
}

export async function fetchVerified(url, record, { signal, fetchImpl = fetch, verify = true } = {}) {
  const response = await fetchImpl(url, { signal })
  if (!response.ok) throw new Error(`تعذر تحميل ${url} (${response.status}).`)
  const data = await response.arrayBuffer()
  if (record) {
    if (data.byteLength !== record.bytes) throw new Error(`حجم الملف ${record.path} غير مطابق للبيان.`)
    if (verify && await sha256(data) !== record.sha256) throw new Error(`بصمة الملف ${record.path} غير مطابقة.`)
  }
  return data
}

const isFiniteNumber = (value) => typeof value === 'number' && Number.isFinite(value)

export function validateManifest(manifest) {
  const fail = (message) => { throw new Error(`بيان البيئة غير صالح: ${message}`) }
  if (!manifest || typeof manifest !== 'object') fail('ليس كائنًا')
  if (manifest.schemaVersion !== 1) fail('إصدار schema غير مدعوم')
  if (typeof manifest.id !== 'string' || !/^[a-z0-9-]+$/.test(manifest.id)) fail('المعرف')
  if (typeof manifest.version !== 'string' || !/^\d+\.\d+\.\d+$/.test(manifest.version)) fail('الإصدار')
  if (!['master', 'variant', 'region'].includes(manifest.kind)) fail('النوع')
  for (const key of ['extentMeters', 'spacingMeters', 'tileCells', 'levels']) {
    if (!isFiniteNumber(manifest[key]) || manifest[key] <= 0) fail(key)
  }
  const cells = manifest.extentMeters / manifest.spacingMeters
  const tiles = cells / manifest.tileCells
  if (!Number.isInteger(cells) || !Number.isInteger(tiles) || (tiles & (tiles - 1)) !== 0 ||
      manifest.levels !== Math.log2(tiles) + 1) fail('الأبعاد لا تطابق هرم البلاطات')
  const height = manifest.height
  if (!height || !isFiniteNumber(height.min) || !isFiniteNumber(height.max) || height.max <= height.min ||
      height.encoding !== 'uint16-le') fail('ترميز الارتفاع')
  if (!Array.isArray(manifest.layers) || manifest.layers.length < 1 || manifest.layers.length > 8 ||
      manifest.layers.some((layer, index) => layer.index !== index || typeof layer.material !== 'string' ||
        !isFiniteNumber(layer.tileMeters) || layer.tileMeters <= 0)) fail('طبقات الخامات')
  if (!manifest.rasters || !Number.isInteger(manifest.rasters.size) || manifest.rasters.size < 2) fail('الخرائط')
  if (manifest.seaLevel !== null && !isFiniteNumber(manifest.seaLevel)) fail('مستوى البحر')
  const instances = manifest.instances
  if (!instances || instances.stride !== 6 || !Number.isInteger(instances.count) ||
      !Array.isArray(instances.cells) || instances.cells.length !== instances.cellsPerSide ** 2 ||
      !Array.isArray(instances.types)) fail('العناصر')
  if (!Array.isArray(manifest.files) || manifest.files.some((file) =>
    typeof file.path !== 'string' || !SAFE_PATH.test(file.path) || !Number.isInteger(file.bytes) ||
    typeof file.sha256 !== 'string' || !/^[0-9a-f]{64}$/.test(file.sha256))) fail('قائمة الملفات')
  return manifest
}

export async function loadEnvironmentIndex(options) {
  const url = resolveLibraryUrl(options.base, options.origin, 'environments/index.json')
  const supplementalUrls = ['v4', 'v5'].map((version) =>
    resolveLibraryUrl(options.base, options.origin, `environments/index-modern-urban-${version}.json`))
  const [index, ...supplemental] = await Promise.all([
    fetchJson(url, options),
    ...supplementalUrls.map((item) => fetchJson(item, options).catch((error) => {
      console.warn(`Supplemental environment index unavailable: ${item}`, error)
      return null
    })),
  ])
  if (index.schemaVersion !== 1 || !Array.isArray(index.environments)) throw new Error('فهرس البيئات غير صالح.')
  const modern = supplemental.map((extra, i) => {
    if (!extra) return null
    if (extra.schemaVersion !== 1 || !Array.isArray(extra.environments)) {
      throw new Error('فهرس المدينة الحديثة غير صالح.')
    }
    const entry = extra.environments.find((item) => item.id === `modern-urban-master-v${i + 4}`)
    if (!entry) throw new Error('المدينة الحديثة التجريبية غير موجودة في فهرسها.')
    return entry
  }).filter(Boolean)
  return [...index.environments.filter((entry) => !modern.some((item) => item.id === entry.id)), ...modern]
}

export async function openDataset(id, options) {
  if (!/^[a-z0-9-]+$/.test(id)) throw new Error('معرف البيئة غير صالح.')
  const prefix = `environments/${id}/`
  const manifest = validateManifest(
    await fetchJson(resolveLibraryUrl(options.base, options.origin, `${prefix}manifest.json`), options))
  if (manifest.id !== id) throw new Error('معرف البيان لا يطابق المجلد.')
  const records = new Map(manifest.files.map((file) => [file.path, file]))
  const fetchFile = (path, extra = {}) => {
    const record = records.get(path)
    if (!record) return Promise.reject(new Error(`الملف ${path} غير مدرج في بيان ${id}.`))
    return fetchVerified(resolveLibraryUrl(options.base, options.origin, prefix + path), record,
      { ...options, ...extra })
  }
  const fetchJsonFile = async (path, extra = {}) =>
    JSON.parse(new globalThis.TextDecoder().decode(await fetchFile(path, extra)))
  return { id, manifest, records, fetchFile, fetchJsonFile }
}
