# Fayid GIS and Terrain Audit

**Scope:** Original GIS terrain pipeline and its relationship to the Fayid ground, route, and Scene 01 surfaces.
**Status:** Read-only. No terrain, geometry, coordinates, source code, or assets were changed.

## Summary

The Sinai GIS terrain pipeline and the Fayid airbase layout are separate systems. The current Fayid local plan is manually authored in metre-labelled local X/Z coordinates and has no evidenced Fayid UTM origin or CRS adapter. The base is not generated from or conformed to an airbase-specific GIS dataset.

The Fayid component itself renders two nearly coextensive large ground surfaces at different Y values. This is a confirmed geometric overlap and is the strongest code-supported explanation for an overview showing layered ground. In `#scene-01`, a separate sampled terrain mesh is also rendered under the same Fayid base. Without the referenced original screenshot, its exact pixels/camera/render state cannot be attributed conclusively to one source.

## GIS data and coordinate evidence

### GTA-01 — Original GIS product is broad modern terrain, not an airbase survey

- **Evidence:** Project source metadata documents Copernicus DEM processing, EPSG:32636, metre elevations, conversion/export to sampled Float32 binary grids, and a generation command. A separate metadata record identifies the source as a modern Digital Surface Model, not historical ground.
- **File path:** `research/source-metadata/copernicus-dem-expanded-world.md:19-22,33-40`; `research/source-metadata/copernicus-dem-glo30-N30-E032.md:11,31`; runtime products under `public/assets/terrain/` including `sinai_canal_gulf_overview.f32`, `regional_detail.f32`, and `central_suez_prototype.f32`.
- **Current behavior:** The broad terrain viewer and Scene 01 terrain loader consume the project terrain grids. No Fayid-specific input GIS dataset, airfield survey, or GIS-generated runway/building layer was found.
- **Problem:** EPSG:32636 is confirmed as the project/export coordinate reference in the source metadata; the raw source raster's original embedded CRS has not been independently verified from the runtime `.f32` products. Existing GIS data can inform broad elevation context, but it does not establish exact Fayid airbase boundaries, airport grading, historical ground condition, or facility positions.
- **Recommended correction:** Preserve the original terrain data and pipeline. If a georeferenced site is approved, document its source, CRS, datum, transformation, and uncertainty separately; do not infer an airbase location from the existing locality pin.
- **Dependencies:** Approved site reference, full-footprint terrain/NoData inspection, source-raster metadata, and a documented local-to-world transform.
- **Risk:** Treating the modern DSM or a gazetteer locality as a surveyed 1967 airport plan would create false geographic/historical precision.
- **Required user approval:** Approve any global placement, terrain-derived site datum, or GIS-source change. Verify the raw raster CRS from the original source metadata before geospatial transformation.

### GTA-02 — GIS axes and nominal scale versus Fayid local origin

- **Evidence:** `src/world/worldGrid.ts` converts the project’s UTM coordinates with east as +X and north as −Z; source documentation identifies EPSG:32636 and metric elevation. `FayidMasterplan.ts:1-35` declares local `x,z` points in metres, +X east, +Z south, with the local planning-envelope center as origin. The Fayid origin is not georeferenced in the inspected source.
- **File path:** `src/world/worldGrid.ts`; `src/world/fayid/FayidMasterplan.ts:1-35`; `research/source-metadata/copernicus-dem-expanded-world.md:19-22,33-40`.
- **Current behavior:** The GIS overview uses UTM origin E=538,896.9407 m / N=3,248,358.4448 m and approximately one world unit per horizontal metre. Scene 01 converts its Fayid locality-centered coordinates for terrain sampling and expresses height relative to its sampled anchor; the Fayid module itself defaults to local origin `[0,0,0]`. The local Fayid convention is axis-compatible with the GIS world, but no verified translation from the Fayid local origin to UTM easting/northing exists.
- **Problem:** “Metres” in the layout do not prove site placement or vertical-datum alignment. The runtime binary grids store elevation in metres, but the project's exact vertical datum is not established by the inspected metadata. A local `Y=0` is a design datum, not a site elevation.
- **Recommended correction:** Keep the existing GIS origin/scale unchanged. If integration is approved, define an explicit, reversible local-to-UTM transform and a local ground datum from an approved site reference; keep it separate from the layout data.
- **Dependencies:** Verified site coordinate, vertical datum/elevation policy, and approval of the local/global adapter.
- **Risk:** Applying an assumed transform can move content into an incorrect terrain location or misalign it vertically.
- **Required user approval:** Approve the site anchor and conversion policy before integration; no world-scale/origin change is recommended.

