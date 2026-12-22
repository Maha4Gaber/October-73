MAPS PHASE 3 — REVISION V5: VISUAL QUALITY AND FINAL VALIDATION

Current status: IN_PROGRESS — NOT APPROVED.

Continue from the existing Phase 3 v4 working files.

Do not rebuild the environment from scratch.
Do not modify the approved Phase 2 baseline.
Do not change the approved main preview until acceptance.

The task is to fix the actual remaining defects, not to create another color-only draft.

1. Sand material improvement

Improve the existing v4 material system.

Required:

- Reduce visible repetitive texture patterns.
- Introduce more convincing fine-scale sand grain.
- Use multiple independent noise scales.
- Add subtle irregular wind-shaped ripples.
- Improve natural transitions between sand types.
- Avoid large artificial color blotches.
- Avoid excessive saturation and darkening.

Create visually distinguishable material regions for:

- Main desert sand.
- Fine sand.
- Compacted soil.
- Dry dusty soil.
- Localized gravel.

Fine sand and compacted soil must be distinguishable in close-up inspection, not merely different color values in the same flat material.

2. Tire-track improvement

The current three paired paths are too faint.

Revise them to show:

- Clearly readable paired tire impressions.
- Natural track width and spacing.
- Visible but subtle compressed sand.
- Irregular tread detail.
- Slight displaced sand along selected edges.
- Gradual fading into untouched sand.
- Different degrees of track preservation.

Inspect from both aerial and player-eye views.

Do not make tracks look like painted lines or repeated stamps.

Keep all tracks outside protected operational airport surfaces.

3. Erosion and surface relief

Improve the existing shallow channel and add more convincing localized erosion.

Include:

- Small irregular depressions.
- Wind erosion grooves.
- Subtle raised sand edges.
- Fine sand accumulation.
- Irregular ripple direction.
- Natural changes in surface roughness.

Use actual geometry for details that should change the silhouette or ground profile.

Use normal maps for fine-scale surface detail.

Avoid exaggerated craters or artificial repeated patterns.

4. Complete ground-contact inspection

Do not stop at the previous 37-rock vertex sample.

Inspect:

- The three buried rocks.
- The rock overlapping a protected surface.
- All remaining rocks.
- Small environmental props.
- Building foundations.
- Objects near the revised terrain transitions.

Use actual mesh-to-terrain contact tests with sufficient sampling across the full footprint.

Classify each object as:

- Grounded.
- Floating.
- Buried.
- Intersecting protected surface.

Correct only confirmed defects.

Do not move objects unnecessarily.

Save a complete object-level validation report.

5. Airport protection

Revalidate the following:

- Runway.
- Taxiway.
- Apron.
- Aircraft parking areas.
- Service roads.
- Building foundations.
- Existing road markings.

No sand, tracks, erosion geometry, or material overlays may damage these protected surfaces.

Recheck surface clearance and intersections after the changes.

6. R3F and Blender

Use matching cameras for close-up and overview comparisons.

Investigate the existing Filmic versus ACES differences.

Do not manipulate the materials solely to make one renderer look brighter.

Keep base color, normal and roughness texture interpretations correct.

Verify embedded GLB images and material assignments.

Check the result in the actual interactive R3F inspection page.

7. Inspection page

Preserve:

- TOP VIEW.
- PLAYER VIEW.
- Free camera rotation.
- Camera movement.
- Zoom and close inspection.
- Touch controls.
- High, Medium and Low quality profiles.

Test camera movement and close ground inspection in both desktop and touch interaction modes.

8. Fix the test failure

Vitest currently fails in 33 suites with:

TypeError: Cannot read properties of undefined (reading 'config')

Investigate the actual root cause.

Do not modify unrelated tests merely to hide the failure.

Run:

- Vitest.
- TypeScript.
- ESLint.
- Production build.

If a combined command times out, run each independently and capture the real exit code.

Separate existing baseline failures from regressions introduced by Phase 3.

9. Required new evidence

Save actual previews showing:

1. Fine sand close-up.
2. Main sand close-up.
3. Compacted soil.
4. Tire tracks with readable tread.
5. Erosion and depressions.
6. Rock grounding.
7. Foundation contact.
8. Sand-to-road transition.
9. Full aerial overview.
10. Player-eye ground inspection.
11. Blender/R3F matching-camera comparison.

10. Final report

Update:

MAPS_PHASE3_DESERT_GROUND_MATERIALS_REPORT.md

Include exact output paths, validation evidence, test results and remaining limitations.

Keep v4 and all earlier experiments as separate working versions.

Do not overwrite the approved baseline.

Do not change the approved main preview until the revised result passes visual and technical validation.

Do not start Phase 4.

Phase 3 must be accepted based on actual visible quality and verified results, not merely successful file export.
