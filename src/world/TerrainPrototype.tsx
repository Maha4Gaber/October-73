import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import type { ComponentRef, RefObject } from 'react'
import { NearestFilter, TextureLoader, Vector3 } from 'three'
import type { Texture } from 'three'
import { buildTerrainGeometry, decodeHeights } from './terrain'
import { buildChunkBoundaryPositions, overviewChunks, utmToWorld } from './worldGrid'
import { buildWaterGuidePositions, parseWaterGuides } from './waterGuides'
import type { WaterGuides } from './waterGuides'
import { DebugFlyCamera, keepOrbitTargetInBounds } from './DebugFlyCamera'
import { EnvironmentLayer } from './EnvironmentLayer'
import { regionExtentOutline, regionManifest } from './regionManifest'
import { buildDrapedLinePositions } from './terrainLines'
import { buildRegionalDetails, buildTerrainDetail, disposeUnusedRegionalDetails } from './terrainDetail'
import type { RegionalDetails } from './terrainDetail'
import { RegionalFocus } from './RegionalFocus'
import { loadRegionalTile, nearbyRegionalTiles, regionalTileKey } from './regionalTiles'
import type { RegionalTile, RegionalTileId } from './regionalTiles'
import { landmarkPositions, modernLandmarks } from './landmarks'
import type { LandmarkPosition } from './landmarks'

type CameraRequest = { revision: number } & (
  | { mode: 'north' | 'perspective' | 'central' }
  | { mode: 'landmark'; position: [number, number, number] }
)

function CameraView({
  controls, request, width, depth, full,
}: {
  controls: RefObject<ComponentRef<typeof OrbitControls> | null>
  request: CameraRequest
  width: number
  depth: number
  full: boolean
}) {
  const camera = useThree((state) => state.camera)
  useEffect(() => {
    const orbit = controls.current
    if (!orbit) return
    orbit.target.set(0, full ? 3000 : 100, 0)
    if (request.mode === 'landmark') {
      const [x, y, z] = request.position
      orbit.target.set(x, y, z)
      camera.position.set(x + (full ? 12000 : 3000), y + (full ? 20000 : 3000), z + (full ? 23200 : 6000))
    } else if (request.mode === 'central' && full) {
      const { x, z } = utmToWorld(regionManifest.central.origin.easting, regionManifest.central.origin.northing)
      orbit.target.set(x - 4000, 0, z + 3200)
      camera.position.set(x + 12000, 20000, z + 23200)
    } else if (request.mode === 'north') {
      camera.position.set(0, Math.max(width, depth) * 1.4, 1)
    } else if (full) {
      camera.position.set(width * 0.45, depth * 1.25, depth * 0.65)
    } else {
      camera.position.set(11000, 9000, 13000)
    }
    orbit.update()
  }, [camera, controls, request, width, depth, full])
  return null
}

function FrameRate({ onUpdate }: { onUpdate: (fps: number) => void }) {
  const counter = useRef({ frames: 0, seconds: 0 })
  useFrame((_, delta) => {
    counter.current.frames++
    counter.current.seconds += delta
    if (counter.current.seconds >= 1) {
      onUpdate(Math.round(counter.current.frames / counter.current.seconds))
      counter.current = { frames: 0, seconds: 0 }
    }
  })
  return null
}

function LandmarkProjection({
  landmarks, elements,
}: {
  landmarks: LandmarkPosition[]
  elements: RefObject<Map<string, HTMLDivElement>>
}) {
  const point = useMemo(() => new Vector3(), [])
  useFrame(({ camera, size }) => {
    for (const { landmark, position } of landmarks) {
      const element = elements.current.get(landmark.name)
      if (!element) continue
      point.set(...position).project(camera)
      const visible = point.z >= -1 && point.z <= 1 && Math.abs(point.x) <= 1 && Math.abs(point.y) <= 1
      element.style.display = visible ? 'block' : 'none'
      if (visible) {
        element.style.left = `${(point.x + 1) * size.width / 2}px`
        element.style.top = `${(1 - point.y) * size.height / 2}px`
      }
    }
  })
  return null
}

