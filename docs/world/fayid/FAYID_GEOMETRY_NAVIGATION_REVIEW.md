# Fayid Greybox — Geometry and Navigation Review

**Review date:** 2026-12-07  
**Phase:** 3 review of the Phase 2 greybox  
**Status:** Findings only; no layout, source, or collision changes made  
**Coordinate basis:** Provisional local metres; +X east, +Z south. These are not surveyed or historical coordinates.

## Review basis

Reviewed the current layout data, facility register, walk-collision implementation, Phase 2 browser preview, and Phase 3 instructions in `03_USER_EXECUTION_PLAYBOOK.md`.

The coordinate references below can be located in the live greybox by facility/route ID. The browser review included:

- **Aerial view:** orbit camera at approximately `[850, 900, 1100]`, looking at `[0, 0, 0]`.
- **Eye-level view:** walk start at local `[-5, 1.65, 130]`, initially looking toward `[30, 1.65, 90]`.

No separate image file was created; coordinates and IDs are provided for each finding. The preview uses a local flat ground plane, not the existing DEM, so terrain-grade and NoData intersections cannot be confirmed.

### Severity and approval meaning

- **High:** a direct circulation or geometry conflict.
- **Medium:** a material uncertainty or coordination issue that should be resolved before the affected system is finalized.
- **Low:** a review/readability concern with a straightforward workaround.

“Blocks approval” refers to approval of the **current greybox geometry/navigation**. Where an issue only blocks later terrain, vehicle, or aircraft integration, that is stated separately.

## Findings

| Issue ID | Location and evidence (coordinates) | Severity | Suggested fix | Blocks approval? |
|---|---|---|---|---|
| **FGR-01 — Gate arch is inset from the perimeter opening** | `GATE-01` center is `(-400, +400)`. The south perimeter and its 25 m opening are at `Z=+450`, spanning `X=-412.5…-387.5`; `ROAD-ACCESS-01` begins at `(-400, +450)`. The visible gate arch is therefore 50 m inside the fence opening. | High | Align the gate structure with the perimeter opening, or explicitly design a two-stage entrance with a continuous controlled path. Keep the final coordinates provisional pending approval. | **Yes** for entrance/perimeter approval. |
| **FGR-02 — Player cannot cross the visual gate** | `FAYID_WALK_BOUNDS.maxZ=+449`; with a 0.35 m player radius, the player center stops at `Z=+448.65`. The perimeter wall is at `Z=+450`, and the road’s first point is outside the walk bounds. The opening is not represented as a navigable exception. | High | Make perimeter collision gate-aware and permit passage through the opening, while retaining collision along the rest of the boundary. Test both directions. | **Yes** for navigation approval; the current controller cannot exit through the entrance. |
| **FGR-03 — Plaza surface overlaps COMMS-01** | `ADMIN-PLAZA-01` spans `X=-20…+80`, `Z=+102.5…+157.5`. `COMMS-01` occupies `X=+75.5…+84.5`, `Z=+121.5…+128.5`: a `4.5 × 7 m` overlap (31.5 m²). The plaza surface top is Y=0.035 m while the building starts at Y=0. | Medium | Confirm that the plaza is not meant to pass under the communications building; otherwise cut back or reshape the plaza edge after approval. | **Yes unless** the overlap is intentionally approved as a shared pad. |
| **FGR-04 — Vehicle staging is fully inside the admin plaza** | `VEHICLE-01` spans `X=-20…+10`, `Z=+124…+146`, fully inside the plaza bounds above. The two surfaces have different heights (tops at Y=0.12 m and Y=0.035 m). | Medium | Confirm whether this is an intentional shared motor court. If parking and pedestrian gathering are separate functions, define a distinct vehicle pad/access edge and a clear pedestrian route. | **Yes unless** a shared vehicle/pedestrian forecourt is intentional. |
| **FGR-05 — Taxiway reaches the apron, but aircraft access to the hangar is undefined** | `TAXI-01` starts at the runway edge near `(-50, -72.5)` and ends at the apron’s west edge near `(+140, -70)`. The apron east edge is `X=+310`; the hangar west edge is `X=+332.5`, leaving a 22.5 m gap. `ROAD-AVIATION-01` ends at `(360, -55)`, 11 m south of the hangar footprint, and is a vehicle road—not an aircraft connector. No hangar door/frontage is defined. | High, conditional | Define which hangar face is the aircraft entrance and whether the apron connects to it. Reserve a clear aircraft path or explicitly approve the separation if aircraft will not taxi into the hangar. | **Yes** for aircraft-to-hangar circulation; not for a land-use-only blockout. |
| **FGR-06 — Aviation-zone outline excludes WORKSHOP-01** | `ZONE-AVIATION-01.maxX=+400`; `WORKSHOP-01` spans `X=+409…+431`, and its service route reaches `X=+420`. The workshop is wholly outside the drawn aviation zone. | Medium | Extend the aviation-zone boundary to include the workshop and its service access, or confirm that it is intentionally outside that zone. | **Yes** for approval of the zone plan; not for the building footprint alone. |
| **FGR-07 — Vehicle turning envelopes are not demonstrated** | Vehicle-road widths are 4–6 m. The main junction is at `VEHICLE-01` `(-5, +135)`, where the access, logistics, and aviation routes meet. `ROAD-CLINIC-01` has a right-angle bend at `(-112, +165)`. No vehicle dimensions, swept paths, turning radii, or dedicated turnaround are represented. | Medium | Before approving vehicle circulation, choose a representative vehicle envelope and test swept turns at the staging junction, clinic spur, and service-road ends. Widen or soften turns only after review. | **No** for the geometry-only greybox; **yes** before vehicle-navigation approval. |
| **FGR-08 — Facility approaches stop short of footprints** | Examples: `ROAD-AVIATION-01` ends 11 m from the hangar’s south edge; `ROAD-WORKSHOP-01` ends 6 m from the workshop’s south edge; `ROAD-LOGISTICS-01` ends 6 m from the store’s south edge; `ROAD-ADMIN-01` ends 8 m from the administration footprint. No doors or thresholds are yet defined. | Medium | Treat these as provisional setbacks and establish explicit approach/door points before exterior or vehicle-access work. Confirm each road/path terminus reaches the intended entrance apron or pedestrian approach. | **No** for Phase 3 greybox approval; **yes** before entrances and building exteriors are finalized. |
| **FGR-09 — Long on-foot trips need a scene-pacing decision** | At the controller’s 2.4 m/s walk speed, the tested vehicle-staging-to-admin approach (`[-5, +130]` to `[+30, +105]`) is about 43 m / 18 s. The access-road centerline from the gate arch near `(-400, +400)` to staging is about 502 m / 3.5 min; staging to the aviation-road endpoint is about 428 m / 3 min. These are route-length estimates; movement is not constrained to roads. | Medium | Decide which portions are intended to be walked in a scene and whether staging/drop-off points or scene-specific access should shorten long trips. Do not expand or move the existing Scene 01 controller by assumption. | **No** for the full-base greybox; resolve before scene-route approval. |
| **FGR-10 — Building scale lacks a visible human reference** | The controller uses a 1.65 m eye height, but the greybox contains no visible person, vehicle, or aircraft. For example, ADMIN-01 is 3.8 m high and HANGAR-01 is 11 m high; their proportions are numerically plausible but cannot be judged against a visible occupant or vehicle. | Medium | Use a simple non-decorative scale reference (or a dimensioned orthographic review view) before approving detailed building proportions. No final assets are recommended at this stage. | **No** for greybox approval; **yes** before exterior proportions are finalized. |
| **FGR-11 — IDs are not spatially associated in the aerial view** | In the orbit view `[850, 900, 1100]`, the scene shows the whole layout but its buildings and route strips are small. The side panel lists the IDs but does not identify which visible block corresponds to each ID; no per-object labels or top-down preset are present. At eye level from `[-5, 1.65, 130]`, ADMIN-01 dominates the view and has no defined entrance face. | Low | For review evidence, provide a top-down coordinate/ID sheet and separate eye-level views of the gate, admin approach, aviation cluster, and personnel area. Define the admin entrance direction before sightline approval. | **No** for coordinate-based review; limits visual/sightline sign-off. |
| **FGR-12 — Terrain and grade intersections remain unverified** | The entire `FAYID_AIR_BASE_GREYBOX` uses a local flat plane; it is not placed on the project DEM. Ground top is Y=0, while runway/apron surfaces top at Y=0.08/0.12 and route strips are at Y=0.11–0.14. There is no sample of terrain elevation, slope, or NoData across the envelope. | High for world integration | Keep this as a local datum until an approved site anchor exists. Then sample terrain coverage/grade and align overlay surfaces and foundations to the approved ground datum. | **No** for local greybox approval; **yes** before terrain/world integration. |

