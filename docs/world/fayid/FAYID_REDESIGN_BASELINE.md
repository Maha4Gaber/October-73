# Fayid Air Base Realism Redesign — Phase 0 Baseline

**Historical record:** This report describes an earlier, report-only phase.
The 2026-12-20 [transformation plan](FAYID_500_ENVIRONMENT_TRANSFORMATION_PLAN.md)
and [decision log](../../DECISIONS.md) record the later implementation
authorization and 500 m design. Preserve the findings below as historical
evidence; they do not establish the current runtime state.

**Status:** Full environment diagnostic, report-only  
**Decision:** Existing Fayid work is a procedural, provisional local environment integrated into Scene 01. It is not a GIS-generated or terrain-conformed reconstruction. Preserve the existing Sinai/GIS terrain, Fayid layout, buildings, and Scene 01 dialogue until the user reviews and approves the audit findings.

## Scope and evidence standard

This baseline synthesizes the existing Fayid planning/QA documentation and read-only inspections of current source. Individual domain evidence and recommendations are in the linked reports below.

- **Confirmed** means directly supported by inspected source, project data, or existing QA records.
- **Unconfirmed** means code/docs do not establish the fact, an image/runtime state is unavailable, or measurement method is insufficient.
- Proposed Fayid coordinates/dimensions are implementation/planning data, not historical survey facts.
- The approved GIS-preservation, high-realism visual target, hybrid asset strategy, and no-change/no-download constraints are treated as project decisions. This diagnostic does not authorize implementation.

## Approved redesign decisions

- Preserve and reuse the original GIS terrain; do not replace it.
- Pursue a high-realism visual target with a hybrid asset strategy: reviewed external assets for suitable major objects and custom assets where historical/project-specific requirements demand them.
- Preserve the existing Sinai world, its terrain, all existing Fayid work, world scale/coordinates, and Scene 01 narrative/dialogue.
- Do not modify source, delete geometry, install packages, download assets, or start implementation before approval of these reports.

## Overall findings

| Area | Confirmed baseline | Current problem / recommendation |
|---|---|---|
| GIS terrain | Existing broad Sinai terrain uses Copernicus-derived, modern DEM/DSM products in EPSG:32636, with metric elevations and UTM-to-world conversion. It is separate from the Fayid local layout. | Preserve source data, world origin, and terrain pipeline. No Fayid-specific GIS placement/CRS transform is established. Use a documented local adapter only after site/vertical-datum approval. See [GIS terrain audit](./FAYID_GIS_TERRAIN_AUDIT.md). |
| Ground geometry | Fayid renders a 1250×920 m local box ground (top Y=0) and a same-footprint sand surface at Y=0.004. Scene 01 also mounts a separate relief-bearing DEM mesh under the base. | Geometric overlap is confirmed; attribution to the referenced “first screenshot” is not confirmed without that screenshot’s view/state. Choose one authoritative base ground per composition before any mesh change. |
| Roads/runway | Runway, taxiway, apron, 10 named access/service paths, and distinct widths are authored in local Fayid data and procedural surface geometry. Surfaces use authored heights, not per-vertex GIS conformance. | Surface/route overlaps, missing explicit road junction construction, endpoint/setback questions, and road-to-building connections need resolution. Keep route/building positions unchanged until findings and proposed corrections are reviewed. See [road geometry audit](./FAYID_ROAD_GEOMETRY_AUDIT.md). |
| Buildings | The new Fayid module has 17 registered facilities, including ten principal facilities. ADMIN-01, COMMS-01, WORKSHOP-01, and HANGAR-01 have reviewable interiors; other registered buildings have exterior or service geometry and local collision flags. | Values are greybox/local implementation data. Existing collision is not a complete physics system. Two legacy model instances are defined but no active mount was found; the requested third legacy building is unidentified. Preserve all. See [building inventory](./FAYID_BUILDING_INVENTORY.md). |
| NPC/performance | Population is 42 procedural characters with shared primitive geometry/materials, procedural nearby posing, distance tiers, and static L2 batches. | Reported ~1.8 FPS is a renderer-wide local preview observation, not an NPC-isolated or controlled target-hardware benchmark. Measure repeatably with and without NPCs before optimizing. See [NPC performance audit](./FAYID_NPC_PERFORMANCE_AUDIT.md). |
| Atmosphere/audio | Sky, fog, lighting, 2048² directional shadow map, 48 instanced dust motes, and Web Audio ambience are implemented. | These are fixed artistic approximations. Vehicle interaction events are hooks without playback; audio parameters and dust are not scene-configurable. Renderer tone-mapping/color defaults are largely implicit. See [atmosphere audit](./FAYID_ATMOSPHERE_AUDIT.md). |
| Asset pipeline | Scene-specific Three.js GLTF/texture loaders exist; geometry/material cloning and disposal occur locally in some components. Existing Fayid vehicle, ground, sky, and audio are project-authored; current generic GLBs are not a Fayid high-realism library. | There is no confirmed global asset manifest/cache or general prefab/collision/animation/LOD system. External assets require separate source/license and historical-fit approval before download. See [asset pipeline audit](./FAYID_ASSET_PIPELINE_AUDIT.md). |
| Scene 01 | Current `#scene-01` mounts the shared Fayid base, with a transformed jeep start, scene-local route/dialogue triggers, and scene-specific collision. | Current route does not enter the approved interiors. QA is partial: the final inspection/viewpoint/return route was not fully verified, and browser automation was slow. A candidate route is documented without dialogue changes. See [Scene 01 route audit](./FAYID_SCENE01_ROUTE_AUDIT.md) and [existing integration QA](./FAYID_SCENE01_INTEGRATION_QA.md). |
| Documentation status | The newer technical architecture and Scene 01 QA describe the shared base integration and 42-person NPC work. | Older technical-audit and spatial-validation text describes an earlier pre-implementation state, including Scene 01 as a separate blockout. Use current source plus the latest implementation/QA documents for this diagnostic; reconcile historical reports only as a separately approved documentation update. |

