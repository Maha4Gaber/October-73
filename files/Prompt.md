MAPS PROJECT — PHASE 3

REALISTIC DESERT GROUND MATERIALS & SURFACE DETAILS

Status: START PHASE 3

Phase 1 and Phase 2 are approved.

Continue development inside:

"maps/Fayid_Airport_500/"

The current approved environment is the baseline.

This phase focuses exclusively on realistic desert ground appearance and surface details.

The objective is to transform the terrain into a convincing Egyptian desert landscape with natural sand variation, soil patches, tire tracks, shallow depressions, and wind-shaped surface details.

This is a MAP ENVIRONMENT task only.

Do not add gameplay systems, missions, characters, or vehicle mechanics.

Do not use the old game development roadmap as a blocker.

---

1. Preserve the Approved Environment

Before starting:

- Inspect the approved Phase 2 Blender and GLB files.
- Create a separate Phase 3 baseline backup.
- Preserve terrain geometry and elevation.
- Preserve the corrected airport road network.
- Preserve the original airport buildings and their placements.
- Preserve runway, taxiway, apron, and operational surfaces.
- Preserve the corrected Blender/R3F color appearance.
- Preserve the interactive map inspection page, including TOP VIEW and PLAYER VIEW.

Do not rebuild the airport.

Do not replace existing buildings.

Do not undo approved Phase 2 corrections.

---

2. Primary Desert Sand Material

Create a realistic PBR material for the main desert sand.

Requirements:

- Natural warm Egyptian desert sand color.
- Subtle variations in sand brightness.
- Fine-grained surface appearance.
- Appropriate roughness.
- Fine normal detail.
- Natural transitions between light and darker sand.

The sand must not look like a flat painted beige surface.

Avoid excessive yellow, orange, or saturated colors.

Use physically believable material values.

---

3. Fine Sand Material

Create a separate fine-sand material for selected areas.

It should have:

- Finer grain appearance.
- Softer surface detail.
- Subtle wind-shaped ripples.
- Slightly different color and roughness from the main sand.
- Natural blending into surrounding ground.

Place fine sand in believable areas, including sheltered regions and selected low-lying areas.

Avoid applying it uniformly across the entire map.

---

4. Dry Soil and Compacted Ground

Create realistic variations of desert soil.

Include:

- Dry compacted soil.
- Slightly darker earth.
- Hard-packed ground.
- Dusty soil patches.
- Mixed sand and soil areas.
- Gravelly transitions where appropriate.

These areas should appear naturally distributed.

Consider how ground composition changes near:

- Service roads.
- Building entrances.
- Hangar access areas.
- Airport perimeter areas.
- Frequently used ground surfaces.

Do not make every area equally dark or equally compacted.

---

5. Tire Tracks and Vehicle Ground Marks

Create believable tire tracks in selected natural desert areas.

These are environmental traces only, not gameplay mechanics.

Requirements:

- Paired wheel-track patterns where appropriate.
- Realistic track width and spacing.
- Subtle compression of the sand.
- Slightly darker or lighter disturbed soil depending on the material.
- Small displaced sand ridges around some tracks.
- Natural fading and partial disappearance.
- Irregular paths rather than perfect straight lines.

Track placement should suggest plausible historical vehicle movement around an airfield.

Include selected tracks near suitable service areas and open desert approaches.

Avoid:

- Random tracks everywhere.
- Repeated identical track patterns.
- Perfectly parallel decorative lines.
- Tracks crossing runway or taxiway operational areas.
- Tracks passing through buildings.
- Tracks that look like painted textures.

Use geometry, decals, or baked textures where appropriate.

Ensure the result survives GLB export.

Do not rely on Blender-only procedural effects.

---

6. Sand Color Variation

Create a natural color variation system.

Include:

- Light dry sand.
- Warm medium sand.
- Slightly darker compacted sand.
- Subtle dusty patches.
- Fine pale sand.
- Localized darker soil.

Use natural blending.

Avoid obvious color circles, square texture boundaries, and repetitive procedural patterns.

Color variation should remain convincing from both aerial and ground-level camera views.

Keep the overall desert color palette consistent with the approved Phase 2 appearance.

---

7. Small Depressions, Holes and Wind Erosion

Add subtle natural surface details:

- Shallow depressions.
- Small irregular holes.
- Wind erosion channels.
- Slightly raised sand edges.
- Localized sediment accumulation.
- Small irregular ground undulations.
- Natural erosion around exposed rocky areas.

