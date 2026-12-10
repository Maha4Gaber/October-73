import { OrbitControls } from '@react-three/drei'
import { Canvas, useThree } from '@react-three/fiber'
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { FayidAirBase, FayidWalkController } from './FayidAirBase'
import { FayidAmbientAudio } from './FayidAmbientAudio'
import { FayidAudioListener } from './FayidAudioListener'
import { FayidDaylight } from './FayidAtmosphere'
import type { FayidAccessibleBuildingId } from './FayidNavigation'
import type { FayidNpcPerformanceMetrics } from './FayidNpcPopulation'

const ADMIN_REVIEW_VIEWS = [
  { id: 'front', label: 'Front', position: [30, 6.2, 127] as const, target: [30, 1.9, 90] as const },
  { id: 'side', label: 'Side', position: [68, 6.2, 90] as const, target: [30, 1.9, 90] as const },
  { id: 'rear', label: 'Rear', position: [30, 6.2, 53] as const, target: [30, 1.9, 90] as const },
  { id: 'three-quarter', label: 'Three-quarter', position: [56, 12, 116] as const, target: [30, 1.9, 90] as const },
  { id: 'eye-level', label: 'Player eye level', position: [30, 1.65, 111] as const, target: [30, 1.65, 90] as const },
] as const
const COMMS_REVIEW_VIEWS = [
  { id: 'comms-front', label: 'Front', position: [68, 6.6, 125] as const, target: [80, 1.7, 125] as const },
  { id: 'comms-side', label: 'Side', position: [80, 6.6, 140] as const, target: [80, 1.7, 125] as const },
  { id: 'comms-rear', label: 'Rear', position: [92, 6.6, 125] as const, target: [80, 1.7, 125] as const },
  { id: 'comms-three-quarter', label: 'Three-quarter', position: [71, 10, 138] as const, target: [80, 1.7, 125] as const },
  { id: 'comms-eye-level', label: 'Player eye level', position: [70, 1.65, 125] as const, target: [77, 1.65, 125] as const },
] as const
const COMMS_INTERIOR_ROOM_VIEWS = [
  { id: 'comms-interior-radio', label: 'Radio operations room', position: [78, 8.5, 128] as const, target: [78.35, 0.35, 125] as const },
  { id: 'comms-interior-power', label: 'Power and cable room', position: [82.6, 8.5, 121.8] as const, target: [82.65, 0.35, 125] as const },
] as const
const ADMIN_INTERIOR_ROOM_VIEWS = [
  { id: 'admin-interior-reception', label: 'Entrance and reception', position: [34.5, 10, 98] as const, target: [33.2, 0.5, 94.3] as const },
  { id: 'admin-interior-office', label: 'Administrative office', position: [34, 10, 94] as const, target: [33.2, 0.5, 90] as const },
  { id: 'admin-interior-officer', label: "Officer's office", position: [34, 10, 89.5] as const, target: [33.2, 0.5, 85.7] as const },
  { id: 'admin-interior-meeting', label: 'Meeting room', position: [27, 11, 92] as const, target: [22.7, 0.5, 87.3] as const },
  { id: 'admin-interior-records', label: 'Records and storage', position: [41.5, 9.5, 88] as const, target: [40.1, 0.5, 85.7] as const },
] as const
const HANGAR_REVIEW_VIEWS = [
  { id: 'hangar-front', label: 'Front', position: [300, 13, -80] as const, target: [332.5, 5.2, -80] as const },
  { id: 'hangar-side', label: 'Side', position: [360, 13, -36] as const, target: [360, 5.2, -66] as const },
  { id: 'hangar-rear', label: 'Rear', position: [422, 13, -80] as const, target: [387.5, 5.2, -80] as const },
  { id: 'hangar-three-quarter', label: 'Three-quarter', position: [300, 18, -46] as const, target: [332.5, 5.2, -80] as const },
  { id: 'hangar-eye-level', label: 'Player eye level', position: [299, 1.65, -80] as const, target: [327, 1.65, -80] as const },
] as const
const HANGAR_INTERIOR_ROOM_VIEWS = [
  { id: 'hangar-interior-main', label: 'Main hangar floor', position: [328, 18, -80] as const, target: [354, 3, -80] as const },
  { id: 'hangar-interior-maintenance', label: 'Maintenance bay', position: [380.5, 5.2, -72.6] as const, target: [384, 1.4, -70] as const },
  { id: 'hangar-interior-store', label: 'Tool and parts store', position: [379.5, 5.2, -84] as const, target: [384, 1.4, -90] as const },
] as const
const CONTROL_REVIEW_VIEWS = [
  { id: 'control-front', label: 'Front', position: [250, 7, -25] as const, target: [250, 2.4, -5] as const },
  { id: 'control-side', label: 'Side', position: [272, 6, -5] as const, target: [250, 2.4, -5] as const },
  { id: 'control-rear', label: 'Rear', position: [250, 7, 15] as const, target: [250, 2.4, -5] as const },
  { id: 'control-three-quarter', label: 'Three-quarter', position: [264, 9, -21] as const, target: [250, 2.4, -5] as const },
  { id: 'control-eye-level', label: 'Player eye level', position: [250, 1.65, -18] as const, target: [250, 1.65, -4.5] as const },
] as const
const WORKSHOP_REVIEW_VIEWS = [
  { id: 'workshop-front', label: 'Front', position: [420, 10, 15] as const, target: [420, 2, -35] as const },
  { id: 'workshop-side', label: 'Side', position: [370, 9, -35] as const, target: [420, 2, -35] as const },
  { id: 'workshop-rear', label: 'Rear', position: [420, 10, -85] as const, target: [420, 2, -35] as const },
  { id: 'workshop-three-quarter', label: 'Three-quarter', position: [395, 13, 5] as const, target: [420, 2, -35] as const },
  { id: 'workshop-eye-level', label: 'Player eye level', position: [420, 1.65, 3] as const, target: [420, 1.65, -35] as const },
] as const
const WORKSHOP_INTERIOR_ROOM_VIEWS = [
  { id: 'workshop-interior-bay', label: 'Maintenance workshop bay', position: [427, 8, -30] as const, target: [423, 0.8, -35] as const },
  { id: 'workshop-interior-store', label: 'Tool and parts store', position: [412, 7, -30] as const, target: [412, 0.8, -35] as const },
] as const
const STORE_REVIEW_VIEWS = [
  { id: 'store-front', label: 'Front', position: [200, 8, 134] as const, target: [200, 2.2, 110] as const },
  { id: 'store-side', label: 'Side', position: [224, 7, 110] as const, target: [200, 2.2, 110] as const },
  { id: 'store-rear', label: 'Rear', position: [200, 8, 86] as const, target: [200, 2.2, 110] as const },
  { id: 'store-three-quarter', label: 'Three-quarter', position: [218, 12, 128] as const, target: [200, 2.2, 110] as const },
  { id: 'store-eye-level', label: 'Player eye level', position: [200, 1.65, 130] as const, target: [200, 1.65, 112] as const },
] as const
const CLINIC_REVIEW_VIEWS = [
  { id: 'clinic-front', label: 'Front', position: [-128, 7, 180] as const, target: [-100, 1.8, 180] as const },
  { id: 'clinic-side', label: 'Side', position: [-100, 7, 203] as const, target: [-100, 1.8, 180] as const },
  { id: 'clinic-rear', label: 'Rear', position: [-72, 7, 180] as const, target: [-100, 1.8, 180] as const },
  { id: 'clinic-three-quarter', label: 'Three-quarter', position: [-119, 12, 197] as const, target: [-100, 1.8, 180] as const },
  { id: 'clinic-eye-level', label: 'Player eye level', position: [-124, 1.65, 180] as const, target: [-106, 1.65, 180] as const },
] as const
const MESS_REVIEW_VIEWS = [
  { id: 'mess-front', label: 'Front', position: [-252, 8, 270] as const, target: [-220, 1.9, 270] as const },
  { id: 'mess-side', label: 'Side', position: [-220, 8, 302] as const, target: [-220, 1.9, 270] as const },
  { id: 'mess-rear', label: 'Rear', position: [-188, 8, 270] as const, target: [-220, 1.9, 270] as const },
  { id: 'mess-three-quarter', label: 'Three-quarter', position: [-244, 13, 291] as const, target: [-220, 1.9, 270] as const },
  { id: 'mess-eye-level', label: 'Player eye level', position: [-248, 1.65, 270] as const, target: [-229, 1.65, 270] as const },
] as const
const BARRACK_REVIEW_VIEWS = [
  { id: 'barrack-front', label: 'Front', position: [-280, 6.5, 238] as const, target: [-280, 1.8, 209] as const },
  { id: 'barrack-side', label: 'Side', position: [-323, 7, 200] as const, target: [-297.5, 1.8, 200] as const },
  { id: 'barrack-rear', label: 'Rear', position: [-280, 6.5, 161] as const, target: [-280, 1.8, 191] as const },
  { id: 'barrack-three-quarter', label: 'Three-quarter', position: [-310, 12, 228] as const, target: [-280, 1.8, 200] as const },
  { id: 'barrack-eye-level', label: 'Player eye level', position: [-280, 1.65, 228] as const, target: [-280, 1.65, 209] as const },
] as const
const WATER_REVIEW_VIEWS = [
  { id: 'water-front', label: 'Front', position: [-330, 9, 170] as const, target: [-330, 3.5, 150] as const },
  { id: 'water-side', label: 'Side', position: [-307, 8, 150] as const, target: [-330, 3.5, 150] as const },
  { id: 'water-three-quarter', label: 'Three-quarter', position: [-314, 11, 166] as const, target: [-330, 3.5, 150] as const },
  { id: 'water-eye-level', label: 'Player eye level', position: [-330, 1.65, 162] as const, target: [-330, 1.65, 150] as const },
] as const
const GUARD_REVIEW_VIEWS = [
  { id: 'guard-front', label: 'Front', position: [-385, 5, 385] as const, target: [-385, 1.4, 375] as const },
  { id: 'guard-side', label: 'Side', position: [-376, 5, 375] as const, target: [-385, 1.4, 375] as const },
  { id: 'guard-three-quarter', label: 'Three-quarter', position: [-379, 7, 383] as const, target: [-385, 1.4, 375] as const },
  { id: 'guard-eye-level', label: 'Player eye level', position: [-385, 1.65, 382] as const, target: [-385, 1.65, 375] as const },
] as const

