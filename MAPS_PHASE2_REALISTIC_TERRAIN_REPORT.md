# Maps Phase 2 - realistic terrain

**Status: IN_PROGRESS; not approved.** This is an independent maps task.
The map is fictional and its terrain is not a historical survey. Phase 3 has
not been started. Original-building integration is still unverified.

## Protected baseline

- Source: `maps/Fayid_Airport_500/Blender/Fayid_Airport_500_SurfaceBake2_Working.blend`.
- Separate backup: `maps/Fayid_Airport_500/Backup/Fayid_Airport_500_MapsPhase2_Baseline.blend`.
- SHA-256 for both at inspection:
  `2eaebbef2edfe668383356c9246a56edcbd1e83820d4956a68aadfa1189931c2`.
- The baseline inspection, including original terrain bounds and surface
  objects, is in `maps/Fayid_Airport_500/Tests/maps_phase2_baseline_inspection.json`.
- No legacy scene was intentionally edited. A complete legacy regression has
  not been established by the checks described here.

## Work and actual observations

- A deterministic terrain mesh, with separate airport surfaces, was generated
  in working copies. The v3 mesh has 63,001 vertices and 62,500 quads over
  500 x 500 metres; measured elevations are approximately -1.932 to 3.225 m.
- In v3, 55 terrain samples per surface detected 22 baseline samples above
  the entrance-road top and zero after the change. These samples do not prove
  full-surface clearance or detect every intersection.
- v3 baseline/working geometry digests matched for the inspected airport
  surfaces, building group and fuel group. A clean Blender GLB reimport had
  inspected bounding-box differences below 5 mm. Bounding boxes are not a
  complete geometry or material comparison.
- Base-color and normal images were embedded in the v3 GLB, with UVs and
  a roughness factor. This is not proof of matching rendered appearance.
- The candidate terrain images were generated locally; no external texture
  was newly integrated for this phase. Existing source asset licensing and
  redistribution questions remain unchanged.
- Blender renders of v3 are under `maps/Fayid_Airport_500/Preview/` with
  prefix `maps_phase2_blender_`. The sand and gravel close-ups look too
  smooth and some small objects appear elevated; visual quality is not yet
  acceptable. The v3 GLB was also viewed in the separate R3F preview.
- Building-boundary samples found that v3's terrain-lowering shoulder affected
  guard posts 2 and 3. Their bounding-box bottoms were approximately 0.377 m
  and 0.358 m above the sampled terrain at their centers; this is a proxy,
  not a substitute for inspecting the actual foundations. See
  `maps/Fayid_Airport_500/Tests/maps_phase2_building_ground_samples.json`.
- A separate v4 candidate applies foundation-aware shoulder transitions and
  revised fine normal detail. At the same two guard-post centers, the sampled
  bounding-box gaps are approximately 0.0004 m and 0.0006 m; all sampled
  surfaces had zero samples more than 1 cm above their bounding-box tops.
  Five rays per building cannot prove complete foundation contact, and the
  surface samples cannot prove complete clearance. See
  `maps/Fayid_Airport_500/Tests/maps_phase2_building_ground_samples_v4.json`
  and `maps/Fayid_Airport_500/Tests/terrain_surface_clearance_validation_v4.json`.
- A focused executable check of `clear_surfaces` passed for a surface
  interior, a protected foundation and distant terrain.
- The v4 reimport retained the inspected surface/building digests relative
  to the baseline in the working file; the clean GLB reimport's inspected
  bounds differ by less than 5 mm. All 62,500 original quads and all
  125,000 reimported GLB triangles face upward in world coordinates. Both
  terrain texture images are embedded. This still does not establish
  complete geometry, material or rendered equivalence.
- Seven actual v4 Blender renders are listed in
  `maps/Fayid_Airport_500/Tests/maps_phase2_blender_preview_views_v4.json`.
  Fine surface texture is visible at close range, but the inspected gravel
  view does not yet show convincing gravel or erosion, and at least one small
  object appears elevated. These remain unresolved.
