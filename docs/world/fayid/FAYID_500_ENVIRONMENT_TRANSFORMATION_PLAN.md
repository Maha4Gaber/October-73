# Fayid 500 x 500 m Environment Transformation Plan

**Status:** Game Sprint 12 for the Fayid transformation is in progress, as
recorded in [Sprint Status](../../SPRINT_STATUS.md). The current correction
is environment-only; Fayid 500 Phase 11 remains blocked and unapproved, and
Fayid 500 Phase 12 must not be started. The proposal below is not evidence
that the transformation has been completed or validated.

**Decision date:** 2026-12-20.

The existing Fayid environment is the foundation. Preserve its source,
buildings, materials, systems, scenes, and assets; improve and reposition them
where appropriate. The new environment is an independent, modular 500 x 500 m
area, with X and Z in [-250, 250], Y for elevation, and one Three.js unit per
metre. Its layout is fictional, not a survey, historical reconstruction, or
operational aviation design.

The owner expressly chose a **new, approximately 440 m runway** for this
environment. Do not retain the existing 650 m length in the new layout. Preserve
the original runway and project files unchanged for the existing scenes. The
440 m length is a preliminary design target, not a historical measurement.

## 1. Existing environment inventory

The active Chapter 01 scenes mount
[`Chapter01FayidEnvironment.tsx`](../../../src/world/fayid/Chapter01FayidEnvironment.tsx),
which composes the alternative world in
[`FayidAlternativePreview.tsx`](../../../src/world/fayid/FayidAlternativePreview.tsx).
The alternative layout inherits facility dimensions from
[`FayidMasterplan.ts`](../../../src/world/fayid/FayidMasterplan.ts) and positions
from [`FayidAlternativePlan.ts`](../../../src/world/fayid/FayidAlternativePlan.ts).
The following are authored local dimensions and positions before the Chapter 01
scale, not measured historical dimensions.

| Asset / ID | Current center X,Z | Footprint, m | Current condition / dependencies |
|---|---:|---:|---|
| RUNWAY-01 | -300,-275 | 650 x 45 | Procedural surface; 19 markings have separately hard-coded positions. |
| TAXI-01 | -210,-260 to -210,-190 | width 18 | Route geometry from centerline points; connections need review. |
| APRON-01 | -155,-140 | 285 x 110 | Procedural surface; connected visually to aircraft placement. |
| HANGAR-01 | 15,-145 | 55 x 28 | Procedural exterior/interior and doors; navigation depends on its local layout. |
| CONTROL-01 | 90,-90 | 12 x 9 | Procedural building and road access. |
| WORKSHOP-01 | 200,-105 | 22 x 12 | Procedural exterior/interior, service and personnel doors. |
| STORE-01 | 320,-30 | 16 x 10 | Procedural exterior and two approach paths. |
| COMMS-01 | 440,-290 | 9 x 7 | West door, interior, radio and Scene 02 objective. |
| FUEL-01 | 500,-120 | 45 x 35 | Three procedural tanks and bund; no safety design is established. |
| VEHICLE-01 | 220,75 | 30 x 22 | Surface and four simple procedural vehicles. |
| ADMIN-01 | 10,240 | 24 x 14 | North/south doors and local interior; Chapter 01 operations room has separate scene geometry and collision. |
| CLINIC-01 | 90,340 | 12 x 8 | Procedural exterior and access route. |
| BARRACK-01 | 380,275 | 35 x 18 | Procedural exterior and two approaches. |
| MESS-01 | 510,200 | 18 x 12 | Procedural exterior and two approaches. |
| WATER-01 | -360,160 | 10 x 10 | Procedural tower; nearby separate tanks. |
| GATE-01 | -420,450 | opening 25 | Perimeter opening and posts; do not assume an animated gate. |
| GUARD-01 | -400,425 | 5 x 4 | Four guard posts total, including three at perimeter corners. |

Building modules are under [`src/world/fayid/`](../../../src/world/fayid/).
The alternative has 19 named roads and pedestrian paths, plus the taxiway:
the main road is 10 m wide, vehicle/service branches are 6 m, and pedestrian
paths are 2 m. The existing perimeter spans X=-650..650 and Z=-450..450.
The desert surface is 2600 x 1700 m; its separate illustrative water plane is
not proof of a historical shoreline. Current Chapter 01 composition does not
pass a terrain-height function to the environment.

