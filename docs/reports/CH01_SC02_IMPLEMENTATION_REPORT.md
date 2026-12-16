# Chapter 01 — Scene 02 Implementation Report

## Objective

Implement `CH01_SC02_FIRST_STRIKE` as the playable continuation of the current Fayid Operations Scene 01, without replaying Scene 01's opening or adding an airport-arrival sequence.

## Delivered

- Added a Continue action to the Scene 01 ending. It starts Scene 02 at the existing operations-building corridor exit.
- Reused the Scene 01 operations room, first-person controller, Fayid NPC system, and particle emitters.
- Added a timed first impact and a later nearby impact with synthesized low-frequency effects, brief camera shake, falling debris, dust, smoke, and emergency-light flicker. These are authored game effects, not historical recordings.
- Added collision-aware navigation through the corridor, around debris, through a door that must be opened, and into a small exterior regroup area.
- Added the safe-position objective, an injured fictional soldier, a short assisted-movement sequence with slower player movement and a camera dip, and a supporting NPC who moves to help.
- Added a radio operator, fictional Arabic dialogue/subtitles, optional radio inspection/static, the exit interaction, and a final regroup conversation.
- Added a scene-transition event from `CH01_SC02_FIRST_STRIKE` to `CH01_SC03_NO_CLEAR_ORDERS`. The app shows a handoff screen; Scene 03 content itself is not implemented.
- Added flow, optional-radio, door, collision-route, subtitle-ID, and fictional-dialogue tests.

## Historical and asset notes

- Scene dialogue is fictional dramatization and is explicitly labelled as such in subtitles and dialogue data. No line is presented as an authentic recording or historical order.
- No precise attack time, aircraft model, weapon, casualty count, or operational sequence was added.
- The room and exterior are a project-authored greybox, not a verified reconstruction of the Fayid building. NPCs reuse the existing simplified procedural Fayid character models. Debris, smoke, radio props, and the distant vehicle block are placeholders.
- No external assets, packages, or audio recordings were added. There are no new third-party licensing obligations.

## Files created

- `src/game/chapters/chapter01/scenes/scene02-first-strike/Scene02FirstStrike.tsx`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeAudio.ts`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeDialogue.ts`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeState.ts`
- `tests/scene02FirstStrike.test.ts`
- `docs/reports/CH01_SC02_IMPLEMENTATION_REPORT.md`

## Files modified

- `src/app/App.tsx`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`
- `docs/DECISIONS.md`
- `docs/MASTER_PLAN.md`
- `docs/reports/CH01_SC01_IMPLEMENTATION_REPORT.md`
- `docs/reports/SPRINT_11_REPORT.md`

The Sprint 11 status remains `APPROVED` as previously authorized by the user. Its historical-source, QGIS, and source-comparison gaps remain open; this implementation does not validate or close them.

## Commands and validation

- `npm run check` — TypeScript and ESLint passed. One combined run then hit 5-second timeouts in two existing, expensive terrain/layout tests under load, so its build stage did not run.
- `npm run test` — passed: 151 tests across 30 files, including all 5 new Scene 02 tests.
- `npm run build` — passed after the final code changes; TypeScript passed again. Vite reported the existing large-chunk warning (1,209.65 kB main JavaScript chunk).
- ESLint reported zero errors; two existing React Hooks warnings remain in `src/world/TerrainPrototype.tsx` and `src/world/fayid/FayidAirBase.tsx`. Three.js emitted its existing CommonJS deprecation warning during tests.
- The first Scene 02 test run exposed that the reducer accepted a safe-position event before the first impact. The reducer was corrected; the final full test run passed.
- Browser walkthrough was not completed. The existing VS Code preview task could not acquire a terminal, and the local PowerShell preview command could not resume its process (`OpenThread failed: Access is denied`). No preview image or visual-pass claim is made.

## Manual review checklist

1. افتحي اللعبة وكمّلي المشهد الأول حتى تظهر شاشة نهايته، ثم اختاري **متابعة — الضربة الأولى**. يجب أن يبدأ المشهد في الممر، لا في افتتاح جديد.
2. انتظري لحظة الانفجار الأولى، ثم تحركي إلى الجزء المحمي من الممر باستخدام `W A S D`. يجب أن يظهر الهدف التالي بعد الوصول إليه.
3. اقتربي من الجندي الجالس واضغطي `E`. أثناء المرافقة تحركي ببطء عائدةً إلى الموضع الآمن قرب الباب.
4. اتجهي إلى عامل الاتصالات. لا يلزم تفقد اللاسلكي لإكمال المشهد؛ تفقده اختياري.
5. افتحي باب الخروج بـ `E`، اخرجي إلى الساحة، ثم اقتربي من مجموعة الأفراد حتى يبدأ حوار النهاية.
6. تحققي من ظهور شاشة التسليم إلى `CH01_SC03_NO_CLEAR_ORDERS`، ومن عدم بدء محتوى Scene 03.
7. راجعي شكل المبنى، مواضع الحطام، إضاءة الطوارئ، الدخان، وحركة الشخصيات بصريًا. هذه العناصر ما تزال placeholders وتحتاج مراجعة فنية.

## Known limitations

- لا يوجد نموذج نهائي موثق لمبنى العمليات أو منطقة التجمع، ولا حركة بشرية نهائية أو رسوم متحركة مخصصة لمرافقة المصاب.
- الأصوات مولدة وقت التشغيل من Web Audio؛ لا توجد تسجيلات ممثلين أو مؤثرات تاريخية مرخصة.
- لا يوجد محتوى Scene 03 في هذه الحزمة؛ نقطة الانتقال جاهزة فقط.
- يلزم إجراء المراجعة البصرية اليدوية أعلاه عند توفر تشغيل المعاينة.

## Status

Scene 02 gameplay, transition event, type-check, tests, lint, and production build are implemented/verified as listed. Manual browser review remains outstanding; no approval status is asserted.
