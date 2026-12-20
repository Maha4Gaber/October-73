# Fayid Air Base — Technical Audit

**Historical record:** This audit describes a pre-integration project state.
See the later [500 m transformation plan](FAYID_500_ENVIRONMENT_TRANSFORMATION_PLAN.md)
and [decision log](../../DECISIONS.md) for the current authorized direction.

**Status:** Read-only technical audit  
**Scope:** Existing repository and the three Fayid planning documents  
**Implementation/build/tests:** None performed. No source code or existing world/map assets were changed.

## Evidence labels

- **Confirmed** — directly visible in current source, project configuration, runtime asset inventory, or project documentation.
- **Assumption / not yet verified** — a design recommendation or an item that the repository does not establish. Do not treat it as an implementation fact or historical fact.

## Executive summary

The repository is a React 19, TypeScript, Vite, Three.js / React Three Fiber project. Its current default route is a rendering smoke test. `#terrain` opens a modern GIS terrain/reference prototype, while `#scene-01` opens a separate playable Scene 01 reconstruction.

The terrain prototype represents a broad Sinai–Suez Canal–Gulf overview, with a Central Suez preview and on-demand regional terrain detail. World coordinates use EPSG:32636 (UTM zone 36N), with one horizontal world unit per metre, +X east, -Z north, +Z south, and Y vertical. The Scene 01 Fayid locality is placed through a local conversion around a gazetteer point; that point is explicitly not a surveyed air-base or camp coordinate.

There is **no Fayid Air Base environment, site layout, airport infrastructure, aircraft, NPC rig/animation framework, physics engine, or general scene/asset manager** in the current implementation. Scene 01 has a small local terrain patch, placeholder jeep/shelter/people, two instances of one generic building model, basic scripted dialogue/interactions, and simple hand-coded movement and obstacle checks.

The proposed airbase is roughly 1,200 × 900 m—100 times the area of Scene 01’s 120 × 90 m blockout. Its metric size is compatible with the project’s nominal unit scale, but the available terrain samples are about 56.8 m apart. The current preview/terrain pipeline alone cannot provide airport-scale runway, road, pad, or building-foundation detail. The safe direction is a separate, modular Fayid environment layer with its own local layout and a documented coordinate adapter, preserving the existing terrain/world and distinguishing the air-base site from the fictional Scene 01 camp unless their relationship is historically established.

## 1. Project architecture

**Confirmed**

- `src/main.tsx` mounts `src/app/App.tsx`. `App` switches on the browser hash: default smoke-test cube, `#terrain` for the terrain prototype, and `#scene-01` for the Scene 01 experience. This is not a general chapter/scene router.
- The runtime uses React, TypeScript, Vite, Three.js, React Three Fiber and Drei. `src/world/` contains the terrain/map preview and its helper modules. Scene-specific gameplay code is under `src/game/chapters/chapter01/scenes/scene01-the-wait/`.
- The source also has `audio`, `data`, `interaction`, `maps`, `narrative`, `player`, `shared`, and `ui` directories, but there is no evidence in the inspected runtime of a general game framework coordinating them.
- `docs/ARCHITECTURE.md` describes a broader planned/data-driven architecture. Some of those principles—such as a central asset manifest and region loading with explicit disposal—are plans, not current shared infrastructure.

**Assumption / not yet verified:** Future Fayid work should be treated as a reusable location module, not as a replacement for the existing prototype or as a new independent project.

## 2. Current world/map implementation

**Confirmed**

- `src/world/TerrainPrototype.tsx` is an inspection viewer, not a playable world. It contains terrain, reference overlays, modern location markers, debug controls, and orbit/fly cameras.
- `src/world/regionManifest.ts` defines two overlapping preview datasets: `overview` (parent) and `central` (Central Suez). The Central Suez view is not a distinct adjacent playable region.
- `src/world/worldGrid.ts` establishes the overview grid and UTM/world coordinate conversion. `src/world/regionalTiles.ts` describes 32 columns × 37 rows of regional-detail tiles across that overview.
- `src/world/sceneSiteAnchors.ts` contains the Scene 01 Fayid locality anchor. `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Terrain.ts` uses it to load and crop a local terrain patch from the same streamed archive.
- Scene 01’s own `#scene-01` view composes its terrain, building models, ground cover, placeholder objects, controller and interaction logic; it does not load a Fayid airbase map.

