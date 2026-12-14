import { Html, Line, OrbitControls } from '@react-three/drei'
import { Canvas, useLoader, useThree } from '@react-three/fiber'
import { Component, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Box3, CanvasTexture, RepeatWrapping, SRGBColorSpace, TextureLoader, Vector3 } from 'three'
import type { Group, MeshStandardMaterial, Texture } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { FayidAdminBuilding } from './FayidAdminBuilding'
import { FayidBarracksBuilding } from './FayidBarracksBuilding'
import { FayidClinicBuilding } from './FayidClinicBuilding'
import { FayidCommsBuilding } from './FayidCommsBuilding'
import { FayidControlBuilding } from './FayidControlBuilding'
import { FayidHangarBuilding } from './FayidHangarBuilding'
import { FayidMessBuilding } from './FayidMessBuilding'
import { FayidStoreBuilding } from './FayidStoreBuilding'
import { FayidWorkshopBuilding } from './FayidWorkshopBuilding'
import { FayidGuardPost, FayidWaterTower } from './FayidSupportBuildings'
import { FayidDaylight } from './FayidAtmosphere'
import { FayidAlternativeDressing } from './FayidAlternativeDressing'
import { applyFayidBuildingWallMaps, disposeFayidBuildingWallMaps, loadFayidBuildingWallMaps } from './FayidBuildingWallTextures'
import { ALTERNATIVE_AIRCRAFT_POSITIONS, ALTERNATIVE_FACILITIES, ALTERNATIVE_GUARDS, ALTERNATIVE_ROADS, ALTERNATIVE_TAXIWAY, ALTERNATIVE_VEHICLE_OFFSETS, alternativeFacility } from './FayidAlternativePlan'
import { buildFayidPlanarSurfaceGeometry, buildFayidRouteSurfaceGeometry, createFayidSurfaceMaterials } from './FayidSurfaceMaterials'
import type { FayidFacility, FayidRoute } from './FayidMasterplan'
import type { FayidAccessibleBuildingId } from './FayidNavigation'
import type { FayidSurfaceHeightAt, FayidSurfaceKind } from './FayidSurfaceMaterials'

const labelStyle = {
  color: '#211c15', background: '#fff9e9', border: '1px solid #554b3c',
  borderRadius: 2, padding: '2px 4px', font: 'bold 12px/1.1 Arial, sans-serif',
  whiteSpace: 'nowrap', pointerEvents: 'none',
} as const

function createLightWallTexture(source: Texture): CanvasTexture {
  const image = source.image
  if (!(image instanceof HTMLImageElement) || !image.naturalWidth || !image.naturalHeight) {
    throw new Error('Invalid building wall image.')
  }
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth
  canvas.height = image.naturalHeight
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Unable to brighten the building wall texture.')
  context.drawImage(image, 0, 0)
  context.globalAlpha = 0.5
  context.fillStyle = '#e3d2af'
  context.fillRect(0, 0, canvas.width, canvas.height)
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = source.colorSpace
  texture.wrapS = source.wrapS
  texture.wrapT = source.wrapT
  texture.repeat.copy(source.repeat)
  texture.magFilter = source.magFilter
  texture.minFilter = source.minFilter
  return texture
}

function Surface({ facility, kind, material, groundHeightAt }: {
  facility: FayidFacility
  kind: FayidSurfaceKind
  material: MeshStandardMaterial
  groundHeightAt?: FayidSurfaceHeightAt
}) {
  const geometry = useMemo(() => buildFayidPlanarSurfaceGeometry(
    facility.footprint[0], facility.footprint[1], facility.center, kind, 6, groundHeightAt,
  ), [facility, kind, groundHeightAt])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={material} position={[facility.center[0], 0.08, facility.center[1]]} />
}

function Road({ route, material, groundHeightAt }: { route: FayidRoute; material: MeshStandardMaterial; groundHeightAt?: FayidSurfaceHeightAt }) {
  const kind = route.category === 'pedestrian-path' ? 'compacted-earth' : route.category
  const geometry = useMemo(() => buildFayidRouteSurfaceGeometry(
    route.points, route.width, route.category === 'taxiway' ? 0.1 : route.category === 'pedestrian-path' ? 0.13 : 0.12,
    kind, groundHeightAt,
  ), [route, kind, groundHeightAt])
  useEffect(() => () => geometry.dispose(), [geometry])
  return <mesh geometry={geometry} material={material} />
}