## Scene 01 terrain and sampling

### GTA-03 — Scene 01 terrain is a local crop of the existing regional data

- **Evidence:** `buildScene01Terrain()` uses the Fayid locality anchor and regional tile spacing, builds a centered sample grid, and subtracts the anchor elevation. `Scene01TheWait` builds and renders terrain geometry with scale `1`. `sampleTerrainHeight()` returns `null` at invalid/NoData samples and interpolates the relevant triangle of a grid cell from three corner heights.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Terrain.ts:20-74`; `src/world/terrain.ts:60-79`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:491-510`.
- **Current behavior:** Scene 01 renders a sampled DEM patch with relief relative to the anchor elevation. It is distinct from the Fayid module's hand-authored surfaces.
- **Problem:** The sampled terrain spacing is about 56.8 m—appropriate for broad relief, not detailed runway/road/building-pad geometry. The sample patch is not a high-resolution airfield grade model.
- **Recommended correction:** Keep the DEM mesh and pipeline intact. Use it for broad context, then design local site surfaces/grades at suitable resolution with explicit transitions, after placement and elevation are approved.
- **Dependencies:** Approved site location, sample-validity/slope check, local grade policy, and detailed surface design.
- **Risk:** Flattening or replacing shared terrain can affect outside the base and lose useful relief; simple overlays may float or intersect if elevations are not reconciled.
- **Required user approval:** Approve any local terrain overlay/grade work; global DEM replacement is not recommended.

### GTA-04 — Scene 01’s Fayid origin height is a single anchor height, not terrain-following

- **Evidence:** `groundHeightAt(x,z)` returns `fayidGroundElevation` for any point inside `FAYID_PERIMETER_BOUNDS`; outside it calls `scene01GroundHeightAt()`. `FayidAirBase` receives the result sampled at the route-transform origin. The DEM mesh itself retains its sampled relief.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:511-518,619-637`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Terrain.ts:37-74`.
- **Current behavior:** The Fayid base group is positioned at one anchor elevation. Within its perimeter the player ground callback is flat at that elevation; the separately rendered DEM mesh still has sampled elevation variation.
- **Problem:** This creates a potential vertical mismatch between the flat Fayid surfaces/player ground reference and the underlying varying DEM. Exact mismatch magnitude requires sampling the actual mesh over the site.
- **Recommended correction:** Before any approved integration, choose one authoritative walkable ground policy for the location, then align foundation/surface heights and player sampling to that policy. Do not change global terrain sampling as a shortcut.
- **Dependencies:** Site location, intended local datum, detailed grade plan, and approval of walkable-ground ownership.
- **Risk:** Floating, buried, or abruptly intersecting surfaces; inconsistent player foot height near the base boundary.
- **Required user approval:** Approve any change to terrain conformance, player ground-height behavior, or local site datum.

## Fayid ground and surface inventory

| Geometry | Evidence and current behavior | Issue / proposed correction |
|---|---|---|
| `GROUND-PLANE-01` | `FayidAirBase.tsx:472-481`: box footprint 1250×920 m, center `[-25,-0.08,0]`; its top is local Y=0. | Large local flat reference ground. In a scene with sampled DEM, this is a second ground layer; a later approved composition should select a single authoritative base ground. |
| `GROUND-PLANE-LOOSE-SAND` | `FayidAirBase.tsx:482-493`: `SurfacePad` footprint 1250×920 m, center `[-25,0]`, at Y=0.004. | Same plan footprint as the box and 4 mm above its top. This is a confirmed coextensive overlap. |
| Runway/apron/staging and other facility surfaces | `FayidAirBase.tsx:113-178` renders runway, apron, and a vehicle facility with flat geometry plus surface pads. The runway/apron facility records are in `FayidMasterplan.ts:64-99`. | Multiple box/pad layers are represented. Any visible edge, z-fighting, or shading artifact needs visual verification; code geometry alone does not prove a specific artifact. |
| Taxiway and roads | Route strips are rendered separately from facility surfaces. Route surface Y is set in `FayidAirBase.tsx:116-128`; taxiway and road routes mount at `:549-551`. | Surface heights are authored as local constants, not terrain samples. Exact overlaps require comparison of each route mesh against pads and grade. |
| Other surface treatments | `FayidSurfaceMaterials.ts` and the asset register cover vehicle roads, compacted earth, loose sand, gravel, building foundations, personnel courtyards, maintenance areas, and associated route/pad surfaces, in addition to runway, taxiway, and apron. | These are material/surface treatments, not a higher-resolution GIS terrain product. No georeferenced terrain conform or full-base grade model is established. Use one local elevation policy when later connecting them. |