Nature and props in
[`FayidAlternativeDressingPlan.ts`](../../../src/world/fayid/FayidAlternativeDressingPlan.ts)
include five palms, two island trees, 18 rocks, instanced grass, crates, drums,
water tanks and sandbags. Three aircraft positions and four simple parked
vehicles are defined separately. Current asset locations, licensed sources and
limitations are in the [Fayid asset register](FAYID_ASSET_REGISTER.md).
The island tree and lawn grass are illustrative substitutes, not evidence of
local species. Aircraft type and placement are not verified historical facts.

[`FayidAtmosphere.tsx`](../../../src/world/fayid/FayidAtmosphere.tsx) supplies
daylight, fog and 48 dust motes; the sun uses a 2048-square shadow map.
[`wind.ts`](../../../src/world/wind.ts) and
[`ParticleEffects.tsx`](../../../src/world/effects/ParticleEffects.tsx) provide
wind-driven effects, including Scene 02 effects; Fayid's fixed motes are a
separate implementation. Existing surfaces/materials are in
[`FayidSurfaceMaterials.ts`](../../../src/world/fayid/FayidSurfaceMaterials.ts).
The active Chapter 01 wrapper disables the alternative's wall texture maps.

The two supplied character models are in the
[asset register](../../ASSET_REGISTER.md); their production distribution
remains **BLOCKED** pending verification of applicable Meshy terms. Chapter 01
is set in 1967; suitability of the 1973-targeted characters and equipment for
that setting is unverified.

## 2. Preservation and modification matrix

| Classification | Assets and systems | Decision |
|---|---|---|
| KEEP | Original runway, layouts, GIS data, source models, original textures, current Chapter 01 scenes, character systems | Preserve unchanged; do not delete, overwrite, or silently change their behavior. |
| KEEP | Building components, interiors, door behavior, GLTF loaders, materials, effects, navigation helpers | Reuse or extend only where appropriate; keep current resource ownership. |
| MODIFY | Facility placements, guard posts, perimeter, signs, aircraft and props | Reposition by stable ID in the new layout; preserve local building proportions. |
| MODIFY | Runway, apron, taxiway, road and pedestrian surface geometry | Build shorter, connected layout data for the new environment; retain original source and legacy layout. |
| MODIFY | Ground, vegetation distribution, dust placement, surface heights and LODs | Adapt in a separate working version; test terrain alignment and performance. |
| MODIFY | Scene anchors, interactions, camera targets and collision, when integrating the new layout | Update together from the new layout and test, not by scaling the full old scene. Protect existing scene behavior. |
| REPLACE ONLY IF NECESSARY | None identified | Recommend a replacement only after demonstrating that improving the existing asset cannot meet a documented requirement; verify rights first. |
| ADD NEW | Local dunes, rocky terrain, suitable scrub, material blending and quality controls | Add only where needed, after source/license and historical classification review. |

## 3. Updated 500 x 500 m transformation blueprint

All positions below are **proposals**, not verified clearances or a final
layout. Positive X is east, positive Z south. Preserve existing building local
dimensions and door geometry; do not uniformly scale the entire airport.

### Runway, taxiway and apron

| Surface | Proposed position and footprint |
|---|---|
| New runway | center (0,-200), 440 x 45 m; X=-220..220 and Z=-222.5..-177.5. |
| New apron | center (-55,-125), 140 x 70 m; X=-125..15 and Z=-160..-90. |
| New taxiway | centerline (-90,-177.5) to (-90,-160), initial width 18 m. |
| Candidate apron/hangar connector | X=15..27.5, Z=-136..-114, subject to door and surface review. |

These are a plan-view arithmetic proposal: taxiway endpoints meet the
proposed runway/apron edges, and the connector reaches the west hangar face.
The actual generated meshes, heights, material junctions and door opening have
**not** been built or tested. Design a single owner at each junction to avoid
coplanar overlap and gaps; verify visually from above and player height.
Relocate markings and all three existing aircraft individually; do not scale
the aircraft, markings or related objects by the runway length ratio.

### Existing facilities: proposed centers

| Facility | X,Z | Facility | X,Z |
|---|---:|---|---:|
| HANGAR-01 | 55,-125 | CONTROL-01 | 110,-105 |
| WORKSHOP-01 | 125,-55 | COMMS-01 | 145,-95 |
| FUEL-01 | 185,-40 | STORE-01 | 155,0 |
| VEHICLE-01 | 65,20 | ADMIN-01 | 0,90 |
| CLINIC-01 | 45,140 | BARRACK-01 | 125,120 |
| MESS-01 | 175,160 | WATER-01 | -125,120 |
| GATE-01 | -100,220 | GUARD-01 | -80,210 |

