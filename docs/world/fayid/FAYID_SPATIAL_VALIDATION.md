# Fayid Air Base — Spatial Validation

**Historical record:** This validation describes an earlier design and project
state. See the later [500 m transformation plan](FAYID_500_ENVIRONMENT_TRANSFORMATION_PLAN.md)
and [decision log](../../DECISIONS.md) for the current authorized direction.

**Status:** Design validation; no game-environment changes made  
**Inputs:** [Fayid technical audit](./FAYID_TECHNICAL_AUDIT.md), [Fayid Air Base masterplan](./02_FAYID_AIR_BASE_MASTERPLAN.md), current world/Scene 01 implementation  
**Coordinate warning:** All Fayid coordinates and dimensions below are provisional production proposals, not historical survey data.

## Evidence labels and decision summary

- **Confirmed** means present in the repository’s code, data definitions, or project documentation.
- **Conditional estimate** means a calculation based on the proposed local layout or on using the Fayid locality point solely as a fit-test anchor.
- **Not verified** means the available sources do not establish the fact, elevation, boundary, or historical placement.

### Overall finding

| Question | Validation |
|---|---|
| Can a 1,200 × 900 m envelope fit in the existing map? | **Yes geometrically, conditionally.** The broad overview’s rectangular extent is about 290.7 × 503.4 km. Using the Scene 01 Fayid locality point only as a hypothetical origin puts the envelope well inside that rectangle. This does not verify the actual airbase location or terrain-data validity across the footprint. |
| Can the proposed coordinate convention be integrated safely? | **Yes.** +X east, +Z south, Y vertical matches the existing world convention. Use a local-to-UTM transform; do not change the world origin or relocate existing regions. |
| Is the project metre-scaled? | **Nominally yes for horizontal game coordinates:** 1 unit ≈ 1 m. The terrain preview’s vertical exaggeration is a display control, not a scale change. |
| Are the proposed facilities and dimensions coherent? | **Mostly plausible as a production layout, not validated as historical or final geometry.** Facility orientations, access points, exact road paths, turning envelopes, and collision boundaries are missing. |
| Does the current terrain support final airport surfaces? | **No, not by itself.** Streamed terrain samples are about 56.8 m apart. Use it for broad relief only; runway, taxiway, apron, roads and foundations need authored local geometry. |
| Can the same map support Scenes 01 and 02? | **Architecturally yes, in a future integration.** Reuse one environment with scene-state changes. Current Scene 01 is a separate 120 × 90 m local blockout, has a 30 m movement radius, and is centered on an unverified locality point—not a confirmed base layout. |
| Is performance risk known? | **Risk is material and unmeasured for this workload.** There is no airbase, 35–50 NPC, interior, aircraft, or final-asset benchmark. |

## Existing spatial constraints

**Confirmed**

- `src/world/worldGrid.ts` defines the overview origin at UTM easting 538,896.9407 m / northing 3,248,358.4448 m. It converts east to +X and north to -Z.
- The overview grid in `src/world/regionManifest.ts` is 513 × 889 samples, with 567.836 × 566.862 m sample spacing: approximately 290.7 km east-west and 503.4 km north-south. The rectangular extent includes NoData gaps and is not itself a playable boundary.
- Regional terrain detail is approximately 56.8 × 56.7 m per sample. The 4 × 4 overview chunk grid is a debug aid, not a final playable-region design.
- `src/world/sceneSiteAnchors.ts` identifies the Scene 01 location as a gazetteer locality point and explicitly says it is not a military camp coordinate. `Scene01Terrain.ts` uses it to center a 79 × 79 sample patch.
- The current Scene 01 movement bounds are local to its existing 120 × 90 m blockout. Its controller also limits the player to a 30 m radius from the start.
- `docs/WORLD_SCOPE.md` describes an approximate 40 km western-land extension as a provisional GIS planning draft requiring review, not as a locked runtime region or historical boundary.

