# Chapter 01 Scene 02 — Visual and Gameplay Improvements

## Summary

Scene 02 now shares the project's selected modern Fayid environment with Scene 01, uses existing aircraft assets, stages multiple smoke effects, updates objectives and outdoor navigation from gameplay state, and provides direct scene selection for testing. Scene 03 remains a disabled selector option and a neutral handoff because its gameplay is not implemented.

The scene layout is an authored fictional alternative, not a surveyed or historically verified Fayid Airbase map. The aircraft, cinematic staging, dialogue, and effects are visual dramatization, not evidence of specific historical aircraft or attack tactics.

## Environment and visual changes

- Selected and reused `FayidAlternativeWorld` from `src/world/fayid/FayidAlternativePreview.tsx`, following the project decision recorded in `docs/DECISIONS.md`. Scene 01 and Scene 02 share this world and the same operations-building entry/exit coordinates; no second airport was added.
- Added `src/world/fayid/Chapter01FayidEnvironment.tsx` as the shared gameplay wrapper for the alternative world, its desert backdrop, daylight and dust. Building wall texture maps are disabled in this gameplay wrapper only; building geometry, openings and materials remain.
- Added shared `src/world/fayid/FayidRenderSettings.ts` using AgX tone mapping, sRGB output and exposure 1.08. Scene 01, Scene 02 and the alternative preview use these shared renderer settings.
- Added `src/world/fayid/FayidAircraftModel.tsx` to normalize and render the existing `assets/models/vehicles/mig21.glb` asset. It is an unmarked visual stand-in; the scene does not claim that it depicts a verified attacking aircraft.
- Scene 02 uses three varied smoke sources through the existing `ParticleEmitter` effect system. Their density, size, lifetime, height and spread vary, and they are introduced with the attack event rather than as a permanent screen overlay.
- `Scene01Operations.tsx` shortens the custom corridor floor, walls and ceiling so they terminate at the existing north door rather than extending outside the building. A browser screenshot after this edit showed Scene 02 outdoors without the previously observed external corridor walls. The corridor itself was not directly traversed during visual review.

## Gameplay flow, objectives and navigation

- Scene 02 retains the revised outdoor opening, aircraft audio/reaction, look-up-gated cinematic, return to the operations building, injured-soldier interaction, communications failure and radio interaction, return outside, regroup, dialogue and Scene 03 handoff.
- The objective HUD shows the active Arabic task. Scene state and required interactions/locations advance objectives; the radio interaction is required before return travel. The order avoids prompting for a later interaction before its story step.
- The compass-style waypoint targets the current outdoor destination and is hidden indoors. It is guidance rather than an indoor route line.
- The cinematic pauses movement while it runs, preserves camera position, and restores the player's starting orientation afterwards. The player can look while waiting for the reveal trigger.
- The existing aircraft and smoke are not claimed as historically exact assets or tactics. Scene 02 dialogue remains fictional dramatization.

## Scene selector and audio lifecycle

- `src/app/App.tsx` defaults to **Play All Scenes** and automatically advances Scene 01 into Scene 02 in that mode.
- The compact selector can launch or restart Scene 01 or Scene 02 directly with a fresh run key and Scene 02 audio instance. Scene 03 is visibly listed but disabled until implemented.
- Audio ownership is centralized in `App`: starting another run, completing Scene 02, or unmounting disposes the current audio once. Scene 02 no longer disposes the same instance during both component cleanup and regroup/completion. The duplicate owner/cleanup path, made more visible by React StrictMode effect replay and stale activation on replay, is removed.

## Files created

- `src/world/fayid/Chapter01FayidEnvironment.tsx`
- `src/world/fayid/FayidRenderSettings.ts`
- `src/world/fayid/FayidAircraftModel.tsx`
- `docs/reports/CH01_SC02_VISUAL_AND_GAMEPLAY_IMPROVEMENTS_REPORT.md`

## Files modified

- `src/game/chapters/chapter01/chapter01FayidSpace.ts`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/Scene02FirstStrike.tsx`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeState.ts`
- `src/app/App.tsx`
- `src/world/fayid/FayidAlternativePreview.tsx`
- `tests/scene02FirstStrike.test.ts`
- `docs/DECISIONS.md`
- `docs/reports/CH01_SC02_IMPLEMENTATION_REPORT.md` (marked as superseded by this report)

## Validation and visual review

The prior full validation run, completed before the final corridor geometry adjustment, reported:

| Check | Result |
|---|---|
| TypeScript (`npm run type-check`) | Passed |
| ESLint (`npm run lint`) | Passed with two existing warnings in `src/world/TerrainPrototype.tsx:251` and `src/world/fayid/FayidAirBase.tsx:554` |
| Tests (`npm run test`) | Passed: 30 files, 152 tests |
| Production build (`npm run build`) | Passed; Vite reported the existing large-chunk warning |

After the corridor geometry adjustment, a fresh `npm.cmd run check` was attempted but the command runner could not resume its child process (`OpenThread failed: Access is denied`). Therefore, the latest edit has not received a fresh full automated check, and the earlier results do not validate that final geometry change.

The equivalent `CONTROL-01 project checks` VS Code task was also attempted, but could not start because no terminal was available.

Browser review was completed at the local preview:

- Verified the default Play All selector and directly selected Scene 02.
- Confirmed the Scene 02 startup objective and outdoor starting view.
- The refreshed Scene 02 screenshot showed an outdoor airbase view without the previously observed corridor walls.
- Did not complete a full playthrough, directly traverse the Scene 01 corridor, or visually inspect the cinematic, aircraft pass, smoke event, indoor waypoint suppression, radio sequence, regroup, Scene 02 replay, or automatic Play All transition. Those behaviors are implemented/test-covered where noted, but are not claimed as manually verified here.

## Remaining limitations

- Scene 03 gameplay is not implemented; its selector entry remains disabled and Scene 02 ends at a neutral handoff.
- The alternative airport layout, building details, cinematic motion and impact staging are fictional scene construction, not a historically verified map or tactical reconstruction.
- The MiG-21 model is only a generic visual stand-in in this scene. The model's presence does not identify the historical attacking aircraft.
- The latest corridor geometry edit still needs a fresh automated check and direct in-game visual traversal.
- Full runtime/browser verification of the full Scene 02 flow remains outstanding.
