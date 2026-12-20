# Sprint 11 Report — roads, paths and movement corridors

## Objective and status

- **Sprint:** 11, game roadmap. **Status:** `APPROVED` by explicit user approval on 2026-12-15, despite the historical-source and GIS gaps listed below.
- **Objective:** Develop and verify movement corridors with documented provenance and compare them with appropriate historical sources.
- This iteration builds a technical review of the **fictional** SC01 Fayid layout. It does not establish historical roads or complete the QGIS/source-comparison requirements.

## Checklist

| Requirement | Result | Evidence / limitation |
|---|---|---|
| Historical source for road alignment | Blocked | The existing `ArabIsraeli12a-01` operational overview is too general for precise roads, has unvalidated registration, and requires permission for redistribution. The 1973 Landsat scene has 60 m delivered pixels and cannot establish camp-scale roads. No suitable source was identified in the project or the targeted search. |
| QGIS historical digitization and source comparison | Blocked | No appropriately detailed, dated and rights-cleared source has been established. The QGIS executable was found locally, but it was not started and the active project state was not checked. |
| Local route data and provenance | Partial | Export from `#fayid-routes` contains the 10 existing fictional routes and taxiway, widths, IDs, `SC01-FICTIONAL-PLAN`, confidence `fictional` and local axes. It is JSON, not a georeferenced GIS layer, and was not digitized from QGIS. |
| Terrain-following roads and collision | Existing behavior checked by automated suite | Existing geometry samples the terrain; existing layout, material, ground and navigation tests pass. No new historical route or movement-boundary behavior was introduced. A complete in-game walking comparison is still required. |
| Centre-line review and validation map | Partial | The new 2D interactive map shows centre lines, approximate facility footprints and the walk envelope. Its selectable route and source ID work. It is not overlaid on a historical map, and does not show all gameplay obstacles or door openings. |
| Manual review and approval | Partial | Map and full scene walkthrough were outstanding at the original review. The user approved Sprint 11 on 2026-12-15 despite the disclosed gaps; approval does not establish that the walkthrough occurred. |

## Source and licence notes