**Conditional fit calculation:** If the proposed airbase origin were placed at the Scene 01 locality point (UTM 432,374.7952 E, 3,357,440.4194 N) purely for a map-envelope test, its center would be approximately world X = -106.522 km, Z = -109.082 km. The proposed ±600 m / ±450 m boundary would lie inside the overview’s rectangular sample extent, with about 38.2 km to the west edge and 142.2 km to the north edge. **This calculation is not approval to use that point as the airbase coordinate.** No site-specific airbase anchor or full-footprint NoData/terrain check is established by this calculation.

## Spatial review of proposed changes

Each item records the current proposal, detected issue, recommended adjustment, reason, and impact on the existing world.

### SV-01 — Planning envelope and map placement

- **Current proposal:** A 1,200 m east-west × 900 m north-south local envelope centered at (0,0), bounds X −600…+600 and Z −450…+450. The masterplan allows the runway to continue beyond the visible/playable envelope.
- **Detected issue:** The envelope is tiny relative to the broad map and can fit inside its rectangular extent, but the Fayid Air Base’s exact location is not encoded. The Scene 01 locality point is not a surveyed airbase/camp location. A rectangular extent check also cannot prove that every point has valid terrain rather than NoData.
- **Recommended adjustment:** Keep these as production bounds only. Before assigning world coordinates, validate the actual base location against a suitable historical/geographic reference and sample terrain validity over the full footprint. Make the site origin configurable and retain a separate local layout origin.
- **Reason:** Fit within map bounds and valid placement at a real site are different questions. The first is supported geometrically; the second is not established.
- **Impact on existing world:** None if a local module and transform are used. Do not shift the overview origin, existing regions, or Scene 01 anchor.

### SV-02 — Coordinate convention, units, and vertical datum

- **Current proposal:** Local origin at the approximate base center; +X east, +Z south, Y elevation; 1 m ≈ 1 unit; local ground datum Y=0.
- **Detected issue:** Horizontal axes match the existing world, but an independent local origin must be converted to EPSG:32636/world coordinates. The proposed Y=0 does not identify a real elevation or explain how sloping DEM terrain, pads, or building foundations meet it. The scene preview’s 10× default vertical exaggeration must not be used for gameplay placement.
- **Recommended adjustment:** Store the base layout in local metres and define one explicit transform from approved UTM easting/northing and sampled base elevation. Define ground-relative asset heights and local grade transitions separately. Keep preview exaggeration out of the transform.
- **Reason:** This preserves the project’s existing coordinate convention and prevents a local datum from changing global elevations.
- **Impact on existing world:** No global coordinate or scale change. Only new Fayid content uses the adapter.

### SV-03 — Building footprints and envelope edges

- **Current proposal:** Administration 24 × 14 m; communications 9 × 7 m; hangar 55 × 28 m; workshop 22 × 12 m; warehouse 16 × 10 m; accommodation 35 × 18 m; mess 18 × 12 m; clinic 12 × 8 m; control 12 × 9 m; fuel area 45 × 35 m. The coordinates and sizes are initial anchors.
- **Detected issue:** At 1 unit ≈ 1 m these dimensions are numerically workable, and the proposed building centers generally fall within the envelope. However, the masterplan does not supply rotations, facade/door direction, setbacks, foundations, service clearances, or the exact coordinate extents of the structures. Room and wall layouts are not yet fitted to interior dimensions. None of the sizes is verified historical data.
- **Recommended adjustment:** Retain the footprints as greybox starting values, add explicit rotations and access/facade points, then test clearances against vehicle and pedestrian routes. Validate admin interior wall thickness and room arrangement inside its 24 × 14 m footprint before fixing the final exterior. Use human/vehicle scale references in the greybox.
- **Reason:** Centers and nominal footprints alone cannot establish access, collision, room fit, or visual scale. The project’s existing generic 20 × 3.5 × 12 m operations-building instance is only a rough size reference, not a period-appropriate building standard.
- **Impact on existing world:** All buildings can remain confined to new Fayid content. No need to resize existing Scene 01 buildings or change the global unit convention.

