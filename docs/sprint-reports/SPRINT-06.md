# Sprint 06 Report — World blockout and region/chunk architecture

## 1. Summary
- Goal: create an inspectable central-sector greybox and technical structure for expansion.
- Actual hours: not recorded.
- Status: closed as partial on 2026-11-28 with user approval, accepting the documented performance, memory and scope limitations. Approval to start Sprint 07 has not been given.

## 2. Work status
| Task | Status | Evidence | Notes |
|---|---|---|---|
| World coordinates | Done | `src/world/worldGrid.ts`; `docs/ARCHITECTURE.md` | EPSG:32636, one unit per metre, east +X and north -Z. |
| Regions and chunk topology | Partial | `src/world/regionManifest.ts`; `src/world/worldGrid.ts`; `src/world/regionalTiles.ts` | Two overlapping previews, a provisional 4 x 4 debug grid, and a separate streamed regional-detail grid; these are not final playable regions. |
| Scene layers | Partial | `src/world/TerrainPrototype.tsx`; `src/world/EnvironmentLayer.tsx`; `src/world/landmarks.ts` | Terrain, reference water, environment, landmarks and debug groups exist. Modern location labels, camera focus and three optional oversized 3D orientation symbols are available. The environment group has a separate empty technical component; natural assets remain deferred. No interaction layer or playable world yet. |
| Terrain and water references | Partial | `src/world/terrainDetail.ts`; `src/world/regionalTiles.ts`; `docs/WORLD_SCOPE.md` | Up to 3 x 3 nearby regional tiles load on demand and blend to the overview; optional Central Suez integration remains available when streaming is off. Water guides and draped color are approximate modern references, not final water surfaces or 1973 evidence. Extended streaming performance and memory testing remain open. |
| Camera and bounds | Partial | `src/world/DebugFlyCamera.tsx`; `src/world/TerrainPrototype.tsx` | Bounded debug fly, bounded orbit panning, zoom-out cap, reset and optional chunk/central-preview outlines. No terrain collision; a camera can still face away from or pass below terrain. |
| User review | Done for partial closure | User screenshot and confirmations on 2026-11-28 | Earlier screenshot showed Debug fly, the orange chunk grid, water color and 58 FPS. After regional streaming and marker work, the user reported smooth movement and 30 FPS after settling; no screenshot or sustained benchmark was provided for that reading. The user confirmed reviewing appearance and movement after the latest changes and approved closure with the stated limitations. |

## 3. Files changed
- Created during Sprint 06: `src/world/worldGrid.ts`, `waterGuides.ts`, `terrainLines.ts`, `terrainDetail.ts`, `DebugFlyCamera.tsx`, `regionManifest.ts`, `regionalTiles.ts`, `RegionalFocus.tsx`; related tests including `tests/regionalTiles.test.ts`; `scripts/export_regional_detail.py`; modern water assets; and this report. The generated regional archive is local and Git-ignored.
- Modified during Sprint 06: `src/world/TerrainPrototype.tsx`, `src/world/terrain.ts`, `tests/terrain.test.ts`, `docs/ARCHITECTURE.md`, `docs/WORLD_SCOPE.md`.
- Removed: none.