type BuildingReviewView =
  | (typeof ADMIN_REVIEW_VIEWS)[number]['id']
  | (typeof COMMS_REVIEW_VIEWS)[number]['id']
  | (typeof COMMS_INTERIOR_ROOM_VIEWS)[number]['id']
  | (typeof ADMIN_INTERIOR_ROOM_VIEWS)[number]['id']
  | (typeof HANGAR_REVIEW_VIEWS)[number]['id']
  | (typeof HANGAR_INTERIOR_ROOM_VIEWS)[number]['id']
  | (typeof CONTROL_REVIEW_VIEWS)[number]['id']
  | (typeof WORKSHOP_REVIEW_VIEWS)[number]['id']
  | (typeof WORKSHOP_INTERIOR_ROOM_VIEWS)[number]['id']
  | (typeof STORE_REVIEW_VIEWS)[number]['id']
  | (typeof CLINIC_REVIEW_VIEWS)[number]['id']
  | (typeof MESS_REVIEW_VIEWS)[number]['id']
  | (typeof BARRACK_REVIEW_VIEWS)[number]['id']
  | (typeof WATER_REVIEW_VIEWS)[number]['id']
  | (typeof GUARD_REVIEW_VIEWS)[number]['id']

const REVIEW_BUILDINGS = [
  { id: 'ADMIN-01', label: 'ADMIN-01 — Administration', views: ADMIN_REVIEW_VIEWS },
  { id: 'COMMS-01', label: 'COMMS-01 — Communications', views: COMMS_REVIEW_VIEWS },
  { id: 'HANGAR-01', label: 'HANGAR-01 — Hangar', views: HANGAR_REVIEW_VIEWS },
  { id: 'CONTROL-01', label: 'CONTROL-01 — Control', views: CONTROL_REVIEW_VIEWS },
  { id: 'WORKSHOP-01', label: 'WORKSHOP-01 — Workshop', views: WORKSHOP_REVIEW_VIEWS },
  { id: 'STORE-01', label: 'STORE-01 — Store', views: STORE_REVIEW_VIEWS },
  { id: 'CLINIC-01', label: 'CLINIC-01 — Clinic', views: CLINIC_REVIEW_VIEWS },
  { id: 'MESS-01', label: 'MESS-01 — Mess', views: MESS_REVIEW_VIEWS },
  { id: 'BARRACK-01', label: 'BARRACK-01 — Barracks', views: BARRACK_REVIEW_VIEWS },
  { id: 'WATER-01', label: 'WATER-01 — Water service', views: WATER_REVIEW_VIEWS },
  { id: 'GUARD-01', label: 'GUARD-01 — Guard post', views: GUARD_REVIEW_VIEWS },
] as const

