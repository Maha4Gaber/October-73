# Architecture

## Stack
React + TypeScript + Vite + Three.js via React Three Fiber; Drei for helpers; Vitest for unit tests; ESLint (typescript-eslint). Exact versions: see `VERSIONS.md` and `package-lock.json`.

## Pipeline
QGIS (processed geospatial exports) → Blender (authored meshes/props) → optimized GLB/GLTF + textures + terrain data in `public/assets/` → game.
Source data (`research/`) is kept separate from runtime assets (`public/assets/`).

## Planned scene composition (from Sprint 6)
WorldRoot → TerrainLayer, EnvironmentLayer, LandmarkLayer, InteractionLayer, LightingLayer; UI layer outside the Canvas.

## Source layout
`src/app` (shell) · `game` · `world` (regions/chunks/terrain) · `maps` · `player` · `interaction` · `narrative` · `ui` · `audio` · `data` (region manifests, content) · `shared`.

## Principles
- Data-driven region manifests; chunk loading with explicit bounds and disposal.
- Central asset manifest with lazy loading, error fallback, attribution/license metadata.
- Content data separated from presentation; each entry carries source refs and a confidence label.
- No backend, database, multiplayer, complex AI or accounts in the MVP.

## Current state
- The original smoke scene remains in `src/app/App.tsx`; the opt-in terrain prototype offers full-region and Central Suez views, along with separate modern hillshade references.
- Sprint 06 starts with a provisional 4 x 4 technical chunk grid over the full-region overview. `src/world/worldGrid.ts` defines IDs, rectangular bounds and adjacent neighbors; the optional debug overlay follows valid overview samples. This is not a playable-region design, the streamed detail grid, or a historical boundary.
- Full-overview coordinate origin is EPSG:32636 easting 538896.9406597861 m, northing 3248358.444804168 m. One unit is one metre: `x = easting - originEasting`, `z = originNorthing - northing`, and `y` is elevation. The overview preview may exaggerate Y; horizontal coordinates are unchanged. `utmToWorld` and `worldToUtm` implement the horizontal conversion.
- Chunk boundaries partition the 512 x 888 overview grid cells into 4 x 4 rectangles of 128 x 222 cells, sharing edge samples. Some rectangular chunks include NoData/outside-boundary areas; debug lines are omitted where either endpoint is NoData. These coarse chunks describe the overview only and do not determine eventual streamed terrain resolution.
- A user screenshot on 2026-11-27 shows the overview chunk overlay enabled with 60 FPS displayed at 10x exaggeration. This is a single reading, not a sustained benchmark.
- The Central Suez prototype remains separately centred for inspection; the overview can also include its detail at the correct UTM-relative world coordinates.
- `src/world/regionManifest.ts` records the two overlapping preview datasets and their origins, grids and assets. Central Suez is an inspection window within the overview, not an adjacent playable region. The optional magenta extent projects its sample-center rectangle onto the overview's modern terrain and can be focused by camera. It is not a historical or playable boundary, and NoData may break its outline.
- The optional Central Suez detail in `src/world/terrainDetail.ts` subdivides valid overview cells near the central preview, samples the detailed grid and blends back to the overview over approximately two overview sample intervals at the preview edges. Cells touching overview NoData are not replaced. This is a visual approximation, not survey accuracy or streamed terrain; the separately selectable central view retains the original detailed grid. The overview water mask and draped guide lines remain coarse references and may not precisely follow the integrated detail. A loading or processing error is shown explicitly and leaves the overview available.
- Regional detail is streamed by default in the full overview: `regionalTiles.ts` selects up to a 3 x 3 neighborhood around the orbit target or fly-camera position, fetches fixed byte ranges, and retains the current neighborhood in memory. Old detail remains visible while the next neighborhood loads; distant terrain remains coarse. This is separate from the 4 x 4 debug grid. The server must support HTTP byte ranges and return the expected `206` and `Content-Range`; failures are shown in the UI. The generated archive is local and Git-ignored; see `research/source-metadata/copernicus-dem-expanded-world.md` for reproduction and deployment requirements.
- Each regional tile blends to the overview at its own edges and falls back to the overview for missing detail; cells touching overview NoData remain absent. Edges may therefore show coarse strips rather than seamless detail. When focus moves, unchanged tile geometry is reused and removed geometry is disposed; changes in exaggeration or overview data require rebuilding. The overview and any new tile geometry are still built on the main thread, so stalls remain possible and performance and memory on the target device need further testing.
- The prototype has named `WorldRoot`, terrain, water-reference, environment, landmark and debug groups. The environment and landmark groups are empty placeholders; streamed terrain is still a preview rather than a playable game world.
- The optional water-reference layer draws modern canal lines, lake/Gulf polygon outlines and schematic canal-bank guides on the sampled terrain in either view. `public/assets/terrain/modern_water_guides.json` contains EPSG:32636 coordinates; `src/world/waterGuides.ts` clips and approximately drapes the lines over each view's grid. The separate Central Suez origin is easting 441147.5289641392 m, northing 3358776.3104948606 m. Lines are lifted slightly above the exaggerated mesh and are not water surfaces.
- An optional modern water-color overlay uses a separate raster mask for each view, mapped from the grid's extreme sample centers by terrain UVs. It shares the terrain geometry, so NoData triangles remain absent, and uses nearest-neighbor mask sampling. This is a color draped on the DSM, not a separate water surface; sources and limitations are in `docs/WORLD_SCOPE.md`.
- The prototype offers an optional bounded keyboard debug-fly camera in either view. W/A/S/D move horizontally relative to heading, Q/E change altitude, and arrow keys look; the canvas must have focus. Its horizontal limits are the current rectangular grid extent, with bounded altitude. It does not collide with terrain or enforce the geographic boundary; the north-up and reset buttons return to orbit mode.
- Orbit mode bounds its pan target to the current rectangular grid and caps zoom-out distance, while preserving the camera's offset when panning hits a limit. These limits are navigation aids, not geographic or terrain collision. Either camera can still face away from or pass below terrain; reset returns to a known view.
