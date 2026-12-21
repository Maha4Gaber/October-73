FAYID 500 — ORIGINAL BUILDINGS INTEGRATION & VISUAL VERIFICATION

Status: BLOCKED — CONTINUE EXISTING CORRECTION

The original airport building components have already been identified and exported into:

"maps/Fayid_Airport_500/Exports/Fayid_Airport_500_Original_Buildings.glb"

Do not repeat the extraction unnecessarily.

The current task is to integrate this actual original building geometry into the corrected Fayid 500 Blender environment and prove that the result matches the original game buildings.

Do not start Phase 12.

1. Inspect the Existing Export

Inspect the existing GLB and its node hierarchy.

Verify:

- All expected building nodes exist.
- All four guard post instances exist.
- Meshes and materials are assigned correctly.
- Object transforms are valid.
- Building dimensions are reasonable.
- No missing geometry or invalid references exist.

Create a detailed inventory mapping every exported node to its original source component.

Do not treat node names or node counts alone as proof of visual equivalence.

2. Integrate into a Separate Blender Working Copy

Use a copy of the corrected Blender environment.

Never modify the original legacy scene.

Import the original buildings GLB into the copied Blender environment.

Then:

- Identify the replacement building shells in the new environment.
- Remove only the verified replacement shells.
- Preserve the original extracted building geometry.
- Preserve the corrected terrain, runway, taxiway, apron and ground details.
- Preserve the intended building positions from the original 500 m placement plan.
- Check transforms and coordinate alignment.
- Check that buildings are not floating, buried or incorrectly scaled.

Do not delete any object until its role has been identified.

3. Verify the Actual Building Appearance

Compare each integrated building against its original source component in the running game.

Required comparisons:

- Administration.
- Hangar.
- Control tower.
- Communications.
- Workshop.
- Store.
- Clinic.
- Barracks.
- Mess.
- Water tower.
- Four guard posts.

Check visible architectural details, proportions, roof shape, doors, windows, materials and overall silhouette.

If the exported result differs from the original, investigate the export process and correct the difference.

Do not redesign the buildings.

4. Extract Remaining Original Facilities

Inspect and extract the original fuel tanks from:

"src/world/fayid/FayidAlternativePreview.tsx"

Also inspect the original source for the gate and other existing site structures.

Reuse original geometry and materials wherever available.

Do not invent replacement designs.

Document any source structure that cannot be extracted and explain why.

5. Grounding and Airport Layout

Verify the placement of every imported building against the corrected terrain.

Check:

- Ground contact.
- Building elevation.
- Correct rotation.
- Correct scale.
- Terrain intersection.
- Runway clearance.
- Taxiway clearance.
- Apron clearance.
- Road and service access.
- Fence and gate alignment.

Use the existing masterplan and placement definitions as references.

Do not arbitrarily move buildings just to make the screenshot look better.

6. Final Blender and GLB Export

Save a new final Blender working file without overwriting the previous source.

Export the complete corrected environment as a new GLB.

Reimport that GLB into a clean Blender scene.

Verify that all original buildings and major airport elements are present.

Verify that materials and transforms are preserved.

7. R3F Verification

Load the final exported GLB in the existing R3F preview.

Use matching camera framing with the Blender overview.

Verify:

- All original buildings are clearly visible.
- Building details are not missing.
- No replacement boxes remain in place of the original buildings.
- No large incorrect surface obscures the environment.
- No major object is buried or floating.
- Terrain, runway, taxiway and apron are visible.

Do not use a different simplified preview model.

8. Reproducible Tooling

The previous report states that the temporary export page was not retained.

Create a reproducible export and validation workflow so that future building changes can be exported again without manually recreating the process.

Document the exact commands and required environment.

9. Required Screenshots

Capture actual screenshots of:

1. Original administration building.
2. Integrated administration building in Blender.
3. Original hangar.
4. Integrated hangar in Blender.
5. Original control tower and support buildings.
6. Integrated guard posts and support buildings.
7. Fuel tanks after extraction and integration.
8. Full corrected Blender airport.
9. Full final R3F airport using matching framing.
10. Clean Blender GLB reimport.

No generic images or mockups.

10. Validation Reports

Create:

- "FAYID500_ORIGINAL_BUILDINGS_INTEGRATION_REPORT.md"
- "fayid500_building_geometry_comparison.json"
- "fayid500_building_material_comparison.json"
- "fayid500_building_placement_validation.json"
- "fayid500_remaining_facilities_validation.json"
- "fayid500_final_blender_validation.json"
- "fayid500_final_glb_validation.json"
- "fayid500_final_r3f_validation.json"
- "fayid500_legacy_regression.json"

Run the available project checks and record real command output.

If Blender automation cannot run, diagnose and fix the terminal/task execution issue instead of reporting an unverified success.

11. Final Acceptance

Keep the task BLOCKED until:

- Original building geometry is integrated.
- Original building appearance is verified.
- Remaining applicable original facilities are addressed.
- Blender and GLB results match.
- R3F displays the actual final environment.
- Actual screenshots are captured.
- Legacy scene remains unchanged.
- Legacy scale factor 0.65 remains unchanged.

Do not start Phase 12.

Do not declare completion based on a successful GLB export alone.

The priority is to see the real original Fayid airport buildings inside the new Fayid 500 map.
