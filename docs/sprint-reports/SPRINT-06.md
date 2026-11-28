# Sprint 06 Report — World blockout and region/chunk architecture

## 1. Summary
- Goal: create an inspectable central-sector greybox and technical structure for expansion.
- Actual hours: not recorded.
- Status: in progress; user reported navigation works well on 2026-11-28 and chose to continue Sprint 06 with regional detail streamed near exploration.

## 2. Work status
| Task | Status | Evidence | Notes |
|---|---|---|---|
| World coordinates | Done | `src/world/worldGrid.ts`; `docs/ARCHITECTURE.md` | EPSG:32636, one unit per metre, east +X and north -Z. |
| Regions and chunk topology | Partial | `src/world/regionManifest.ts`; `src/world/worldGrid.ts`; `src/world/regionalTiles.ts` | Two overlapping previews, a provisional 4 x 4 debug grid, and a separate streamed regional-detail grid; these are not final playable regions. |
| Scene layers | Partial | `src/world/TerrainPrototype.tsx` | Terrain, reference water, environment, landmarks and debug groups exist; environment and landmark groups are empty. No interaction layer or playable world yet. |
| Terrain and water references | Partial | `src/world/terrainDetail.ts`; `src/world/regionalTiles.ts`; `docs/WORLD_SCOPE.md` | Up to 3 x 3 nearby regional tiles load on demand and blend to the overview; optional Central Suez integration remains available when streaming is off. Water guides and draped color are approximate modern references, not final water surfaces or 1973 evidence. User review of streaming is pending. |
| Camera and bounds | Partial | `src/world/DebugFlyCamera.tsx`; `src/world/TerrainPrototype.tsx` | Bounded debug fly, bounded orbit panning, zoom-out cap, reset and optional chunk/central-preview outlines. No terrain collision; a camera can still face away from or pass below terrain. |
| User review | Partial | User screenshot and confirmation on 2026-11-28 | User reported movement works well. Screenshot shows Debug fly, the orange chunk grid, water color and 58 FPS; the magenta preview outline is enabled but is not discernible in that view. |

## 3. Files changed
- Created during Sprint 06: `src/world/worldGrid.ts`, `waterGuides.ts`, `terrainLines.ts`, `terrainDetail.ts`, `DebugFlyCamera.tsx`, `regionManifest.ts`, `regionalTiles.ts`, `RegionalFocus.tsx`; related tests including `tests/regionalTiles.test.ts`; `scripts/export_regional_detail.py`; modern water assets; and this report. The generated regional archive is local and Git-ignored.
- Modified during Sprint 06: `src/world/TerrainPrototype.tsx`, `src/world/terrain.ts`, `tests/terrain.test.ts`, `docs/ARCHITECTURE.md`, `docs/WORLD_SCOPE.md`.
- Removed: none.

## 4. Tests executed
| Test | Command / steps | Actual |
|---|---|---|
| Static checks | `npm run type-check`; `npm run lint` | Passed on 2026-11-28. |
| Unit tests | `npm run test` | 21 tests passed, including regional tile selection and Range validation, NoData, detail blending and patch reuse/disposal. Vitest failed to initialize suites when launched from the Pylance tool's lowercase-drive working directory; explicitly using the uppercase `D:` working directory passed. |
| Production build | `npm run build` | Passed after streaming changes; Vite reported a chunk larger than 500 kB. |
| Browser | Enable chunk grid and preview outline; focus central extent; pan, switch views, toggle detail, water guides and color, use debug fly and reset. | Automated browser checks showed visible terrain/overlays, a change when toggling detail, working view switching and reset, and no UI alerts. Deliberately blocked water-mask and detail requests produced error alerts and recovered after retry. |
| Modern mask alignment | Check representative Gulf/lake and land pixels, island hole, dimensions and corresponding overlay in both views. | Samples and browser inspection agreed with the modern sources; this is not historical validation. |
| Regional archive and streaming | Compare sample shared edges and source elevations; focus Central Suez, move in Debug fly, switch views and exaggeration; simulate a server without Range support. | Four sampled neighboring edge pairs matched; three interior elevations approximately matched source samples. Browser requested 9 distinct tile ranges on focus and 12 on fly movement, with no UI alerts. View/exaggeration switching worked; simulated non-Range responses produced an alert and moving to another focus recovered. Coverage and seam appearance are not exhaustively verified. |
| Regional geometry reuse | Compare a one-row neighborhood change using real tile data; switch view, exaggeration and streaming in the browser. | Six of nine patches were reused, with removed geometry disposed and changes in exaggeration rebuilding patches. In four local Node samples, building the next neighborhood took 214-702 ms with reuse versus 517-1542 ms without reuse; timings varied with system load and exclude rendering. Browser switching produced no UI alerts; further sustained navigation testing is needed. |

