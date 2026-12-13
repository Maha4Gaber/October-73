# Sprint 09 Report — Historical structures and SC01 visual/control addendum

## Sprint identifier and objective
- **Sprint:** 09 — Historical structures and fortification research.
- **Addendum objective:** Integrate the user-provided natural surface textures and sky HDRI into Scene 01, retain the requested walk/sprint and mouse-look behavior, address the latest ground, roof, door, and color feedback, and remove the dark startup flash.
- **Final status:** `APPROVED` by the user on 2026-12-13 to proceed to Sprint 10 after disclosure of open work. Approval does not mean the outstanding historical research, visual review, vehicle-cabin limitations or MP4 browser verification were completed.

## Tasks completed
- Added the SC01 visual/control addendum to the user-selected game roadmap, `docs/MASTER_PLAN.md`, without replacing Sprint 09's historical research.
- Initially integrated Poly Haven Sand 01 diffuse/normal/roughness maps at the source's 1.5 m tile scale. After the user's no-repeat feedback, the active ground diffuse was changed to one Dirt Aerial 03 image across the terrain; Sand 01 normal/roughness remain fine detail, and runway, apron, and roads retain separate surface materials.
- Integrated Poly Haven Plaster Brick 01 PBR maps on tagged exterior wall materials only.
- Replaced the active SC01 procedural cloud layer with the user-preferred sky-only Poly Haven Qwantani Sunset Pure Sky HDRI. Retained the warm atmosphere haze and directional sunlight.
- Retained the previously implemented slight walk-speed increase, `Shift` sprint, click-to-capture mouse-look, `Escape` release, and pointer-lock denial feedback.
- Updated the Fayid asset register, visual-direction decision, sprint specification, master-plan addendum, and sprint status.
- Added a focused test for applying wall maps only to tagged exterior plaster materials.
- Mapped the Dirt Aerial 03 diffuse image once across the SC01 terrain; kept Sand 01 normal/roughness maps as fine detail, removed the explicit sand color multiplier, and disabled vertex-color tint on the main ground.
- Kept accessible-building roofs visible during interior views.
- Added Arabic `E` prompts and per-door open/close state for accessible entrances. Closed doors block movement; opening the door permits passage. Hangar sliding doors and workshop service doors visibly move aside.
- Added focused coverage for door identification/collision and single-pass ground texture sampling.
- Changed the initial document and scene loading fallback from dark navy to the warm HDRI placeholder, with dark loading text for contrast. The end-of-story fade remains a separate intentional narrative transition.
- Verified the user-provided vehicle link as Poly Pizza's “Humvee” by madtrollstudio, listed under CC BY 3.0. Added creator/source/license attribution to the in-scene details and asset registers. The same model appears around the seated player and on foot; its cabin detail is limited and its doors do not open.

## Tasks incomplete
- Sprint 09 historical structure research is still open; unresolved evidence, source provenance, and historical placement questions remain listed in `docs/sprint-reports/SPRINT-09.md`.
- The current browser visual review is pending. The configured preview task could not start because no terminal was available; the previously open `localhost:5173` page showed a terrain-fetch error. No screenshot was saved.
- The linked model is used around the seated player, but its single low-poly mesh has limited cabin detail and no opening door. Its CC BY 3.0 source and attribution are recorded, but it is not a period-verified vehicle. The seated view still needs visual review.
- The single-pass ground image uses Dirt Aerial 03 beyond its published 25 m tiling scale; close-up sharpness and composition need visual review.
- The source Plaster Brick 01 texture contains damp/moss weathering; confirm the close-up visual result suits the intended dry reference.
- The selected HDRI is a `Pure Sky` file with no distinct cloud formations. If visible clouds are essential to match the reference, use a cloud-bearing HDRI rather than fabricating procedural clouds.

