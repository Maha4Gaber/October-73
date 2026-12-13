# Sprint 10 Report — 3D asset pipeline and first landmark

## Objective and status
- **Sprint:** 10, game roadmap. **Status:** `APPROVED` by the user on 2026-12-13.
- **Objective:** Establish a repeatable Blender-to-game asset pipeline with one representative asset.
- **Actual hours:** not recorded.
- The user confirmed that the Sprint 09 description of the same Humvee around the seated player is correct; the conflicting older report was updated. Cabin detail remains limited.

## Checklist
| Task | Result | Evidence / limitations |
|---|---|---|
| Source and requirements | Done | `Master_Plan.pdf`, page 14; user approved Sprint 09 with open items on 2026-12-13. |
| Representative asset | Done for local technical review | Fictional straight earth-bank module, not a verified historical landmark. |
| UVs and material | Done | Smart UV unwrap; a simple untextured Principled PBR material. No external texture downloaded. |
| Export and re-import | Passed | GLB re-imported in a clean Blender scene; checks below. |
| Reusable loader | Done | GLB loader with bounds validation, error propagation, and shared geometry/material/texture disposal; isolated review route. |
| Asset registry and previews | Done | `docs/ASSET_REGISTER.md`; Blender and game screenshots below. |
| User approval | Received | Explicitly approved on 2026-12-13; no specific visual observations were supplied. |
| Redistribution licence | Blocked | Project-created asset; explicit redistribution licence not assigned. Local review only. |

## Source, asset and export checklist
- Source `research/blockouts/illustrative-earth-bank-kit.blend` is preserved. Its straight mesh has arbitrary 4 × 4 × 0.8 m dimensions, not historical measurements; the Sprint 09 visual approval of the blockout was not approval of historical form or runtime use.
- Separate working copy: `research/blockouts/sprint10-earth-bank-working.blend`. Object `ILLUSTRATIVE_EarthBank_Straight`, material `MAT_IllustrativeEarth`; Blender units are metric with scale 1.0, pivot at the module's ground-level input end.
- GLB: `public/assets/models/sprint10/illustrative-earth-bank.glb`, 2,036 bytes, export selection only, glTF Y-up, UVs, one material and 12 triangles. No file was placed on the world map.
- Export checklist: source preserved; copy and named object; metric units and pivot; manifold source and outward normals; UV and PBR material; GLB export; separate clean-scene import; dimensions, origin, UV, material and geometry checks; browser load/error/unload review.
- Source and derived asset are project-created; no external model or image was added. The explicit redistribution licence and attribution policy remain unassigned: **do not redistribute** pending rights clarification.

## Files and scripts
- Created: `scripts/export_sprint10_asset.py`, `src/world/assets/glbAsset.ts`, `src/world/assets/AssetPipelinePreview.tsx`, `tests/glbAsset.test.ts`, this report, and the working `.blend`, `.glb` and two PNG previews listed here.
- Modified: `src/app/App.tsx`, `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01VehicleModel.tsx`, `docs/ASSET_REGISTER.md`, `docs/MASTER_PLAN.md`, `docs/SPRINT_STATUS.md`, `docs/DECISIONS.md`, `docs/sprint-reports/SPRINT-09.md`, and `docs/reports/SPRINT_09_REPORT.md`.
- Removed: none. The source mesh was not overwritten. The export script refuses to overwrite any of its output files.

## Commands and verification
- Blender was detected at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`; `--version` returned 5.3.0. Because PowerShell failed with `OpenThread failed: Access is denied`, the detected executable was run from a Python subprocess with `--background --python-exit-code 1 --python scripts\export_sprint10_asset.py`; export and render exited 0.
- A second invocation exited 1 as intended, explicitly refusing to overwrite the existing working file. Pylance syntax validation of the export script passed.
- A separate Blender process imported the GLB into a clean scene: one mesh, origin `(0, 0, 0)`, dimensions `(4, 4, 0.8)` m, one UV layer, one material, 12 faces, positive signed volume 8.96 m³. After welding duplicate vertices in memory for the topology check, all edges were manifold. The first attempt counted Blender's default startup cube and failed; the check was rerun after clearing the temporary startup scene.
- `npm run check`: final run passed type-check, lint, 26 test files / 124 tests and production build. An earlier check failed because the existing Fayid route-width test exceeded its 5-second timeout; the standalone full test rerun and final check both passed.
- Lint retained two existing warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`. Vite reported a chunk larger than 500 kB; Three.js emitted its existing CommonJS and `THREE.Clock` deprecation warnings. Blender warned that `Material.use_nodes` is expected to be removed in Blender 6.0; this export was executed in 5.3.0.
- Browser review at `http://127.0.0.1:4179/#asset-pipeline` displayed the GLB without an alert; returning home produced no page exceptions. A deliberate 404 showed a visible load error and then the original URL loaded again. The initial shadowed preview showed self-shadow striping, so preview-only shadows were disabled and the saved game image was checked again.

## Previews
- Blender: `docs/reports/SPRINT_10_BLENDER_PREVIEW.png`.
- Game: `docs/reports/SPRINT_10_GAME_PREVIEW.png`.

## Manual review
1. افتحي صورتي Blender واللعبة أعلاه وقارني شكل الساتر واتجاهه وخامته. اختلاف الإضاءة بين البرنامجين متوقع.
2. عند تشغيل المشروع، افتحي `#asset-pipeline`؛ اسحبي بالماوس لتدوير النموذج واستخدمي العجلة للتقريب. النموذج توضيحي وليس في موقع تاريخي.
3. راجعي الشكل وأبلغينا بالملاحظات. لا يُعد النموذج جاهزًا للتوزيع قبل حسم ترخيصه.

## Known limitations and final status
- This is a simple six-face illustrative blockout, not a realistic finished landmark or evidence of any 1973 location. Its corners are flat; there is no baked texture, LOD, gameplay collision, map placement or performance benchmark.
- Sprint 09 historical research, SC01 visual review and MP4 recording verification remain open despite the approval to proceed.
- **`APPROVED`** — user approval recorded on 2026-12-13. The redistribution restriction and other limitations above remain. Do not start Sprint 11 without an explicit request.