const ALL_REVIEW_VIEWS = [
  ...ADMIN_REVIEW_VIEWS,
  ...COMMS_REVIEW_VIEWS,
  ...COMMS_INTERIOR_ROOM_VIEWS,
  ...ADMIN_INTERIOR_ROOM_VIEWS,
  ...HANGAR_REVIEW_VIEWS,
  ...HANGAR_INTERIOR_ROOM_VIEWS,
  ...CONTROL_REVIEW_VIEWS,
  ...WORKSHOP_REVIEW_VIEWS,
  ...WORKSHOP_INTERIOR_ROOM_VIEWS,
  ...STORE_REVIEW_VIEWS,
  ...CLINIC_REVIEW_VIEWS,
  ...MESS_REVIEW_VIEWS,
  ...BARRACK_REVIEW_VIEWS,
  ...WATER_REVIEW_VIEWS,
  ...GUARD_REVIEW_VIEWS,
]

function BuildingReviewCamera({ view }: { view: BuildingReviewView | null }) {
  const camera = useThree((state) => state.camera)
  useLayoutEffect(() => {
    const preset = ALL_REVIEW_VIEWS.find(({ id }) => id === view)
    if (preset) {
      camera.position.set(preset.position[0], preset.position[1], preset.position[2])
      camera.lookAt(preset.target[0], preset.target[1], preset.target[2])
    } else {
      camera.position.set(850, 900, 1100)
      camera.lookAt(0, 0, 0)
    }
    camera.updateMatrixWorld()
  }, [camera, view])
  return null
}

