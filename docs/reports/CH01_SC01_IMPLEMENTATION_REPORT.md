# CH01_SC01 Implementation Report

## Objective and status

- **Scene:** Chapter 01, Scene 01 — Inside Fayid Airport Operations Building.
- **Objective:** Start directly inside a first-person operations-room reconstruction on 5 June 1967 and implement the requested exploratory, dialogue, event, objective and ending flow.
- **Implementation status:** Core playable flow is implemented. Historical validation, final art/audio assets and final manual visual approval remain outstanding. This report does not mark Sprint 11 approved or unblock its separate historical GIS work.

## Tasks completed

- Set the application entry to the replacement scene; the player starts inside the room without an arrival or vehicle sequence.
- Added first-person WASD movement, collision bounds, interactable prompts and one-time object inspection.
- Added structured Arabic dialogue with English text, speaker IDs, priority/replay metadata, and subtitle fallback.
- Added a fictional disturbance/telephone sequence, Duty Officer and Young Airman interactions, the first assignment, objective updates, and corridor completion.
- Added synthesized placeholder sound effects and cleanup on scene unmount.
- Added scene state, navigation, dialogue, and behavior tests.
- Applied the user's visual-review corrections: moved the chairs beside the desk, moved the map from the doorway wall to a side wall, opened the corridor door leaf, removed the closed end wall, and extended the corridor through an open exit frame.
- Replaced the strong white focus frame with a subtle material-level glow pulse on the currently prompted NPC or inspectable prop. The target itself now brightens and fades without a separate outline; the young-airman focus state was visually checked in the browser.
- Removed hard shadow casting from room walls and the open door leaf to avoid the implausible interior wall shadow.
- Added a simplified hand-drawn Sinai outline and a few map strokes directly on the placeholder wall map. It is an illustrative sketch, not a historically verified period map.
- Redesigned the filing cabinets as narrower, shorter four-drawer steel-style units with drawer pulls and feet. Both now sit against the right wall with their drawer fronts facing the player; collision bounds match the rotated footprints.
- Fixed restart handling so resetting the scene remounts the player controller and restores the camera spawn. The completion overlay now disables pointer events on the canvas while preserving interaction with the overlay controls.
- Preserved the previous playable scene under `src/archive/game/chapters/chapter01/scenes/scene01-the-wait/`.

## Files created

- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsState.ts`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsDialogue.ts`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsNavigation.ts`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsAudio.ts`
- `docs/reports/CH01_SC01_IMPLEMENTATION_REPORT.md`
- `tests/scene01Operations.test.ts`

## Files modified