## 5. Manual test instructions
1. Open the terrain prototype in the browser and refresh.
2. Select **Full region** and enable **Show provisional chunk grid (16)**. Inspect the orange technical grid.
3. Use **Focus Central Suez extent** and inspect the magenta preview rectangle. It is not a historical or playable boundary.
4. Choose **Debug fly**, click the map and try W/A/S/D, Q/E and arrow keys. Use **Reset view** to return to orbit.
5. Keep **Stream regional terrain detail** enabled, explore different areas and allow loading to settle. Record whether details and controls work, send a screenshot and the settled FPS. If something fails, capture the visible message and steps.

## 6. Historical and licensing review
- No new 1973 locations or terrain claims. Copernicus GLO-30 is a modern surface model, not bathymetry or historical ground.
- Water polygons and centerlines are modern OpenStreetMap references; canal width is schematic. The Gulf polygon may contain an artificial closure.
- Attribution appears in the application: © OpenStreetMap contributors, ODbL 1.0; Copernicus attribution and liability notice are also displayed. Review applicable terms and ODbL obligations before distribution. See `docs/WORLD_SCOPE.md` and the DEM source metadata.

## 7. Blockers and risks
- User approval remains open; streamed detail needs user review. No sustained target-machine performance or memory benchmark has been completed.
- User screenshots on 2026-11-28 showed 7 FPS with modern water color enabled and 58 FPS with Debug fly, water color and the chunk grid enabled; earlier screenshots showed 55–60 FPS in other states. These are instantaneous readings, not a causal comparison or a sustained benchmark.
- Overview resolution is coarse; NoData hides terrain and portions of overlays. The 284 m water-mask pixels can lose or shift narrow canal sections.
- Integrated central elevations are resampled and blended near the edge; overview water color and guides are still coarse and may not precisely match the detail. This is not a seamless historical reconstruction.
- Regional tile edges blend independently to the overview and may leave coarse strips. Unchanged tile geometry is reused, but building new tiles and rebuilding the overview or changing exaggeration can still cause temporary stalls. The large generated archive is ignored by Git and requires a Range-capable host.
- Camera controls do not implement player movement, terrain collision or the geographic world boundary. A reset is available if the view is lost.

## 8. Deferred work
- Seam refinement, optimization and sustained performance/memory testing for regional streaming remain future work; the 4 x 4 grid remains a technical overlay.
- Actual water surfaces, refinement and realistic water behavior: Sprint 07 or later, after approval to advance.
- Independent historical validation, broader source licensing review, sustained performance and memory testing remain open.

## 9. Performance / quality
- Type check, lint, 21 tests and production build passed. Existing Vite bundle-size warning and a Three.js deprecation warning remain.
- In one controlled browser sample after settling at the Central Suez focus, five instantaneous readings were 47-51 FPS with regional streaming, versus 60 FPS with both detail options off and 60 FPS with Central Suez detail alone. This is not a sustained benchmark or a guarantee on the user's device; occasional much lower transient readings were also observed.
- FPS values above are snapshots only; the display updates approximately once per second and is not a benchmark.

## 10. Recommendation
- Ready to close and move to Sprint 07: awaiting explicit user approval to close as partial, or a decision to continue the remaining Sprint 06 work.
- Proposed first Sprint 07 task after approval: review water/terrain refinement scope and source limitations before implementing it.