The other three guard posts and perimeter towers must be repositioned after
the perimeter and paths are reviewed. Keep all existing structures in the
proposal; do not discard one to make the plan fit.

With the current building orientation and local dimensions, candidate
thresholds include the administration south/north doors at (0,97)/(0,83),
the communications west door at (140.5,-95), the hangar west face at
X=27.5, and the workshop south face at Z=-49. These are calculated from
nominal layouts, not runtime-validated access points. The existing Chapter 01
operations room and corridor are separate scene geometry: verify their
alignment with ADMIN-01 before treating these points as playable thresholds.

The access road enters near (-100,250), passes the gate, and connects to
administration and the service areas. Re-route the existing water, clinic,
control, hangar, vehicle, workshop, store, barracks, mess and communications
branches and all existing pedestrian connectors to the actual door positions.
Retain the current 10/6/2 m widths initially; narrow only after validating
the intended use. Exact centerlines, surface junctions, turning clearances,
terrain slopes, asset bounds and collision remain unverified.

Use desert formations around the facility, preserving clear doorways and
viewpoints and allowing future expansion. Fuel separation is a visual
arrangement only, not a safety assessment.

### Legacy and new coordinate contracts

[`chapter01FayidSpace.ts`](../../../src/game/chapters/chapter01/chapter01FayidSpace.ts)
applies `CH01_WORLD_SCALE = 0.65` to existing Chapter 01 geometry, height and
coordinate conversions. For example, the authored 24 m ADMIN-01 width appears
as 15.6 world units under that parent scale. Changing the constant alone also
changes the camera, characters, collision and interaction distances.

Keep the legacy scale and scene composition unchanged. The new isolated layout
uses scale 1.0, with its own metre-space positions. Reposition each facility
by ID, preserving local sizes, and derive its doors/props from local offsets.
No single affine conversion maps all old positions to the reorganized site.
For scene integration, migrate the scene anchors,
camera eye height, actor sizes, collision, interaction ranges, objective
distances, aircraft flight paths, effects and hazards together. Document and
test any intentional gameplay-distance changes; do not claim identical
distances after moving facilities closer together.

## 4. Blender transformation workflow

1. Detect the installed Blender version and preserve originals. Import working
   copies of the existing palm, rock, tree and aircraft only where inspection
   or improvement is needed. The procedural buildings need not be rebuilt.
2. Set units to metres; inspect imported bounds, axes, origin and scale against
   the runtime values. Establish a 500 x 500 m reference workspace.
3. Use facility IDs and the proposed centers to review the retained building
   footprints, door approaches and shortened runway. Do not globally scale
   the buildings or the airport.
4. Model local terrain, dunes and rock formations on a separate working copy;
   preserve clear entrances and join surfaces to a shared ground-height policy.
5. Improve UVs, PBR materials and LODs only where inspection or measurement
   shows a need; retain high-detail source and compare silhouettes.
6. Export GLB/GLTF, re-import into a clean Blender scene, then test dimensions,
   pivots, textures and placement in an isolated runtime preview. Log actual
   errors and preserve outputs separately from approved assets.

## 5. Environmental system upgrade architecture

Reuse the current Fayid components rather than creating a parallel airport:

- **Terrain/materials:** one authoritative height source for local terrain,
  buildings, roads and movement; extend the existing surface styles with sand,
  soil, rock, concrete and track blending.
- **Placement/vegetation:** reuse facility and placement data and existing
  exclusion rules; adjust to the new bounds and door/road locations.
- **Wind/weather:** reuse `wind.ts` and existing particles where suitable;
  connect optional vegetation motion without changing Scene 02 effects.
- **Lighting:** reuse current renderer settings and atmosphere; adjust only
  through reviewed settings and preserve the current scenes.
- **Optimization:** add spatially bounded instancing, real geometry LOD and
  quality settings where measurements justify them. Streaming is conditional
  on demonstrated need, not a prerequisite for a 500 m area.

## 6. React Three Fiber integration plan

1. Build an isolated preview using the existing world/building components
   supplied with the proposed layout; current scenes keep their legacy data.