### SV-04 — Runway, taxiway, apron, and hangar relationship

- **Current proposal:** Runway center (−250, −100), footprint 750 × 55 m; taxiway center (−70, −100), 220 × 18 m; apron center (+45, −90), 170 × 115 m; hangar center (+180, −80), 55 × 28 m.
- **Detected issue:** If the runway’s 750 m axis is east-west, its nominal extent is X −625…+125, 25 m beyond the proposed west boundary. If the runway is oriented differently, the footprint/rotation and edge relationship are unspecified. If the runway and taxiway are rendered as axis-aligned rectangles, they share the same Z centerline and overlap across the runway rather than forming a distinct runway exit. The apron overlaps the taxiway area, while its east edge (about X=+130) is about 22.5 m from the hangar’s west edge if their footprints are axis-aligned; door orientation and service apron are unspecified.
- **Recommended adjustment:** For the runway, either document the 25 m extension as intentional non-playable continuation or shift/reshape the visible segment so it stays within the approved envelope. Define runway axis, endpoints, surface width, and orientation. Rework TAXI-01 as an explicit lateral connection from runway to apron; then define the apron’s connected surface and the hangar door frontage/service apron. Validate turning/swept envelopes with a placeholder aircraft only after aircraft dimensions are approved.
- **Reason:** The masterplan requires visually and physically distinct runway, taxiway, and vehicle roads. As presently anchored, a simple straight/rectangular interpretation risks obscuring the taxiway distinction and does not prove a continuous aircraft circulation route.
- **Impact on existing world:** Local geometry/layout adjustment only. No change to world map, coordinates outside Fayid, or terrain assets.

### SV-05 — Roads, gate, perimeter, and service circulation

- **Current proposal:** Primary roads around 6–7 m, secondary roads 4–5 m, paths 1.5–2 m; gate center (−400,+400), 25 × 12 m; guard post center (−385,+375), 5 × 4 m; vehicle parking center (−5,+135), 30 × 22 m.
- **Detected issue:** The gate and guard post fit within the envelope and are about 29 m apart center-to-center. However, the masterplan supplies no road centerlines, junction positions, turning radii, gate approach, perimeter route, or maintenance/service loops. As a result, clinic access and the requirement that the entrance lead to a controlled service area—not the runway—cannot yet be validated.
- **Recommended adjustment:** Keep the gate and guard positions as provisional anchors. Add road/path centerlines and widths to the greybox data, connect the gate to a controlled access/service route and internal destinations, and explicitly route vehicles away from runway/taxiway areas except at designed crossings. Add turning/parking envelopes and a perimeter line before moving buildings to solve road conflicts.
- **Reason:** Facility relationships depend on continuous routes, not just nearby coordinate anchors. Roads, paths, and aircraft surfaces also need to read as different systems.
- **Impact on existing world:** New local paths and perimeter only. Do not reinterpret the existing map’s rectangular chunk boundaries as the airbase perimeter.

### SV-06 — Functional-zone layout and proposed anchor relationships

- **Current proposal:** Aviation facilities to the west/central area; administration/communications/vehicle staging near the center; logistics and fuel to the east; accommodation/mess/water to the south-west; entrance/guard to the south-west perimeter.
- **Detected issue:** The principal relationships are broadly coherent as a production layout: administration–communications centers are about 61 m apart; administration–vehicle parking centers about 57 m apart; accommodation–mess centers about 92 m apart; hangar–workshop centers about 79 m apart. Fuel is qualitatively separated from the larger personnel zone. These are center-to-center estimates only; exact clearances depend on rotation, footprints, safety criteria, and access roads. No evidence supports treating them as actual historical placements.
- **Recommended adjustment:** Do not reposition zones solely from the current anchors. Preserve their general grouping during initial greybox, then adjust only where explicit road connectivity, door access, aircraft envelopes, terrain, or period-appropriate site evidence reveals a conflict. Confirm fuel-service separation and access using approved reference/design criteria rather than inventing a historical safety distance.
- **Reason:** The proposed functional grouping is internally readable, while the missing geometry/circulation is the larger demonstrated issue. Broadly preserving the anchors avoids unnecessary layout churn.
- **Impact on existing world:** If changes are needed, they remain within the Fayid planning envelope. No other world region should move.

