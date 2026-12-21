# FAYID 500 Environment Correction Report

## Status

The geometry and blue-surface defects were investigated and corrected in a separate working copy. The project was moved to `maps/Fayid_Airport_500/`. The environment-only scope is preserved.

Final status: **BLOCKED** until the mandatory extraction/reuse of the actual game building meshes is completed. No replacement building meshes are claimed as reused.

## Objectives

- Preserve the existing project and legacy scale.
- Move the map project under `maps/Fayid_Airport_500/`.
- Diagnose and correct the Phase 6 raised geometry.
- Diagnose and remove the Phase 7 blue exported surface.
- Export and reimport a corrected Blender/GLB pair.
- Keep gameplay systems out of the map deliverable.

## Completed

- Created Git checkpoint branch `checkpoint/fayid500-environment-correction`.
- Updated Phase 11 status to `BLOCKED`.
- Moved the existing Fayid 500 project into `maps/Fayid_Airport_500/`.
- Updated the isolated R3F preview to load the corrected GLB from the maps directory.
- Opened the Phase 6 source in Blender 5.3.
- Removed preview haze, dust, heat-shimmer, sky-fill and reference-guide objects.
- Identified `REFERENCE_500M_BOUNDARY` with `MAT_REFERENCE_GUIDE` as the 500 m blue surface.
- Removed the raised `EROSION_CHANNEL_01`, `EROSION_CHANNEL_02` and `EROSION_CHANNEL_03` objects.
- Verified 2601 terrain vertices and corrected 338 operational/transition samples.
- Added `MAT_FAYID500_CORRECTED_DESERT` with a brown desert base color.
- Exported `Fayid_Airport_500_Corrected.blend` and `Fayid_Airport_500_Corrected.glb`.
- Reimported the corrected GLB in clean Blender and passed required-object checks.
- Captured corrected Blender and R3F screenshots.
- Ran the project type-check, lint, tests and production build.
- Verified the legacy browser route and 0.65 source scale.

## Root cause of the blue surface

The large blue surface was `REFERENCE_500M_BOUNDARY`, a 500 x 500 x 0.03 m reference box from the foundation build. It used `MAT_REFERENCE_GUIDE` with RGB approximately `(0.25, 0.65, 0.90)`. It was retained in the Phase 6 working copy and GLB export even though it was only intended as a reference guide.

The corrected export contains no `MAT_REFERENCE_GUIDE` and no `REFERENCE_500M_BOUNDARY`.

## Root cause of the Phase 6 raised geometry

The raised geometry was represented by curve-based erosion objects `EROSION_CHANNEL_01` through `EROSION_CHANNEL_03`. They had bevel/ribbon behavior and could read as protruding geometry instead of flat erosion transitions. The corrected build removes these objects and flattens the terrain samples for runway/taxiway/apron zones.

## Actual building-source finding

The live game building sources are procedural React/Three.js components:

- Administration: `src/world/fayid/FayidAdminBuilding.tsx`
- Hangar: `src/world/fayid/FayidHangarBuilding.tsx`
- Control: `src/world/fayid/FayidControlBuilding.tsx`
- Comms: `src/world/fayid/FayidCommsBuilding.tsx`
- Workshop: `src/world/fayid/FayidWorkshopBuilding.tsx`
- Store, clinic, barracks and mess components in `src/world/fayid/`

The source definitions were verified. No claim is made that the Phase 4 Blender shells or Phase 6/7 GLB represent extracted copies of these live components. A verified mesh export from these source components is still required before the mandatory building reuse criterion can pass.

## Deliverables

- [Corrected Blender source](maps/Fayid_Airport_500/Blender/Fayid_Airport_500_Corrected.blend)
- [Corrected GLB](maps/Fayid_Airport_500/Exports/Fayid_Airport_500_Corrected.glb)
- [R3F overview screenshot](maps/Fayid_Airport_500/Preview/fayid500_corrected_r3f_overview.png)
- [Blender full overview](maps/Fayid_Airport_500/Preview/fayid500_corrected_full_airport.png)
- [Administration close-up](maps/Fayid_Airport_500/Preview/fayid500_corrected_admin.png)
- [Hangar close-up](maps/Fayid_Airport_500/Preview/fayid500_corrected_hangars.png)
- [Medium quality preview](maps/Fayid_Airport_500/Preview/fayid500_corrected_r3f_medium.png)
- [Low quality preview](maps/Fayid_Airport_500/Preview/fayid500_corrected_r3f_low.png)
- [Game preview](maps/Fayid_Airport_500/Preview/fayid500_corrected_game_preview.png)
- [Corrected Blender/R3F comparison](maps/Fayid_Airport_500/Preview/fayid500_corrected_phase_comparison.png)

## Validation

- Blender correction: exit 0.
- Clean GLB reimport: exit 0.
- Terrain 500 x 500 m: passed.
- Runway 440 x 45 m at `(0, -200)`: passed.
- Taxiway present: passed.
- Apron present: passed.
- Unexpected preview surfaces: none.
- Type-check: passed.
- ESLint: passed with 0 errors and 2 warnings.
- Tests: 33 files, 175 tests passed.
- Production build: passed.
- Browser legacy route: loaded.
- Browser Fayid preview route: loaded after wait.
- Legacy `CH01_WORLD_SCALE = 0.65`: unchanged.

## Known limitations

- Actual game-building mesh extraction is not yet complete.
- The corrected GLB is a corrected copy of the existing Phase 6 environment, not an extracted export of the live TypeScript building modules.
- Browser console warnings remain for Three.js Clock, PCFSoftShadowMap fallback and React preview unmount behavior.
- No sustained FPS, GPU memory or mobile performance measurements were produced.
- No gameplay systems were added to the map project.
