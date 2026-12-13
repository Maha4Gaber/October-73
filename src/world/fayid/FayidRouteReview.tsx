import { useState } from 'react'
import {
  FAYID_FACILITIES,
  FAYID_PERIMETER_BOUNDS,
  FAYID_WALK_BOUNDS,
} from './FayidMasterplan'
import { createFayidRouteReviewData, FAYID_REVIEW_ROUTES, FAYID_ROUTE_SOURCE } from './FayidRouteReviewData'

const routeColors = {
  'vehicle-road': '#325a93',
  'pedestrian-path': '#954e17',
  taxiway: '#444852',
} as const

export function FayidRouteReview() {
  const [selectedId, setSelectedId] = useState(FAYID_REVIEW_ROUTES[0].id)
  const [downloadError, setDownloadError] = useState<string | null>(null)
  const selected = FAYID_REVIEW_ROUTES.find(({ id }) => id === selectedId)
  if (!selected) throw new Error(`Unknown Fayid review route: ${selectedId}`)

  function downloadRoutes() {
    setDownloadError(null)
    try {
      const blob = new Blob([JSON.stringify(createFayidRouteReviewData(), null, 2)], {
        type: 'application/json',
      })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = 'fayid-fictional-local-routes.json'
      document.body.append(link)
      link.click()
      link.remove()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : String(error))
    }
  }

  return (
    <main style={{
      minHeight: '100%', overflow: 'auto', boxSizing: 'border-box', padding: 18,
      background: '#eee8db', color: '#202830', font: '14px/1.5 system-ui, sans-serif',
    }}>
      <header dir="rtl" lang="ar">
        <h1 style={{ margin: '0 0 6px', fontSize: 22 }}>مراجعة مسارات Fayid</h1>
        <p style={{ margin: '0 0 12px' }}>
          خريطة تقنية للتخطيط الخيالي الحالي فقط؛ ليست خريطة تاريخية أو إحداثيات طرق حقيقية.
          الأزرق للسيارات، والبني للمشاة، والرمادي للطائرات.
        </p>
        <a href="/">العودة</a>
        {' · '}
        <button type="button" onClick={downloadRoutes}>تنزيل بيانات المسارات المحلية</button>
        {downloadError && <p role="alert">تعذر تنزيل البيانات: {downloadError}</p>}
      </header>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, marginTop: 16 }}>
        <svg
          role="img"
          aria-label="خريطة الطرق الخيالية والمباني وحدود الحركة"
          viewBox="-680 -480 1320 960"
          style={{ flex: '1 1 660px', minWidth: 0, background: '#f6f1e4', border: '1px solid #6f6a60' }}
        >
          <rect
            x={FAYID_PERIMETER_BOUNDS.minX}
            y={FAYID_PERIMETER_BOUNDS.minZ}
            width={FAYID_PERIMETER_BOUNDS.maxX - FAYID_PERIMETER_BOUNDS.minX}
            height={FAYID_PERIMETER_BOUNDS.maxZ - FAYID_PERIMETER_BOUNDS.minZ}
            fill="none" stroke="#313945" strokeWidth="3"
          />
          <rect
            x={FAYID_WALK_BOUNDS.minX}
            y={FAYID_WALK_BOUNDS.minZ}
            width={FAYID_WALK_BOUNDS.maxX - FAYID_WALK_BOUNDS.minX}
            height={FAYID_WALK_BOUNDS.maxZ - FAYID_WALK_BOUNDS.minZ}
            fill="none" stroke="#a34140" strokeWidth="2" strokeDasharray="9 7"
          />
          {FAYID_FACILITIES.filter(({ collidable }) => collidable).map((facility) => (
            <rect
              key={facility.id}
              x={facility.center[0] - facility.footprint[0] / 2}
              y={facility.center[1] - facility.footprint[1] / 2}
              width={facility.footprint[0]}
              height={facility.footprint[1]}
              transform={`rotate(${-facility.rotation * 180 / Math.PI} ${facility.center[0]} ${facility.center[1]})`}
              fill="#5b6266"
            >
              <title>{facility.id}</title>
            </rect>
          ))}
          {FAYID_REVIEW_ROUTES.map((route) => (
            <g key={route.id}>
              {route.id === selected.id && (
                <polyline
                  points={route.points.map(([x, z]) => `${x},${z}`).join(' ')}
                  fill="none" stroke="#f4b600" strokeWidth={route.width + 8}
                  strokeLinecap="round" strokeLinejoin="round"
                />
              )}
              <polyline
                points={route.points.map(([x, z]) => `${x},${z}`).join(' ')}
                fill="none"
                stroke={routeColors[route.category]}
                strokeWidth={route.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={route.points.map(([x, z]) => `${x},${z}`).join(' ')}
                fill="none" stroke="#fff" strokeWidth="1.5" strokeDasharray="5 5"
              />
            </g>
          ))}
        </svg>
        <section dir="rtl" lang="ar" style={{ flex: '1 1 280px', maxWidth: 430 }}>
          <label htmlFor="fayid-route-select">اختاري مسارًا لعرض رقم التعريف:</label>
          <select
            id="fayid-route-select"
            value={selectedId}
            onChange={(event) => setSelectedId(event.currentTarget.value)}
            style={{ display: 'block', width: '100%', margin: '6px 0 12px', padding: 8 }}
          >
            {FAYID_REVIEW_ROUTES.map((route) => (
              <option key={route.id} value={route.id}>{route.id} — {route.name}</option>
            ))}
          </select>
          <dl>
            <dt>المسار</dt><dd>{selected.id} — {selected.name}</dd>
            <dt>العرض</dt><dd>{selected.width} m</dd>
            <dt>رقم المصدر</dt><dd>{FAYID_ROUTE_SOURCE.id}</dd>
            <dt>درجة الثقة</dt><dd>خيالي؛ ليس دليلًا تاريخيًا</dd>
          </dl>
          <p>الإطار الأصفر يحدد المسار المختار. المربعات الداكنة مساحات مبسطة للمنشآت؛ لا توضح الأبواب أو جميع عوائق اللعب. الخط الأحمر المتقطع حد المشي التقريبي.</p>
          <p>الإحداثيات محلية بالمتر: X شرق، وZ جنوب. لا تحتوي هذه البيانات على إحداثيات GIS حقيقية.</p>
        </section>
      </div>
    </main>
  )
}
