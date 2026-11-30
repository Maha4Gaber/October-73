# Sprint 07 Report — Terrain refinement and water

## Status
**Closed as a prototype with outstanding limitations** on 2026-11-28 at the user's request. The user reviewed and accepted the appearance; this is not acceptance of historical or geographic accuracy. Shoreline/terrain alignment and sustained performance remain unverified as described below, so full satisfaction of the original acceptance criteria is not claimed. Actual hours were not recorded.

## Results
- The full overview supports an optional distance-based coarse/detail switch with hysteresis; neighboring streamed patches blend at their exposed boundaries and share normals. Partial overview NoData edges are handled. The switch can still be visually abrupt.
- The canal, Great Bitter Lake, Little Bitter Lake, Lake Timsah and Gulf of Suez use a separate experimental flat surface with polygon holes, a base-grid NoData mask, restrained static material pattern and approximate inner shoreline transparency. The canal buffer is schematic and no unsupported water bodies are added.
- The provisional 0 m EGM2008 water baseline is a visual approximation, not a measured 1973 level. Copernicus is a modern surface model, not bathymetry. OpenStreetMap water boundaries are modern; the Gulf source contains possible artificial closures. See `docs/WORLD_SCOPE.md` and `docs/HISTORICAL_SOURCES.md`.
- The existing overview chunk-boundary overlay is complemented by an opt-in terrain focus readout under **Advanced terrain and water controls**. It shows unexaggerated base-grid height, UTM coordinates and the provisional overview chunk ID at the orbit target or fly-camera horizontal position. It is not a raycast; streamed terrain can differ.
- Base terrain normal calculation now reuses the typed-array approach already used for detail meshes. The output was compared with Three.js on missing/replaced-cell test cases and on the complete real overview.

## Evidence
- Before/after on the same Central Suez view with the water surface disabled/enabled: [before](SPRINT-07-before.png), [after](SPRINT-07-after.png). Both show modern reference terrain at 10x exaggeration, not a historical reconstruction.
- Browser inspection covered the central view, Great Bitter Lake north shore and Suez with the surface enabled. No UI alert was shown; some water/terrain intersections and schematic canal branches remain visible. These views do not prove all locations are crack-free or geographically correct.
- The focus readout was checked in both views and in orbit/fly modes. At central focus it reported UTM 437148, 3355576, base elevation 0.0 m and overview chunk `overview-1-0`; switching to the separate central view reported its own origin and the same overview chunk. Synthetic tests cover shared and outer chunk boundaries, outside positions and invalid coordinates.
- In the browser, enabling the experimental distance setting, zooming out, and returning to the central focus displayed the coarse-detail paused status and then removed it; no UI alert was shown. Earlier automated tests cover hysteresis and NoData behavior.
- A base-grid triangle-centroid scan against the existing water polygons found 66,518 water-covered overview centroids: 15 over NoData and 5,089 of the 66,503 valid ones above the displayed water plane at 10x exaggeration (1,560 exceed 1 m). The central view had 78,024 valid water-covered centroids, of which 2,061 were above the displayed plane (168 exceed 1 m). The 0.1-world-unit lift was included. This is a centroid sample on base grids, not area, streamed-detail behavior or historical shoreline validation; water may be hidden by terrain in these locations.
- A catalog search found a dated KH-9 scene intersecting the Great Bitter Lake and part of the central sector according to its approximate USGS footprint; Lake Timsah falls outside that footprint. Image detail and registration have not been independently evaluated. See `SRC-008` in `docs/HISTORICAL_SOURCES.md`.
- Synthetic WebGL checks covered a shoreline blend, an island hole, outside-polygon pixels and a partial NoData cell. Rounded shoreline assets were checked for valid geometry and area agreement with the original polygons, and regeneration reproduced both files byte-for-byte.
- Simulating an HTTP 503 for the overview shoreline asset produced a visible water-loading error; restoring the request and toggling the surface recovered without an alert.

## Performance and verification
- One settled 8-second full-region browser sample at Central Suez focus, with regional detail and the water surface enabled at 10x, recorded about 18 WebGL draw calls and 1.32 million submitted triangles per frame, mean/p95 frame intervals 16.7/16.8 ms. It is not GPU time or a guarantee on another device.
- A 124-second automated navigation sample visited six modern locations four times and settled for 15 seconds. After the normal calculation change: 6,977 frames, mean/p95 intervals 17.8/16.9 ms, 37 intervals over 100 ms, and a 269 ms longest observed main-thread long task. All 191 observed regional requests returned HTTP 206; no page errors or UI alerts were observed. Sampled browser JS heap ranged 300–587 MiB, from 300 MiB near the start to 371 MiB near the end. Heap sampling excludes GPU memory, was not garbage-collection controlled, and cannot prove or rule out a leak.
- A separate pre-change run of the same route recorded mean/p95 19.0/16.9 ms and a 727 ms longest observed long task. Runs are single samples under changing machine/browser conditions; the comparison does not establish a guaranteed improvement.
- In four local full-overview geometry builds, the previous normal implementation took 181–198 ms and the shared typed-array implementation took 108–179 ms. A later warmed sample took 64–132 ms, with identical normal components to Three.js for the real overview. These are local main-thread timings.
- `npm run check`: type-check, lint, 41 unit tests and production build passed. The Vite bundle-size warning and Three.js deprecation warning remain.

## Files and assets
- Terrain/LOD and inspection: `src/world/terrain.ts`, `terrainDetail.ts`, `regionalTiles.ts`, `RegionalFocus.tsx`, `worldGrid.ts`, `TerrainPrototype.tsx`, and related tests.
- Water: `src/world/waterSurface.ts`, `tests/waterSurface.test.ts`, `scripts/export_water_surfaces.py`, `scripts/export_water_shore_blend.py`, and the four `water_surface_*` / `water_shore_blend_*` JSON assets.
- Source and design documentation: `docs/ARCHITECTURE.md`, `docs/WORLD_SCOPE.md`, `docs/HISTORICAL_SOURCES.md`; screenshots linked above.
- The generated regional detail archive remains local and Git-ignored; deployment needs that archive and HTTP Range support. New water JSON assets and scripts must be included when publishing.

## Remaining review and risks
- The original acceptance criterion that water must not incorrectly cover land is **not verified** with the available schematic and modern references. The 0 m plane can be hidden by, or intersect, the DSM and streamed detail. Reliable shoreline/height sources and geographic review are needed before treating the alignment as accurate; do not change the agreed level or invent a 1973 shoreline to hide the discrepancy.
- Inspect terrain/water from more positions and on the target device. The LOD switch can pop, detail builds still cause intermittent stalls, and longer memory/GPU-resource testing remains open. A two-minute browser sample is not a long-duration leak test.
- These risks remain open after prototype closure; the user's appearance approval does not validate historical accuracy or resolve them.