function Desert() {
  const source = useLoader(TextureLoader, `${import.meta.env.BASE_URL}assets/textures/scene01/sand_01_diff_2k.jpg`)
  const texture = useMemo(() => {
    const copy = source.clone()
    copy.colorSpace = SRGBColorSpace
    copy.wrapS = RepeatWrapping
    copy.wrapT = RepeatWrapping
    copy.repeat.set(12, 8)
    copy.needsUpdate = true
    return copy
  }, [source])
  useEffect(() => () => texture.dispose(), [texture])
  const geometry = useMemo(() => buildFayidPlanarSurfaceGeometry(
    2600, 1700, [0, -100], 'loose-sand', 18, (x, z) => {
      const outside = Math.max(0, Math.min(1, (Math.max(Math.abs(x) - 670, Math.abs(z) - 490)) / 250))
      return outside * (Math.sin(x / 130 + z / 230) * 4 + Math.sin(z / 70) * 1.5)
    },
  ), [])
  useEffect(() => () => geometry.dispose(), [geometry])
  return (
    <>
      <mesh geometry={geometry} position={[0, -0.15, -100]} receiveShadow>
        <meshStandardMaterial map={texture} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.5, -1450]}>
        <planeGeometry args={[2600, 1000, 40, 16]} />
        <meshStandardMaterial color="#6e9fa8" roughness={0.45} metalness={0.05} />
      </mesh>
    </>
  )
}

function FacilityBuilding({ facility, activeInteriorId, openDoorIds }: {
  facility: FayidFacility
  activeInteriorId: FayidAccessibleBuildingId | null
  openDoorIds: ReadonlySet<string>
}) {
  switch (facility.id) {
    case 'ADMIN-01': return <FayidAdminBuilding facility={facility} showInterior={activeInteriorId === facility.id} southDoorOpen={openDoorIds.has('ADMIN-01-SOUTH')} northDoorOpen={openDoorIds.has('ADMIN-01-NORTH')} />
    case 'BARRACK-01': return <FayidBarracksBuilding facility={facility} />
    case 'CLINIC-01': return <FayidClinicBuilding facility={facility} />
    case 'COMMS-01': return <FayidCommsBuilding facility={facility} showInterior={activeInteriorId === facility.id} doorOpen={openDoorIds.has('COMMS-01-WEST')} />
    case 'CONTROL-01': return <FayidControlBuilding facility={facility} />
    case 'HANGAR-01': return <FayidHangarBuilding facility={facility} showInterior={activeInteriorId === facility.id} loadingDoorOpen={openDoorIds.has('HANGAR-01-LOADING')} personnelDoorOpen={openDoorIds.has('HANGAR-01-PERSONNEL')} />
    case 'MESS-01': return <FayidMessBuilding facility={facility} />
    case 'STORE-01': return <FayidStoreBuilding facility={facility} />
    case 'WORKSHOP-01': return <FayidWorkshopBuilding facility={facility} showInterior={activeInteriorId === facility.id} serviceDoorOpen={openDoorIds.has('WORKSHOP-01-SERVICE')} personnelDoorOpen={openDoorIds.has('WORKSHOP-01-PERSONNEL')} />
    case 'WATER-01': return <FayidWaterTower facility={facility} />
    default: return null
  }
}

function ParkedAircraft({ groundHeightAt }: { groundHeightAt?: FayidSurfaceHeightAt }) {
  const gltf = useLoader(GLTFLoader, `${import.meta.env.BASE_URL}assets/models/vehicles/mig21.glb`)
  const aircraft = useMemo(() => {
    gltf.scene.updateMatrixWorld(true)
    const bounds = new Box3().setFromObject(gltf.scene)
    const size = bounds.getSize(new Vector3())
    if (bounds.isEmpty() || ![size.x, size.y, size.z].every((value) => Number.isFinite(value) && value > 0)) {
      throw new Error('Invalid aircraft model bounds.')
    }
    const center = bounds.getCenter(new Vector3())
    return ALTERNATIVE_AIRCRAFT_POSITIONS.map(([x, z]) => {
      const scene = gltf.scene.clone(true)
      scene.position.set(-center.x, -bounds.min.y, -center.z)
      return { x, z, scene, scale: [7.15 / size.x, 4.12 / size.y, 15.76 / size.z] as [number, number, number] }
    })
  }, [gltf])
  return (
    <group dispose={null}>
      {aircraft.map(({ x, z, scene, scale }) => (
        <group key={`${x}-${z}`} position={[x, 0.1 + (groundHeightAt?.(x, z) ?? 0), z]} scale={scale}><primitive object={scene} /></group>
      ))}
    </group>
  )
}

