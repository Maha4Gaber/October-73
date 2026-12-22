MAPS PHASE 3 — REALISTIC DESERT GROUND: REVISION AND COMPLETION

Current status

Phase 3 is IN_PROGRESS and NOT APPROVED.

The latest draft screenshot has been reviewed. It is not visually acceptable as a final result.

The current draft shows:

- Repetitive tiled sand texture.
- Excessively uniform sand color.
- Insufficient natural soil variation.
- No convincing visible tire tracks.
- Insufficient erosion and small-scale terrain detail.
- A potentially elevated rock that requires ground-contact inspection.

Do not approve this draft.
Do not switch the approved preview to this draft yet.

Project scope clarification

This is the MAPS project only.

Work exclusively inside:

"maps/Fayid_Airport_500/"

The old game roadmap, old mission phases, gameplay milestones, and unrelated project status documents must NOT block this work.

Do not add gameplay, missions, characters, or vehicles.

Do not start Phase 4.

1. Fix the repetitive sand appearance

Inspect the current Phase 3 draft and its texture-generation process.

Replace the obvious repeated tiled appearance with a more natural multi-scale desert surface.

Use:

- Multiple noise scales.
- Irregular grain sizes.
- Low-frequency color variation.
- Fine high-frequency sand detail.
- Slightly different ripple directions.
- Natural transitions between surface types.

Avoid:

- Repeating visible texture tiles.
- Identical ripple patterns.
- Uniform procedural noise across the entire map.
- Large obvious circular or rectangular color masks.

Check the result from close player-eye view and aerial view.

2. Create meaningful ground material variation

Implement visually distinguishable but naturally blended ground regions:

- Main warm desert sand.
- Fine pale sand.
- Compact dry soil.
- Slightly darker packed earth.
- Dusty patches.
- Small gravelly areas.

Variation must be spatially believable, not randomly scattered decorative spots.

Use gradual transitions and avoid artificial-looking borders.

Preserve the approved overall desert color palette.

3. Implement actual tire tracks

Tire tracks must be visibly identifiable in the ground.

Create several irregular and plausible track paths in suitable open desert areas.

Requirements:

- Paired wheel tracks where appropriate.
- Believable spacing and width.
- Subtle compressed sand.
- Slight displaced sand along selected track edges.
- Natural fading and partial disappearance.
- Different track lengths and directions.
- No repeated identical track patterns.

Do not place tracks through buildings, foundations, runway, taxiway, apron, or operational paved surfaces.

Tracks must survive GLB export and render correctly in R3F.

4. Improve terrain erosion and physical details

Add subtle, geographically believable details:

- Shallow irregular depressions.
- Small wind erosion channels.
- Slight sand accumulation.
- Localized raised sand edges.
- Small natural undulations.
- Irregular wind-shaped ripples.

Use geometry where actual surface shape is needed, and normal/height details for fine-scale features.

Do not exaggerate the terrain or create large craters.

Ensure no new holes, floating objects, or foundation intersections are introduced.

5. Fix all ground-contact problems

Inspect all existing rocks and small environmental objects.

Check actual mesh-to-ground contact, not only object center points or bounding boxes.

Correct objects that are:

- Floating above the terrain.
- Buried excessively.
- Intersecting the ground unnaturally.

Preserve their approved positions where possible; make only the smallest necessary vertical adjustments.

Validate building foundations and protected airport surfaces again after terrain changes.

6. Blender and R3F color matching

The Blender and R3F results must be compared using:

- Identical camera position.
- Identical camera target.
- Identical field of view.
- Matching exposure and color-management settings as closely as the renderers permit.
- Consistent lighting direction and intensity.

Investigate the current color difference instead of compensating by arbitrarily brightening the Blender materials.

Verify:

- Base color textures and sRGB interpretation.
- Normal maps and Non-Color interpretation.
- Roughness.
- UV coordinates.
- Texture tiling.
- Exported GLB materials.
- Embedded texture availability.

Do not claim visual equivalence merely because the GLB imports successfully.

7. Keep the inspection page useful

Preserve the existing inspection page.

It must continue to provide:

- TOP VIEW.
- PLAYER VIEW.
- Free camera rotation.
- Camera movement.
- Zoom and close inspection.
- Existing quality settings.

Make sure the new ground details are visible from both views.

The player-view camera must be able to move close to the ground for inspection.

8. Actual visual acceptance previews

Generate and save new actual project screenshots:

1. Full map aerial view.
2. Main sand close-up.
3. Fine sand close-up.
4. Compacted soil close-up.
5. Tire tracks close-up.
6. Tire tracks from player-eye view.
7. Erosion and depressions close-up.
8. Sand ripple close-up.
9. Rock ground-contact inspection.
10. Building-foundation transition.
11. Sand-to-road transition.
12. Matching-camera Blender/R3F comparison.

Do not use generic reference pictures as project evidence.

9. Validation

Update the Phase 3 validation reports.

Verify:

- No obvious repeated texture pattern at inspection distance.
- Material distribution is correct.
- Tire tracks are present and export correctly.
- Erosion details are present.
- No floating or buried environmental objects.
- Foundations remain grounded.
- Runway, taxiway, apron, roads, and markings remain protected.
- GLB textures and materials load correctly.
- Blender and R3F screenshots are available.
- Inspection-page camera controls still work.

Run TypeScript, ESLint, tests, and production build separately if the combined check times out.

Record each actual exit code and result.
A timeout is NOT a successful check.

10. Final delivery

Update:

"MAPS_PHASE3_DESERT_GROUND_MATERIALS_REPORT.md"

Include:

- Exact source and output files.
- Backup paths.
- Actual preview paths.
- Validation results.
- Known remaining limitations.
- Blender/R3F comparison findings.
- Project check results.

Keep the approved Phase 2 baseline intact.

Do not switch the main preview to the new result until the new GLB, materials, ground contact, and R3F appearance have been validated.

Do not start Phase 4.

Phase 3 is complete only when the desert ground looks natural from both aerial and player-eye views, and the actual exported GLB preserves that appearance.