## GTA-05 — Exact overlapping-ground geometry and screenshot attribution

- **Evidence:** In the default Fayid preview, `FayidAirBase` uses its default zero origin. It contains a 1250×920 m box whose top is Y=0 and a 1250×920 m loose-sand pad at Y=0.004. The two surfaces share the same plan footprint. In Scene 01, the sampled terrain mesh and the Fayid component are both mounted; the Fayid component's base planes are offset by the sampled anchor elevation.
- **File path:** `src/world/fayid/FayidAirBase.tsx:28,428-432,472-493`; `src/world/fayid/FayidGreyboxPreview.tsx:452-459`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:491-518,619-637`.
- **Current behavior:** `#fayid-greybox` shows the two coextensive Fayid ground layers without a separate DEM mesh. `#scene-01` composes those layers with the scene's relief-bearing terrain mesh.
- **Problem:** There is confirmed geometric overlap in both cases. The original “first reference screenshot” was not attached to this audit request, so its URL/hash, camera, pixel location, and render state cannot be matched to a particular overlapping pair. The code proves overlap, not that it caused the reported visible artifact.
- **Recommended correction:** After approval, render one authoritative base ground per scene. In an integrated Scene 01, decide whether the DEM or Fayid local ground owns the base plane; retain only intentional surface overlays and detail surfaces. Capture before/after views at fixed camera and inspect depth/height visually.
- **Dependencies:** Original screenshot or exact scene/hash/camera; standalone-versus-integrated ground decision; approved local ground/elevation policy.
- **Risk:** Removing a surface without checking its material role can expose missing ground, alter shadows, or change Scene 01 at the perimeter.
- **Required user approval:** Approve which layer is authoritative before any ground mesh is disabled, replaced, or reshaped.

## GTA-06 — Visible seams and elevation mismatches

- **Evidence:** Scene 01 QA records conspicuous ground-to-apron/sand boundaries and long surface seams at player height. Existing route/facility surfaces use constant local Y values rather than sampling terrain at each mesh vertex. The DEM keeps its own relief; `groundHeightAt` is flat within the Fayid perimeter.
- **File path:** [`FAYID_SCENE01_INTEGRATION_QA.md`](./FAYID_SCENE01_INTEGRATION_QA.md), Visual observations; `src/world/fayid/FayidAirBase.tsx:113-178,472-493,549-551`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:619-637`.
- **Current behavior:** Flat surface components are layered at authored offsets; a separate sampled DEM is present in Scene 01. The QA visual observations are manually recorded but do not quantify elevations.
- **Problem:** Surface boundaries and relative heights are not derived from one shared grade model; the observed seams are confirmed in QA, but their exact geometric/depth-buffer cause has not been isolated.
- **Recommended correction:** Establish one local elevation/surface ownership model, align joins and foundations, and visually inspect seams at a controlled player-eye view. Keep the existing DEM source intact.
- **Dependencies:** Ground-layer decision, site datum, actual mesh/sample values, and approved visual review.
- **Risk:** A local patch may hide or shift boundaries but introduce mismatches elsewhere; do not “fix” by globally flattening or moving terrain.
- **Required user approval:** Approve local grade/transition changes after a measured/visual cause is identified.

## Proposed correction architecture (not implemented)

1. Keep the GIS DEM, world-grid CRS/origin, terrain sampling, and existing regions unchanged.
2. Select one authoritative base-ground source for each Fayid composition: standalone preview versus Scene 01 integration.
3. Keep the Fayid layout local; only introduce a site transform after source/location and vertical datum are approved.
4. Use the existing DEM for broad relief, with local higher-resolution site surfaces and explicit joins/foundations if approved.
5. Make the walkable ground-height policy consistent with whichever ground owns the site.
6. Re-test full-site NoData, slope, seams, and player height at fixed camera positions before acceptance.

No step above authorizes code changes. Each geometry, datum, or integration decision requires the approvals listed in the finding.