function VehicleParking({ groundHeightAt }: { groundHeightAt?: FayidSurfaceHeightAt }) {
  const { center } = alternativeFacility('VEHICLE-01')
  return (
    <group>
      {ALTERNATIVE_VEHICLE_OFFSETS.map((offset) => (
        <group key={offset} position={[center[0] + offset, groundHeightAt?.(center[0] + offset, center[1] - 2) ?? 0, center[1] - 2]}>
          <mesh position={[0, 1.15, 0.6]}><boxGeometry args={[2.2, 1.2, 3.2]} /><meshStandardMaterial color="#646b4e" roughness={1} /></mesh>
          <mesh position={[0, 1.45, -1.7]}><boxGeometry args={[2.2, 1.8, 1.5]} /><meshStandardMaterial color="#73775a" roughness={1} /></mesh>
          {[-1.2, 1.2].flatMap((x) => [-1.5, 1.5].map((z) => (
            <mesh key={`${x}-${z}`} position={[x, 0.5, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.5, 0.5, 0.3, 10]} /><meshStandardMaterial color="#393c33" roughness={1} />
            </mesh>
          )))}
        </group>
      ))}
    </group>
  )
}

function Tower({ x, z, height = 28 }: { x: number; z: number; height?: number }) {
  const bottom = 3
  const top = 0.55
  const legs = [[-1, -1], [-1, 1], [1, -1], [1, 1]] as const
  return (
    <group>
      {legs.map(([a, b]) => (
        <Line key={`${a}-${b}`} points={[[x + a * bottom, 0, z + b * bottom], [x + a * top, height, z + b * top]]} color="#55574e" lineWidth={2} />
      ))}
      {[0.25, 0.5, 0.75, 1].map((fraction) => {
        const r = bottom + (top - bottom) * fraction
        return <Line key={fraction} points={[[x-r,height*fraction,z-r], [x+r,height*fraction,z-r], [x+r,height*fraction,z+r], [x-r,height*fraction,z+r], [x-r,height*fraction,z-r]]} color="#55574e" lineWidth={1} />
      })}
    </group>
  )
}

function Perimeter({ groundHeightAt }: { groundHeightAt?: FayidSurfaceHeightAt }) {
  const edges = [
    [[-650, -450], [650, -450]], [[650, -450], [650, 450]],
    [[-650, -450], [-650, 450]], [[-650, 450], [-432.5, 450]],
    [[-407.5, 450], [650, 450]],
  ] as const
  return (
    <>
      {edges.map(([a, b], index) => {
        const length = Math.hypot(b[0] - a[0], b[1] - a[1])
        const count = Math.ceil(length / 18)
        return (
          <group key={index}>
            {[1, 2.5].map((y) => <Line key={y} points={Array.from({ length: count + 1 }, (_, i) => {
              const t = i / count
              const x = a[0] + (b[0] - a[0]) * t
              const z = a[1] + (b[1] - a[1]) * t
              return [x, y + (groundHeightAt?.(x, z) ?? 0), z] as [number, number, number]
            })} color="#6d6a5a" lineWidth={1} />)}
            {Array.from({ length: count + 1 }, (_, i) => {
              const t = i / count
              const x = a[0] + (b[0] - a[0]) * t
              const z = a[1] + (b[1] - a[1]) * t
              const y = groundHeightAt?.(x, z) ?? 0
              return <Line key={i} points={[[x, y, z], [x, y + 3, z]]} color="#6d6a5a" lineWidth={1} />
            })}
          </group>
        )
      })}
      {([[-630, -430], [630, -430], [630, 430]] as const).map(([x, z]) => (
        <group key={`${x}-${z}`} position={[0, groundHeightAt?.(x, z) ?? 0, 0]}><Tower x={x} z={z} height={15} /></group>
      ))}
      {[-432.5, -407.5].map((x) => (
        <mesh key={x} position={[x, 2 + (groundHeightAt?.(x, 450) ?? 0), 450]}><boxGeometry args={[1.5, 4, 2]} /><meshStandardMaterial color="#998b70" /></mesh>
      ))}
    </>
  )
}

function PreviewCamera({ selected }: { selected: string }) {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    if (!selected) {
      camera.position.set(600, 800, 900)
      camera.lookAt(0, 0, -50)
    } else {
      const facility = alternativeFacility(selected)
      const distance = Math.max(65, Math.max(...facility.footprint) * 1.5)
      camera.position.set(facility.center[0] + distance, distance * 0.8, facility.center[1] + distance)
      camera.lookAt(facility.center[0], 0, facility.center[1])
    }
    camera.updateProjectionMatrix()
  }, [camera, selected])
  return null
}

