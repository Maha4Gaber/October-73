# Fayid Road and Runway Geometry Audit

**Scope:** Runway, taxiway, apron, vehicle-road/path centerlines, surface generation, intersections, junctions, terrain conformity, and building access.
**Status:** Read-only. No centerline, width, surface, or building position was changed.

## Current centerline inventory

All points are local X/Z metres. `TAXI-01` is the taxiway centerline; the ten other routes are from `FAYID_ROUTES`. Their widths are current design data, not historical road measurements.

| Route ID | Width | Current centerline points |
|---|---:|---|
| `ROAD-ACCESS-01` | 6 m | `[-400,450] → [-400,360] → [-360,320] → [-300,275] → [-250,235] → [-190,200] → [-150,180] → [-100,165] → [-50,150] → [-5,135]` |
| `ROAD-ADMIN-01` | 2 m | `[-5,135] → [5,120] → [15,108] → [30,105]` |
| `ROAD-LOGISTICS-01` | 5 m | `[-5,135] → [80,140] → [130,145] → [170,140] → [190,130] → [200,121]` |
| `ROAD-FUEL-01` | 5 m | `[200,121] → [230,130] → [255,145] → [274,160]` |
| `ROAD-AVIATION-01` | 5 m | `[-5,135] → [60,90] → [120,55] → [180,25] → [230,12] → [270,12] → [320,0] → [350,-30] → [360,-55]` |
| `ROAD-WORKSHOP-01` | 4 m | `[360,-55] → [390,-30] → [420,-23]` |
| `ROAD-CLINIC-01` | 5 m | `[-100,165] → [-112,165] → [-112,180]` |
| `ROAD-PERSONNEL-01` | 2 m | `[-250,235] → [-270,230] → [-280,220] → [-280,213]` |
| `ROAD-MESS-01` | 2 m | `[-250,235] → [-245,250] → [-234,270]` |
| `ROAD-WATER-01` | 4 m | `[-360,320] → [-360,270] → [-355,220] → [-345,185] → [-337,150]` |
| `TAXI-01` | 18 m | `[-50,-72.5] → [-35,-43] → [10,-30] → [70,-30] → [110,-45] → [140,-70]` |

**Evidence:** `src/world/fayid/FayidMasterplan.ts:267-351` (taxiway and roads); `src/world/fayid/FayidAirBase.tsx:42-48` (taxiway category/width); `docs/world/fayid/FAYID_BUILDING_REGISTER.md` (route widths).

## Geometry implementation

- Every current road and taxiway route is rendered through `RouteSurface`, which calls `buildFayidRouteSurfaceGeometry`: `src/world/fayid/FayidAirBase.tsx:116-128,549-551`.
- `buildFayidRouteSurfaceGeometry` resamples the authored polyline at intervals of about 4 m or less and builds a joined continuous strip with miter-style transverse stations: `src/world/fayid/FayidSurfaceMaterials.ts:250-309`.
- A separate `buildRibbonGeometry` helper creates a quad per consecutive segment at `FayidSurfaceMaterials.ts:140-169`; the current `RouteSurface` path does **not** call that helper for the listed roads.
- This is planar strip geometry. It has no evidence of sampled DEM heights or per-vertex terrain conformity.
- Route material/elevation is assigned by the renderer: taxiway top at Y=0.12 m; other routes at Y=0.14 m (`FayidAirBase.tsx:116-128`). The surface types and widths are local design values.
- `RUNWAY-01`, `APRON-01`, and `VEHICLE-01` render a box plus a separate surface pad (`FayidAirBase.tsx:153-178`). `TAXI-01` is drawn as a route; its 220×18 m facility record is metadata and does not add a separate box+pad there.

## Findings

### RGA-01 — Centerlines are hand-authored polylines, not surveyed or curved road data

- **Evidence:** Route point arrays are typed directly in the local Fayid masterplan; the route surface resamples straight segments and computes miter joins.
- **File path:** `src/world/fayid/FayidMasterplan.ts:267-351`; `src/world/fayid/FayidSurfaceMaterials.ts:250-309`.
- **Current behavior:** Each route is a local point list, rendered as a planar strip with linearly interpolated stations and miter-style corners.
- **Problem:** There is no evidence the point lists represent a surveyed or historically accurate road network. A polyline with abrupt direction changes can read as angular; miter joins do not themselves create a broad junction/turning apron.
- **Recommended correction:** If approved, represent route purpose, endpoints, width, grade policy, and named junctions explicitly. Use approved curve/fillet and junction geometry where the intended circulation requires it; do not smooth/relocate the existing routes solely by visual assumption.
- **Dependencies:** Approved layout, road-vs-taxiway distinction, facility entrances, and vehicle envelope.
- **Risk:** Curve changes can shift route footprints into facilities or alter Scene 01 pathing.
- **Required user approval:** Approve any route-path, width, or junction changes.

