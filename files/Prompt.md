FAYID 500 — ENVIRONMENT CORRECTION & MAPS REORGANIZATION

IMPORTANT CHANGE OF PROJECT DIRECTION

The current Fayid Airport 500 project is being developed as an environment and map asset, NOT as a playable mission or gameplay level at this stage.

The immediate objective is to correct the existing environment, reuse the actual airport buildings from the currently working game, reorganize the project into a multi-map structure, and deliver a clean environment ready for future gameplay integration.

Do not proceed to Phase 12.

Do not treat Phase 11 as approved. Its current status is BLOCKED.

1. Preserve the Existing Project

Before making any changes:

- Inspect the full current project structure.
- Inspect Phase 6, Phase 7, Phase 8, Phase 9, Phase 10, and Phase 11 outputs.
- Create a Git checkpoint.
- Identify all references to the existing Fayid Airport 500 folder.
- Preserve recoverable versions of the current Blender and GLB files.
- Do not delete existing source assets.
- Do not modify the legacy airport scene or its scale factor of 0.65.
- Avoid breaking the existing game project.

2. Use the Actual Existing Airport Buildings

This is a mandatory requirement.

The new environment must use the actual buildings that already exist in the currently working Fayid airport inside the game.

Do NOT create new replacement buildings.

Do NOT invent a different airport architectural design.

Inspect the existing game scene and identify:

- Administration building.
- Hangars.
- Control tower, if present.
- Guard buildings and posts.
- Fuel facilities.
- Other existing airport structures.

Reuse or extract the actual existing building models and their relevant materials, proportions, geometry, and visual details.

If the buildings are generated procedurally, inspect their source definitions and reproduce or export the same structures without redesigning them.

Important:

- Do not modify the original scene.
- Do not move or alter the original building objects in the legacy environment.
- Use copies or exported assets inside the new map project.
- Document the source of each reused building.
- Do not claim a building was reused unless its source has been verified.

The goal is visual and architectural consistency with the airport that already exists in the game.

3. Remove Gameplay Scope from the Environment Project

The Fayid Airport 500 project is currently an environment-only project.

Do not add or continue adding:

- Playable missions.
- Mission selection systems.
- NPC patrol systems.
- Military personnel AI.
- Player gameplay logic.
- Mission objectives.
- Dialogue systems.
- Gameplay-specific vehicle behavior.

Do not delete or damage the existing gameplay foundation in the main game project.

If Phase 11 introduced gameplay-only components into the new map project, separate them from the environment deliverable safely.

Keep the environment ready for future integration, but do not make gameplay a requirement for the map asset.

The deliverable should focus on:

- Terrain.
- Runway.
- Taxiways.
- Apron.
- Existing airport buildings.
- Roads.
- Fences and facilities.
- Ground details.
- Materials.
- Lighting.
- Environment assets.

4. Reorganize the Project into a Maps Directory

Create a clean top-level directory:

"maps/"

Move the existing Fayid Airport 500 project into:

"maps/Fayid_Airport_500/"

The "maps" directory must be suitable for adding several independent maps later.

For example:

"maps/"

- "Fayid_Airport_500/"
- Future map directories can be added later.

Requirements:

- Move the existing project instead of creating an unnecessary duplicate.
- Update all relative asset paths and imports.
- Update Blender file references and GLB references.
- Update scripts, configuration files, tests, and documentation paths.
- Update any game integration references that point to the old location.
- Verify that the existing game can still load the Fayid 500 environment through its updated path.
- Preserve all original assets and validation reports.
- Avoid absolute paths tied to one computer.
- Do not leave broken references to the previous directory.

Keep the map project self-contained and independently identifiable.

5. Correct the Phase 6 Visual Geometry Problem

Use the supplied comparison screenshot as a visual reference.

The Phase 6 Blender baseline shows an unusual raised or protruding geometric section on the airport surface.

Inspect the actual Blender geometry to identify its source.

Check:

- Incorrect vertex heights.
- Accidental extrusions.
- Duplicate geometry.
- Incorrect terrain transitions.
- Overlapping meshes.
- Incorrect object transforms.
- Incorrect modifier results.
- Surface normals.
- Unexpected terrain displacement.

