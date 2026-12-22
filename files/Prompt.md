MAPS PHASE 2 — AIRPORT LAYOUT, BUILDING DISTRIBUTION & ROAD NETWORK CORRECTION

Current Status: IN PROGRESS — VISUAL CORRECTION REQUIRED

We are working exclusively on the Maps project.

Do not use the old game roadmap or gameplay phase statuses as blockers.

Do not start Phase 3.

The latest Blender/R3F comparison shows progress in terrain creation, but the airport layout still needs correction before Phase 2 approval.

1. Preserve the Current Working Version

Before editing:

- Inspect the latest Phase 2 v4 Blender and GLB outputs.
- Create a separate backup.
- Preserve all existing terrain improvements.
- Preserve the original airport buildings and their source assets.
- Do not modify the original legacy game scene.
- Do not create replacement buildings.
- Keep all work under "maps/Fayid_Airport_500/".

Do not overwrite previous working versions.

2. Analyze Building Distribution

The current overview suggests that airport buildings are not distributed convincingly across the available map area.

Inspect the actual coordinates and dimensions of every building.

Use:

- Original building source components.
- Original airport layout and placement definitions.
- Existing masterplan data.
- The 500 × 500 metre map boundaries.
- Runway, taxiway and apron positions.

Create a top-down building distribution analysis.

Identify:

- Building clusters.
- Isolated buildings.
- Large unused areas.
- Buildings with no logical road access.
- Buildings too close to operational airport surfaces.
- Buildings whose positions appear inconsistent with the airport layout.

Distribution correction

Improve the arrangement of the building copies inside the new map where justified.

Requirements:

- Preserve original building geometry, proportions and appearance.
- Preserve a believable relationship between administration, hangars, control, storage, workshops and support facilities.
- Avoid putting all facilities in one corner.
- Avoid artificial equal spacing.
- Use sensible military airport zoning.
- Keep the original legacy scene completely unchanged.

If relocation is needed, change only the new map's independent building instances.

Document the old and new coordinates for every relocated building and explain the reason.

Do not move buildings arbitrarily just to fill empty space.

3. Redesign the Service Road Network

The current roads do not convincingly connect the buildings they are intended to serve.

Review the existing road geometry and design a coherent airport service-road network.

The network should:

- Connect the administration area to the appropriate facilities.
- Provide sensible access to hangars and workshops.
- Connect storage and support facilities.
- Provide access to guard posts and service areas where appropriate.
- Connect logically with existing airport access roads.
- Avoid unnecessary dead ends.
- Avoid roads that stop before reaching their intended buildings.
- Avoid roads passing through buildings.
- Avoid unnecessary crossings of runway and taxiway surfaces.

Use realistic road widths and turning geometry.

Prefer smooth, natural road connections instead of disconnected straight strips.

Do not create roads simply to decorate empty terrain.

4. Airport Surface Protection

Preserve:

- Runway dimensions and markings.
- Taxiway geometry.
- Apron geometry.
- Aircraft parking surfaces.
- Existing operational clearances.

Do not allow new roads or terrain to overlap or deform these surfaces.

Check intersections in Blender using actual geometry rather than a few center-point samples.

5. Grounding and Terrain Contact

Inspect all building foundations and existing environmental objects.

Correct:

- Floating rocks.
- Buried rocks.
- Floating small props.
- Foundations not contacting the terrain.
- Roads floating above or buried in terrain.
- Unnatural terrain transitions around buildings.

Use multiple contact checks across complete footprints where practical.

Do not change original building geometry to compensate for terrain errors.

6. Terrain Detail Correction

The previous report identified insufficient gravel and erosion detail.

Improve:

- Gravel appearance.
- Rocky patches.
- Wind erosion.
- Small surface irregularities.
- Sand-to-gravel transitions.
- Natural variation around roads and facilities.

Avoid excessive noise or exaggerated displacement.

Keep terrain variation subtle and believable at the airport scale.

7. Blender and R3F Visual Consistency

The Blender render currently appears more vivid and readable than the R3F preview.

Investigate:

- Color management.
- Exposure.
- Tone mapping.
- Lighting intensity.
- Ambient lighting.
- Base color texture assignments.
- Roughness.
- Normal maps.
- Texture color spaces.
- Environment background.

Use comparable camera position, focal length, framing and lighting for the comparison.

Do not artificially brighten the R3F scene to hide missing or incorrect materials.

The final GLB must preserve the intended appearance.

8. Required Visual Evidence

Capture actual screenshots:

1. Top-down building distribution before correction.
2. Top-down building distribution after correction.
3. Full airport with corrected roads.
4. Administration and connected service roads.
5. Hangars and connected service roads.
6. Storage and support facilities.
7. Road intersections and turning areas.
8. Ground contact around buildings and rocks.
9. Terrain gravel and erosion close-ups.
10. Blender and R3F comparison with matching camera framing.

9. Required Validation

Create:

- "maps_phase2_building_distribution_report.json"
- "maps_phase2_road_network_validation.json"
- "maps_phase2_building_placement_validation.json"
- "maps_phase2_ground_contact_validation.json"
- "maps_phase2_terrain_detail_validation.json"
- "maps_phase2_blender_r3f_visual_validation.json"

Record actual measurements and validation results.

Do not use bounding-box comparisons alone to claim complete geometry or visual correctness.

10. Final Acceptance

Phase 2 remains IN_PROGRESS until:

- Building distribution is coherent and justified.
- Original building geometry is preserved.
- Roads logically connect the relevant facilities.
- Airport operational surfaces remain correct.
- Ground contact defects are corrected.
- Gravel and erosion details are visually convincing.
- Blender and R3F appearance is consistent.
- Actual screenshots and validation reports are available.

Do not start Phase 3.

Do not add gameplay systems.

The priority is a believable, coherent airport environment with correctly distributed buildings and a functional-looking service road layout.