- `src/app/App.tsx` — new scene is the application entry.
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx` — visual layout and focused interaction feedback.
- `src/game/chapters/chapter01/chapter01FayidSpace.ts` — shared project-authored operations-building origin used for Chapter 01 continuity.
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsState.ts` — relocated map interaction target.
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/scene01OperationsNavigation.ts` — chair and resized filing-cabinet collision bounds.
- `tests/scene01Operations.test.ts` — side-wall map, chair/exit, and resized filing-cabinet collision bounds.
- `docs/MASTER_PLAN.md` — current scene implementation status and outstanding review items.
- `docs/DECISIONS.md` — replacement scene decision and archive status.

`docs/SPRINT_STATUS.md` was not changed during the Scene 01 implementation. Sprint 11 was later approved by the user on 2026-12-15 despite its historical-source and GIS requirements remaining unresolved.

## Historical integrity and placeholders

- The date is the requested provisional setting. No exact event time is shown.
- The room layout is a compact fictional reconstruction, not an authenticated Fayid floor plan.
- Dialogue, the reported attack, the call, NPC identities/actions and the human-scale assignment are fictional dramatic writing, not historical transcripts or orders.
- NPC geometry, furnishings, wall map, paperwork and synthesized audio are placeholders. No external assets or new packages were added for this scene.
- Final period references, asset licensing review, voice acting and historical review remain outstanding.

## Validation and actual results

| Validation | Result |
|---|---|
| `npm run type-check` (via `CONTROL-01 project checks`) | Passed. |
| `npm run lint` (via `CONTROL-01 project checks`) | Passed with 0 errors and 2 existing warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`. |
| `npm run test` as part of final `npm run check` | Passed: 29 files, 146 tests. This run also passed the previously timing-sensitive route-footprint test. |
| `npm run build` as part of final `npm run check` | Passed, including TypeScript. Vite reported the large-chunk warning (1,182.07 kB main JavaScript chunk). |
| Latest `npm run check` reruns after the focus-frame opacity adjustment | Type-check and lint passed (2 existing warnings). Test rerun 1: 145/146 passed; `fayidLayout.test.ts` timed out at 5 seconds. Test rerun 2: 144/146 passed; that same test and one `scene01GroundField.test.ts` test timed out at 5 seconds. `scene01Operations.test.ts` passed all 6 tests in both runs. These are execution-timeout failures; no assertion failure was reported. |
| Latest `npm run build` | Passed: TypeScript and Vite production build. Main JavaScript chunk is 1,182.07 kB and triggers the existing large-chunk warning. |
| Latest `npm run test` after the visual changes | Passed: 29 files, 146 tests, including all 6 `scene01Operations.test.ts` tests. |
| Latest `npm run build` after the final visual changes | Passed: TypeScript and Vite production build. Main JavaScript chunk is 1,181.85 kB; Vite reports its existing large-chunk warning. |
| `npm run lint` after the visual changes | Passed with 0 errors and the same 2 existing warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`. |
| Browser visual review | Confirmed the map's line-art peninsula, redesigned cabinet, open doorway/corridor, removal of the bright outline, and a subtle material pulse on the currently targeted Young Airman. Room walls and the open door leaf no longer cast the hard shadows shown in the feedback image. |
| Latest cabinet-orientation validation | Browser review confirmed both cabinets' drawer fronts face into the room/player and their backs sit against the right wall. `npm run test` passed 29 files/146 tests, including the updated cabinet collision checks. `npm run build` passed; the main JavaScript chunk is 1,181.87 kB and retains Vite's large-chunk warning. |
| Gameplay walkthrough | Verified scene start, movement, Arabic opening dialogue, telephone exchange, objective progression and assignment dialogue in the browser. A previous walkthrough reached the completion screen. |
| Restart after latest code correction | Not fully re-verified in the browser. The previous mouse click was intercepted before the pointer-events correction; keyboard activation reset state but exposed that the camera did not reset. Camera remount/spawn reset is now implemented, but a full mouse-driven replay remains required. |

Additional runtime notices observed: the browser refused pointer lock and the scene displayed its retry message; Three.js reported its existing `THREE.Clock` and `PCFSoftShadowMap` deprecation notices. No test claim is made for visual correctness, frame rate or historical accuracy.

## Chapter 01 continuity update

Scene 01 now embeds the existing `FayidAirBase` environment and uses the shared operations-building coordinates defined in `chapter01FayidSpace.ts`. Scene 02 begins at the same authored exit location. This establishes playable continuity between scenes; it does not assert surveyed historical coordinates. Scene 02's revised code and its separate validation status are documented in `CH01_SC02_IMPLEMENTATION_REPORT.md`.

## Known limitations and manual review

1. Replay the scene from start to completion and click **إعادة المشهد** with a mouse. Confirm the player returns to the starting room and can move/interact again.
2. Review room geometry, NPC placement, prop readability, subtitle contrast and the corridor transition in the browser.
3. Replace placeholders only after historical references and asset rights are verified.
4. The route-footprint test has timed out in some earlier parallel runs but passed in the latest full test run; continue monitoring its runtime.
5. Complete Fayid-specific historical research before presenting the reconstruction as an exact location or its events as documented fact.

The scene stops at its corridor ending; no later scene is started. Sprint 11 was later approved despite its separate historical-source and GIS gaps.