## Files created
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01HDRIEnvironment.tsx`
- `src/world/fayid/FayidBuildingWallTextures.ts`
- `tests/fayidBuildingWallTextures.test.ts`
- `tests/scene01GroundMaterial.test.ts`
- `docs/reports/SPRINT_09_REPORT.md`

## Files modified
- `docs/MASTER_PLAN.md`
- `docs/DECISIONS.md`
- `docs/SPRINT_STATUS.md`
- `docs/sprint-reports/SPRINT-09.md`
- `docs/world/fayid/FAYID_ASSET_REGISTER.md`
- `docs/ASSET_REGISTER.md`
- `index.html`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundMaterial.tsx`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController.tsx`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx`
- `src/world/fayid/FayidAirBase.tsx`
- `src/world/fayid/FayidDustyAtmosphere.tsx`
- `src/world/fayid/FayidSurfaceMaterials.ts`
- `src/world/fayid/FayidAdminBuilding.tsx`
- `src/world/fayid/FayidBarracksBuilding.tsx`
- `src/world/fayid/FayidClinicBuilding.tsx`
- `src/world/fayid/FayidCommsBuilding.tsx`
- `src/world/fayid/FayidControlBuilding.tsx`
- `src/world/fayid/FayidMessBuilding.tsx`
- `src/world/fayid/FayidStoreBuilding.tsx`
- `src/world/fayid/FayidWorkshopBuilding.tsx`
- `src/world/fayid/FayidNavigation.ts`
- `src/world/fayid/FayidSupportBuildings.tsx`
- `tests/fayidAtmosphere.test.ts`
- `tests/fayidSurfaceMaterials.test.ts`
- `tests/scene01PlayerMovement.test.ts`
- `tests/fayidLayout.test.ts`

## Files deleted
- `src/world/fayid/FayidCloudLayer.tsx` — no longer needed after choosing an HDRI sky for SC01.

## Scripts and commands executed
- No project script, package, or dependency was added.
- VS Code test discovery found no matching test items; the configured npm scripts were used instead.
- `npm run type-check` — passed; also run as part of the production build.
- `npm run check` — final run passed type-check, lint, all tests, and production build. One earlier run stopped on an ESLint immutability error in ground-texture setup; it was corrected before the final pass.
- `npm run lint` — final run passed with two existing warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`.
- `npm run test` — final run passed: 24 test files, 120 tests.
- `npm run build` — passed; Vite reports a generated JavaScript chunk larger than 500 kB.
- Started the Vite preview at `http://127.0.0.1:4179/#scene-01`; verified the HDRI loaded and checked mouse capture and explicit `Escape` release in the browser.
- Current follow-up preview attempt: the configured VS Code task reported that no terminal was found; `127.0.0.1:4179` refused the connection. The previously open page at `localhost:5173` showed `Unable to load Fayid terrain: Failed to fetch`; a reload then remained blank. No current visual result is claimed.

## Tests and verification
- **Unit tests:** Final run passed, 24 files / 120 tests. An earlier serial run passed 23 files / 119 tests; the existing route-width test may exceed its 5-second timeout under parallel load.
- **Type-check:** Passed via `tsc --noEmit`.
- **Lint:** Passed with two warnings: the existing ref-cleanup warning in `src/world/TerrainPrototype.tsx` and unnecessary `endX`/`endZ` dependencies in `src/world/fayid/FayidAirBase.tsx`.
- **Production build:** Passed. Vite reports a generated JavaScript chunk larger than 500 kB.
- **Browser:** Earlier checks verified HDRI loading, mouse capture, and `Escape` release. The latest visual walkthrough could not be completed because the preview server was unavailable and the existing page reported a terrain-fetch failure; no current screenshot file was saved.