### SV-07 — Terrain, grades, surfaces, and foundations

- **Current proposal:** Place the airbase on the existing world terrain; create separate runway, taxiway, apron, road, compacted-earth, sand, gravel, building-pad, courtyard, and maintenance surfaces.
- **Detected issue:** Current overview terrain samples are about 568 m apart; streamed terrain and the Scene 01 patch are about 56.8 m apart. That is adequate only for broad relief at this scale. The source is a modern DEM and cannot establish historical ground, exact airport grading, drainage, or construction surfaces. No specific elevation/grade survey for the proposed footprint has been validated.
- **Recommended adjustment:** Use existing DEM only as broad topographic context. After site placement is validated, inspect/sample the full footprint for NoData and slope; create separate local high-resolution greybox surface meshes and foundations with explicit joins/grade transitions. Keep runway/taxiway/apron/vehicle-road materials and geometry distinct. Do not flatten or replace shared terrain.
- **Reason:** Airport surfaces and building pads need finer spatial resolution than the underlying samples, while modifying the shared DEM risks defects beyond Fayid.
- **Impact on existing world:** New local overlay/detail only; existing DEM, world-grid spacing, tile archive, and other regions remain unchanged.

### SV-08 — Scene 01, Scene 02, and playable scale

- **Current proposal:** Scene 01 starts in the administration/vehicle zone; Scene 02 reuses the same base with changed NPC states, radio, audio, effects, interactions, and route access. Later scenes may extend toward the rest of the base.
- **Detected issue:** The current Scene 01 implementation is a separate 120 × 90 m blockout around the Fayid locality point, with a 30 m player movement radius and scene-specific route/collision data. It does not contain the proposed base. Its current anchor is not evidence that the fictional camp is Fayid Air Base. The wider world is a terrain inspection prototype, not a playable route to the location. No Scene 02 state/scene architecture currently reuses an airbase.
- **Recommended adjustment:** Resolve whether the airbase and fictional Scene 01 camp are intended to be the same site before combining them. If approved, use one reusable base layout for both scenes with separately configured scene state; do not create a duplicate airport or silently expand current Scene 01 movement bounds. Define a Scene 01 local sub-area around ADMIN-01, vehicle staging, COMMS-01, gathering space, and the internal road; later scenes can unlock routes to other zones. Verify the 5 June 1967 scene period independently from the project’s October 1973 context.
- **Reason:** Shared static environment can support both scene states, but current controller, route, historical identity, and timeline assumptions are not interchangeable with the new 1.2 km map.
- **Impact on existing world:** A modular location and scene-specific state can avoid moving terrain or duplicating map assets. Existing Scene 01 behavior should remain untouched until the identity and integration approach are approved.

### SV-09 — Performance and render distance

- **Current proposal:** One base with all facility types, detailed interiors where needed, and a production target of 35–50 visible people, using instancing, LOD, simplified distant representation, and distance-based detail.
- **Detected issue:** Current optimization covers terrain tiles and some repeated vegetation, not building/NPC/interior streaming. The existing broad-terrain sample reached about 2.52 million submitted triangles/frame and 27 draw calls in one 8-second configuration; this is not an airbase baseline. Scene 01 has only simple unanimated character placeholders. Rendering the entire detailed base plus 35–50 animated characters/shadows has not been measured.
- **Recommended adjustment:** At greybox stage, use low-cost shared materials/geometry and only the player’s nearby route. For later stages, load or reveal interiors on proximity, instance repeated static props, add distance tiers for people/buildings, limit distant shadows, and avoid constructing a second copy for Scene 02. Measure frame time, draw calls, triangles, memory/load behavior, and actual visible NPC count in the integrated scene before accepting scale/detail.
- **Reason:** Current data provides no performance evidence for the proposed content, and static terrain-preview metrics cannot predict the cost of animated people/interiors.
- **Impact on existing world:** Keep Fayid content separable and scene-scoped so the terrain prototype and unrelated regions do not incur the full airbase rendering cost.

