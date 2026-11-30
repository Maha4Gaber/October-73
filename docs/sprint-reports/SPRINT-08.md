# Sprint 08 Report — Environment layout and natural assets

## Status
**Closed as a prototype with outstanding limitations** on 2026-11-30 at the user's request to proceed. Broad environmental references have been reviewed, a procedural terrain-colour palette is implemented, and an optional default-off low-poly scrub scatter prototype has deterministic placement and a density control. This is not an evidence-based vegetation map. Distant silhouettes, wind animation and separate material textures have not been added. The placement and performance issues below remain open, and full satisfaction of the original acceptance criteria is not claimed. Actual hours were not recorded.

## Work completed
- Reviewed downsampled Landsat 1 MSS false-colour previews already present locally: 1973-05-09 path 189 row 039, and 1973-09-29 paths 188 rows 038, 039 and 040. Their coverage, resolution, quality and historical limitations are documented in `docs/WORLD_SCOPE.md`; no new imagery was downloaded.
- Added a deterministic vertex-colour palette for overview, central-detail and streamed terrain. It uses subtle UTM-anchored dry-soil/sand variation, a muted sparse olive tint and restrained slope-based exposed-ground tint.
- Added an optional UTM-aligned scrub candidate grid with reproducible jitter, density percentage, slope/data-validity checks, modern-water polygon and hole exclusion, stable priority selection and a 2,500-instance cap per view. Generic low-poly shrubs are rendered through instancing. The control is off by default and reports the number of placements.
- Inspected the running prototype in full-region and Central Suez views with the scatter toggle. UI and scene remained responsive; instance visibility at full-region scale is naturally limited by the small placeholder size. No separate image was saved.

## Files changed for this milestone
- Created `src/world/terrainPalette.ts`, `src/world/vegetation.ts`, `tests/terrainPalette.test.ts` and `tests/vegetation.test.ts`.
- Updated `src/world/TerrainPrototype.tsx`, `src/world/EnvironmentLayer.tsx`, `docs/ARCHITECTURE.md` and `docs/WORLD_SCOPE.md`.

## Verification
- `npm test -- tests/vegetation.test.ts tests/terrainPalette.test.ts tests/terrain.test.ts tests/terrainDetail.test.ts tests/regionalTiles.test.ts`: 27 tests passed across 5 files.
- `npm run type-check`: passed.
- Targeted ESLint on the changed TypeScript files: passed.
- `npm run build`: passed. Existing Vite warning remains: the main minified chunk exceeds 500 kB. A later attempt to run the full `npm run check` timed out in the tool; the targeted test, type-check, lint and build commands above completed successfully.
- The browser tab was inspected at Central Suez. Its displayed FPS while backgrounded is not treated as a performance measurement.
- The Central Suez scene was also inspected in Debug fly. The shrub counter confirms placements, but realistic 1-2 m instances remain subpixel at this camera distance; no display-size exaggeration was applied.
- A distance-fog prototype was compared in both views and removed: it darkened the full-region terrain and did not meaningfully improve Central Suez readability. No distant silhouettes were added without a clear visual benefit or evidence-backed asset.
- On 2026-11-30, `npm test` passed all 46 tests across 11 files; `npm run lint`, `npm run type-check`, and `npm run build` each passed separately. The build retained the existing large-chunk warning and the test runner reported a Three.js CommonJS deprecation warning. The combined `npm run check` attempt did not return a usable result and is not counted as passed.
- On 2026-11-30, four visible-tab browser samples of approximately 3 seconds each at 10x exaggeration used the default water surface and texture. With scrub off/on at 35% (875 placements), mean animation-frame intervals were 16.76/16.95 ms in Full region and 16.67/16.85 ms in Central Suez; the 95th percentile was 16.8 ms in each sample. These short single-device intervals are not GPU timings, sustained benchmarks, or proof of a performance target.
- Five Full-region landmark focuses (Port Said, Ismailia, El Arish, Ras Sudr and El Tor) were checked with regional streaming enabled. No UI alerts or HTTP error responses for terrain assets were observed in that limited navigation; this does not establish complete asset coverage or rule out transient stalls.
- A separate close-up WebGL comparison rendered one actual Central Suez placement over its base terrain at 1x exaggeration with a camera 12 m above the base; switching the shrub on changed 8,193 pixels in a 256 x 256 image. This checks one placement and its rendering, not visibility of every shrub or alignment with streamed detail.
- Four visible-tab 20-second stationary samples at 10x exaggeration and 35% scrub used the default water surface and texture. Mean animation-frame intervals with scrub off/on were 17.01/16.75 ms in Full region and 16.67/16.67 ms in Central Suez; the 95th percentile was 16.8 ms in all four. Two Full-region off-sample intervals exceeded 50 ms, the longest 233.3 ms. These are single-device, CPU-side browser intervals, not GPU timings, moving-camera measurements, or evidence of performance on target hardware.
- A final visible-tab Full-region navigation sample with streaming and 35% scrub enabled moved through Port Said, Ismailia, El Arish, Ras Sudr and El Tor, then rotated the camera. Over approximately 25 seconds, the mean frame interval was 22.24 ms, the 95th percentile 18.2 ms, and 23 intervals exceeded 50 ms (maximum 700 ms). No UI alerts or terrain-asset HTTP errors were observed. This single browser sample includes navigation and loading, not GPU timing or a target-device benchmark; it shows that intermittent stalls remain.
- In a separate real-data check at 10x exaggeration, seven overview scrub positions within nine regional-detail tiles around Central Suez were raycast against the generated detailed geometry. Detailed-ground height minus shrub base ranged from -33.62 to +43.18 world metres; four were more than 1.5 m below the base, and one was more than 1.5 m above. This small sample confirms potential floating or burial; it does not measure the whole map.
- On 2026-11-30 the user indicated the appearance was acceptable. The placement counter was renamed from "Visible" to "Placed": its value does not establish on-screen visibility.

## Evidence and limitations
- Preview colours are false-colour composites stretched independently per scene; their appearance is not directly comparable between dates. The source scenes have nominal approximately 80 m MSS ground resolution and require local quality/alignment checks.
- The palette is illustrative art direction only; it is not a land-cover, vegetation, soil or disturbance classifier. It adds no external texture source or licence dependency.
- Scatter shapes are abstract shrub placeholders, not named species. No event-specific disturbed-ground marks are placed; review wider environmental zones and vegetation evidence before expanding the scatter or adding species-specific assets.
- Scatter elevations use the current view's base grid rather than streamed or integrated detail; plants may intersect or float relative to detailed terrain. The displayed count is a placement count, not proof that each instance is visible.
- No dedicated before/after screenshot has been saved for this milestone.

## Remaining sprint work
- Realistic scrub instances remain subpixel at the current review distance; inspect close-up appearance at intended gameplay distances when that camera is available.
- Establish evidence-supported vegetation zones before expanding the existing illustrative scatter or treating it as historically representative.
- Add distant silhouettes only if readability improves without harming frame time; no evidence-backed silhouette asset is currently defined.
- Check texture repetition if external or authored textures are introduced; review their licences and attribution first.
- Review close-up plant placement against streamed detail and gather longer moving-camera and target-device performance and broader asset coverage evidence before treating this as production-ready.