## 4. Tests executed
| Test | Command / steps | Actual |
|---|---|---|
| Static checks | `npm run type-check`; `npm run lint` | Passed on 2026-11-28. |
| Unit tests | `npm run test` | 28 tests passed, including marker placement and NoData handling, regional tile selection and Range validation, detail blending, normals and patch reuse/disposal. Vitest failed to initialize suites when launched from the Pylance tool's lowercase-drive working directory; explicitly using the uppercase `D:` working directory passed. |
| Production build | `npm run build` | Passed after streaming changes; Vite reported a chunk larger than 500 kB. |
| Browser | Enable chunk grid and preview outline; focus central extent; pan, switch views, toggle detail, water guides and color, use debug fly and reset. | Automated browser checks showed visible terrain/overlays, a change when toggling detail, working view switching and reset, and no UI alerts. Deliberately blocked water-mask and detail requests produced error alerts and recovered after retry. |
| Modern mask alignment | Check representative Gulf/lake and land pixels, island hole, dimensions and corresponding overlay in both views. | Samples and browser inspection agreed with the modern sources; this is not historical validation. |
| Regional archive and streaming | Compare sample shared edges and source elevations; focus Central Suez, move in Debug fly, switch views and exaggeration; simulate a server without Range support. | Four sampled neighboring edge pairs matched; three interior elevations approximately matched source samples. Browser requested 9 distinct tile ranges on focus and 12 on fly movement, with no UI alerts. View/exaggeration switching worked; simulated non-Range responses produced an alert and moving to another focus recovered. Coverage and seam appearance are not exhaustively verified. |
| Regional geometry reuse | Compare a one-row neighborhood change using real tile data; switch view, exaggeration and streaming in the browser. | Six of nine patches were reused, with removed geometry disposed and changes in exaggeration rebuilding patches. In four local Node samples, building the next neighborhood took 214-702 ms with reuse versus 517-1542 ms without reuse; timings varied with system load and exclude rendering. Browser switching produced no UI alerts; further sustained navigation testing is needed. |
| Regional tile transition | Check synthetic neighboring tiles and two shared edges from real regional data. | Regional edge blending was narrowed from two overview intervals to one, retaining coarse-height agreement on tile boundaries. Shared real-data vertices differed by at most 0.000062 m at 1x exaggeration for the two sampled edges. Browser focus and fly movement produced no alerts. Strips remain and visual review is pending. |
| Regional neighborhood seams | Check synthetic adjoining tiles, a missing diagonal, NoData at an edge, mismatched data and a changed neighborhood; compare real tiles and switch browser views. | Internal edges now retain detail and the exposed perimeter blends to the overview. In one real 3 x 3 neighborhood, 2,232 shared vertex pairs matched at 1x exaggeration; reblended and fully rebuilt vertex heights matched. A browser check at Ismailia, Suez and El Arish and a view switch showed no alerts or page errors. Shading seams and missing-detail fallback remain possible; user visual review is pending. |
| Neighborhood rebuild cost | Compare three reblended and fully rebuilt neighborhood transitions in the browser using real data. | Reblending took 391–399 ms and full rebuilding 397–417 ms in this limited sample, excluding rendering. It still runs on the main thread and is not a sustained benchmark or a guarantee for the user's device. |
| Detail normal optimization | Compare typed-array detail normals with Three.js. | Base normals matched Three.js in tests. A direct calculation on nine real-data meshes took 17–22 ms versus 135–164 ms for Three.js in three browser samples, excluding rendering. A previously reported full-transition comparison was invalid because the browser reused a cached older module; it does not establish a transition speedup. Conditions can vary and these are not sustained benchmarks. |
| Regional shading seams | Compare shared vertex normals at 10x exaggeration in one real neighborhood and test four-way corners and changing neighbors. | Before averaging, 1,597 of 2,072 shared pairs differed by over 5 degrees; after averaging, all 2,072 pairs had identical normal components. A moved neighborhood's positions and normals matched a fresh build. Outer edges, missing detail and other visual artifacts remain possible. |
| Navigation and memory sample | Keep the browser visible; visit six locations twice at four-second intervals, then settle for ten seconds. | Approximately 60 seconds: 3,077 frames, mean frame interval 19.6 ms, 95th percentile 33.4 ms, 16 intervals over 100 ms; 32 long tasks, maximum 510 ms. Sampled browser JS heap ranged 236–433 MiB and was 238 MiB initially and 237 MiB at the end. All 103 regional requests returned 206; no UI alerts or page errors. Heap values exclude GPU memory and do not prove absence of leaks. The automated test is not a guarantee of performance or a long-duration memory test on the user's device. |
| Modern location markers | Transform existing references to UTM; toggle markers, focus Ismailia and switch views in the browser. | Twelve points have valid overview terrain; two fall within the central preview. The marker toggle and focus worked without browser errors in the final check. User review remains pending. |
| Central Suez blockout | Toggle turquoise symbols independently of text labels, focus Ismailia, and switch between views. | Browser canvas changed with symbols enabled versus disabled even when text labels were off; Ismailia's symbol was visually present, and switching views produced no alerts or new errors. User review remains pending. |

