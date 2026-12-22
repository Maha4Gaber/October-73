MAPS PHASE 2 — ROAD NETWORK CORRECTION BASED ON V4 VALIDATION

Status: IN_PROGRESS

Continue the existing Phase 2 work.

Do not start Phase 3.

Do not rebuild the airport or terrain.

Do not overwrite the v4 baseline backup.

The latest road inspection identified projected overlaps between service roads, airport surfaces, and two building foundations.

The purpose of this task is to correct the road layout while preserving the airport's intended operational connectivity.

1. Understand the Existing Validation

Use:

"Backup/Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"

The current validation is based on upward-facing XY-projected mesh triangles.

It does NOT prove actual 3D collisions.

For every reported overlap, inspect:

- Actual 3D intersection.
- Elevation difference.
- Road thickness.
- Foundation height.
- Building entrance location.
- Intended road connectivity.
- Whether the overlap is an intentional connection or a design error.

Do not blindly remove all reported overlaps.

2. Correct Building Foundation Intersections

Prioritize:

Hangar

"PH3_SERVICE_ROAD_HANGAR_SPUR"

Reported overlap:
180 m² with "HANGAR-01-CONCRETE-FOUNDATION".

Administration

"PH3_SERVICE_ROAD_ADMIN_SOUTH"

Reported overlap:
112 m² with "ADMIN-01-FOUNDATION".

Inspect the actual building entrances and intended access directions.

Redesign the road endpoints and approach geometry so that:

- Roads reach the appropriate building entrances.
- Roads do not pass through building foundations.
- Road surfaces do not cover building walls or structural elements.
- Building foundations remain intact.
- Ground transitions remain natural.

If an access road should terminate at a doorway, create a deliberate connection to the entrance without penetrating the building geometry.

Do not modify the original building geometry.

3. Review Apron Connections

Inspect:

- "ROAD_APRON_CONNECTOR"
- "PH3_SERVICE_ROAD_APRON_NORTH"
- "PH3_SERVICE_ROAD_APRON_EAST"

The projected overlap areas are:

- 560 m²
- 630 m²
- 280 m²

Determine which connections are intentional.

Preserve legitimate access to the apron.

Correct unnecessary overlapping road surfaces, duplicate geometry, or roads that extend too far into the apron.

Do not remove valid aircraft or ground-service access.

Where a road meets the apron, create a clean geometric transition.

4. Correct Road-to-Road Intersections

Inspect:

- "PH3_SERVICE_ROAD_APRON_EAST"
- "ROAD_APRON_CONNECTOR"
- "PH3_SERVICE_ROAD_HANGAR_SPUR"

Resolve the reported projected overlaps of 64 m² and 40 m².

Where roads are intended to connect:

- Create a proper junction.
- Remove duplicate overlapping surfaces.
- Ensure consistent elevation.
- Ensure clean road edges.
- Avoid visible cracks and gaps.

Where roads should not intersect, adjust their routes.

5. Improve the Overall Road Network

Review the complete road layout from above.

Ensure that the roads logically connect:

- Administration.
- Hangars.
- Workshops.
- Storage facilities.
- Guard and support facilities.
- Apron and existing airport access areas.

Avoid unnecessary straight strips and disconnected road segments.

Use realistic turning radii and road widths.

Keep the network coherent without artificially filling every empty area with roads.

6. Building Distribution

Review building positions together with the revised roads.

Do not relocate original buildings unless the current layout genuinely prevents a coherent airport plan.

If relocation is necessary:

- Change only the independent new-map instances.
- Preserve the original building geometry and proportions.
- Record old and new coordinates.
- Explain the design reason.
- Recheck foundation contact and airport clearances.

Do not distribute buildings evenly just for visual balance.

7. Required 3D Validation

Improve the road validation process.

The new validation must distinguish:

- XY projected overlap.
- Actual 3D mesh intersection.
- Vertical clearance.
- Intended road-to-apron connection.
- Road-to-building foundation collision.
- Road-to-road junction.
- Road endpoint and entrance connectivity.

Do not claim that an overlap is resolved based only on a reduced projected area.

Use actual mesh intersection or suitable ray and geometry checks.

Check complete road and foundation geometry, not just center points.

8. Required Visual Review

Capture actual screenshots:

1. Top-down full road network.
2. Administration road entrance close-up.
3. Hangar road entrance close-up.
4. North apron connection.
5. East apron connection.
6. Road junction details.
7. Full airport overview after correction.
8. Blender and R3F comparison using matching camera framing.

9. Required Validation Files

Create updated files:

- "maps_phase2_road_network_validation_corrected.json"
- "maps_phase2_road_foundation_collision_validation.json"
- "maps_phase2_apron_connection_validation.json"
- "maps_phase2_road_junction_validation.json"
- "maps_phase2_building_access_validation.json"
- "maps_phase2_layout_visual_review.json"

Preserve the original baseline validation.

10. Acceptance Criteria

Phase 2 remains IN_PROGRESS until:

- Administration and hangar foundation intersections are resolved.
- Apron connections are intentional and geometrically clean.
- Road junctions are properly constructed.
- Building entrances have appropriate access.
- Roads are grounded correctly.
- Airport operational surfaces remain intact.
- The full road network looks coherent from above.
- Updated Blender and R3F previews are available.
- Validation distinguishes projected overlap from actual 3D collision.

Do not start Phase 3.

Do not add gameplay.

Do not claim completion without updated screenshots and actual validation results.