## Checks with no blocking footprint conflict found

- The principal building footprints are generally separated in plan. Examples: ADMIN-01 to COMMS-01 have about 41.5 m diagonal edge clearance; HANGAR-01 to WORKSHOP-01 about 33 m; BARRACK-01 to MESS-01 about 64 m. The surface overlaps in FGR-03 and FGR-04 are exceptions.
- The runway, taxiway, and apron are represented as distinct surfaces. The taxiway centerline begins on the runway edge and terminates on the apron edge; its runway tie-in is shallow and vertically offset by about 4 cm (runway top Y=0.08, taxiway Y=0.12), so the junction should be checked when aircraft-scale geometry is introduced.
- Road/path centerlines were sampled against the current building-footprint collision function; the interior route samples did not intersect collidable buildings after the clinic spur was rerouted. This does not test road-edge clearance, vehicle turning, or gate traversal.
- The tested pedestrian approach from vehicle staging through the admin plaza to the ADMIN-01 approach is clear. Building interiors are not modeled and are correctly treated as solid for this greybox.
- The present flat-plane scene has no DEM triangles to intersect. This is an absence of terrain evidence, not proof that the proposed site is terrain-compatible.

## Disposition

**Do not approve the current geometry/navigation layout as final yet.** Resolve or explicitly accept FGR-01 through FGR-06, particularly the entrance/perimeter and gate collision, the plaza overlaps, and the aircraft-to-hangar connection. The remaining items can be gated to the relevant vehicle, scene-route, visual-review, or terrain-integration phase as noted above.

No coordinates, footprints, routes, collision rules, or source files were changed for this review. Wait for user approval of these findings before changing the layout.