### RGA-02 — Shared endpoints do not prove seamless junction construction

- **Evidence:** Exact common endpoints in the authored centerlines include `[-5,135]` for access/admin/logistics/aviation; `[200,121]` for logistics/fuel; `[360,-55]` for aviation/workshop; `[-100,165]` for access/clinic; `[-250,235]` for access/personnel/mess; and `[-360,320]` for access/water. Each route is emitted as its own surface strip.
- **File path:** `src/world/fayid/FayidMasterplan.ts:276-351`; `src/world/fayid/FayidAirBase.tsx:116-128,549-551`.
- **Current behavior:** Route centerlines share endpoint coordinates, but no dedicated node/patch geometry is evident in the route builder.
- **Problem:** Coincident endpoints are only a topological hint. They do not prove that edge vertices, surface heights, materials, and widths meet without a gap or overlap.
- **Recommended correction:** If approved, model shared junction nodes or explicit patches and validate the generated mesh boundaries and surface heights at each connection. Include road-to-pad transitions and gate access in the same graph.
- **Dependencies:** Route mesh dimensions, surface elevation, material assignment, and approved connectivity graph.
- **Risk:** Junction patches can create overlaps/z-fighting if their vertical ownership is undefined.
- **Required user approval:** Approve any change to junction locations or how vehicle and pedestrian routes share space.

### RGA-03 — Road approaches stop short of several registered building footprints

- **Evidence:** The geometry/navigation review records ROAD-AVIATION-01 ending at `[360,-55]`, 11 m south of HANGAR-01's footprint; ROAD-WORKSHOP-01 ends about 6 m south of WORKSHOP-01; ROAD-LOGISTICS-01 ends about 6 m south of STORE-01; ROAD-ADMIN-01 ends about 8 m from ADMIN-01's south edge. The current paths do not define corresponding door thresholds.
- **File path:** `src/world/fayid/FayidMasterplan.ts:99-174,276-351`; `docs/world/fayid/FAYID_GEOMETRY_NAVIGATION_REVIEW.md`, FGR-05/FGR-08.
- **Current behavior:** Routes terminate near, not necessarily at, exterior footprints/doors. Their centerline endpoints alone do not prove pedestrian or vehicle access.
- **Problem:** The last segment, entrance apron, building opening, and collision gap are not coordinated as a single access definition.
- **Recommended correction:** If approved, define an access point per facility and connect its road/path endpoint to that point through a measured apron/threshold. Preserve building centers and footprints unless a separately approved correction is required.
- **Dependencies:** Approved door direction/position, entry collision, route width, and whether access is by vehicle or on foot.
- **Risk:** Extending paths without checking doors may create road/building intersections or route through a wall.
- **Required user approval:** Approve each facility access connection and any changes to building footprint/door placement.

### RGA-04 — Surface intersections and duplicate representations exist

- **Evidence:** Taxiway starts at `[-50,-72.5]` within the runway footprint and ends at `[140,-70]` on the apron west edge. Runway/apron/vehicle staging each have box+pad representation; taxiway is both a facility metadata record and a route strip. The access, logistics, and aviation roads meet at the VEHICLE-01 center `[−5,135]`.
- **File path:** `src/world/fayid/FayidMasterplan.ts:64-99,154-163,267-351`; `src/world/fayid/FayidAirBase.tsx:113-178,549-551`.
- **Current behavior:** Runway and apron surfaces intentionally meet the taxiway by footprint; route strips and surface pads are separate meshes. Several strips also meet on shared points inside/at the staging surface.
- **Problem:** There is no single topology/material/elevation owner for these transitions. Plan-view intersection is confirmed, but a visible artifact cannot be inferred solely from coordinate overlap.
- **Recommended correction:** If approved, define one surface graph with explicit runway/taxiway/apron/road hierarchy and intentional transition patches, and avoid drawing the same taxiway footprint as both a pad and route.
- **Dependencies:** Surface-purpose definitions, local elevations, and approved airport circulation.
- **Risk:** Removing a representation without confirming its responsibility may create a gap; retaining both can create visible height/color seams.
- **Required user approval:** Approve surface ownership and the specific transitions before changing mesh composition.