## Spatial anchor review

The following checks use the masterplan’s initial anchor coordinates and assume axis-aligned footprints only where noted. Dimensions/positions remain proposals.

| ID / relationship | Spatial check | Validation |
|---|---|---|
| RUNWAY-01 | Center (−250,−100), 750 × 55 m | The nominal 750 m axis can overrun one planning-envelope edge by 25 m depending on orientation. The masterplan permits runway continuation beyond the playable/visible envelope, so decide explicitly whether this is intentional. |
| TAXI-01 / RUNWAY-01 | Centers (−70,−100) and (−250,−100) | Same Z coordinate; an axis-aligned strip interpretation overlaps the runway rather than showing a distinct lateral exit. Orientation and actual geometry are missing. |
| TAXI-01 / APRON-01 | Centers (−70,−100) and (+45,−90) | Their nominal axis-aligned footprints overlap; this can create a junction, but the shape/surface transition must be authored and read clearly. |
| APRON-01 / HANGAR-01 | Centers (+45,−90) and (+180,−80) | With listed widths along X, there is about a 22.5 m edge gap. A service apron/door connection or a deliberate offset is needed; no door face is defined. |
| HANGAR-01 / WORKSHOP-01 | Centers (+180,−80) and (+245,−35) | About 79 m center separation; listed axis-aligned footprints leave about 26.5 m in X and 25 m in Z (about 36 m corner-to-corner). Generally plausible for nearby facilities, pending service-route geometry. |
| ADMIN-01 / COMMS-01 / VEHICLE-01 | Centers (+30,+90), (+80,+125), (−5,+135) | Centers are about 61 m and 57 m from administration respectively. This is plausible for the narrative/service zone; define paths, sightlines and exact access points. |
| BARRACK-01 / MESS-01 | Centers (−280,+200) and (−220,+270) | About 92 m center separation. Plausible personnel-zone grouping; connect with a pedestrian path and service access. |
| FUEL-01 / personnel | Fuel center (+300,+160); accommodation/mess at (−280,+200)/(−220,+270) | Centers are roughly 531–581 m apart, so the proposed fuel zone is spatially separated from those personnel anchors. This does not certify fuel clearances or separation from all service/vehicle activity. |
| GATE-01 / GUARD-01 | Centers (−400,+400) and (−385,+375) | About 29 m center separation; both nominal footprints fit in the envelope. Approach road, gate orientation, controlled access sequence, and perimeter continuity remain undefined. |

## Recommended disposition

**Keep the proposed envelope and most functional-zone anchors as provisional greybox inputs.** The dimensions fit the project’s nominal unit convention and can fit within the broad overview’s rectangular extent. Do **not** lock a global origin or call the proposal a real surveyed layout yet.

Before any greybox implementation, resolve these spatial blockers:

1. Select/validate a Fayid Air Base site coordinate independently of the Scene 01 locality pin.
2. Record facility orientation and footprint axes, especially the runway and taxiway.
3. Make the runway continuation beyond the envelope explicit or bring it fully within the envelope.
4. Define connected runway–taxiway–apron–hangar geometry and the vehicle-road/perimeter network.
5. Check full-footprint terrain validity/grades and specify local surface/foundation treatment.
6. Confirm whether the existing Scene 01 fictional camp is intended to be the same environment, then define a Scene 01 sub-area and Scene 02 state reuse without changing the existing controller by assumption.
7. Measure the actual greybox and later NPC/interior workloads in the target scene.

No source code, environment geometry, terrain data, coordinates, or assets were modified for this validation. No build or test was run. This report does not authorize implementation; wait for approval before changing the game environment.