## Asset and license status
- **Poly Haven Sand 01** — CC0; user-provided files are under `public/assets/textures/scene01/`; normal/roughness detail is tiled at 1.5 m. Its diffuse map is retained but not used for active terrain color.
- **Poly Haven Dirt Aerial 03** — CC0; existing registered maps retained; diffuse map is used once across the SC01 ground. This broad mapping does not use its published 25 m tile scale.
- **Poly Haven Plaster Brick 01** — CC0; user-provided files are under `public/assets/textures/scene01/`; used only on tagged exterior plaster/masonry walls.
- **Poly Haven Qwantani Sunset Pure Sky** — CC0; user-provided HDRI is under `public/assets/hdri/scene01/`; used for sky/background and environment lighting.
- **Poly Pizza Humvee** — `public/assets/models/vehicles/jeep.glb`; user-confirmed source, by madtrollstudio, CC BY 3.0. Creator, source, and license are linked in the scene details. The model is used on foot and around the seated player; cabin detail is limited and the door does not open. Its historical fit is not verified for the 1967 scene.
- All are artistic reconstruction, not evidence for Fayid's historical surfaces, buildings, weather, or time of day. The asset register records sources and license links. User-provided originals are preserved.

## Known limitations, errors, and warnings
- `docs/PROJECT_BRIEF.md` was absent during the required-document review. Work follows the user's earlier explicit selection of `docs/MASTER_PLAN.md`; `SOLDIER_CHARACTER_MASTER_PLAN.md` remains a separate character-asset roadmap.
- The active camera's first-person view places broad paved surfaces in the foreground, so it does not show the full airbase reference composition. Close-up wall appearance and wide-view sand tiling still need user review.
- The new single-pass dirt diffuse image may be stretched at the terrain scale; verify its close-up appearance once the preview can run.
- No scene-wide post-processing color-grade pass was found. The explicit ground tint was removed; HDRI, daylight, and atmospheric haze remain.
- The initial dark loading color came from the document and scene fallback backgrounds, not a post-processing filter. These fallbacks now match the warm HDRI placeholder. The dark end-of-story overlay is a separate, intentional transition and was left unchanged.
- The new door/roof behavior passed type-check and test coverage but still needs in-scene visual review.
- The browser emitted the existing `THREE.Clock` deprecation warning. The initial navigation also reported an aborted request for `assets/terrain/regional_detail.f32`; no persistent scene error was visible.
- The default parallel test run can hit the existing route-width test's 5-second timeout; the full serial test run passed.
- Historical structure research is incomplete and is not changed by this addendum.
- No `CHANGELOG.md` was present during the prior workspace review; none was created.

## Manual visual review
لم تكتمل معاينة المتصفح الحالية بسبب تعذر تشغيل خادم المعاينة وفشل تحميل بيانات الأرض في الصفحة المفتوحة؛ لذلك لا توجد لقطة جديدة ولا ادعاء بمراجعة بصرية ناجحة. عند توفر المعاينة، راجعي:
1. أن صورة الأرض تظهر مرة واحدة، وأن تفاصيل الرمل القريبة واضحة، مع بقاء المدرج والطرق منفصلة.
2. أن سقف المبنى يظل ظاهرًا عند الدخول.
3. قرب كل باب، ظهور رسالة عربية توضّح أن `E` يفتح أو يغلق الباب؛ اختبري أن الباب المغلق يمنع المرور والمفتوح يسمح به.
4. أن الرمل لا يحمل تلوينًا إضافيًا، مع بقاء الإضاءة والسماء والضباب الطبيعيين.
5. أن خلفية التحميل لم تعد تُظهر وميضًا داكنًا قبل ظهور المشهد.
6. أن منظور الجلوس يعرض موديل Humvee نفسه حول اللاعب، مع ملاحظة أن تفاصيل القمرة محدودة والباب لا يفتح.

## Final status
**`APPROVED`** — وافقت المستخدمة على الانتقال إلى Sprint 10 بتاريخ 2026-12-13 بعد توضيح الأعمال المفتوحة. يظل البحث التاريخي والتحقق البصري واختبار تسجيل MP4 دون اكتمال؛ والموديل المستخدم لا يقدم قمرة داخلية مفصلة.