### RGA-05 — Roads and airport surfaces are not terrain-conformed

- **Evidence:** `RouteSurface` assigns constant local Y values, and runway/apron boxes/pads use authored heights. No DEM sampling enters route surface generation. Scene 01 has a separate relief-bearing terrain mesh and a flat Fayid ground callback within the base perimeter.
- **File path:** `src/world/fayid/FayidAirBase.tsx:113-178,472-493,549-551`; `src/world/fayid/FayidSurfaceMaterials.ts:250-309`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:619-637`.
- **Current behavior:** Routes/surfaces remain flat local meshes at hard-coded offsets; the underlying terrain has sampled relief in Scene 01.
- **Problem:** Existing geometry can float, be buried, or form abrupt seams where it overlaps DEM relief; exact mismatch requires the actual site mesh/elevation data.
- **Recommended correction:** Preserve the original GIS terrain. After approved site placement, choose one local grade/elevation policy and conform only the local surface network/foundations to it.
- **Dependencies:** Ground ownership decision, site datum, DEM sample checks, and surface design.
- **Risk:** A local flattening shortcut could conceal terrain conflicts or damage visual continuity outside Fayid.
- **Required user approval:** Approve any terrain-grade or surface-height correction.

### RGA-06 — Gate approach, plaza, and turning envelope need separate review

- **Evidence:** The access route begins at `[-400,450]`, while GATE-01 is centered at `[-400,400]`; the documented perimeter opening is at Z=+450. The geometry review reports a 50 m inset between visible gate arch and perimeter opening, and the walk-test bounds prevent crossing the wall. It also reports VEHICLE-01 fully within the administration plaza and a plaza/COMMS-01 surface overlap. Road widths are 2–6 m except the 18 m taxiway; no swept vehicle path is present.
- **File path:** `src/world/fayid/FayidMasterplan.ts:154-163,231-251,276-351`; `src/world/fayid/FayidAirBase.tsx`; `src/world/fayid/FayidNavigation.ts`; `docs/world/fayid/FAYID_GEOMETRY_NAVIGATION_REVIEW.md`, FGR-01–FGR-07.
- **Current behavior:** Roads, gate, perimeter, plaza, and parking are separate geometry/collision records. No vehicle turning model validates them.
- **Problem:** The gate might be an intentional two-stage entry, or a spatial inconsistency; the current evidence does not establish intent. Shared surfaces and tight turns need functional testing.
- **Recommended correction:** Decide whether the gate is a two-stage arrangement and whether staging/plaza sharing is intentional. Test vehicle-envelope turns and a gate-aware pedestrian path before approving road circulation.
- **Dependencies:** Gate design, vehicle dimensions, collision rules, and plaza intent.
- **Risk:** A visual fix can open the perimeter unintentionally or route vehicles into pedestrian/operational surfaces.
- **Required user approval:** Approve gate/plaza configuration and representative vehicle envelope before implementation.

## Why routes may look irregular or intersect surfaces

Confirmed contributors are the hand-authored point lists, independent route meshes, mitered direction changes, absence of explicit shared junction patches, hard-coded surface elevations, surface pads/boxes at separate levels, and endpoints that do not consistently reach doors/thresholds. Taxiway/runway/apron plan footprints meet; multiple roads share nodes at the vehicle staging point. These facts can create apparent irregularity or intersections in an overview.

The route builder does include resampling and miter-style joins; it is inaccurate to describe all current roads as disconnected per-segment quads. The separate `buildRibbonGeometry` helper is not the active road/taxiway builder. Without a specific rendered screenshot/camera state, the exact visible defect cannot be attributed to one join or overlap.

## Proposed correction architecture (not implemented)

1. Retain the current approved route data and positions as review baseline.
2. Define explicit route nodes, surface types, widths, building access points, and elevation ownership.
3. Generate continuous route strips plus explicit junction/transition patches for road-road, road-pad, runway-taxiway, and taxiway-apron connections.
4. Sample or locally conform surfaces only after the site datum/terrain policy is approved; do not replace the GIS terrain.
5. Add geometry-level connectivity and footprint-clearance checks, followed by vehicle/pedestrian walk tests.

Each proposed correction requires user approval. No route changes are authorized by this audit.
