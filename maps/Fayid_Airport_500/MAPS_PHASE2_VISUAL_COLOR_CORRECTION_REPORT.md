# Maps Phase 2 — Visual and Inspection Work

Status: **IN_PROGRESS**. This report does not approve Phase 2.

## Protected baseline

The v6 Blender and GLB files were copied separately to `Backup/` and their
SHA-256 hashes matched their sources. Neither source was changed.

The administration pole and its light fitting were relocated together in a
new v7 map copy. Their former position projected onto the road and the pole
base was approximately 0.229 m above its surface. The new pole center is
approximately 4.924 m from the nearest road mesh point, and its base was placed
at terrain height. This is not a vehicle turning or clearance simulation.
The v7 GLB was reimported into a clean Blender scene; the two moved positions
were confirmed. Its GLB binary chunk is identical to v6, and the GLB JSON
comparison found only the two moved nodes changed.

## Rendering investigation

The Blender v7 scene reports Filmic, Medium High Contrast, exposure 0.15,
gamma 1.0, and two sun lights of strength 3.0 and 2.5. R3F uses ACES Filmic,
sRGB output, a hemisphere light and one directional light; its background
also differs. Runtime inspection showed sRGB base-color maps for the sampled
terrain, runway, apron and road, and non-color treatment for the terrain
normal map.

The current map preview now uses a more neutral hemisphere light at intensity
2.2 and a directional light at 3.2, instead of 0.5 and 2.5. Other preview
variants retain their previous lighting. The GLB, materials, exposure and
tone mapping were not changed. The administration facade is visibly more
readable from eye level.

A controlled 1023 x 723 overview comparison used the same camera framing as
the earlier Blender v6 render. Average RGB absolute error over a manually
selected airport-area polygon decreased from approximately 47.0 to 6.3
levels out of 255. The calibrated R3F capture used v7, which differs from v6
in the pole and fitting positions. This is a limited image comparison, not
proof that all materials or views match; the runway and backgrounds still
differ. See `Preview/maps_phase2_color_before.png` and
`Preview/maps_phase2_color_candidate_b.png`.

The GLB contains base-color textures and factors and, for the sampled road
and concrete materials, scalar roughness. This is not a full runtime audit of
every material and texture. Matching close-up pairs and further visual
review are still required.

## Inspection viewer

The current map preview has an overhead orthographic mode and a first-person
inspection mode, focus locations, reset, speed control and touch controls.
The latter are not yet validated on a mobile device. The player camera
uses downward rays against selected surfaces and building-foundation
footprints as a preliminary protection; it is not a complete collision system.
Pointer lock was denied by the automated browser; dragging the scene is a
fallback. The gate remains closed.

Desktop browser checks observed mode switching, zoom, panning and a visual
change after holding W. They do not prove all movement, collision, elevation
or touch behavior. The browser reported Three.js deprecation warnings; hot
reload also reported a React root warning. The checks need a fresh-load
console review.

## Remaining work

- Visually review the relocated pole and inspect and correct the apron edge,
  gate clearance, remaining ground contact and other environmental defects.
- Verify remaining runtime color spaces and capture matching sand, runway,
  apron and building close-up pairs.
- Test pointer lock, keyboard movement, terrain and building protection,
  all focus points and touch controls on supported devices.
- Project TypeScript and a separate strict check of the preview files passed
  when run directly with Node. Focused ESLint on the edited files passed;
  project-wide ESLint timed out after 105 seconds. `npm run type-check`
  also timed out in the shell environment, while its direct `tsc` equivalent
  completed.
- The direct Vitest run failed before executing tests: all 33 suites reported
  `TypeError: Cannot read properties of undefined (reading 'config')`.
  The cause has not been established.
- Direct Vite production build succeeded to an isolated session directory,
  with a large-chunk warning. It did not include the separate map preview
  HTML; production deployment of the preview is therefore not verified.
- Review all quality profiles and complete the requested screenshots.

Existing and newly captured images are listed in
`Tests/maps_phase2_final_visual_review.json`.