const NO_OPEN_DOORS: ReadonlySet<string> = new Set()

export class FayidAlternativeWorldBoundary extends Component<{
  children: ReactNode
  onError: (message: string) => void
}, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Unable to render alternative airbase.', error)
    this.props.onError(error instanceof Error ? error.message : String(error))
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function FayidAlternativeWorld({ onError, onReady, activeInteriorId = null, openDoorIds = NO_OPEN_DOORS, groundHeightAt, showLabels = true, showWallTextures = true }: {
  onError: (message: string) => void
  onReady: () => void
  activeInteriorId?: FayidAccessibleBuildingId | null
  openDoorIds?: ReadonlySet<string>
  groundHeightAt?: FayidSurfaceHeightAt
  showLabels?: boolean
  showWallTextures?: boolean
}) {
  const group = useRef<Group>(null)
  const materials = useMemo(() => createFayidSurfaceMaterials(), [])
  useEffect(() => onReady(), [onReady])
  useEffect(() => () => Object.values(materials).forEach((material) => material.dispose()), [materials])
  useEffect(() => {
    if (!showWallTextures) return
    let active = true
    let dispose: (() => void) | undefined
    loadFayidBuildingWallMaps().then((maps) => {
      if (!active) {
        disposeFayidBuildingWallMaps(maps)
        return
      }
      let lightDiffuse: CanvasTexture | undefined
      try {
        lightDiffuse = createLightWallTexture(maps.diffuse)
        if (group.current) applyFayidBuildingWallMaps(group.current, { ...maps, diffuse: lightDiffuse })
      } catch (error) {
        lightDiffuse?.dispose()
        disposeFayidBuildingWallMaps(maps)
        throw error
      }
      dispose = () => { lightDiffuse.dispose(); disposeFayidBuildingWallMaps(maps) }
    }).catch((error: unknown) => {
      if (active) onError(error instanceof Error ? error.message : String(error))
    })
    return () => { active = false; dispose?.() }
  }, [onError, showWallTextures])
  const fuel = alternativeFacility('FUEL-01')
  const comms = alternativeFacility('COMMS-01')
  return (
    <>
      <group key={showWallTextures ? 'textured' : 'plain'} ref={group}>
        <Perimeter groundHeightAt={groundHeightAt} />
        <FayidAlternativeDressing onError={onError} groundHeightAt={groundHeightAt} />
        <Surface facility={alternativeFacility('RUNWAY-01')} kind="runway" material={materials.runway} groundHeightAt={groundHeightAt} />
        <Surface facility={alternativeFacility('APRON-01')} kind="apron" material={materials.apron} groundHeightAt={groundHeightAt} />
        <Surface facility={alternativeFacility('VEHICLE-01')} kind="compacted-earth" material={materials['compacted-earth']} groundHeightAt={groundHeightAt} />
        <VehicleParking groundHeightAt={groundHeightAt} />
        {ALTERNATIVE_ROADS.map((route) => <Road key={route.id} route={route} material={materials[route.category === 'pedestrian-path' ? 'compacted-earth' : 'vehicle-road']} groundHeightAt={groundHeightAt} />)}
        <Road route={ALTERNATIVE_TAXIWAY} material={materials.taxiway} groundHeightAt={groundHeightAt} />
        {Array.from({ length: 19 }, (_, i) => (
          <mesh key={i} position={[-600 + i * 32, 0.3 + (groundHeightAt?.(-600 + i * 32, -275) ?? 0), -275]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[15, 1.2]} /><meshBasicMaterial color="#e9e4d7" />
          </mesh>
        ))}
        {ALTERNATIVE_FACILITIES.map((facility) => <group key={facility.id} position={[0, groundHeightAt?.(...facility.center) ?? 0, 0]}><FacilityBuilding facility={facility} activeInteriorId={activeInteriorId} openDoorIds={openDoorIds} /></group>)}
        {ALTERNATIVE_GUARDS.map((facility, index) => <group key={index} position={[0, groundHeightAt?.(...facility.center) ?? 0, 0]}><FayidGuardPost facility={facility} /></group>)}
        <group position={[0, groundHeightAt?.(comms.center[0] + 14, comms.center[1] - 25) ?? 0, 0]}><Tower x={comms.center[0] + 14} z={comms.center[1] - 25} height={35} /></group>
        <group position={[0, groundHeightAt?.(comms.center[0] + 24, comms.center[1] + 8) ?? 0, 0]}><Tower x={comms.center[0] + 24} z={comms.center[1] + 8} height={20} /></group>
        <ParkedAircraft groundHeightAt={groundHeightAt} />
        {[-12, 0, 12].map((offset) => (
          <mesh key={offset} position={[fuel.center[0] + offset, 3.2 + (groundHeightAt?.(fuel.center[0] + offset, fuel.center[1]) ?? 0), fuel.center[1]]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[3, 3, 10, 24]} /><meshStandardMaterial color="#aaa99b" roughness={0.8} metalness={0.25} />
          </mesh>
        ))}
        {showLabels && ALTERNATIVE_FACILITIES.map((facility) => (
          <Html key={facility.id} center zIndexRange={[1, 0]} position={[facility.center[0], (groundHeightAt?.(...facility.center) ?? 0) + Math.max(5, facility.height + 5), facility.center[1]]}>
            <div style={{ ...labelStyle, transform: facility.id === 'GUARD-01' ? 'translateY(-28px)' : 'translateY(-10px)' }}>{facility.id}</div>
          </Html>
        ))}
      </group>
    </>
  )
}