## Key system facts

### World and terrain

- The project world convention is UTM EPSG:32636 mapped to +X east, −Z north, +Z south; Y is vertical. The nominal horizontal scale is one world unit per metre.
- The Fayid module uses local X/Z metre-labelled coordinates centered on its planning envelope. It is not tied to an approved global airbase coordinate.
- The terrain products provide broad regional relief; the fine regional grid is roughly 56.8 m per sample. That resolution does not define airfield pavement edges, road grades, foundations, or building pads.
- In Scene 01, the Fayid origin height is sampled at one anchor, while the underlying DEM mesh retains relief. The player ground callback is flat at the Fayid perimeter reference; it is not the same as conformance of every surface to the DEM.

### Roads and surfaces

- Route centerlines and widths are typed local data, while surfaces are built separately as procedural strips/pads.
- The main route builder resamples line segments and computes a miter-style corner join; a separate ribbon helper emits one quad per segment. The existence of a mitered route does not prove junction surfaces, building access, or terrain continuity.
- Runway, taxiway, apron, roads, pads, and ground layers are separate render geometry with constant authored local elevations. Geometric intersection is confirmed in several locations; a visible artifact must be verified in the specific camera/render state.

### Building and Scene 01 composition

- Current Scene 01 source mounts `FayidAirBase`; all registered facilities are part of the composed base, though not all are story targets or visible from every camera.
- Existing Scene 01 points and interactions remain scene-local. The Fayid population's `interactive` roster flag is not an interaction implementation.
- No building-entry trigger currently connects the Scene 01 route to ADMIN-01 or COMMS-01 interiors.
- Scene 01 movement is capped at 30 m from the vehicle transform origin; the nearest point of the approved ADMIN-01 footprint is about 31.3 m away, so the current controller cannot reach the building.
- `Scene01BuildingModels.tsx` defines two legacy generic instances (operations and store), but no mount of that component was found. No third legacy building was evidenced. This is not permission to remove any legacy content.

### Documentation finding DOC-01 — Older reports describe a pre-integration state