**Assumption / not yet verified:** There is no confirmed playable-region boundary, scene transition, or runtime traversal between the GIS overview and Scene 01. The overview’s grid/chunks should not be read as a completed game-world partition.

## 3. Existing Sinai map and western extension

**Confirmed**

- `src/world/regionManifest.ts` describes the overview as a low-resolution preview of Sinai, the canal and the Gulf. Its terrain grid is 513 × 889 samples at approximately 567.8 × 566.9 m spacing. The overall rectangular sample extent is approximately 291 × 503 km; NoData cells represent gaps/outside coverage.
- The runtime asset `public/assets/terrain/sinai_canal_gulf_overview.f32` is that overview. `regional_detail.f32` supplies finer, approximately 56.8 × 56.7 m samples on demand. The separate `central_suez_prototype.f32` is a higher-resolution inspection view.
- `docs/WORLD_SCOPE.md` records the intended broad world as Sinai, the Suez Canal, the Gulf of Suez and both shores. It describes a **provisional** QGIS boundary draft with an approximate 40 km western-land extent, requiring visual review and not representing a historical or surveyed boundary.
- `docs/ARCHITECTURE.md` describes the runtime full-region and Central Suez previews, and makes clear that the Central Suez extent is not a playable boundary.

**Not established by the runtime:** The western extension is not implemented as an independently selectable or playable “western region.” The documents establish a research/planning extent, while the runtime consumes broad terrain assets and a rectangular grid with NoData. No inspected runtime component identifies a separate western-region boundary or loading scene.

**Important preservation constraint:** Keep the existing overview, regional archive, Central Suez preview, water/reference layers, and world origin intact. Fayid should be added as content at an approved location, not by moving or replacing any part of Sinai.

## 4. Coordinate system and world scale

**Confirmed**

- GIS coordinates use EPSG:32636 (WGS 84 / UTM zone 36N). Overview origin in `src/world/worldGrid.ts`: easting 538,896.9407 m, northing 3,248,358.4448 m.
- `utmToWorld` maps easting to +X and northing to -Z; therefore +X is east, -X west, +Z south, -Z north. Y is elevation. The project documentation specifies 1 world unit ≈ 1 m horizontally.
- The Central Suez preview has its own UTM origin and grid, but is positioned relative to the overview when displayed there.
- Scene 01 converts its locality-centered local X/Z to UTM coordinates for terrain sampling and subtracts the anchor elevation. Its scene objects/player use local metre-like units. The anchor in `sceneSiteAnchors.ts` is described as a gazetteer locality point only, not a verified camp or air-base coordinate.
- Terrain prototype vertical exaggeration is a user-selectable display control (default 10×); it is not the gameplay world scale. Scene 01 samples terrain without that preview exaggeration.

**Assessment:** The Fayid proposal’s +X east / +Z south / Y elevation convention agrees with the existing convention. A local-to-world adapter is still needed to place a Fayid environment at a confirmed UTM location without changing the existing origin. The proposal’s 1,200 × 900 m size is compatible numerically with the 1 unit ≈ 1 m convention, but its origin and exact relation to the Scene 01 locality are unconfirmed.

## 5. Terrain implementation

**Confirmed**

- Terrain heights are loaded as little-endian Float32 binary grids and converted into indexed Three.js geometry in `src/world/terrain.ts`. NoData is omitted from triangle indices. Normals are computed on the CPU.
- The overview is about 568 m per sample; streamed terrain is about 56.8 m per sample. Regional tiles are fetched from a fixed byte-range archive and blended against the coarse overview. The Central Suez detail path is another optional preview refinement.
- The Scene 01 terrain patch is 79 × 79 samples at the source’s approximately 56.8 m spacing (about 4.4 × 4.4 km of coverage), centered on the locality anchor and relative to its sampled elevation.
- The Scene 01 patch uses one generic dry-soil PBR material across its terrain. The broad map preview instead uses deterministic low-contrast vertex color. Neither is an airfield surface system.