- Project-authored scene layout: `src/world/fayid/FayidMasterplan.ts`, source ID `SC01-FICTIONAL-PLAN`. It is fictional and must not be presented as a verified 1967 or 1973 road network. No external asset or package was added.
- `research/source-metadata/ArabIsraeli12a-01.md` records the USMA operational overview and its reprint restriction. `docs/WORLD_SCOPE.md` records 44.12–179.51 pixel fitted-point residuals for the experimental overlay and no independent checkpoints. Neither exact positions nor redistribution are authorized by those notes.
- `research/source-metadata/landsat1-mss-189039-19730509.md` records the 1973-05-09 USGS Landsat scene, public-domain status and requested acknowledgement, 60 m delivered pixels and 22.891 m model RMSE; this RMSE is not a local independent accuracy measurement. It is regional context, not evidence for the narrow camp roads.
- A targeted search found a possible lead: the Library of Congress [Egypt 1:50,000 series](https://www.loc.gov/item/2008625335/), catalogued as beginning in 1959. The direct catalog request returned HTTP 403 here; the Fayid sheet, its survey/revision date, content, resolution, coverage and rights have **not** been verified. This is a lead only, not a usable source yet.
- The Australian War Memorial's catalog identifies [Ismailia sheet 84/72](https://www.awm.gov.au/collection/LIB100044755), Survey of Egypt, second edition 1943, at 1:100,000. Its description mentions roads and Fayid airfield and notes “Not to be published.” The catalog lists a physical copy; the map itself, its rights and registration were not verified, and its 1943 content cannot establish 1967 or 1973 conditions.
- Spain's National Geographic Institute catalogs [Fâyid station](https://www.ign.es/web/catalogo-cartoteca/resources/html/004508.html), Department of Survey and Mines, 1940, at 1:25,000. The catalog does not establish a usable scan, redistribution rights, exact coverage or historical conditions in 1967/1973. These older maps are leads for further research, not a basis for tracing current scene roads.
- A further lead is CORONA imagery: the [USGS catalog](https://catalog.data.gov/dataset/corona-satellite-photographs-from-the-u-s-geological-survey) describes declassified 1960–1972 images but warns that original images are not georeferenced and coverage must be verified for each frame. The user enabled access to [frame DS1108-1074DF003](https://geo.btaa.org/resources/camel-1018024); the [University of Chicago record](https://isac-idb.uchicago.edu/id/e58c6796-2a43-4bb7-b60d-2d7797eaaeb9) identifies 9 December 1969 and provides a preview. Its catalog footprint's southern limit is latitude 30.4901 N, north of the project's approximate Fayid locality anchor at 30.34694 N; this frame does not cover that anchor according to the catalog footprint. The locality anchor is not an exact camp coordinate. The university site lists CC BY-NC-ND 4.0; do not integrate or modify this hosted image without establishing the applicable rights. A 1969 image also does not by itself prove 1967 conditions.
- [CEDEJ's map collection](https://cedej-eg.org/ar/%D9%85%D8%AC%D9%85%D9%88%D8%B9%D8%A9-%D8%A7%D9%84%D8%AE%D8%B1%D8%A7%D8%A6%D8%B7/) explicitly prohibits commercial use, so it is not approved for integration into the game.

## Files and scripts

- Created: `src/world/fayid/FayidRouteReviewData.ts`, `src/world/fayid/FayidRouteReview.tsx`, `tests/fayidRouteReview.test.ts`, this report and `docs/reports/SPRINT_11_ROUTE_PREVIEW.png`.
- Modified: `src/app/App.tsx`, `src/world/fayid/FayidMasterplan.ts`, `src/world/fayid/FayidAirBase.tsx`, `docs/SPRINT_STATUS.md`, `docs/MASTER_PLAN.md` and `docs/DECISIONS.md`.
- Scripts created: none. Source imagery, terrain and existing user assets were not modified.

## Commands, tests and errors

- Direct PowerShell `npm run type-check` could not start: `OpenThread failed: Access is denied`. Existing VS Code tasks were used instead; no task configuration was changed.
- A read-only filesystem check found `C:\Program Files\QGIS 3.44.15\bin\qgis-ltr-bin.exe`. Its presence is not a QGIS run or a validation of the open project.
- `npm run build`: passed TypeScript and production build after the final UI change. Vite reported the existing chunk-size warning.
- `npm run test`: 27 test files and 126 tests passed, including the two export tests and existing Fayid route-width, terrain and navigation tests. Three.js emitted its existing CommonJS deprecation warning.
- `npm run lint`: zero errors, two existing React Hooks warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`.
- `npm run dev -- --host 127.0.0.1 --port 4179 --strictPort`: browser review displayed the map and selected `TAXI-01`, including its width and source ID. A narrow viewport showed no horizontal document overflow. The screenshot below was saved from the actual browser.
- The browser download-event test timed out. A separate instrumented browser check intercepted the requested download and inspected the generated JSON: filename `fayid-fictional-local-routes.json`, 11 routes, correct source ID and first/last IDs. This does **not** prove that an actual browser saved the file; that remains a manual check.
- An untracked `src/maps/fayid-fictional-local-routes.json` matching the export format appeared during this iteration. Browser comparison confirmed its contents currently match all data generated from the live route definitions. Its origin could not be established in the shared environment, so it was preserved untouched; it is a snapshot rather than the live route source.
- In the integrated browser, SC01 finished loading, the opening ended, `E` switched the player from the vehicle to on foot, and holding `W` for three seconds removed the nearby vehicle-entry prompt. The browser refused pointer lock and displayed the existing error; no full route, terrain-height or source-comparison walkthrough was established by this short check.
- The temporary Vite process started for review was identified by its command line and stopped by its PID.

## Preview and manual review

- Preview image: `docs/reports/SPRINT_11_ROUTE_PREVIEW.png`.
- افتحي المشروع كالمعتاد، ثم اختاري **Fayid route review** من الصفحة الرئيسية. الخريطة توضيحية وليست خريطة تاريخية.
- اختاري مسارات مختلفة من القائمة وتأكدي أن الإطار الأصفر يحدد الطريق المختار، وأن الاسم والعرض ورقم المصدر يتغيرون أو يظهرون بشكل صحيح.
- اضغطي **تنزيل بيانات المسارات المحلية** وتحققي أن المتصفح حفظ ملف JSON؛ الإحداثيات داخله محلية بالمتر، وليست إحداثيات جغرافية.
- افتحي **SC01 graybox** وامشي على المسارات، وتحققي من التصادم والارتفاع حول المباني والأبواب؛ الخريطة المبسطة لا تعرض كل العوائق.

## Known limitations and final status

- No suitable historical road map, verified historical coordinates, QGIS digitization, georeferenced export or source-overlay comparison is delivered.
- The map is a review of planning centre lines, not exact collision geometry or proof of walkability. Full in-game walking and actual browser file saving are unverified.
- Source gathering, rights checks, GIS alignment and review against a suitable dated map are required to unblock the historical portion. Sprint 09 historical/MP4 review and Sprint 10 redistribution restrictions remain open.
- **Final status: `APPROVED` by the user on 2026-12-15.** This approval does not resolve the historical-source, QGIS digitization, or source-comparison gaps. Do not claim those deliverables are complete.

## Follow-up — playable fictional alternative

- The user selected the alternative layout and chose the existing geographic terrain, a shorter story route, and preservation of the original scene. `#scene-01-alternative` is the new independent playable route; `#scene-01` remains the original. The orbit-only `#fayid-alternative` preview retains its illustrative ground and lake.
- The new route starts in a vehicle near ADMIN-01, proceeds through its door and conversation to a separate radio on an administration desk, then to a nearby observation point and back to the vehicle. COMMS-01 remains in its alternative-map position. The radio and relocated story events are fictional, not evidence of historical operations.
- Added `Scene01AlternativeConfig.ts`; modified the SC01 scene, player/navigation and ground-field integration, alternative world/plan and dressing integration, app route, focused navigation tests, `docs/DECISIONS.md`, `docs/MASTER_PLAN.md`, and `docs/SPRINT_STATUS.md`. Previously provided source assets and the original scene were preserved.
- `npm run test`: 140 tests passed after correcting a route-target failure. The route test samples collision along the complete intended story path. `npm run build`: TypeScript and production build passed; Vite reported its large-chunk warning. Three.js emitted its existing CommonJS deprecation warning during tests.
- Browser walkthrough: opening dialogue, exiting the vehicle, opening the administration door, conversation, radio inspection, observation monologue, vehicle re-entry and the final ready message all occurred. The original route also loaded and displayed its opening. A deliberately blocked tree-model request produced a visible load error; this was a simulated test, not a missing asset.
- The browser run followed one story route; it does not establish that all decorative obstacles, remote locations or terrain/building edges are visually correct. Some decorations lack collision; the fuel and airfield layout is not a safety assessment. No new preview image was saved.
- للمراجعة: افتحي `#scene-01-alternative`، وانتظري انتهاء التحميل وحديث البداية، ثم اضغطي `E` للخروج. اتبعي الأسهم للإدارة، وافتحي بابها بـ `E`، ثم تفقدي جهاز الاتصالات، واذهبي لنقطة المراقبة وارجعي للعربية. راجعي شكل المباني والطرق والأرض، وخصوصًا التصاقها ببعضها. استخدمي `#scene-01` للمقارنة بالنسخة القديمة.
- **Sprint 11 status: `APPROVED`** by the user on 2026-12-15. Historical source research and QGIS comparison remain unresolved; the approval does not complete or validate those requirements.

## Follow-up — approved scene and archived views

- On 2026-12-14 the user approved the newer scene and asked to remove the old scene and old road-review page from the game, retaining the old files as an archive. The user specifically chose to keep in-game roads and guidance arrows.
- The root URL now opens the approved playable scene directly. Old hash links also open the approved scene; no review page or previous scene is routed. The source of old views and shared assets remains in its existing locations, rather than being moved or deleted. Old airbase and aircraft rendering are separate lazy chunks and are not requested in normal gameplay; shared structures and data remain.
- Modified `src/app/App.tsx`, `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx`, `docs/DECISIONS.md`, `docs/MASTER_PLAN.md`, `docs/SPRINT_STATUS.md`, and this report. No files or original assets were deleted.
- `npm run build`: passed; Vite reported the existing large-chunk warning. The previous single JavaScript bundle was 1,687.30 kB; the new build splits the main entry and shared GLTF loader into 1,133.60 kB and 444.74 kB, with legacy airbase and aircraft in separate 12.93 kB and 1.55 kB chunks. These sizes are not a measurement of frame rate or actual loading time.
- Browser check of the root entry reached the opening and transitioned out of the vehicle. The former `#fayid-routes` address displayed the game instead of the review page. Network resource entries did not include the old airbase, old aircraft, terrain prototype or route-review modules. Full story replay and broad performance measurements were not repeated.
- Two full `npm run test` runs each passed 139 tests; the existing old-layout route-width test exceeded its 5-second timeout in both runs. The alternative scene navigation tests passed in both. PowerShell could not start (`OpenThread failed: Access is denied`); the existing VS Code tasks were used.
- `npm run lint`: zero errors, with two existing warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`.
- للمراجعة: افتحي الصفحة الرئيسية وراجعي إن اللعبة تبدأ بالمشهد الجديد، ثم اخرجي من العربية وتأكدي من وجود الطرق والأسهم.
- **Sprint 11 status remains `APPROVED`**. The historical source and QGIS comparison remain unresolved; approval of Sprint 11 does not imply they are complete.