- **Evidence:** The earlier Fayid technical audit says the airbase/NPC system did not yet exist; the later [`FAYID_TECHNICAL_ARCHITECTURE.md`](./FAYID_TECHNICAL_ARCHITECTURE.md) documents the 17-facility base and Scene 01 composition. `FAYID_SPATIAL_VALIDATION.md` SV-08 describes Scene 01 as a separate blockout, while [`FAYID_SCENE01_INTEGRATION_QA.md`](./FAYID_SCENE01_INTEGRATION_QA.md) documents the later integration.
- **File path:** [`FAYID_TECHNICAL_AUDIT.md`](./FAYID_TECHNICAL_AUDIT.md); [`FAYID_SPATIAL_VALIDATION.md`](./FAYID_SPATIAL_VALIDATION.md), SV-08; `src/world/fayid/FayidAirBase.tsx`; [`FAYID_TECHNICAL_ARCHITECTURE.md`](./FAYID_TECHNICAL_ARCHITECTURE.md); [`FAYID_SCENE01_INTEGRATION_QA.md`](./FAYID_SCENE01_INTEGRATION_QA.md).
- **Current behavior:** Documentation preserves reports from multiple implementation phases, and some older statements are no longer current.
- **Problem:** Reading an old audit as present-tense can misstate what is in the repository.
- **Recommended correction:** Treat source and later implementation/QA reports as current evidence; retain earlier reports as historical phase records. Reconcile status labels only in a separately approved documentation pass.
- **Dependencies:** Review of document dates/status and approval of the authoritative current-state references.
- **Risk:** Uncoordinated edits can erase useful historical audit evidence or leave future reports inconsistent.
- **Required user approval:** Approve any changes to the earlier audit/spatial-validation documents; this diagnostic does not alter them.

## Prioritized implementation proposal (requires separate approval)

Priorities describe a safe dependency order, not authorization to begin work.

### P0 — Resolve evidence and ground ownership

- **Evidence:** [GIS audit GTA-01–GTA-06](./FAYID_GIS_TERRAIN_AUDIT.md), [existing Scene 01 QA](./FAYID_SCENE01_INTEGRATION_QA.md).
- **Current behavior:** Two coextensive Fayid base-ground layers plus an underlying Scene 01 DEM mesh are composed in relevant views.
- **Problem:** There is no single documented surface owner, and the original screenshot is not available to establish which overlap it depicts.
- **Recommended correction:** Review the exact screenshot/camera/hash and establish a single authoritative ground per preview/integrated scene; preserve the GIS source and use local detail rather than replacing it.
- **Dependencies:** Screenshot/view reproduction, site/vertical datum decision, geometry visual review.
- **Risk:** Removing the wrong layer can expose gaps or alter shadows/player grounding.
- **Required approval:** User approval of the ground ownership and local elevation policy before geometry edits.

### P1 — Validate the route network and grade transitions

- **Evidence:** [road audit](./FAYID_ROAD_GEOMETRY_AUDIT.md), [geometry/navigation review](./FAYID_GEOMETRY_NAVIGATION_REVIEW.md).
- **Current behavior:** Roads/taxiway are independent strips with authored widths/heights and hand-authored centerlines.
- **Problem:** Junction construction, building entrance tie-ins, aircraft access to hangar, and local ground conformity are not fully established; there are documented surface overlaps/setbacks.
- **Recommended correction:** Approve an explicit road graph, surface ownership at junctions, approved entrance points, and one ground-height policy; then validate continuity and turning envelopes without moving facilities by assumption.
- **Dependencies:** P0, approved building door/frontage positions, vehicle dimensions/use, GIS sampling.
- **Risk:** Changes can alter approved layout/readability and Scene 01 navigation.
- **Required approval:** Approve each proposed local correction and preserve all current world regions.

### P2 — Confirm legacy object identity and building access

- **Evidence:** [building inventory FI-01/FI-02](./FAYID_BUILDING_INVENTORY.md), [Scene 01 route audit](./FAYID_SCENE01_ROUTE_AUDIT.md).
- **Current behavior:** Seventeen Fayid facilities are registered; four interiors are reviewable. The old model component defines two instances but is not mounted in the current Scene 01 source.
- **Problem:** The request's “three legacy buildings currently visible” cannot be reconciled to source; Scene 01 does not use approved interiors.
- **Recommended correction:** Obtain the missing legacy identity/reference; preserve all legacy definitions. Separately approve a route that enters ADMIN-01 through actual room openings while leaving dialogue order/text intact.
- **Dependencies:** Scene-owner confirmation, exact screenshot if relevant, door/collision/room layout validation.
- **Risk:** Incorrect cleanup or unapproved route/pacing changes.
- **Required approval:** Explicit identity and route approval before any changes.