**Conflict / risk:** A 56.8 m DEM interval is too coarse to define a runway edge, taxiway curvature, apron joints, vehicle roads, foundations, or subtle ground transitions at the proposed scale. Flattening or reprojecting the global terrain to force a site layout would affect unrelated locations and is not recommended. Use separately authored, detailed site surfaces and local foundations, with a restrained blend to sampled terrain, only after the site origin and elevations are approved.

## 6. Camera and player movement

**Confirmed**

- Terrain preview: Drei `OrbitControls` and an optional keyboard debug-fly camera. The fly camera is bounded to the rectangular grid, but does not collide with terrain or enforce a geographic playable boundary.
- Scene 01: first-person camera-only controller in `Scene01PlayerController.tsx`. It starts seated at the placeholder jeep, exits via an eased camera transition, looks by mouse drag, and walks with WASD/arrows at 2.4 units/second. Movement is clamped to a local 120 × 90 m rectangle and a 30 m radius from the start.
- There is no modeled/animated player character, vehicle driving, or general player-control system shared with the terrain viewer.

**Conflict / risk:** The compact airbase is 10× larger in each dimension than the Scene 01 blockout. Reusing the current hardcoded movement radius/bounds would make the majority of the base inaccessible. Do not expand or alter the existing controls globally; define any new walkable bounds and route constraints locally and verify them in the approved scene.

## 7. Collision and interaction systems

**Confirmed**

- Scene 01 has a custom, static list of axis-aligned rectangular obstacle checks in `Scene01Navigation.ts`. Player movement checks X and Z separately against those rectangles, and follows sampled terrain height. This is not a physics engine or mesh-based collision system.
- `Scene01InteractionProbe` checks distances to fixed coordinates for dialogue, inspection and route progression. The E key triggers an interaction when the controller permits it.
- The terrain preview has camera bounds only; they are not terrain collision or gameplay colliders.
- No installed/used physics package or shared interaction framework was found in the inspected source/package manifest.

**Conflict / risk:** Building collision, doors, vehicle access, interior navigation, and perimeter behavior required by the masterplan do not exist as reusable systems. Existing Scene 01 AABBs are scene-specific and cannot be assumed to match final building footprints. A future implementation needs approved collision shapes and trigger rules at the same time as the geometry/layout; do not represent collision as automatic from visible GLB meshes without checking scale, interior access, and performance.

## 8. Scene loading architecture

**Confirmed**

- `App.tsx` performs simple hash-based selection among the smoke test, terrain viewer, and Scene 01. Scene 01 itself owns its loading and progression state. No general scene registry, region streaming manager, save-state system, or scene-to-scene transition framework was found.
- Scene 01 separately loads DEM data and PBR textures, then conditionally mounts the canvas content once both are available. The terrain preview owns its own loading, cancellation, error state and regional-tile state.
- Fayid masterplan plans for the same environment to support multiple scene states rather than duplicate airports; this is not yet represented by a shared world-state system.

**Recommendation:** Implement the airbase environment as a reusable location component/data package that can be mounted by a scene. Keep scene-specific NPC/dialogue/state outside its static geometry. For a first integration, use an explicitly approved scene entry point; do not silently turn the prototype viewer into a general game router.

## 9. Existing 3D assets and materials

**Confirmed**

- Current GLB assets: `public/assets/models/scene01/control-building-base.glb.glb` and `public/assets/models/scene01/lawn-tufts-v1-lod2.glb`.
- The building model is one generic CC0 substation/control-building asset. Scene 01 hides some modern submeshes, recolors/ages materials, adds facade details, and scales the same model into operations and storage buildings. It is not a period-verified Fayid building.
- The lawn-tuft model is a 256-triangle LOD2 generic asset, color-tinted and instanced in Scene 01.
- Current Scene 01 PBR textures are Poly Haven Dirt Aerial 03 2K diffuse, OpenGL normal, and roughness maps (CC0), recorded with source/license details in `docs/ASSET_REGISTER.md`. One material is tiled using the documented 25 m source tile size.
- There are no Fayid hangar, runway, taxiway, apron, aircraft, jeep, period props, or character models in `public/assets/`. The audio/reference/model directories otherwise contain placeholders or no relevant assets.