export function TerrainPrototype() {
  const [viewName, setViewName] = useState<keyof typeof regionManifest>('overview')
  const [heights, setHeights] = useState<Float32Array | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [exaggeration, setExaggeration] = useState(10)
  const [fps, setFps] = useState<number | null>(null)
  const [showChunks, setShowChunks] = useState(false)
  const [showRegionBounds, setShowRegionBounds] = useState(false)
  const [showDetail, setShowDetail] = useState(true)
  const [streamDetail, setStreamDetail] = useState(true)
  const [streamFocus, setStreamFocus] = useState<RegionalTileId | null>(null)
  const [streamTiles, setStreamTiles] = useState<{ key: string; tiles: RegionalTile[] } | null>(null)
  const [streamError, setStreamError] = useState<string | null>(null)
  const [regionalState, setRegionalState] = useState<RegionalDetails | null>(null)
  const tileCache = useRef(new Map<string, RegionalTile>())
  const committedRegional = useRef<RegionalDetails | null>(null)
  const [detailHeights, setDetailHeights] = useState<Float32Array | null>(null)
  const [detailError, setDetailError] = useState<string | null>(null)
  const [cameraMode, setCameraMode] = useState<'orbit' | 'fly'>('orbit')
  const [showWaterColor, setShowWaterColor] = useState(true)
  const [waterMask, setWaterMask] = useState<{ file: string; texture: Texture } | null>(null)
  const [waterMaskError, setWaterMaskError] = useState<string | null>(null)
  const [showWaterGuides, setShowWaterGuides] = useState(false)
  const [showLandmarks, setShowLandmarks] = useState(true)
  const [showBlockout, setShowBlockout] = useState(true)
  const [waterGuides, setWaterGuides] = useState<WaterGuides | null>(null)
  const [waterError, setWaterError] = useState<string | null>(null)
  const [referenceError, setReferenceError] = useState(false)
  const [cameraRequest, setCameraRequest] = useState<CameraRequest>({ mode: 'perspective', revision: 0 })
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const landmarkElements = useRef(new Map<string, HTMLDivElement>())
  const view = regionManifest[viewName]
  const width = (view.grid.width - 1) * view.grid.spacingX
  const depth = (view.grid.height - 1) * view.grid.spacingZ
  const full = viewName === 'overview'

  useEffect(() => {
    const controller = new AbortController()
    async function load() {
      const response = await fetch(`${import.meta.env.BASE_URL}assets/terrain/${view.file}`, {
        signal: controller.signal,
      })
      if (!response.ok) throw new Error(`Heightmap request failed: HTTP ${response.status}.`)
      setHeights(decodeHeights(await response.arrayBuffer(), view.grid.width, view.grid.height))
    }
    load().catch((reason: unknown) => {
      if (!controller.signal.aborted) {
        setError(reason instanceof Error ? reason.message : String(reason))
      }
    })
    return () => controller.abort()
  }, [view])

  useEffect(() => {
    if (!full || !showDetail || streamDetail || detailHeights) return
    const controller = new AbortController()
    async function load() {
      const detail = regionManifest.central
      const response = await fetch(`${import.meta.env.BASE_URL}assets/terrain/${detail.file}`, { signal: controller.signal })
      if (!response.ok) throw new Error(`Detail heightmap request failed: HTTP ${response.status}.`)
      const decoded = decodeHeights(await response.arrayBuffer(), detail.grid.width, detail.grid.height)
      if (!controller.signal.aborted) setDetailHeights(decoded)
    }
    load().catch((reason: unknown) => {
      if (!controller.signal.aborted) setDetailError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => controller.abort()
  }, [full, showDetail, streamDetail, detailHeights])

  useEffect(() => {
    if (!full || !streamDetail || !heights || !streamFocus) return
    const controller = new AbortController()
    const ids = nearbyRegionalTiles(streamFocus, heights)
    const key = regionalTileKey(streamFocus)
    async function load() {
      const tiles = await Promise.all(ids.map((id) => {
        const cached = tileCache.current.get(regionalTileKey(id))
        return cached ? Promise.resolve(cached) : loadRegionalTile(id, controller.signal)
      }))
      if (controller.signal.aborted) return
      tileCache.current = new Map(tiles.map((tile) => [regionalTileKey(tile.id), tile]))
      setStreamTiles({ key, tiles })
    }
    load().catch((reason: unknown) => {
      if (!controller.signal.aborted) setStreamError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => controller.abort()
  }, [full, streamDetail, heights, streamFocus])

  useEffect(() => {
    if (!showWaterColor) return
    let active = true
    const texture = new TextureLoader().load(
      `${import.meta.env.BASE_URL}assets/terrain/${view.waterMask}`,
      (loaded) => {
        if (!active) return
        loaded.minFilter = NearestFilter
        loaded.magFilter = NearestFilter
        loaded.generateMipmaps = false
        loaded.needsUpdate = true
        setWaterMask({ file: view.waterMask, texture: loaded })
      },
      undefined,
      () => {
        if (active) setWaterMaskError(`Could not load ${view.waterMask}.`)
      },
    )
    return () => {
      active = false
      texture.dispose()
    }
  }, [showWaterColor, view])

  useEffect(() => {
    if (!showWaterGuides || waterGuides) return
    const controller = new AbortController()
    async function load() {
      const response = await fetch(`${import.meta.env.BASE_URL}assets/terrain/modern_water_guides.json`, {
        signal: controller.signal,
      })
      if (!response.ok) throw new Error(`Water guide request failed: HTTP ${response.status}.`)
      const data: unknown = await response.json()
      setWaterGuides(parseWaterGuides(data))
    }
    load().catch((reason: unknown) => {
      if (!controller.signal.aborted) setWaterError(reason instanceof Error ? reason.message : String(reason))
    })
    return () => controller.abort()
  }, [showWaterGuides, waterGuides])

  const detail = useMemo(() => {
    if (!full || !showDetail || streamDetail || !heights || !detailHeights) return null
    try {
      return { result: buildTerrainDetail(heights, view.grid, view.origin, detailHeights, regionManifest.central.grid, regionManifest.central.origin, exaggeration), error: null }
    } catch (reason: unknown) {
      return { result: null, error: reason instanceof Error ? reason.message : String(reason) }
    }
  }, [full, showDetail, streamDetail, heights, detailHeights, view, exaggeration])
  useEffect(() => () => detail?.result?.geometry.dispose(), [detail])
  const regional = full && streamDetail && regionalState?.overviewHeights === heights &&
    regionalState.overview === view.grid && regionalState.origin === view.origin &&
    regionalState.exaggeration === exaggeration ? regionalState : null
  useEffect(() => {
    if (!full || !streamDetail || !heights || !streamTiles) return
    let active = true
    Promise.resolve().then(() => {
      if (!active) return
      setRegionalState(buildRegionalDetails(streamTiles.tiles, heights, view.grid, view.origin, exaggeration, committedRegional.current))
    })
    return () => { active = false }
  }, [full, streamDetail, heights, streamTiles, view, exaggeration])
  useEffect(() => {
    disposeUnusedRegionalDetails(committedRegional.current, regional)
    committedRegional.current = regional
  }, [regional])
  useEffect(() => () => {
    disposeUnusedRegionalDetails(committedRegional.current, null)
    committedRegional.current = null
  }, [])
  const terrain = useMemo(() => {
    if (!heights) return null
    try {
      const replacedCells = new Set(detail?.result?.replacedCells)
      for (const patch of regional?.patches ?? []) {
        for (const cell of patch.replacedCells) replacedCells.add(cell)
      }
      return { geometry: buildTerrainGeometry(heights, view.grid, exaggeration, replacedCells), error: null }
    } catch (reason: unknown) {
      return { geometry: null, error: reason instanceof Error ? reason.message : String(reason) }
    }
  }, [heights, view, exaggeration, detail, regional])
  useEffect(() => () => terrain?.geometry?.dispose(), [terrain])
  const boundaries = useMemo(
    () => full && showChunks && heights ? buildChunkBoundaryPositions(heights, exaggeration) : null,
    [full, showChunks, heights, exaggeration],
  )
  const regionBounds = useMemo(() => {
    if (!full || !showRegionBounds || !heights) return null
    try {
      return {
        positions: buildDrapedLinePositions([regionExtentOutline(regionManifest.central)], heights, view.grid, view.origin, exaggeration),
        error: null,
      }
    } catch (reason: unknown) {
      return { positions: null, error: reason instanceof Error ? reason.message : String(reason) }
    }
  }, [full, showRegionBounds, heights, view, exaggeration])
  const water = useMemo(() => {
    if (!showWaterGuides || !waterGuides || !heights) return null
    try {
      return { positions: buildWaterGuidePositions(waterGuides, heights, view.grid, view.origin, exaggeration), error: null }
    } catch (reason: unknown) {
      return { positions: null, error: reason instanceof Error ? reason.message : String(reason) }
    }
  }, [showWaterGuides, waterGuides, heights, view, exaggeration])
  const landmarks = useMemo(() => {
    if ((!showLandmarks && !showBlockout) || !heights) return null
    try {
      return { positions: landmarkPositions(modernLandmarks, heights, view.grid, view.origin, exaggeration), error: null }
    } catch (reason: unknown) {
      return { positions: [], error: reason instanceof Error ? reason.message : String(reason) }
    }
  }, [showLandmarks, showBlockout, heights, view, exaggeration])

  function changeView(next: keyof typeof regionManifest) {
    if (next === viewName) return
    setHeights(null)
    setError(null)
    setFps(null)
    setReferenceError(false)
    setWaterMask(null)
    setWaterMaskError(null)
    setCameraRequest((previous) => ({ mode: 'perspective', revision: previous.revision + 1 }))
    setViewName(next)
  }

  return (
    <>
      <div style={{ position: 'absolute', top: 12, left: 12, zIndex: 1, padding: 12, maxWidth: 'min(350px, calc(40vw - 24px))', maxHeight: '90%', overflowY: 'auto', color: 'white', background: '#132037ed', fontFamily: 'sans-serif' }}>
        <strong>Terrain prototype — modern reference</strong>
        <p>{view.description} This is not a reconstruction of 1973. North is −Z, east is +X.</p>
        <label>
          Region: <select value={viewName} onChange={(event) => {
            const value = event.target.value
            if (value === 'overview' || value === 'central') changeView(value)
          }}>
            <option value="overview">{regionManifest.overview.label}</option>
            <option value="central">{regionManifest.central.label}</option>
          </select>
        </label>
        <p>Width ≈ {(width / 1000).toFixed(2)} km · White bar: {view.scaleMetres / 1000} km · Yellow arrow: north · FPS: {fps ?? '...'}</p>
        <label>
          Vertical exaggeration: {exaggeration}×
          <input type="range" min="1" max="30" value={exaggeration} onChange={(event) => setExaggeration(Number(event.target.value))} />
        </label>
        {full && (
          <>
            <label style={{ display: 'block' }}>
              <input type="checkbox" checked={showChunks} onChange={(event) => setShowChunks(event.target.checked)} />
              Show provisional chunk grid ({overviewChunks.length})
            </label>
            <label style={{ display: 'block' }}>
              <input type="checkbox" checked={streamDetail} onChange={(event) => {
                setStreamError(null)
                setStreamDetail(event.target.checked)
              }} />
              Stream regional terrain detail
            </label>
            {streamDetail && <small style={{ display: 'block' }}>Detail loads near the orbit target or fly camera; distant areas stay coarse. The outer edge blends to the overview; missing detail uses the overview.</small>}
            <label style={{ display: 'block' }}>
              <input type="checkbox" checked={showDetail} onChange={(event) => {
                setDetailError(null)
                setShowDetail(event.target.checked)
              }} disabled={streamDetail} />
              Show Central Suez terrain detail
            </label>
            {showDetail && !streamDetail && <small style={{ display: 'block' }}>Modern detail blends into the coarse overview. Water color and guides remain approximate overview references.</small>}
            <label style={{ display: 'block' }}>
              <input type="checkbox" checked={showRegionBounds} onChange={(event) => setShowRegionBounds(event.target.checked)} />
              Show Central Suez preview extent
            </label>
            {showRegionBounds && <small style={{ display: 'block' }}>Magenta: approximate rectangular preview extent, not a playable or historical boundary. Gaps indicate missing terrain.</small>}
          </>
        )}
        <label style={{ display: 'block' }}>
          <input type="checkbox" checked={showWaterColor} onChange={(event) => {
            setWaterMask(null)
            setWaterMaskError(null)
            setShowWaterColor(event.target.checked)
          }} />
          Show modern water color
        </label>
        {showWaterColor && (
          <small style={{ display: 'block' }}>Approximate modern water color follows the terrain, not a flat water surface. The canal width is schematic; missing terrain remains uncolored. Not a 1973 reconstruction.</small>
        )}
        <label style={{ display: 'block' }}>
          <input type="checkbox" checked={showWaterGuides} onChange={(event) => {
            setWaterError(null)
            setShowWaterGuides(event.target.checked)
          }} />
          Show modern water guides
        </label>
        {showWaterGuides && (
          <small style={{ display: 'block' }}>
            Blue: canal and water polygon outlines. Gold: schematic bank guides. Approximate; polygon closures are not necessarily shorelines. Not 1973 water surfaces.
          </small>
        )}
        <label style={{ display: 'block' }}>
          <input type="checkbox" checked={showLandmarks} onChange={(event) => setShowLandmarks(event.target.checked)} />
          Show modern location markers
        </label>
        {showLandmarks && (
          <small style={{ display: 'block' }}>Modern orientation only, not 1973 event locations. Marker height uses this view's base terrain and may differ from detail. Points outside this view or without terrain are omitted.</small>
        )}
        <label style={{ display: 'block' }}>
          <input type="checkbox" checked={showBlockout} onChange={(event) => setShowBlockout(event.target.checked)} />
          Show Central Suez blockout markers
        </label>
        {showBlockout && (
          <small style={{ display: 'block' }}>Turquoise symbols are oversized temporary guides at modern reference points, not buildings, historical events or precise ground positions.</small>
        )}
        {showLandmarks && landmarks && landmarks.positions.length > 0 && (
          <details>
            <summary>Focus a modern location</summary>
            {landmarks.positions.map(({ landmark, position }) => (
              <button key={landmark.name} type="button" style={{ display: 'block', marginTop: 4 }} onClick={() => {
                setCameraMode('orbit')
                setCameraRequest((previous) => ({
                  mode: 'landmark',
                  position: [position[0], position[1] - Math.min(view.grid.spacingX, view.grid.spacingZ) * 2, position[2]],
                  revision: previous.revision + 1,
                }))
              }}>
                {landmark.name}
              </button>
            ))}
          </details>
        )}
        {(showWaterColor || showWaterGuides || showLandmarks || showBlockout) && (
          <small style={{ display: 'block' }}>
            © <a href="https://www.openstreetmap.org/copyright" style={{ color: '#b8dcff' }}>OpenStreetMap contributors</a> (
            <a href="https://opendatacommons.org/licenses/odbl/1-0/" style={{ color: '#b8dcff' }}>ODbL 1.0</a>).
          </small>
        )}
        {(showLandmarks || showBlockout) && (
          <small style={{ display: 'block' }}>
            Abu Sultan Air Base vicinity: <a href="https://en.wikipedia.org/wiki/Abu_Sultan_Air_Base" style={{ color: '#b8dcff' }}>Wikipedia contributors</a>, <a href="https://creativecommons.org/licenses/by-sa/4.0/" style={{ color: '#b8dcff' }}>CC BY-SA 4.0</a>.
          </small>
        )}
        <p>
          <label>Camera: <select value={cameraMode} onChange={(event) => {
            setCameraMode(event.target.value === 'fly' ? 'fly' : 'orbit')
          }}>
            <option value="orbit">Orbit</option>
            <option value="fly">Debug fly</option>
          </select></label>
        </p>
        {cameraMode === 'orbit' ? (
          <p>Drag to rotate and use the mouse wheel to zoom. Panning is limited to the preview extent.</p>
        ) : (
          <p>Click the map, then use W/A/S/D to move, Q/E to descend or ascend, and arrow keys to look. This debug camera has no terrain collision; reset returns to orbit.</p>
        )}
        <button type="button" onClick={() => {
          setCameraMode('orbit')
          setCameraRequest((previous) => ({ mode: 'north', revision: previous.revision + 1 }))
        }}>North-up view</button>{' '}
        <button type="button" onClick={() => {
          setCameraMode('orbit')
          setCameraRequest((previous) => ({ mode: 'perspective', revision: previous.revision + 1 }))
        }}>Reset view</button>{' '}
        {full && <button type="button" onClick={() => {
          setShowRegionBounds(true)
          setCameraMode('orbit')
          setCameraRequest((previous) => ({ mode: 'central', revision: previous.revision + 1 }))
        }}>Focus Central Suez extent</button>}
        {(error || terrain?.error) && <p role="alert">Unable to display elevation data: {error || terrain?.error}</p>}
        {(waterError || water?.error) && <p role="alert">Unable to display water guides: {waterError || water?.error}</p>}
        {landmarks?.error && <p role="alert">Unable to display location markers: {landmarks.error}</p>}
        {full && streamDetail && (streamError || regional?.error) && <p role="alert">Unable to display regional terrain detail: {streamError || regional?.error}</p>}
        {full && streamDetail && streamFocus && !streamError && !regional?.error &&
          (streamTiles?.key !== regionalTileKey(streamFocus) || regional?.tiles !== streamTiles?.tiles) && <p role="status">Loading regional terrain detail...</p>}
        {full && streamDetail && regional?.patches.some((patch) => patch.missingSamples > 0) && <small style={{ display: 'block' }}>Some detail samples are unavailable; those locations use the coarse overview.</small>}
        {full && !streamDetail && showDetail && (detailError || detail?.error) && <p role="alert">Unable to display Central Suez terrain detail: {detailError || detail?.error}</p>}
        {full && !streamDetail && showDetail && !detailHeights && !detailError && <p role="status">Loading Central Suez terrain detail...</p>}
        {regionBounds?.error && <p role="alert">Unable to display preview extent: {regionBounds.error}</p>}
        {showWaterColor && waterMaskError && <p role="alert">Unable to display water color: {waterMaskError}</p>}
        {showWaterColor && !waterMask && !waterMaskError && <p role="status">Loading modern water color...</p>}
        {showWaterGuides && !waterGuides && !waterError && <p role="status">Loading modern water guides...</p>}
        {!error && !heights && <p role="status">Loading elevation data...</p>}
        <a href="#" style={{ color: '#b8dcff' }}>Back to the original test scene</a>
        <details>
          <summary>Data source and terms of use</summary>
          <small>
            produced using Copernicus WorldDEM-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA; all rights reserved.
            {' '}The organisations in charge of the Copernicus programme by law or by delegation do not incur any liability for any use of the Copernicus WorldDEM-30.
            {' '}Water references: © <a href="https://www.openstreetmap.org/copyright" style={{ color: '#b8dcff' }}>OpenStreetMap contributors</a>, ODbL 1.0; schematic canal width is based on a nominal Suez Canal Authority width and is not surveyed.
          </small>
        </details>
      </div>
      <details style={{ position: 'absolute', top: 12, right: 12, zIndex: 1, padding: 12, width: 'min(280px, 35vw)', maxHeight: '90%', overflowY: 'auto', color: 'white', background: '#132037ed', fontFamily: 'sans-serif' }}>
        <summary>QGIS hillshade reference</summary>
        <p>Modern reference, north up. Shading and detail differ from the 3D view.</p>
        {referenceError ? <p role="alert">Unable to load the hillshade reference.</p> : (
          <img
            src={`${import.meta.env.BASE_URL}assets/terrain/${view.reference}`}
            alt={`North-up hillshade of ${view.label}`}
            onError={() => setReferenceError(true)}
            style={{ display: 'block', maxWidth: '100%', maxHeight: '60vh', margin: 'auto' }}
          />
        )}
      </details>
      {terrain?.geometry && (
        <Canvas key={viewName} camera={{ position: full ? [width * 0.45, depth * 1.25, depth * 0.65] : [11000, 9000, 13000], fov: 45, near: 1, far: full ? 5000000 : 100000 }}>
          <ambientLight intensity={0.65} />
          <directionalLight position={[-width, depth, -depth]} intensity={1.8} />
          <group name="WorldRoot">
            <group name="TerrainLayer">
              <mesh geometry={terrain.geometry}>
                <meshStandardMaterial color="#b6a27c" roughness={1} />
              </mesh>
              {detail?.result && (
                <mesh geometry={detail.result.geometry}>
                  <meshStandardMaterial color="#b6a27c" roughness={1} />
                </mesh>
              )}
              {regional?.patches.map((patch, index) => (
                <mesh key={index} geometry={patch.geometry}>
                  <meshStandardMaterial color="#b6a27c" roughness={1} />
                </mesh>
              ))}
            </group>
            <group name="WaterReferenceLayer">
              {showWaterColor && waterMask?.file === view.waterMask && (
                <>
                  <mesh geometry={terrain.geometry}>
                    <meshStandardMaterial color="#2988b5" roughness={1} alphaMap={waterMask.texture} alphaTest={0.5} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
                  </mesh>
                  {detail?.result && (
                    <mesh geometry={detail.result.geometry}>
                      <meshStandardMaterial color="#2988b5" roughness={1} alphaMap={waterMask.texture} alphaTest={0.5} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
                    </mesh>
                  )}
                  {regional?.patches.map((patch, index) => (
                    <mesh key={index} geometry={patch.geometry}>
                      <meshStandardMaterial color="#2988b5" roughness={1} alphaMap={waterMask.texture} alphaTest={0.5} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
                    </mesh>
                  ))}
                </>
              )}
              {water?.positions && (
                <>
                  <lineSegments>
                    <bufferGeometry>
                      <bufferAttribute attach="attributes-position" args={[water.positions.water, 3]} />
                    </bufferGeometry>
                    <lineBasicMaterial color="#46d8ff" />
                  </lineSegments>
                  <lineSegments>
                    <bufferGeometry>
                      <bufferAttribute attach="attributes-position" args={[water.positions.banks, 3]} />
                    </bufferGeometry>
                    <lineBasicMaterial color="#ffe66d" />
                  </lineSegments>
                </>
              )}
            </group>
            <EnvironmentLayer />
            <group name="LandmarkLayer">
              {showBlockout && landmarks?.positions.filter(({ landmark }) => landmark.blockout).map(({ landmark, position }) => {
                const markerHeight = full ? 4000 : 600
                const markerRadius = full ? 300 : 45
                const base = position[1] - Math.min(view.grid.spacingX, view.grid.spacingZ) * 2
                return (
                  <group key={landmark.name} name={`Blockout: ${landmark.name}`} position={[position[0], base, position[2]]}>
                    <mesh position={[0, markerHeight / 2, 0]}>
                      <cylinderGeometry args={[markerRadius * 0.3, markerRadius * 0.3, markerHeight, 8]} />
                      <meshBasicMaterial color="#26e3c4" />
                    </mesh>
                    <mesh position={[0, markerHeight, 0]}>
                      <octahedronGeometry args={[markerRadius, 0]} />
                      <meshBasicMaterial color="#26e3c4" />
                    </mesh>
                  </group>
                )
              })}
            </group>
            <group name="DebugLayer">
              {regionBounds?.positions && (
                <lineSegments>
                  <bufferGeometry>
                    <bufferAttribute attach="attributes-position" args={[regionBounds.positions, 3]} />
                  </bufferGeometry>
                  <lineBasicMaterial color="#ff55de" />
                </lineSegments>
              )}
              {boundaries && (
                <lineSegments>
                  <bufferGeometry>
                    <bufferAttribute attach="attributes-position" args={[boundaries, 3]} />
                  </bufferGeometry>
                  <lineBasicMaterial color="#ff9e42" />
                </lineSegments>
              )}
            </group>
          </group>
          <mesh position={[-width / 2 + view.scaleMetres / 2, full ? 30000 : 500, -depth / 2 + view.scaleMetres * 0.15]}>
            <boxGeometry args={[view.scaleMetres, view.scaleMetres * 0.03, view.scaleMetres * 0.03]} />
            <meshBasicMaterial color="white" />
          </mesh>
          <group position={[-width / 2 + view.scaleMetres * 0.9, full ? 31000 : 550, -depth / 2 + view.scaleMetres * 1.4]} scale={view.scaleMetres / 1000}>
            <mesh>
              <boxGeometry args={[60, 30, 1000]} />
              <meshBasicMaterial color="#ffdb4d" />
            </mesh>
            <mesh position={[0, 0, -650]} rotation={[-Math.PI / 2, 0, 0]}>
              <coneGeometry args={[150, 300, 16]} />
              <meshBasicMaterial color="#ffdb4d" />
            </mesh>
          </group>
          {import.meta.env.DEV && <axesHelper args={[view.scaleMetres]} />}
          {cameraMode === 'orbit' ? (
            <>
              <OrbitControls
                ref={controls}
                makeDefault
                target={[0, full ? 3000 : 100, 0]}
                maxDistance={full ? 1500000 : 60000}
                onChange={() => {
                  const orbit = controls.current
                  if (orbit) keepOrbitTargetInBounds(orbit.target, orbit.object.position, { width, depth, maxHeight: depth * 1.5 })
                }}
              />
              <CameraView controls={controls} request={cameraRequest} width={width} depth={depth} full={full} />
            </>
          ) : <DebugFlyCamera width={width} depth={depth} full={full} />}
          {full && streamDetail && (
            <RegionalFocus controls={controls} cameraMode={cameraMode} onChange={(id) => {
              setStreamError(null)
              setStreamFocus(id)
            }} />
          )}
          {showLandmarks && landmarks && <LandmarkProjection landmarks={landmarks.positions} elements={landmarkElements} />}
          <FrameRate onUpdate={setFps} />
        </Canvas>
      )}
      {terrain?.geometry && showLandmarks && landmarks && (
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
          {landmarks.positions.map(({ landmark }) => (
            <div
              key={landmark.name}
              ref={(element) => {
                if (element) landmarkElements.current.set(landmark.name, element)
                else landmarkElements.current.delete(landmark.name)
              }}
              aria-label={`${landmark.name}, modern reference`}
              style={{ display: 'none', position: 'absolute', transform: 'translate(-10px, -50%)', whiteSpace: 'nowrap', color: '#fff', background: '#132037e8', border: '1px solid #ffd56b', borderRadius: 4, padding: '3px 6px', font: '12px sans-serif' }}
            >
              <span style={{ color: '#ffd56b' }}>●</span> {landmark.name}
            </div>
          ))}
        </div>
      )}
    </>
  )
}
