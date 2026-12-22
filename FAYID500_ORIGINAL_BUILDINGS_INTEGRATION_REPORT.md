# Fayid 500 original buildings integration — working report

**Status: BLOCKED.** The working files are not final deliverables and have not
been visually approved. Fayid 500 Phase 12 has not been started.

## Work performed

- Imported the existing original-buildings GLB into a separate copy of the
  corrected environment. The first `OriginalBuildings_Working` copy has a
  known axis mismatch and is not suitable for review. The later
  `OriginalBuildings_Aligned` copy reflects the existing environment after
  explicit owner approval, leaving the imported buildings unreflected.
- Exported three fuel tanks using the definitions in
  `src/world/fayid/FayidAlternativePreview.tsx`, and added them to a further
  working copy. The exporter currently duplicates those JSX definitions; its
  fuel definition must be reviewed when the original changes.
- Retained the original legacy scene and the source environment files. No
  legacy runtime regression test has yet been completed for this revision.
- Updated the transformation plan to clarify the independently tracked Game
  Sprint 12 and blocked Fayid 500 Phase 11, as requested by the owner.

## Working files and evidence

- [Working Blender copy with fuel](maps/Fayid_Airport_500/Blender/Fayid_Airport_500_WithFuel_Working.blend)
- [Working GLB with fuel](maps/Fayid_Airport_500/Exports/Fayid_Airport_500_WithFuel_Working.glb)
- [Fuel placement and removed replacement objects](maps/Fayid_Airport_500/Tests/fayid500_original_fuel_working_integration.json)
- [Building placement samples](maps/Fayid_Airport_500/Tests/fayid500_original_buildings_aligned_integration.json)
- [Aligned building reimport bounds check](maps/Fayid_Airport_500/Tests/fayid500_aligned_reimport_check.json)
- [Fuel working-copy reimport bounds check](maps/Fayid_Airport_500/Tests/fayid500_with_fuel_reimport_check.json)
- [Working R3F overview](maps/Fayid_Airport_500/Preview/fayid500_with_fuel_working_r3f.png)

The overview is actual R3F output, but it does not demonstrate close-up
equivalence. The runway and apron appear white and are not acceptable.

## Checks and commands

- Blender 5.3 ran `--background --python-exit-code 1 --python
  maps\Fayid_Airport_500\Blender\integrate_original_fuel.py`, saved the
  separate working blend and GLB, and produced the fuel integration JSON.
- Blender reopened the earlier aligned copy and imported its GLB into an
  empty scene. Bounding boxes of the selected buildings and major surfaces
  differed by at most 5 mm. This is not a geometry, normal, texture, or visual
  equivalence test.
- The same bounds check reopened the fuel working copy and imported its GLB
  into an empty Blender scene. Building, fuel-group and selected surface
  bounds were all within 5 mm; this does not establish visual equivalence.
- The R3F browser loaded `Fayid_Airport_500_WithFuel_Working.glb` and reported
  1,507 meshes and 28,019 triangles. The browser reported a React synchronous
  unmount error and Three.js deprecation/shadow warnings.
- The owner supplied the `npm run check` output: type-check passed; lint
  reported zero errors and two warnings; all 33 test files and 175 tests
  passed; and the production build succeeded with chunk-size and Three.js
  deprecation warnings. This output is owner-supplied, not independently
  captured from the earlier task, whose `getTaskOutput` returned
  `Cannot read properties of undefined (reading 'sessionResource')`.
  Direct PowerShell execution failed with `OpenThread failed: Access is
  denied. (os error 5)`.
- Pylance found no syntax errors in the fuel integration and reimport
  scripts. The root TypeScript configuration does not include the map preview
  files, so the project type-check alone does not check the exporter page.

## Confirmed problem and remaining work

Inspection of the working GLB shows that `MAT_WEATHERED_ASPHALT`,
`MAT_AIRPORT_CONCRETE`, and `MAT_COMPACTED_ROAD` have neither a glTF base
color factor nor a base color texture. Their default is white. The Blender
source assigns procedural noise and a color ramp to the shader base color;
the procedural appearance has not survived into the inspected GLB. This is
an export/material issue, not a camera-only problem. A proper exportable
material or bake must be implemented and compared in Blender and R3F.

An experimental color bake produced a separate
[working GLB](maps/Fayid_Airport_500/Exports/Fayid_Airport_500_SurfaceBake_Working.glb)
and [R3F image](maps/Fayid_Airport_500/Preview/fayid500_surface_bake_working_r3f.png).
The runway and several roads appear nearly black in that image, so this
version is not acceptable. A second experiment explicitly binds the baked UV
map and exported a separate [working GLB](maps/Fayid_Airport_500/Exports/Fayid_Airport_500_SurfaceBake2_Working.glb)
and [Blender file](maps/Fayid_Airport_500/Blender/Fayid_Airport_500_SurfaceBake2_Working.blend).
Blender 5.3 reopened the file and reimported the GLB in an empty scene:
[the bounds check](maps/Fayid_Airport_500/Tests/fayid500_surface_bake2_reimport_check.json)
reports selected building, fuel and surface bounds within 5 mm. This does
not verify the exported textures, geometry details, or visual equivalence.
Inspection of the GLB JSON found that the runway, taxiway, apron and main
access road each have two UV sets and their base-color textures select
`texCoord: 1`. This confirms the exported binding, not the appearance.
The second version has not yet been visually reviewed. The bake covers base
color only at 512 pixels per object, not bump or normals.

The VS Code task `FAYID500 verify surface bake2 working export` was added to
`.vscode/tasks.json` to run the existing reimport script with
`--surface-bake2`. Pylance reported no syntax errors in the bake and reimport
scripts; its syntax check does not validate Blender runtime behavior.

For local review, the application route `/?fayid-500-preview` embeds the
existing isolated preview with `surface-bake2-work=1`. This uses the working
GLB from `maps/`, not the previous procedural application preview. It is a
development-server review route; the map files are not included in the normal
production build. The result remains unapproved and is not a final export.
The development server on port 5173 returned HTTP 200 for both the route and
the working GLB. The browser displayed the airport and reported 1,507 meshes
and 28,019 triangles. Browser console output included a React synchronous
unmount error and Three.js warnings; this overview does not replace the
requested close-up and Blender comparisons.

The original perimeter uses line geometry with an opening and posts; it has
not yet been extracted or aligned. No claim is made that the existing
working perimeter or gate matches the source. Building-by-building geometry,
doors, windows, materials, normals, ground contact over complete footprints,
road and airfield clearances, legacy regression, matching Blender/R3F views,
and the requested close-up screenshots remain unverified. An inventory mapping
each exported node to its source component and the remaining requested
validation reports are still needed.

## Reproducibility

With the project's dependencies installed, start the existing Vite dev server
and open `maps/Fayid_Airport_500/Preview/export_original_components.html`.
The page provides separate building and fuel export buttons; confirm the
browser's saved location. Fuel export is a copy of the original JSX, not a
shared component. The Blender scripts refuse to overwrite their output files;
choose new output paths before running again. Blender's actual installation
path must be detected on the executing machine.

## Manual review

No approval is requested for this incomplete result. The linked R3F image
can be inspected for the visible white surface issue; detailed Blender and
original-game comparisons are still required before acceptance.