**Assumption / not yet verified:** The generic building or grass assets might remain useful as temporary greybox/reference assets, but neither should be represented as historically appropriate final Fayid content. External asset availability/licensing and period fit require per-asset review.

## 10. Existing NPC and animation systems

**Confirmed**

- Scene 01 renders two simple soldier blockouts from capsule and sphere geometry. No NPC model rig, skeletal animation, animation mixer, animation clips, role library, crowd system, or L0/L1/L2 representation tiers were found.
- Dialogue is authored as scene data and advanced by timers/state; characters are not animated or voiced by an NPC system.
- No crowd instancing or NPC distance/visibility LOD exists.

**Conflict / risk:** The 35–50-person masterplan target and requested roles/animations require new character assets and systems. This is a substantial new feature, not a configuration change to an existing NPC framework. Start with only approved nearby roles and measured counts; avoid introducing a new framework without a separate approval.

## 11. Existing asset loading strategy

**Confirmed**

- Terrain/reference data uses direct `fetch` calls from `public/assets`, with `AbortController` in several view/scene loading effects. Regional detail uses HTTP Range requests and requires an exact `206 Partial Content` response and `Content-Range`.
- Scene 01 loads GLB via Three.js `GLTFLoader`, `MeshoptDecoder`, and `KTX2Loader`; ground maps use `TextureLoader`. These are direct local loaders in individual components.
- The inspected runtime does not use a central manifest/cache for all assets. `docs/ARCHITECTURE.md` describes such a manifest as an architectural principle, not as a confirmed shared implementation.
- Scene/model/material disposal is handled in some loaders/components, but there is no single asset-lifecycle owner.

**Risk:** Fayid could otherwise create duplicate loader instances, duplicate materials/textures, and inconsistent disposal. Reuse existing Three.js loaders and add only the manifest/lifecycle mechanism that the approved scope actually needs. Keep explicit loading/error states.

## 12. Existing performance optimization

**Confirmed**

- Terrain detail loads a neighborhood of up to 3 × 3 regional tiles near focus. Optional distance-based coarse switching occurs at 120 km / 90 km thresholds. Terrain geometry and tile resources are cached/reused in parts of the pipeline, and removed geometries are disposed.
- Repeated scrub and Scene 01 grass use `InstancedMesh`; the broad scrub prototype has a cap of 2,500 instances per view and defaults off. The Scene 01 ground-cover placement uses a deterministic approximately 1 m grid, excludes paths/structures, and instances a generic model.
- The overview water-color overlay draws terrain a second time. Terrain geometry generation and other data processing occur on the main thread.
- `docs/ARCHITECTURE.md` records a single 8-second terrain-view sample with 27 draw calls, 2.52 million submitted triangles/frame, and mean/p95 frame intervals of 21.7/33.7 ms under a detail/water configuration. These are prototype measurements, not sustained target-device performance or gameplay benchmarks. Other recorded samples are similarly limited.
- No building/NPC LOD system or airbase performance measurement exists.

**Conflict / risk:** The proposed large environment, interiors, aircraft, and up to 50 NPCs cannot be assumed to meet performance targets from existing terrain samples. The masterplan’s instancing/LOD/distance-loading requirements are not generally implemented for buildings or people. Measure a greybox and each production phase on the target scene/device; avoid claiming improvement without comparable measurements.

## 13. Current project commands and scripts

**Confirmed** — from `package.json`:

| Command | Script |
|---|---|
| `npm run dev` | `vite` |
| `npm run type-check` | `tsc --noEmit` |
| `npm run lint` | `eslint .` |
| `npm run test` | `vitest run` |
| `npm run build` | `tsc --noEmit && vite build` |
| `npm run preview` | `vite preview` |
| `npm run check` | type-check, lint, test, then build |

No commands were run for this read-only audit, per instruction not to rebuild the project. The scripts do not by themselves establish that the current worktree passes.

## 14. Conflicts with the Fayid masterplan