Correct the actual geometry.

Do not simply hide the problem with another material.

Preserve the intended airport layout and operational surface dimensions.

Verify the corrected geometry in Blender from multiple angles.

6. Correct the Phase 7 R3F Preview Problem

The Phase 7 R3F preview shows a large blue surface that obscures the airport environment and makes buildings and details appear too small or buried.

Investigate the actual cause before changing anything.

Inspect:

- Material assignments.
- Terrain mesh dimensions.
- Terrain elevation.
- Mesh transforms.
- GLB coordinate conversion.
- Surface normals.
- Face orientation.
- Material transparency and opacity.
- Incorrect water or ground material assignments.
- Duplicate overlapping surfaces.
- Camera framing.
- Lighting and color management.

The blue surface must not cover the intended airport terrain.

Restore the actual desert ground and airport materials.

Ensure buildings, runway, taxiways, apron, and ground details are clearly visible.

The preview must represent the real exported environment, not a simplified or unrelated placeholder surface.

Do not solve the issue by changing only the camera or hiding objects.

7. Blender and GLB Consistency

After correcting the environment:

- Reopen the final Blender file.
- Export the corrected environment to GLB.
- Import the GLB into a clean Blender scene.
- Verify that the exported result matches the Blender source.
- Verify all major airport elements.
- Verify terrain dimensions.
- Verify runway dimensions and placement.
- Verify that no major buildings are missing or buried.
- Verify that no unexpected large surfaces obscure the scene.
- Check normals, materials, and object transforms.

The Blender source and GLB export must represent the same environment.

8. Visual Quality Requirements

Provide clear actual screenshots of:

1. Corrected full airport overview in Blender.
2. Corrected full airport overview in R3F.
3. Administration building.
4. Hangars and nearby facilities.
5. Runway and taxiway.
6. Apron and ground surfaces.
7. Terrain details and material transitions.
8. A comparison of the corrected Phase 6 and Phase 7 results.

Use camera angles that clearly reveal the buildings and ground layout.

Do not use generic images or screenshots from unrelated scenes.

9. Validation

Run the available checks in a valid terminal environment.

The previous Phase 11 report stated that "npm run check" could not run because the task runner could not find a terminal and PowerShell failed with OpenThread permissions.

Resolve this by using a working terminal environment.

Use the appropriate existing project commands, including "npm.cmd" if PowerShell blocks "npm.ps1".

Do not claim successful validation without actual command output.

Run:

- Type-check.
- ESLint.
- Automated tests.
- Production build.
- GLB validation.
- Blender reopen validation.
- Game environment loading check.
- Legacy scene regression check.

If a check cannot run, record the exact command, failure reason, and remaining limitation.

10. Required Deliverables

Create:

- "FAYID500_ENVIRONMENT_CORRECTION_REPORT.md"
- "fayid500_building_source_validation.json"
- "fayid500_geometry_correction_validation.json"
- "fayid500_material_validation.json"
- "fayid500_glb_export_validation.json"
- "fayid500_maps_reorganization_validation.json"
- "fayid500_legacy_regression_validation.json"

Provide actual screenshots from the corrected environment.

11. Completion Criteria

This correction task is complete only when:

- Actual existing airport buildings are reused.
- No newly invented replacement airport buildings remain in the intended final environment.
- The Phase 6 geometry problem is corrected.
- The Phase 7 blue surface problem is corrected.
- The corrected Blender and GLB outputs match.
- The project is located under "maps/Fayid_Airport_500/".
- Asset paths and game references work after reorganization.
- The environment is delivered without requiring gameplay systems.
- The old airport scene and scale factor 0.65 remain unchanged.
- Validation results and actual screenshots are provided.

FINAL INSTRUCTION

Do not start Phase 12.

Do not add more gameplay features.

Do not create another airport from scratch.

Correct and organize the existing environment using the real airport buildings already available in the game.

Prioritize architectural consistency, correct geometry, correct materials, and a clean reusable multi-map project structure.