These details should be geographically believable.

Use subtle geometry or normal/height details depending on scale.

Avoid large craters or exaggerated damage.

Do not create holes that look like missing geometry.

Do not allow the ground to intersect or bury existing foundations and environmental objects.

---

8. Sand Ripples and Fine Surface Detail

Introduce fine wind-shaped sand ripples in appropriate areas.

Requirements:

- Irregular ripple direction.
- Different ripple strengths in different areas.
- Small-scale surface variation.
- Natural transitions between smooth and wind-disturbed sand.
- Appropriate normal map detail.

Avoid identical procedural ripple patterns across the entire map.

The surface should look convincing when inspected from PLAYER VIEW at human eye height.

It should also remain natural from TOP VIEW.

---

9. Airport and Road Surface Protection

This is mandatory.

Do not apply desert sand materials or tire-track details over:

- Runway.
- Taxiway.
- Apron.
- Aircraft parking surfaces.
- Existing paved operational roads.
- Building foundations.

Do not modify the approved dimensions or geometry of these surfaces.

Where desert sand meets paved surfaces, create natural and subtle transitions without covering operational markings.

Tire tracks may approach service areas but must not visually damage airport operational surfaces.

---

10. Material and GLB Export Compatibility

Previous phases identified Blender/R3F appearance differences.

Preserve the approved color-management configuration.

All new materials and details must be tested in both Blender and R3F.

Check:

- Correct sRGB base-color interpretation.
- Correct normal-map color-space settings.
- Roughness map interpretation.
- UV mapping.
- Texture resolution.
- Material assignments.
- Embedded GLB textures.
- No missing or unexpectedly white materials.
- No black patches.
- No unexpected saturation changes.

Bake procedural details when necessary.

Do not rely on Blender-only shader nodes.

Optimize texture resolution while maintaining convincing close-up detail.

---

11. Interactive Map Inspection

Keep the existing map inspection page working.

Do not remove or replace:

- TOP VIEW.
- PLAYER VIEW.
- Free camera rotation.
- Camera movement.
- Zoom and pan.
- Inspection shortcuts.
- Quality settings.

The new ground details must be inspectable from both views.

Verify the ground from human eye level, not only aerial renders.

---

12. Required Visual Previews

Capture actual project screenshots:

1. Full map showing material distribution.
2. Main desert sand close-up.
3. Fine sand close-up.
4. Dry compacted soil close-up.
5. Tire tracks from above.
6. Tire tracks from player eye level.
7. Natural sand color transitions.
8. Small depressions and erosion.
9. Wind-shaped sand ripples.
10. Sand-to-road transition.
11. Sand-to-building-foundation transition.
12. Blender versus R3F matching-camera comparison.

Use actual project renders.

Do not substitute generic reference images.

---

13. Validation and Reports

Create:

- "MAPS_PHASE3_DESERT_GROUND_MATERIALS_REPORT.md"
- "maps_phase3_material_validation.json"
- "maps_phase3_sand_variation_validation.json"
- "maps_phase3_tire_tracks_validation.json"
- "maps_phase3_erosion_detail_validation.json"
- "maps_phase3_surface_protection_validation.json"
- "maps_phase3_glb_export_validation.json"
- "maps_phase3_blender_r3f_visual_validation.json"

Validate:

- Material assignments.
- Texture availability.
- UV correctness.
- Surface protection.
- No unwanted intersections.
- No buried foundations.
- No floating details.
- GLB texture preservation.
- Blender/R3F visual consistency.

Run the actual project checks and record their results.

Do not report timeouts as successful checks.

---

14. Completion Criteria

Phase 3 is complete when:

- The main sand material looks natural.
- Fine sand is visually distinct and believable.
- Dry soil and compacted ground are naturally distributed.
- Tire tracks look physically embedded in the sand.
- Sand color variation is subtle and convincing.
- Depressions and erosion details are visible at close range.
- Wind-shaped ripples look natural.
- Airport operational surfaces remain protected.
- Blender and R3F preserve the intended appearance.
- TOP VIEW and PLAYER VIEW allow detailed inspection.
- Required screenshots and validation reports are available.

Do not start Phase 4 until Phase 3 is validated and documented.

The final target is a realistic desert ground surface, not a uniformly painted sandy plane.
