# Maps Phase 3 — Desert Ground Materials

Status: **IN_PROGRESS**. The ground draft is not accepted as final.

## Baseline and scope

The owner approved Maps Phases 1 and 2 and confirmed Phase 3 may proceed
despite the Phase 2 report's open checks. The v7 Blender and GLB files were
copied to `Backup/` with separate Phase 3 names; both backup hashes matched
their sources. The approved assets were not changed.
No new third-party assets were used.

## Work performed

- `Blender/build_maps_phase3_ground_draft.py` generated a separate Blender
  draft and GLB using a copy of the terrain material. The draft adjusts the
  packed base-color image with broad fine-sand and darker-soil color masks.
  It preserves the existing tiled normal map and roughness.
- An independent Blender comparison found the same 1,721 object names, types,
  world transforms, mesh vertex coordinates and mesh element counts in both
  Blender files. The digest does not verify connectivity, UVs, shading,
  surface intersections or ground contact.
- The draft GLB was imported in a clean Blender scene. The draft material was
  present with a 1024 x 1024 sRGB base-color image and a 512 x 512 Non-Color
  normal image. This is not an R3F or complete UV/material audit.
- Blender EEVEE rendered `Preview/maps_phase3_draft_blender_overview.png` and
  `Preview/maps_phase3_draft_blender_sand_eye.png`. Inspection shows broad
  blotches and repetitive fine texture. These do not satisfy the requested
  natural variation and require revision. A rock appears elevated in the
  eye-level image; its actual ground contact still needs geometric inspection.
- `Tests/maps_phase3_ground_draft_validation.json` records the draft and
  completed checks. No report claims Phase 3 acceptance.

## Revision v4

- Source: `Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.blend`.
  The matching backup GLB is
  `Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.glb`. Their SHA-256
  values were rechecked against the Phase 2 v7 originals and still match.
- Working files: `Blender/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.blend`
  and `Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb`.
  The v2 and v3 experiments remain separate and are not release assets.
- `Blender/build_maps_phase3_ground_revision.py` creates multi-scale sand
  color, road-proximity variation and 2048-square base-color, normal and
  roughness textures. The normal texture still tiles eight times per axis.
  Pale and darker areas are blended into one material; independently
  distinguishable fine-sand and soil materials are not yet established.
- Three paired track paths and one shallow channel were made by subdividing
  and displacing local terrain. The selected centerlines were sampled at
  roughly 1 m intervals against other meshes within 5 m; this is not a
  continuous intersection test. The marks remain too faint and lack
  convincing tread detail. The channel is difficult to identify visually.
- A vertex-to-terrain inspection covered 37 rock meshes; 22 floating rocks
  were lowered in the working copy. Three entirely buried rocks and one rock
  over a protected surface were left for inspection. Vertex sampling does
  not prove face contact; other small props and foundations remain unchecked.
- `Blender/validate_maps_phase3_revision.py` compared 1,683 non-terrain,
  non-rock objects' geometry, topology, transforms and material names:
  the digests matched. At 9,801 terrain samples on a 5 m grid, the largest
  absolute height change was about 0.0534 m; ten samples changed over 1 cm.
  This sparse comparison cannot prove freedom from surface intersections.
- The v4 GLB was reimported into a clean Blender scene (exit 0); the terrain
  material, UVs, 2048-square sRGB base color and Non-Color normal and
  roughness images were present. All 16 GLB images are embedded. In the
  isolated R3F comparison, the base-color map reported `srgb`, normal and
  roughness maps reported no color space, and the normal repeat was 8 x 8.

## Actual previews and color comparison

Blender EEVEE previews are in `Preview/`:

- `maps_phase3_v4_blender_overview.png`, `maps_phase3_v4_blender_sand_eye.png`
- `maps_phase3_v4_blender_tracks_top.png`, `maps_phase3_v4_blender_tracks_eye.png`
- `maps_phase3_v4_blender_erosion_eye.png`, `maps_phase3_v4_blender_rock_contact.png`
- `maps_phase3_v4_blender_road_transition.png`, `maps_phase3_v4_blender_foundation.png`

The matching-camera comparison uses the Blender tracks-eye image and
`maps_phase3_v4_r3f_tracks_eye.png`, both 1024 x 586, vertical FOV 42 degrees.
Blender camera is (-211, -23, 2.4133852) and target is
(-197, -3, 0.3479176); R3F uses the corresponding axis conversion.
The manually selected ground crop (100, 350, 900, 550) has mean absolute RGB
error about 6.27/255. The backgrounds visibly differ; Blender Filmic and
R3F ACES and their lights are not identical. One crop does not prove a
complete visual match.