### P3 — Establish a reproducible performance baseline

- **Evidence:** [NPC audit NPA-04/NPA-05](./FAYID_NPC_PERFORMANCE_AUDIT.md), [atmosphere audit](./FAYID_ATMOSPHERE_AUDIT.md).
- **Current behavior:** Existing overlay records vary substantially and are renderer-wide; no NPC-disabled or target-hardware baseline exists.
- **Problem:** The cause of reported slow frame intervals is unknown.
- **Recommended correction:** Profile a stable scene/view on agreed hardware, isolate NPCs/shadows/environment, and record frame-time distribution, draw calls, triangles, memory/load, and visible-count definition.
- **Dependencies:** Target device, controlled capture conditions, representative route/camera.
- **Risk:** Untargeted optimizations can damage fidelity without fixing the actual bottleneck.
- **Required approval:** Approve target hardware and measurable acceptance criteria before performance changes.

### P4 — Approve asset workflow before any acquisition

- **Evidence:** [asset pipeline audit](./FAYID_ASSET_PIPELINE_AUDIT.md).
- **Current behavior:** Direct component-local loaders and some project-authored procedural assets; no central asset cache or generic prefab system confirmed.
- **Problem:** Licensing, historical fit, sharing/disposal, collision, and scale are not automatically solved by importing a GLB.
- **Recommended correction:** Approve each candidate/source/license first, then test one isolated asset with explicit scale/pivot/material/collider/lifecycle documentation. Do not download during Phase 0.
- **Dependencies:** Target scene/era, license, reference review, approved asset register.
- **Risk:** License breach, incorrect period appearance, duplicated resources, or broken disposal.
- **Required approval:** Approve candidate asset and any shared loader/framework before acquisition or integration.

### P5 — Tune atmosphere only after the visual baseline is agreed

- **Evidence:** [atmosphere audit FAA-01–FAA-06](./FAYID_ATMOSPHERE_AUDIT.md).
- **Current behavior:** Fixed clear daylight, procedural dust/audio, and implicit renderer defaults.
- **Problem:** These are illustrative parameters, not historically verified weather or sounds; tone mapping and shadow costs are not isolated.
- **Recommended correction:** Record the current renderer/material baseline, then test approved visual/audio alternatives in controlled views.
- **Dependencies:** Art/audio direction, scene time/weather intent, target device, and P3 performance baseline.
- **Risk:** Global lighting/color changes may alter every asset and scene.
- **Required approval:** Approve any sky, light, shadow, dust, audio, or renderer-color change.

## Required reports

1. [Baseline](./FAYID_REDESIGN_BASELINE.md)
2. [GIS and terrain audit](./FAYID_GIS_TERRAIN_AUDIT.md)
3. [Road geometry audit](./FAYID_ROAD_GEOMETRY_AUDIT.md)
4. [Building inventory](./FAYID_BUILDING_INVENTORY.md)
5. [NPC and performance audit](./FAYID_NPC_PERFORMANCE_AUDIT.md)
6. [Atmosphere audit](./FAYID_ATMOSPHERE_AUDIT.md)
7. [Asset pipeline audit](./FAYID_ASSET_PIPELINE_AUDIT.md)
8. [Scene 01 route audit](./FAYID_SCENE01_ROUTE_AUDIT.md)

## Completion status

This phase creates documentation only. No source code, environment geometry, buildings, terrain, routes, NPCs, dialogue, or assets were changed by the diagnostic. No asset was downloaded and no package was installed. No build/test was run because this was a report-only diagnostic.

The initial Git status showed a staged Fayid/Scene 01 work batch. At final status, the branch was reported one commit ahead of `origin/main`, with only these eight new audit reports untracked and no staged/modified source files. This task did not create that commit or stage files; the report files remain untracked.

**Stop here. Wait for the user to review and approve the reports before any implementation.**