export function FayidGreyboxPreview() {
  const [cameraMode, setCameraMode] = useState<'orbit' | 'walk'>('orbit')
  const [buildingView, setBuildingView] = useState<BuildingReviewView | null>(null)
  const [activeInteriorId, setActiveInteriorId] = useState<FayidAccessibleBuildingId | null>(null)
  const [reviewMenuOpen, setReviewMenuOpen] = useState(false)
  const [selectedBuildingId, setSelectedBuildingId] = useState('')
  const [npcMetrics, setNpcMetrics] = useState<FayidNpcPerformanceMetrics | null>(null)
  const [ambientAudio] = useState(() => new FayidAmbientAudio())
  const [ambientAudioEnabled, setAmbientAudioEnabled] = useState(false)
  const [ambientAudioBusy, setAmbientAudioBusy] = useState(false)
  const [ambientAudioError, setAmbientAudioError] = useState<string | null>(null)
  const handleNpcMetricsChange = useCallback((metrics: FayidNpcPerformanceMetrics) => {
    setNpcMetrics(metrics)
  }, [])
  const handleFootstep = useCallback(() => ambientAudio.playFootstep(), [ambientAudio])
  const handleAmbientAudioToggle = useCallback(async () => {
    setAmbientAudioBusy(true)
    setAmbientAudioError(null)
    try {
      if (ambientAudioEnabled) {
        await ambientAudio.pause()
        setAmbientAudioEnabled(false)
      } else {
        await ambientAudio.start()
        setAmbientAudioEnabled(true)
      }
    } catch (error) {
      setAmbientAudioError(
        error instanceof Error ? error.message : `Unable to change ambient audio: ${String(error)}`,
      )
    } finally {
      setAmbientAudioBusy(false)
    }
  }, [ambientAudio, ambientAudioEnabled])
  useEffect(() => () => ambientAudio.dispose(), [ambientAudio])
  const selectedBuilding = REVIEW_BUILDINGS.find(({ id }) => id === selectedBuildingId)
  const isCommsInteriorView = COMMS_INTERIOR_ROOM_VIEWS.some(({ id }) => id === buildingView)
  const isAdminInteriorView = ADMIN_INTERIOR_ROOM_VIEWS.some(({ id }) => id === buildingView)
  const isWorkshopInteriorView = WORKSHOP_INTERIOR_ROOM_VIEWS.some(({ id }) => id === buildingView)
  const isHangarInteriorView = HANGAR_INTERIOR_ROOM_VIEWS.some(({ id }) => id === buildingView)

  return (
    <main style={{ position: 'relative', width: '100%', height: '100%', background: '#101820' }}>
      <button
        type="button"
        aria-pressed={ambientAudioEnabled}
        aria-describedby="fayid-ambient-audio-note"
        disabled={ambientAudioBusy}
        onClick={handleAmbientAudioToggle}
        style={{
          position: 'absolute',
          zIndex: 3,
          top: 12,
          right: 12,
          padding: '8px 12px',
          border: '1px solid #53627a',
          borderRadius: 4,
          color: '#f8fafc',
          background: '#132037ed',
          font: '13px/1.3 system-ui, sans-serif',
          cursor: ambientAudioBusy ? 'wait' : 'pointer',
        }}
      >
        {ambientAudioBusy
          ? 'Changing sound...'
          : `Ambient sound: ${ambientAudioEnabled ? 'on' : 'off'}`}
      </button>
      <span
        id="fayid-ambient-audio-note"
        style={{
          position: 'absolute',
          width: 1,
          height: 1,
          overflow: 'hidden',
          clip: 'rect(0, 0, 0, 0)',
        }}
      >
        Original procedural wind, distant vehicle, building ambience, radio static, and movement-triggered footsteps. No music.
      </span>
      {ambientAudioError && (
        <p
          role="alert"
          style={{
            position: 'absolute',
            zIndex: 3,
            top: 52,
            right: 12,
            maxWidth: 320,
            padding: '8px 10px',
            color: '#fff',
            background: '#7f1d1d',
            borderRadius: 4,
            font: '12px/1.4 system-ui, sans-serif',
          }}
        >
          {ambientAudioError}
        </p>
      )}
      <button
        type="button"
        aria-controls={reviewMenuOpen ? 'fayid-building-review-menu' : undefined}
        aria-expanded={reviewMenuOpen}
        onClick={() => setReviewMenuOpen((open) => !open)}
        style={{
          position: 'absolute',
          zIndex: 3,
          top: 12,
          left: 12,
          padding: '8px 12px',
          border: '1px solid #53627a',
          borderRadius: 4,
          color: '#f8fafc',
          background: '#132037ed',
          font: '13px/1.3 system-ui, sans-serif',
          cursor: 'pointer',
        }}
      >
        {reviewMenuOpen ? 'Hide building menu' : 'Choose a building'}
      </button>
      {reviewMenuOpen && (
        <aside
          id="fayid-building-review-menu"
          aria-label="Building review controls"
          style={{
            position: 'absolute',
            zIndex: 2,
            top: 54,
            left: 12,
            width: 'min(300px, calc(100vw - 24px))',
            maxHeight: 'calc(100% - 66px)',
            boxSizing: 'border-box',
            overflowY: 'auto',
            padding: 14,
            color: '#f8fafc',
            background: '#132037ed',
            font: '13px/1.45 system-ui, sans-serif',
          }}
        >
          <strong>Fayid Air Base review</strong>
          <p style={{ margin: '6px 0 12px' }}>
            Local layout only; +X east and +Z south. Select a building to show its review views.
          </p>
          <label htmlFor="fayid-building-select" style={{ display: 'block', marginBottom: 4 }}>
            Building
          </label>
          <select
            id="fayid-building-select"
            value={selectedBuildingId}
            onChange={(event) => {
              setSelectedBuildingId(event.currentTarget.value)
              setBuildingView(null)
              setCameraMode('orbit')
            }}
            style={{
              width: '100%',
              minHeight: 34,
              padding: '5px 8px',
              color: '#172033',
              background: '#f8fafc',
              font: '13px system-ui, sans-serif',
            }}
          >
            <option value="">Select a building...</option>
            {REVIEW_BUILDINGS.map(({ id, label }) => (
              <option key={id} value={id}>{label}</option>
            ))}
          </select>

          {selectedBuilding && (
            <>
              <h2 style={{ fontSize: 13, margin: '12px 0 4px' }}>
                {selectedBuilding.label} views
              </h2>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 4 }}>
                {selectedBuilding.views.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setCameraMode('orbit')
                      setBuildingView(id)
                    }}
                  >
                    {label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setCameraMode('orbit')
                    setBuildingView(null)
                  }}
                >
                  Whole base
                </button>
              </div>
              {selectedBuildingId === 'COMMS-01' && (
                <>
                  <h2 style={{ fontSize: 13, margin: '12px 0 4px' }}>Interior rooms</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 4 }}>
                    {COMMS_INTERIOR_ROOM_VIEWS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setCameraMode('orbit')
                          setBuildingView(id)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {selectedBuildingId === 'ADMIN-01' && (
                <>
                  <h2 style={{ fontSize: 13, margin: '12px 0 4px' }}>Interior rooms</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 4 }}>
                    {ADMIN_INTERIOR_ROOM_VIEWS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setCameraMode('orbit')
                          setBuildingView(id)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {selectedBuildingId === 'WORKSHOP-01' && (
                <>
                  <h2 style={{ fontSize: 13, margin: '12px 0 4px' }}>Interior rooms</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 4 }}>
                    {WORKSHOP_INTERIOR_ROOM_VIEWS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setCameraMode('orbit')
                          setBuildingView(id)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {selectedBuildingId === 'HANGAR-01' && (
                <>
                  <h2 style={{ fontSize: 13, margin: '12px 0 4px' }}>Interior rooms</h2>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 4 }}>
                    {HANGAR_INTERIOR_ROOM_VIEWS.map(({ id, label }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setCameraMode('orbit')
                          setBuildingView(id)
                        }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}

          <p style={{ margin: '12px 0 6px' }}>
            {cameraMode === 'walk'
              ? 'WASD/arrows move; drag to look. Only approved entrances open; walls and perimeter block movement.'
              : buildingView
                ? 'Review views are fixed for framing.'
                : 'Drag to orbit; use the wheel to zoom.'}
          </p>
          <button
            type="button"
            onClick={() => {
              setBuildingView(null)
              setCameraMode((mode) => mode === 'orbit' ? 'walk' : 'orbit')
            }}
          >
            {cameraMode === 'orbit' ? 'Walk test' : 'Return to orbit'}
          </button>
        </aside>
      )}
      <Canvas
        camera={{ position: [850, 900, 1100], fov: 45, near: 0.1, far: 7000 }}
        style={{ display: 'block', touchAction: 'none' }}
        shadows="percentage"
      >
        <FayidDaylight />
        <FayidAudioListener soundscape={ambientAudio} />
        <FayidAirBase
          activeInteriorId={activeInteriorId}
          showCommsInterior={isCommsInteriorView}
          showAdminInterior={isAdminInteriorView}
          showWorkshopInterior={isWorkshopInteriorView}
          showHangarInterior={isHangarInteriorView}
          onNpcMetricsChange={handleNpcMetricsChange}
        />
        <BuildingReviewCamera view={buildingView} />
        {cameraMode === 'orbit' && !buildingView
          ? <OrbitControls
              makeDefault
              target={[0, 0, 0]}
              maxDistance={2400}
              minDistance={8}
            />
          : cameraMode === 'walk'
            ? (
              <FayidWalkController
                onFootstep={handleFootstep}
                onInteriorFocusChange={setActiveInteriorId}
              />
            )
            : null}
      </Canvas>
      {npcMetrics && (
        <output
          aria-label="Fayid NPC performance metrics"
          style={{
            position: 'absolute',
            right: 12,
            bottom: 12,
            zIndex: 2,
            padding: '8px 10px',
            color: '#f8fafc',
            background: '#132037ed',
            borderRadius: 4,
            font: '12px/1.5 system-ui, sans-serif',
            pointerEvents: 'none',
          }}
        >
          NPCs in view: {npcMetrics.visibleNpcs}/{npcMetrics.totalNpcs} (session max {npcMetrics.maxVisibleNpcs})
          <br />
          L0/L1/L2: {npcMetrics.l0}/{npcMetrics.l1}/{npcMetrics.l2}
          <br />
          Frame interval: {npcMetrics.averageFrameMs.toFixed(1)} ms; scene draw calls: {npcMetrics.sceneDrawCalls}
          <br />
          Scene triangles: {npcMetrics.sceneTriangles.toLocaleString()}
        </output>
      )}
    </main>
  )
}
