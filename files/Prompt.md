CRITICAL FIX — EXTRACT AND REUSE THE REAL LEGACY FAYID AIRPORT BUILDINGS

Current Status: BLOCKED — DO NOT APPROVE

The latest environment correction is still visually unacceptable.

The supplied comparison image confirms that the new Fayid Airport 500 environment still contains simplified placeholder-like building blocks instead of the actual airport buildings already present in the original working game scene.

The previous report also explicitly confirms that actual building mesh extraction has not been completed.

This is the main unresolved requirement.

Do not start Phase 12.
Do not create another replacement airport.
Do not consider the environment complete until the actual original buildings are reused.

1. Locate and Inspect the Original Buildings

Inspect the original working Fayid airport scene and all source files that generate its buildings.

Search for:

- Building components.
- Procedural geometry definitions.
- BufferGeometry construction.
- Extruded geometry.
- GLTF/GLB building assets.
- Building materials and textures.
- Building dimensions and transforms.
- Related scene configuration and placement data.

Identify the exact source of every major airport building.

Do not assume that buildings are separate GLB files. They may be generated procedurally in React Three Fiber or Three.js.

If the original buildings are procedural, extract or reproduce their actual geometry from the original source definitions.

2. Extract Actual Building Geometry

For each major building:

- Reuse the original geometry.
- Preserve its architectural shape.
- Preserve doors, windows, roofs, walls, and visible structural details.
- Preserve original material assignments and colors.
- Preserve proportions and important dimensions.
- Preserve the recognizable appearance of the original building.

Export the resulting geometry as reusable assets where appropriate.

If the building consists of several meshes, preserve the relevant mesh structure and material assignments.

Do not replace a detailed building with a simple box.

Do not approximate the original building with newly invented geometry.

3. Create a Building Source Inventory

Create a validation document listing:

Building| Original source| Extraction method| Exported asset| Verification

Include all major buildings found in the original scene.

Every claimed reused building must have a traceable source.

If a building cannot be extracted, explain the exact technical reason and do not mark it as completed.

4. Integrate Buildings into maps/Fayid_Airport_500

Use the extracted original buildings inside:

"maps/Fayid_Airport_500/"

Place them in the new environment according to the intended 500 × 500 metre layout.

Important:

- Do not modify the original legacy scene.
- Do not change the original legacy building objects.
- Use independent copies or exported assets.
- Keep the legacy scale factor 0.65 unchanged.
- Do not introduce new replacement building designs.
- Preserve the existing corrected terrain and airport surface dimensions.

Check that all buildings sit correctly on the terrain.

Check that they are not floating, buried, stretched, or intersecting the runway and taxiways.

5. Correct the Overall Visual Quality

After the original buildings are integrated, review the complete environment.

Improve the visual consistency of:

- Terrain materials.
- Runway and taxiway surfaces.
- Apron.
- Building materials.
- Ground transitions.
- Roads and service areas.
- Fences and existing airport facilities.

Do not add arbitrary decorative structures.

Do not use new placeholder buildings to fill missing areas.

The target is a coherent environment based on the actual original airport architecture.

6. Verify Blender and R3F

Open the same final environment in Blender and R3F.

Use comparable camera positions and framing for the comparison.

Verify:

- Original building shapes are clearly recognizable.
- All major buildings are present.
- Building details and materials are preserved.
- No blue or incorrect surface obscures the environment.
- No major geometry is floating or buried.
- The GLB matches the Blender source.
- The R3F preview displays the actual exported geometry.

Do not provide a comparison made from unrelated camera angles that makes visual verification difficult.

7. Required Actual Screenshots

Provide screenshots showing:

1. Original legacy airport buildings in the source scene.
2. Extracted administration building.
3. Extracted hangars.
4. Other extracted major airport buildings.
5. The same buildings integrated into Fayid Airport 500.
6. Full Blender environment.
7. Full R3F environment.
8. Close-up comparison of original and extracted building geometry.
9. Final GLB import verification.

The screenshots must come from the actual project, not generic references or newly created mockups.

8. Required Deliverables

Create:

- "FAYID500_ORIGINAL_BUILDINGS_EXTRACTION_REPORT.md"
- "fayid500_original_building_inventory.json"
- "fayid500_building_geometry_validation.json"
- "fayid500_building_material_validation.json"
- "fayid500_building_placement_validation.json"
- "fayid500_final_glb_validation.json"
- "fayid500_legacy_scene_regression.json"

Preserve the previous correction report and validation files.

9. Final Validation

Run the existing project checks:

- Type-check.
- Lint.
- Automated tests.
- Production build.
- Blender reopen.
- Clean-scene GLB reimport.
- R3F preview.
- Legacy scene regression.

The old scene must remain unchanged.

The new map must remain under:

"maps/Fayid_Airport_500/"

Completion Criteria

This task remains BLOCKED until:

1. Actual original airport buildings have been identified.
2. Their actual geometry has been extracted or faithfully reused from verified original source definitions.
3. Their original visual appearance is preserved.
4. They are integrated into the new 500 × 500 environment.
5. The final Blender and R3F previews show these buildings clearly.
6. The old scene and 0.65 scale remain unchanged.
7. Actual screenshots and validation evidence are provided.

Do not claim success based on building names, placeholder meshes, or simplified approximations.

The actual original airport buildings are the priority.

Do not start Phase 12.