- A center-ray and bounding-box proxy for 37 existing rocks found several
  already elevated in the baseline (for example 0.349 m for
  `PH5_DESERT_ROCK_31`). Terrain at two other sampled rocks changed by
  approximately -0.311 m and -0.172 m; both were already below their
  sampled baseline terrain. This is not a full contact test, and the objects
  were not repositioned. See
  `maps/Fayid_Airport_500/Tests/maps_phase2_rock_ground_samples_v4.json`.
- The v4 preview page and its GLB returned HTTP 200 on the local server.
  The v4 page has not been visually verified in R3F, and no matching-camera
  R3F screenshot has been saved.

## Commands and checks

Blender 5.3 was run in background through VS Code tasks using
`--python-exit-code 1 --python`. The scripts are
`inspect_maps_phase2_baseline.py`, `build_maps_phase2_terrain.py`,
`validate_maps_phase2_export.py`, `validate_maps_phase2_ground.py` and
`render_maps_phase2_views.py`. These scripts refuse to overwrite their output.
The build/validation/render scripts now target v4; prior v3 results are kept.

الأوامر التالية تسجّل خطوات إنشاء النسخة التجريبية وفحصها وتصويرها في
Windows PowerShell. **نُفّذت بالفعل**؛ لا تعيدي تشغيلها على نفس الملفات،
لأن الأدوات ترفض الكتابة فوق النتائج الموجودة.

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python-exit-code 1 --python "maps\Fayid_Airport_500\Blender\build_maps_phase2_terrain.py"
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python-exit-code 1 --python "maps\Fayid_Airport_500\Tests\validate_maps_phase2_export.py"
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python-exit-code 1 --python "maps\Fayid_Airport_500\Tests\validate_maps_phase2_ground.py"
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python-exit-code 1 --python "maps\Fayid_Airport_500\Blender\render_maps_phase2_views.py"
```

Python syntax checks passed for the current four build, validation and render
scripts and for the rock sampling script. A project `npm run check` was
run through a CMD task before the later stable-preview route change; its log
is `maps/Fayid_Airport_500/Tests/maps_phase2_npm_cmd_check.log`. It returned
exit code 0, with 33 test files and 175 tests passing, two lint warnings and
build-size warnings. It does not validate the subsequent route change.

The first backup attempt failed because `Backup/Blender` and `Backup/Exports`
are existing files rather than directories. The successful backup was written
directly under `Backup`. Direct terminal startup previously reported
`OpenThread failed: Access is denied`; VS Code tasks were used successfully.
The same direct `npm run check` attempt failed with that error.
After the stable-preview route change, a direct `npm run type-check` attempt
also failed to start with `OpenThread failed: Access is denied`.
Some task-output retrieval attempts report
`Cannot read properties of undefined (reading 'sessionResource')`; generated
outputs and the terminal need to be inspected independently. An attempted
PowerShell check-recording script failed because this system disables running
PowerShell scripts (`UnauthorizedAccess`, exit code 1). The policy was not
changed. A prior recording attempt produced an empty exit file, not a result;
neither attempt establishes the result of `npm run check`.

## Pending acceptance

- Verify v4 foundations and surface clearance, imported geometry/normals,
  materials and close-up visual quality; fix any failures rather than assume.
- Save actual R3F screenshots and perform matching-camera Blender/R3F
  comparison. Inspect and correct the sampled elevated/buried rocks and any
  terrain-caused object defects without altering the source.
- Finish the required current-version validation reports and record project
  check output. Earlier unsuffixed terrain JSON files describe the first
  experiment, not v3 or v4.
- Obtain the owner's visual review and explicit approval. Do not start Phase 3.

## معاينة النسخة المؤقتة

لرؤية نسخة العمل الحالية، افتحي
`http://localhost:5173/?fayid-500-preview`، ثم قرّبي الصورة وافحصي
أرضية المطار حول المباني وطريق الدخول. هذه معاينة غير نهائية، وليست
اعتماداً للمرحلة.

The stable preview opens the isolated preview with `maps-current=1`.
`CURRENT_MAP_GLB_URL` in `maps/Fayid_Airport_500/Preview/phase7_preview.tsx`
currently selects v4. When a later working GLB is exported, update that
pointer to its new filename; refresh the page to see the exported result.
Unsaved Blender edits are not reflected automatically.