2. Reuse the existing GLTF loader paths and `BASE_URL` handling. Cached
   `useLoader` resources are shared; do not dispose them when one clone
   unmounts. Direct-loader assets follow their own documented ownership.
3. Dispose geometries/materials/textures created and owned by the new preview
   when no longer used. Verify repeated mount/unmount and load failures.
4. Integrate terrain height and movement with
   [`FayidNavigation.ts`](../../../src/world/fayid/FayidNavigation.ts);
   test doors, collision, slopes and boundaries. It is not a full 3D physics
   engine, so compatibility must be established rather than assumed.
5. Before any scene switch, update and test the operations
   room, comms/radio, start/exit/regroup anchors, first-person and cinematic
   cameras, flight paths, audio, particles, hazards and scene handoff.
6. Do not add a Third Person system as part of this plan.

## 7. Performance and compatibility plan

Measure before claiming improvements. On a fixed route and camera views,
record device/browser, resolution, quality profile, loading time and bytes,
draw calls, submitted triangles, frame-time average and 95th percentile, and
available memory/GPU metrics. Repeat with vegetation, shadows, NPCs and
particles isolated. Include repeated loading/unloading.

Provisional profiles are PC Ultra and High (60 FPS target) and Mobile Medium
and Low (30 FPS target). Tune texture resolution, DPR, shadow resolution,
particle count, draw calls, LOD and vegetation density to measured hardware;
these targets are not current benchmark results.

Test real representative PC, Android and iOS devices and browsers, including
WebGL2, touch input, memory pressure and context recovery. Test KTX2/Basis
transcoding and its production deployment before depending on it. A future
desktop package requires its own measurements; Steam compatibility is not
currently established.

## 8. Implementation roadmap and validation gates

The owner authorized implementation after the original planning update.
The phases below are a planning outline, not approval of individual phases.
Game Sprint 12 is tracked separately in [Sprint Status](../../SPRINT_STATUS.md).

| Phase | Deliverable | Acceptance gate |
|---|---|---|
| 1. Baseline and preparation | Dependency, build/test and rights baseline; isolated-preview approach | Record actual command results and existing failures; no source or asset changes to hide failures. |
| 2. New layout | 500 x 500 layout with approximately 440 m runway and all retained facilities | Check bounds, building footprints, all door approaches, surface continuity and overhead/player-level views. |
| 3. Terrain and environment | Ground, dunes, rocks, vegetation, materials and atmosphere around retained structures | Ground/road/building alignment and visual review; source assets and historical labels retained. |
| 4. Technical integration | Isolated R3F preview and gameplay integration | Test ownership/cleanup, movement, height, collision, camera, actors, objectives and scene transitions. |
| 5. Optimization and testing | Measured PC/mobile results and known-issues report | Compare baseline on representative devices; complete visual, historical, rights and gameplay review. |

**First implementation task:** establish a read-only baseline of the existing
build/type-check and relevant tests, record their actual results and
pre-existing errors, verify asset rights, and document the isolated-preview
dependencies before modifying the environment. See the baseline follow-up
below for the checks actually performed.

## Validation and open decisions

The original planning update reviewed project source and records only; it did
not run a build, test, Blender export, visual review, performance measurement
or runtime gameplay check. Proposed footprints are not verified complete
placement bounds. Old dated Fayid audits describe earlier project versions.

Open decisions/reviews: exact road centerlines and runway markings; aircraft
and guard-post positions; perimeter and gate traversal; terrain and surface
heights; visual continuity and actual door/collision clearance; approved
target devices; rights and historical evidence; and the details of migrating
Chapter 01 scenes. The approximately 440 m runway decision
and implementation direction are approved and are not awaiting re-approval.

### Baseline follow-up, 2026-12-20

The previous execution attempt ran `npm run test`: 31 test files and 158 tests
passed, with Three.js CommonJS deprecation warnings. Its build result was
unknown because the task tool did not return a terminal.

A subsequent `npm run build` using the existing VS Code production-build task
exited with code 2: TypeScript reported five errors in
`Scene02FirstStrike.tsx`, `scene02Survival.tsx` and
`tests/scene02FirstStrike.test.ts`; Vite did not run. These are baseline errors,
not changes introduced by the Fayid transformation. No mobile-device or
runtime performance measurements were made.

After this documentation update, `npm run test` again passed 31 files and 158
tests, with Three.js CommonJS deprecation warnings.
