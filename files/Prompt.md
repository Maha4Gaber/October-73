MAPS PROJECT — PHASE 2: REALISTIC DESERT TERRAIN CREATION

Project Direction — Mandatory

We are currently developing MAP ENVIRONMENTS ONLY.

The project is independent from the old game development roadmap.

Do not use old Game Sprint statuses, Fayid Phase 11, Phase 12, or legacy gameplay milestones as blockers for this map project.

Create and maintain a separate maps roadmap.

The current map is:

"maps/Fayid_Airport_500/"

Phase 1 established the base terrain, airport surfaces, and initial ground materials.

Now begin:

PHASE 2 — DETAILED REALISTIC DESERT TERRAIN

1. Objective

Transform the existing flat terrain into a believable, detailed Egyptian desert environment surrounding Fayid Airport.

The target is a realistic natural landscape, not a completely flat beige platform with scattered decorative objects.

Use the current environment as the foundation.

Do not rebuild the airport from scratch.

Do not destroy or redesign existing airport buildings or facilities.

2. Inspect the Existing Environment First

Inspect:

- Current Blender environment.
- Current terrain geometry.
- Existing ground materials.
- Existing runway, taxiway, and apron.
- Existing airport roads and facilities.
- Current GLB exports.
- Existing terrain and material validation scripts.

Identify which surfaces must remain flat and which areas can receive natural elevation changes.

Create a baseline backup before modifications.

3. Terrain Elevation and Natural Landscape

Create realistic desert topography across the 500 × 500 metre environment.

Include:

- Gentle natural elevation variations.
- Shallow depressions.
- Irregular low sand dunes.
- Wind-shaped sand ridges.
- Natural erosion patterns.
- Slightly raised sandy areas.
- Rocky desert patches.
- Compacted soil areas.
- Subtle transitions between different terrain elevations.

The terrain must look naturally formed.

Avoid repetitive artificial hills, identical dunes, symmetrical patterns, and exaggerated mountains.

Use multiple scales of terrain variation:

Large scale

Broad natural elevation changes and gentle desert undulations.

Medium scale

Small dunes, shallow valleys, erosion channels, and irregular ground formations.

Small scale

Sand ripples, gravel, small stones, and surface roughness.

Use a controlled deterministic generation seed so the environment remains reproducible.

4. Protect Airport Operational Surfaces

This is critical.

Keep the following surfaces flat and geometrically correct:

- Runway.
- Taxiways.
- Apron.
- Aircraft parking areas.
- Existing operational concrete surfaces.
- Existing service roads where flatness is required.

Do not deform these surfaces with the terrain displacement system.

Create clean transitions between the operational airport surfaces and surrounding natural terrain.

Avoid:

- Terrain covering runway markings.
- Sand intersecting the runway.
- Floating buildings.
- Buried foundations.
- Uneven taxiway surfaces.
- Dunes blocking airport roads.
- Unnatural sharp terrain edges.

Preserve existing airport dimensions and positions.

5. Realistic Egyptian Desert Materials

Develop a coherent desert material system.

Include:

- Warm sandy soil.
- Fine pale desert sand.
- Darker compacted soil.
- Rocky gravel.
- Dry weathered ground.
- Subtle erosion and sediment variation.

Use physically based materials.

Where appropriate, provide:

- Base Color.
- Normal Map.
- Roughness Map.
- Ambient Occlusion.
- Height or displacement information.

Use natural color variation rather than a single uniform beige material.

Avoid excessive saturation and artificial colors.

6. Terrain Material Transitions

Create natural blending between:

- Fine sand and compacted soil.
- Sand and gravel.
- Sandy ground and rocky areas.
- Airport surfaces and surrounding desert.

Avoid visible square texture boundaries and obvious repeated texture patterns.

Use suitable UV mapping or world-space mapping.

Ensure that texture scale is realistic at the 500 metre environment scale.

7. Terrain Geometry Optimization

Build terrain with enough geometric detail to represent natural elevation changes.

However:

- Avoid unnecessary dense geometry everywhere.
- Use suitable mesh resolution.
- Keep the airport surfaces separate from deformable terrain.
- Avoid overlapping terrain meshes.
- Maintain clean normals.
- Avoid cracks and holes.
- Keep the geometry suitable for later real-time rendering.

If displacement or procedural modifiers are used in Blender, ensure the final geometry is correctly applied or exported.

Do not rely on Blender-only effects that disappear in GLB.

8. GLB and R3F Material Compatibility

This is especially important because previous exports lost procedural material appearance.

The final terrain must look consistent in:

- Blender.
- Exported GLB.
- R3F preview.

Do not rely exclusively on procedural Blender shader nodes that GLTFExporter cannot export.

Bake required procedural color and surface information into suitable texture maps where necessary.

Ensure:

- Valid UVs.
- Correct texture assignments.
- Correct base color factors.
- Correct roughness.
- Correct normal map configuration.
- No unexpectedly white runway or apron.
- No large blue surface covering the airport.

Reimport the final GLB into a clean Blender scene and inspect its actual appearance.

9. Existing Buildings and Facilities

Do not replace existing airport buildings.

Do not create new building designs.

The previously extracted original-building GLB remains a separate unresolved integration task.

Continue terrain work without claiming that original building integration is complete.

Ensure the terrain does not bury or damage existing building placements.

10. Visual Quality

The final environment should communicate:

- A believable Egyptian desert location.
- Natural variation in the landscape.
- Clear airport operational surfaces.
- Convincing ground material transitions.
- Realistic terrain elevation.
- A coherent relationship between the airport and surrounding desert.

Avoid making the terrain look like a decorative miniature diorama.

11. Required Preview Views

Capture actual project screenshots:

1. Full 500 × 500 terrain overview.
2. Low aerial view showing dunes and elevation.
3. Close-up of sand surface detail.
4. Close-up of erosion and gravel.
5. Transition between sand and airport surfaces.
6. Runway and surrounding terrain.
7. Buildings grounded correctly on terrain.
8. Blender versus R3F comparison using matching camera framing.

Use actual project output, not generic reference images.

12. Validation

Create:

- "MAPS_PHASE2_REALISTIC_TERRAIN_REPORT.md"
- "terrain_elevation_validation.json"
- "terrain_geometry_validation.json"
- "terrain_material_validation.json"
- "terrain_surface_clearance_validation.json"
- "terrain_glb_export_validation.json"
- "terrain_r3f_visual_validation.json"

Verify:

- Environment dimensions.
- Terrain elevation range.
- Airport surface flatness.
- Building ground contact.
- No major intersections.
- No missing textures.
- No unexpected material color changes.
- Blender and GLB consistency.

Run the available map and project checks.

Record actual results and limitations.

13. Project Roadmap Independence

Create or update:

"maps/MAPS_ROADMAP.md"

This roadmap must describe the map project only.

Suggested structure:

- Phase 1 — Base Environment and Ground Materials.
- Phase 2 — Detailed Realistic Terrain.
- Phase 3 — Airport Surface and Ground Detailing.
- Phase 4 — Original Airport Buildings Integration.
- Phase 5 — Environmental Assets and Vegetation.
- Phase 6 — Lighting and Atmosphere.
- Phase 7 — Optimization and Map Export.
- Future Maps.

Do not reference old gameplay phases as mandatory prerequisites.

Old reports may remain archived for historical reference, but they must not block independent map development.

Completion Criteria

Phase 2 is complete when:

- The terrain has convincing natural desert elevation.
- Multiple scales of terrain detail are visible.
- Airport operational surfaces remain flat and correct.
- Ground materials have realistic variation.
- Terrain transitions look natural.
- GLB preserves the intended appearance.
- Blender and R3F show consistent results.
- Validation reports and actual screenshots are available.

Do not start Phase 3 until Phase 2 is documented and validated.

Do not add gameplay systems.

Focus entirely on realistic terrain creation.