1. **World scale/coverage:** The 1,200 × 900 m production envelope is numerically compatible with 1 m units, but is not present in the map. The current Scene 01 play area is 120 × 90 m and the broad map’s fine terrain resolution is about 56.8 m.
2. **Site anchor and historical identity:** The Scene 01 anchor is a Fayid locality gazetteer point, not a military base/camp survey. The repository’s master plan explicitly warns not to equate the fictional Scene 01 camp with Fayid Air Base or Camp Fayed without evidence. The airbase cannot safely be placed at the Scene 01 point by inference.
3. **1967 vs 1973 project context:** The Fayid brief’s 5 June 1967 setting is a distinct timeline from the overall October 1973 project. Keep site assets, narrative, and period variants explicit; do not silently use one period’s objects/uniforms in the other.
4. **Terrain/surface detail:** Existing elevation is modern DEM data and too coarse to serve as final airport geometry. Existing single dry-soil material does not supply the required differentiated runway/taxiway/apron/road/service surfaces.
5. **Architecture and content:** Required buildings and infrastructure do not exist. The current generic building model is repeated twice and not historically verified; it does not satisfy the masterplan’s distinct building requirements.
6. **Player and collision:** Current movement is a local Scene 01 controller with scene-specific limits and AABBs, not an airbase navigation/collision system. No vehicle movement or enterable building interiors exist.
7. **NPCs/animation:** Only two unanimated blockout soldiers exist; no NPC framework supports the proposed population, roles or LOD tiers.
8. **Loading/performance:** The project has no general region/asset manager. Streaming exists for terrain only; the masterplan’s building/interior/NPC loading and LOD are not implemented.
9. **Historical confidence and licensing:** The repository registers current generic assets and their CC0 licenses, but no airbase-specific asset/history register or verified site plan is present. The Fayid instructions themselves state that a 1940s map/1945 station record do not prove the exact 1967 layout.
10. **Western extension interpretation:** The 40 km westward land extent is a provisional planning boundary in `docs/WORLD_SCOPE.md`, not a runtime region definition or an invitation to shift existing map coordinates.

These are adaptation requirements, not reasons to replace the current world.

## 15. Recommended integration architecture

1. **Preserve and compose:** Keep the current overview, Central Suez inspection view, terrain archive, world origin, and Scene 01 logic intact. Add Fayid as a separate location module rather than editing/rebuilding the existing map.
2. **Separate location geometry from scene state:** Create a data-driven Fayid layout and reusable `FayidAirBase` scene component (or equivalent matching established project conventions). It should own static terrain/surfaces, infrastructure, buildings, and approved props. Scene-specific NPC positions, dialogue, events, and state should remain outside the static location geometry.
3. **Use a documented transform:** Keep layout coordinates in the masterplan’s local metre convention. Use an explicit transform to approved EPSG:32636/world coordinates. Do not change `worldOrigin` or move the Scene 01 anchor. Do not bind the site to the current gazetteer point until a reliable site placement is validated.
4. **Preserve terrain data and add local detail:** Sample the existing regional archive for broad relief where useful, then layer authored runway/apron/road/building-pad geometry at appropriate resolution. Blend locally; do not overwrite or globally flatten the DEM.
5. **Keep the scene entry point explicit:** For a greybox preview, add an opt-in scene/view route only after deciding whether it is a separate preview or integrated into Scene 01. When scenes later share the same base, mount the same environment with scene-state inputs rather than duplicating the airport.
6. **Build in approved phases:** Begin with data/layout and greybox. Add local collision/navigation as part of geometry validation. Add final buildings, interiors, period-sensitive assets, and NPC systems only after their individual evidence/approval gates.
7. **Measure and document:** Record source/license and historical confidence for every new asset. Measure draw calls, triangles, frame times, memory/loading, and visible NPC count in the actual airbase scene; do not extrapolate from the terrain prototype benchmark.

**Assumption / design decision required:** Whether Fayid Air Base is a standalone location in the world or is intended to be the same site as the Scene 01 fictional camp is not established by code or the planning documents. Resolve this and validate the geographic anchor before committing the layout to global coordinates.

## 16. Exact files likely to need changes

This is a forecast for an approved implementation, not a proposal to edit these files now.

### Likely existing files