function AlternativeScene({ selected, onError, onReady }: { selected: string; onError: (message: string) => void; onReady: () => void }) {
  const target = selected ? alternativeFacility(selected).center : [0, -50] as const
  return (
    <>
      <FayidDaylight />
      <ambientLight intensity={1} />
      <Desert />
      <FayidAlternativeWorld onError={onError} onReady={onReady} />
      <PreviewCamera selected={selected} />
      <OrbitControls key={selected || 'overview'} makeDefault target={[target[0], 0, target[1]]} minDistance={15} maxDistance={2800} />
    </>
  )
}

class PreviewErrorBoundary extends Component<{ children: ReactNode }, { message: string | null }> {
  state: { message: string | null } = { message: null }

  static getDerivedStateFromError(error: unknown) {
    return { message: error instanceof Error ? error.message : String(error) }
  }

  componentDidCatch(error: unknown) {
    console.error('Unable to render alternative airbase.', error)
  }

  render() {
    return this.state.message
      ? <p role="alert" dir="rtl">تعذر عرض النسخة التجريبية: {this.state.message}</p>
      : this.props.children
  }
}

export function FayidAlternativePreview() {
  const [selected, setSelected] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  return (
    <main style={{ width: '100%', height: '100%', position: 'relative', background: '#c4b393' }}>
      <aside dir="rtl" lang="ar" style={{ position: 'absolute', top: 10, right: 10, zIndex: 2, maxWidth: 350, padding: 12, background: '#fff9ebed', color: '#241f18', font: '14px/1.5 system-ui' }}>
        <strong>تصميم المطار البديل — تجريبي وخيالي</strong>
        <p style={{ margin: '5px 0' }}>للمقارنة فقط؛ المواقع والمسافات ليست تاريخية أو معايير سلامة. اسحبي لتدوير المشهد واستخدمي عجلة الماوس للتقريب.</p>
        <label htmlFor="alternative-facility">التركيز على منطقة: </label>
        <select id="alternative-facility" value={selected} onChange={(event) => setSelected(event.target.value)}>
          <option value="">المشهد كاملًا</option>
          {ALTERNATIVE_FACILITIES.map(({ id }) => <option key={id} value={id}>{id}</option>)}
        </select>
        <p style={{ margin: '5px 0 0' }}><a href="#scene-01">المشهد الحالي</a> · <a href="#fayid-greybox">النسخة الحالية للاستعراض</a> · <a href="/">الرئيسية</a></p>
        <p style={{ margin: '5px 0 0', fontSize: 11 }}>نموذج الطائرة: DaSergant، <a href="https://blendswap.com/blend/20994">MiG-21 Fighter</a>، CC0 1.0؛ الموقع والطراز للتصور فقط.</p>
        {error && <p role="alert">تعذر تحميل أحد عناصر المشهد: {error}</p>}
      </aside>
      {loading && <p dir="rtl" style={{ position: 'absolute', top: '45%', left: '40%', zIndex: 2, background: '#fff9e9', padding: 10 }}>جاري تحميل النسخة التجريبية…</p>}
      <PreviewErrorBoundary>
        <Canvas gl={{ toneMappingExposure: 1.25 }} camera={{ position: [600, 800, 900], fov: 45, near: 1, far: 7000 }} style={{ display: 'block', touchAction: 'none' }}>
          <Suspense fallback={null}><AlternativeScene selected={selected} onError={setError} onReady={() => setLoading(false)} /></Suspense>
        </Canvas>
      </PreviewErrorBoundary>
    </main>
  )
}
