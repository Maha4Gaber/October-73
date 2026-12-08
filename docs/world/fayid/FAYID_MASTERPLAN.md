# Fayid Air Base — Phase 2 Greybox Masterplan

**Status:** Implemented as an isolated, provisional greybox preview  
**Scope:** Spatial layout and temporary geometry only  
**Coordinate warning:** These are configurable local production coordinates, not surveyed or historical airbase coordinates.

## Purpose and constraints

This phase adds a compact airbase layout without replacing or moving the existing Sinai terrain, world origin, Scene 01, or map regions. The layout is a local module with its own preview route. It is not yet attached to the GIS terrain or assigned an EPSG:32636 site origin.

The greybox uses simple procedural geometry and flat colors. It does not add final textures, interiors, furniture, aircraft, NPCs, period-specific props, or a new terrain system. Collision is limited to building footprints and the perimeter for the local walk test. Building interiors are not implemented.

## Coordinates and bounds

All layout data is in local metres. The layout origin is the center of the original 1,200 × 900 m planning envelope. +X is east, +Z is south, and Y is vertical, matching the existing project convention.

| Bounds | X | Z | Purpose |
|---|---:|---:|---|
| Planning envelope | −600…+600 m | −450…+450 m | Original design envelope |
| Perimeter / local ground | −650…+600 m | −450…+450 m | West extension encloses runway end |
| Player walk bounds | −649…+599 m | −449…+449 m | Walk-test collision boundary |

`FayidMasterplan.ts` is the layout source of truth. Facility footprints, anchors, rotations, heights, surface widths, route points, zone outlines, and gate opening are centralized there. The renderer accepts a separate origin offset, but assigning a global UTM origin is deliberately deferred until a site location and elevation are verified.

## Layout

- **Aviation:** 750 × 55 m runway at (−250, −100), curved taxiway to a 170 × 115 m apron centered at (+225, −90), hangar at (+360, −80), control building at (+250, −5), and workshop at (+420, −35).
- **Command and staging:** Administration at (+30, +90), communications at (+80, +125), vehicle staging at (−5, +135), and a separate administration plaza centered at (+30, +130).
- **Logistics and services:** Supply store at (+200, +110), fuel service area at (+300, +160), and water-service zone at (−330, +150).
- **Personnel and medical:** Accommodation at (−280, +200), mess at (−220, +270), and clinic at (−100, +180), with a marked personnel-area ground surface.
- **Access and security:** South-side gate centered at (−400, +400), 25 m opening, guard post at (−385, +375), and a perimeter that includes the runway’s westward extension.

Ten principal facilities are registered in `FAYID_PRINCIPAL_FACILITY_IDS`. The complete facility register, including seven supporting airfield, service, and security elements, is in [FAYID_BUILDING_REGISTER.md](./FAYID_BUILDING_REGISTER.md).

## Approved local aviation adjustments

The spatial validation identified that the original rectangular runway/taxiway anchors overlapped in a way that would not read as a distinct connector, and the original apron/hangar positions did not provide a clear aviation circulation relationship. Per the approved decision to allow local aviation-cluster adjustments, the greybox:

1. Retains the runway anchor and dimensions at (−250, −100), 750 × 55 m. Its west end reaches X=−625 m, 25 m beyond the planning box; the perimeter extends to X=−650 m to enclose it.
2. Represents TAXI-01 as a curved 18 m-wide route from the runway edge to the apron, instead of as an overlapping straight rectangle.
3. Moves the apron center from (+45, −90) to (+225, −90).
4. Moves the hangar from (+180, −80) to (+360, −80), the workshop from (+245, −35) to (+420, −35), and the control building from (+130, −5) to (+250, −5).
5. Keeps other zone anchors unchanged from the approved proposal.

These are layout decisions for the prototype, not claims about the historical base. They remain open to revision if validated site evidence, terrain, or circulation testing requires it.

## Circulation

Ten named vehicle-road and pedestrian-path centerlines connect the entrance to vehicle staging and the local facility zones. Separate route widths and surface colors distinguish roads, paths, taxiway, and apron/runway surfaces. The main access road ends at the vehicle staging area; administration, logistics, aviation, fuel, workshop, clinic, personnel, mess, and water access are represented as separate connected routes.

Route-clearance testing found that the first clinic spur crossed CLINIC-01. ROAD-CLINIC-01 was rerouted along the north and west sides of the footprint, preserving all facility and zone anchors while providing an unobstructed approach.

The preview includes a walk test from vehicle staging toward the administration entrance. It checks collidable facility footprints and the perimeter, but it does not simulate vehicle turning, aircraft clearance, doors, interiors, or terrain grade. Route continuity in the greybox is not engineering certification.

## Validation and next gate

The focused layout/navigation tests are in `tests/fayidLayout.test.ts`. The full Vitest suite passed (61 tests), targeted ESLint passed for the Fayid modules and changed app entry point, and `npx vite build` succeeded. The repository's `npm run check` remains blocked by pre-existing type-check and full-lint errors outside the Fayid changes; see [FAYID_TECHNICAL_ARCHITECTURE.md](./FAYID_TECHNICAL_ARCHITECTURE.md) for details.

The browser preview was visually checked: the ground and facility layout render, the side panel lists all 17 facility IDs and 11 route IDs, and orbit/walk modes switch. WASD movement changed the walk view, and returning to orbit restored the overview camera. A fresh load showed a Three.Clock deprecation warning from the rendering stack, but no React unmount errors. This smoke test does not validate global placement, terrain conformance, historical accuracy, aircraft operations, or production performance. Do not begin later phases—detailed assets, scene-state integration, or NPC populations—until the greybox and its limitations are reviewed and approved.

Do not begin later phases—detailed assets, scene-state integration, or NPC populations—until this greybox and its limitations are reviewed and approved.