| File | Expected reason | Scope condition |
|---|---|---|
| `src/app/App.tsx` | Expose an opt-in Fayid preview route, if the greybox is to be independently previewable. | Not needed if Fayid is mounted only by an existing scene entry. Avoid turning this component into an unapproved router rewrite. |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx` | Mount the reusable airbase environment in a scene and supply scene-state inputs. | Only if the approved design integrates Fayid into Scene 01. |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config.ts` | Update/define local scene positions and bounds if the approved player route changes. | Do not expand existing Scene 01 coordinates merely to fit the proposed base. |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation.ts` | Replace/extend scene-local obstacle and route data if approved layout requires it. | Existing checks are not a general collider system. Keep separate if new location navigation can be self-contained. |
| `src/world/regionManifest.ts` | Add a region record only if Fayid becomes a first-class streamed terrain region with distinct source/grid assets. | Not required for a modular site mesh over the current regional archive. |
| `src/world/sceneSiteAnchors.ts` | Add a separate, validated airbase anchor if reliable geographic evidence establishes one. | Do not repurpose `SCENE01_FAYID_ANCHOR`. |
| `docs/ARCHITECTURE.md`, `docs/ASSET_REGISTER.md`, and the approved Fayid registers | Record the integration boundary, assets/licenses, historical confidence and QA. | Update only as the relevant phase is approved and implemented. |

### New files likely needed

Use the smallest modular structure that the approved greybox requires; names below are proposed, not existing project conventions:

- `src/world/fayid/FayidAirBase.tsx` — environment composition.
- `src/world/fayid/FayidMasterplan.ts` — typed, ID-based positions, rotations, dimensions, access and confidence/status fields.
- One or more focused modules for local terrain/surfaces, infrastructure, and building models; avoid creating all ten building modules before greybox approval.
- Focused tests for coordinate conversion/layout bounds and any new navigation/collision behavior.
- New approved assets under `public/assets/world/fayid/`, plus corresponding Fayid asset/history/building records under `docs/world/fayid/`.

### Files recommended to leave unchanged unless a separately justified requirement is approved

`src/world/worldGrid.ts`, `src/world/terrain.ts`, `src/world/regionalTiles.ts`, the existing overview/central terrain assets, and `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Terrain.ts`. Existing systems can be reused at their current coordinates; a local module should not require global map movement, scale changes, or replacement of the current terrain pipeline.

## 17. Risks of modifying existing systems

- **World-coordinate regression:** Changing the global origin, axis conversion, terrain extent, or site anchor could shift the full world and modern reference overlays.
- **Terrain regression/performance:** Altering shared heightmap grids, streaming tile alignment, NoData handling, normals, or disposal can affect both the full overview and Central Suez preview.
- **Scene 01 regression:** Expanding its local bounds or editing its hardcoded obstacle/route data can break the parked-jeep opening, dialogue triggers, route guidance, or existing player tests.
- **Historical conflation:** Reusing the locality point as an airbase location or treating the compact proposal as a surveyed 1967 plan would overstate the evidence. Treat dimensions, coordinates, building arrangements, staff counts, and most details as production proposals until independently supported.
- **Timeline/content mismatch:** A 1967 environment and a game whose overall context is October 1973 need explicit scene/date separation, not silent asset reuse.
- **Collision gaps:** Static AABBs will not automatically follow changed building footprints, rotated structures, doors, interiors, or vehicles.
- **Asset/rendering overhead:** Duplicate GLTF models/materials, transparent geometry, per-object shadows, repeated props, and 35–50 animated characters could increase draw calls, memory, or frame time. Current optimization evidence does not cover that workload.
- **Loading failures:** Regional archive streaming requires correct byte-range support. New assets also need explicit error reporting, cancellation/disposal, attribution, and appropriate loading behavior.
- **Target verification gap:** Existing performance measurements are limited prototype samples, not a sustained benchmark of a playable airbase on the target hardware.

## Audit boundaries and approval gate

- The three supplied Fayid documents were read. The execution playbook file currently ends mid-constraint at “Do not modify unr…”, so its final instruction appears truncated in the repository copy.
- The working tree was on `main`, up to date with `origin/main`, with `docs/world/` reported as untracked before this report was created. No other pre-existing tracked changes were reported.
- No source files, existing map data, or asset files were changed. No package was installed and no build/test command was run.
- This report does not authorize implementation. Stop here and wait for approval before modifying code, assets, layout, or existing systems.