The overview pair is `maps_phase3_v4_blender_overview.png` and
`maps_phase3_v4_r3f_overview_near5.png`. An earlier diagnostic overview
with a 0.1 m near plane showed heavy surface flicker at distance; using the
existing perspective overview's 5 m near plane removed the obvious flicker
in the capture. The eye-level comparison retains a 0.1 m near plane.
This does not validate depth behavior throughout the interactive viewer.

`Preview/phase3_comparison.html` is an isolated comparison page using the
v4 GLB. In the earlier main-preview check, the approved map loaded and
switched TOP -> PLAYER -> TOP with one canvas. Movement, zoom, touch and
quality profiles were not retested.
The console showed Three.js deprecation/shadow warnings; hot reload had
previously reported a React root warning.

## Checks

- Blender v4 build, Blender renders and clean GLB reimport: exit 0.
- Protected-object and sampled-height comparison: exit 0, partial as above.
- Project TypeScript `tsc --noEmit`: exit 0 after a longer retry.
- Project ESLint `eslint .`: exit 0, with two warnings in existing game files.
- Project Vitest `vitest run`: exit 1; 33 suites encountered
  `TypeError: Cannot read properties of undefined (reading 'config')`.
- The combined `npm run build` attempt timed out after 95 seconds with no
  exit code; the timeout-output wrapper also raised a Python `TypeError`.
  Separately, `tsc --noEmit` and `vite build --outDir
  maps/Fayid_Airport_500/Tests/phase3-build-check` each exited 0. Vite warned
  about a large chunk; the separate map preview HTML was not built by that
  command. The isolated build output occupies approximately 435 MB.
- Focused TypeScript and ESLint on `Preview/phase3_comparison.tsx`: exit 0.
- The initial Blender build failed with `ModuleNotFoundError` for the
  inspection helper; the import path was corrected and subsequent builds
  succeeded. An initial surface-validation attempt missed a terrain boundary
  ray; the sample grid was moved inward and rerun successfully.

The seven `Tests/maps_phase3_*_validation.json` files record partial results
and limitations; none marks Phase 3 approved.

## Outstanding

The sand remains insufficiently varied; track tread and erosion need artistic
revision. Inspect all remaining buried/floating rocks, other props,
foundations and surface intersections. Complete the missing fine-sand,
soil, ripple, transition and matching-view evidence. Validate camera
movement and touch, all quality modes, performance and preview deployment.
Do not switch the approved preview to v4 or start Phase 4.

The images are work-in-progress evidence, not an approval request.

## Revision v5 investigation

Status remains **IN_PROGRESS — NOT APPROVED**. The v4 Blender and GLB
working files were checked against `Tests/maps_phase3_ground_revision_v4_build.json`:
their SHA-256 values still match. No v5 asset or preview has been generated,
and the approved Phase 2 baseline has not been changed.

The Vitest failure above was reproduced with `tests/smoke.test.ts`. Node's
ES module debug output showed that the Vitest runner was loaded using both
`file:///d:/...` and `file:///D:/...`; the duplicate module instances do
not share their runner state. With the working directory and Vitest entry
point both using an uppercase `D:`, the same smoke test passed. The full
`vitest run --maxWorkers=2` then exited **0**, with 33 files and 175 tests
passing. Three.js emitted deprecation warnings. This is a verified launch
workaround, not a persistent fix for lowercase-drive launches.

`tsc --noEmit` exited **0**. Independent `eslint .` attempts timed out;
the last was stopped after 100 seconds and has no exit code. An additional
attempt excluding the earlier generated `Tests/phase3-build-check` directory
also timed out after 100 seconds. The Vite
production build exited **0** in a new temporary directory,
`Tests/phase3-v5-build-check`; the output was removed after the check.
Vite warned about a chunk over 500 kB. Together with the separate TypeScript
check, this covers the two commands in the production build script, but it
does not validate v5 ground geometry or visual quality.

V5 still requires the requested ground improvements, comprehensive contact
and protected-surface checks, exported GLB validation, interactive camera and
quality testing, and the specified Blender/R3F visual evidence. The earlier
v4 limitations and previews above remain applicable.

## Phase 3 v4 inspection selection

At the owner's request, the main inspection link now selects the separate
Phase 3 v4 GLB for visual review. The toolbar identifies it as unapproved.
The Phase 2 v7 assets remain intact; their inspection view remains available
at `Preview/phase7_preview.html?maps-current=1&maps-phase2-baseline=1`.
This preview selection does not approve Phase 3 or resolve the v4 limitations.
The main link was reloaded and the browser confirmed that the v4 GLB loaded;
TOP and PLAYER buttons were switched successfully. Focused TypeScript and
ESLint checks on the preview both timed out after 50 seconds without exit
codes. Movement, touch, zoom and quality modes were not retested here.