## 5. Manual test instructions
1. Open the terrain prototype in the browser and refresh.
2. Select **Full region** and enable **Show provisional chunk grid (16)**. Inspect the orange technical grid.
3. Use **Focus Central Suez extent** and inspect the magenta preview rectangle. It is not a historical or playable boundary.
4. Choose **Debug fly**, click the map and try W/A/S/D, Q/E and arrow keys. Use **Reset view** to return to orbit.
5. Keep **Stream regional terrain detail** enabled, explore different areas and allow loading to settle.
6. Enable **Show modern location markers** and **Show Central Suez blockout markers**. Open **Focus a modern location** and select Ismailia, the lake or Abu Sultan to inspect the oversized turquoise symbol. Ismailia is outside the separate Central Suez view. Send a screenshot and the settled FPS; capture any visible error and steps.

## 6. Historical and licensing review
- No new 1973 locations or terrain claims. Copernicus GLO-30 is a modern surface model, not bathymetry or historical ground.
- Water polygons and centerlines are modern OpenStreetMap references; canal width is schematic. The Gulf polygon may contain an artificial closure.
- Location markers are modern representative points, not 1973 event locations. The Abu Sultan Air Base vicinity is not an exact Deversoir crossing or historical event. The source attribution and CC BY-SA 4.0 link appear alongside the marker control.
- The three turquoise 3D symbols reuse those modern points and are temporary orientation aids, not representations of real structures or historical events.
- Attribution appears in the application: © OpenStreetMap contributors, ODbL 1.0; Copernicus attribution and liability notice are also displayed. Review applicable terms and ODbL obligations before distribution. See `docs/WORLD_SCOPE.md` and the DEM source metadata.

## 7. Blockers and risks
- The user approved partial closure after reviewing appearance and movement. A sustained target-machine performance and memory benchmark remains open; the earlier reported 30 FPS was a settled reading, not a sustained benchmark.
- User screenshots on 2026-11-28 showed 7 FPS with modern water color enabled and 58 FPS with Debug fly, water color and the chunk grid enabled; earlier screenshots showed 55–60 FPS in other states. These are instantaneous readings, not a causal comparison or a sustained benchmark.
- Overview resolution is coarse; NoData hides terrain and portions of overlays. The 284 m water-mask pixels can lose or shift narrow canal sections.
- Integrated central elevations are resampled and blended near the edge; overview water color and guides are still coarse and may not precisely match the detail. This is not a seamless historical reconstruction.
- Regional internal edges retain detail and shared normals are averaged, but missing detail and the coarse outer transition may still be visible. Reblending and normal recomputation, building new tiles and rebuilding the overview or changing exaggeration can still cause temporary stalls. Cached samples also increase memory use. The large generated archive is ignored by Git and requires a Range-capable host.
- Camera controls do not implement player movement, terrain collision or the geographic world boundary. A reset is available if the view is lost.
- Location-label and 3D-symbol heights use the base grid rather than streamed detail; symbols can float or intersect detailed terrain, and labels can overlap or appear through hills. They are orientation aids, not exact ground placements.

## 8. Deferred work
- Further seam and shading refinement, optimization and sustained performance/memory testing for regional streaming remain future work; the 4 x 4 grid remains a technical overlay.
- Actual water surfaces, refinement and realistic water behavior: Sprint 07 or later, after approval to advance.
- Independent historical validation, broader source licensing review, sustained performance and memory testing remain open.

## 9. Performance / quality
- Type check, lint, 28 tests and production build passed. Existing Vite bundle-size warning and a Three.js deprecation warning remain.
- In one controlled browser sample after settling at the Central Suez focus, five instantaneous readings were 47-51 FPS with regional streaming, versus 60 FPS with both detail options off and 60 FPS with Central Suez detail alone. This is not a sustained benchmark or a guarantee on the user's device; occasional much lower transient readings were also observed.
- On 2026-11-28 the user reported smooth movement and 30 FPS after the view settled. The exact view and test duration were not recorded; this is not a sustained benchmark.
- FPS values above are snapshots only; the display updates approximately once per second and is not a benchmark.

## 10. Recommendation
- Sprint 06 closed as partial with user approval and the limitations above.
- Starting Sprint 07 still requires separate user approval. Proposed first task after approval: review water/terrain refinement scope and source limitations before implementing it.
