# Character Models Integration and Test Report

## Result

The shared character system is implemented and connected to the active Chapter 01 Scene 01 and Scene 02 NPCs and the Fayid NPC population. It reuses the existing NPC behavior and scene architecture; it does not replace the first-person player controller or create a third-person system.

The integration is not production-approved: automated checks were not rerun after the final call-site refinement, the production build is blocked by pre-existing TypeScript errors, performance and extended gameplay were not measured, historical fit is unverified, and the supplied Meshy AI licence terms remain undocumented.

## Assets and runtime inspection

The original GLBs remain unchanged at the repository's actual case-sensitive paths:

- `public/assets/models/Characters/egyptian_soldier.glb`
- `public/assets/models/Characters/egyptian_officer.glb`

The registry uses the same uppercase `Characters` spelling. No duplicate lowercase asset directory was created.

| Model | GLTFLoader result | Runtime rig/materials | Runtime fit | Embedded clips and mapping |
|---|---|---|---|---|
| Soldier | Loaded successfully | 1 mesh, 1 skinned mesh, 46/46 bones, 1 material, 3 textures | Raw height 1.900 m; scale 0.921 to 1.75 m; ground offset 0.000 m; yaw offset 0 | `Walking` (1.033 s) -> walk; `Running` (0.633 s) -> run; `Agree_Gesture` (13.000 s) -> gesture; `BeHit_FlyUp` (1.500 s) -> hit. No named idle or generic turn clip. Idle holds the bind pose. |
| Officer | Loaded successfully | 1 mesh, 1 skinned mesh, 65/65 bones, 1 material, 1 texture | Raw height 1.750 m; scale 1.000; ground offset -0.000 m; yaw offset 0 | `Idle` (4.000 s) -> idle; `Casual_Walk` (4.167 s) -> walk; `Run_02` (0.667 s) -> run; `Hit_Reaction` (1.625 s) -> hit. `Rifle_Aim_Turn_Right` is not used as a generic turn. |

All embedded clips loaded for their own model, and the runtime inspector found no unresolved track targets. Both hierarchies have `mixamorigHips` as the root, with spine, head, bilateral arm/hand/finger and leg/foot branches. The officer includes a `Spine1` branch and `headfront`; the soldier has additional `Bone_*` helper joints. The rigs are kept separate and clips are not retargeted between them.

Every embedded clip reports a `mixamorigHips.position` track. This is a root-translation candidate, not proof of correct root motion or foot contact. The game controller owns actor-root movement; the animation controller does not move that gameplay root. The viewer displayed textured bind poses and animations. Both models render at a 1.75 m target height with their feet at the ground bounds.

### Animation limitations

- The soldier has no authored idle or generic turn clip; idle is a static bind pose, and a turn request has no compatible mapped animation.
- The officer has `Idle`; its weapon-specific `Rifle_Aim_Turn_Right` remains unmapped as a generic turn.
- Existing `talk`, `work`, `radio`, `sit`, and aircraft look-up cues do not have a corresponding model-specific mapping in the current controller. In particular, the injured/sitting NPC can appear in the model's standing bind pose. Dialogue/gameplay state is retained, but the prior procedural pose gestures are not reproduced.
- No custom animation was invented. Foot sliding, joint-weight quality, and long-duration root-motion behavior have not been independently measured.

## Architecture and scene coverage

The shared system is in `src/game/characters/`:

- `characterTypes.ts` defines visual categories, supported actions, asset reports, and transforms.
- `CharacterRegistry.ts` contains the exact asset URLs, 1.75 m target heights, clip maps, hierarchy/track inspection, and runtime reports.
- `CharacterModel.tsx` uses cached `useLoader(GLTFLoader)`, clones rigged scenes with `SkeletonUtils.clone`, preserves cached source resources, applies wrapper transforms, and mounts the animation runner.
- `CharacterAnimation.ts` gives each animated clone its own `AnimationMixer`, crossfades supported actions, advances it from R3F frames, and stops/uncaches it on cleanup.
- `CharacterFactory.tsx` is the reusable visual entry point and reports load failures visibly.

Every named Scene 01/02 character call site supplies `visualCategory` independently of identity and dialogue. Each roster record carries a category from the centralized role-to-category table. Existing actor IDs, positions, state inputs, scene flow, interactions, and carried props remain in their owning systems.

| Scene/system | Integrated actor definitions | Result |
|---|---:|---|
| Chapter 01 Scene 01 | 2 named NPCs | Duty officer uses officer visual; young airman uses soldier visual. |
| Chapter 01 Scene 02 | 9 named NPCs | Named officers use officer visual; injured/helper/radio/outside/regroup personnel use soldier visual. |
| Fayid NPC population | 42 roster entries | 2 officer and 40 soldier visuals; original roster IDs, positions, movement paths, roles, props, and LOD thresholds remain. |
| Total data placements | 53 | 5 officer and 48 soldier definitions across the roster and two active scenes. At runtime the 42-entry population is shared with the active scene's named actors; these totals are not the number simultaneously on screen. |
| Scene 03 | 0 | Still a neutral, non-playable handoff; no fictional scene was added. |

No human primitive placeholder remains in the active shared NPC renderer. The archived Scene 01 source still compiles and its two actor call sites explicitly select the soldier visual; it is not part of the active scene count.

## Performance and lifecycle

- `useLoader` shares the source GLTF per URL; cloned skeletons are independent while geometry/material resources remain shared.
- Each animated clone owns one mixer. L2 clones skip animation mixers, but still render the full GLB mesh. No asset-derived simplified LOD was created.
- The models contain 8,714 soldier triangles and 15,782 officer triangles from the static asset inspection. With 42 roster entries mounted and additional named scene actors, draw-call and skinning cost may be material.
- A four-instance viewer test showed two soldiers and two officers animating together. The existing clone unit test verified independent skeleton/bone objects with shared geometry/materials before the final UI/explicit-category refinement.
- Repeated Scene 02 remount checks kept one canvas and one health panel. This is not a memory profile and does not prove that no GPU resources or mixers leak over extended sessions.
- No instancing, mesh merging, frame-time benchmark, or memory profiling was performed.

## Automated and runtime checks

| Check | Result |
|---|---|
| `CONTROL-01 tests` (`npm run test`) | Passed 31 test files / 158 tests before the final explicit `visualCategory` call-site refinement and character-viewer fallback adjustment. The repository test task could not be rerun afterward because the task runner reported no terminal; VS Code test discovery found no matching Vitest test items. |
| `CONTROL-01 lint` (`npm run lint`) | Last full run: 0 errors, 2 existing warnings in `src/world/TerrainPrototype.tsx` and `src/world/fayid/FayidAirBase.tsx`. Run preceded the final call-site refinement. |
| `CONTROL-01 project checks` (`npm run check`) | Failed at TypeScript before lint/tests/build: five errors in existing Scene 02 code: `Scene02FirstStrike.tsx` (health inferred as literal `100`), `scene02Survival.ts` (literal comparison and tuple spread), and `tests/scene02FirstStrike.test.ts` (literal `15` parameter). Those lines were not changed here; a clean baseline was not established. |
| `CONTROL-01 production build` (`npm run build`) | Blocked by the same TypeScript errors; Vite production bundling did not run. |
| Browser asset inspection | Both GLBs loaded through the shared loader; skeleton counts, materials/textures, clips, durations, hierarchy, track resolution, bounds, and normalization were displayed in the inspector. |
| Browser multi-instance animation | Four independent models displayed together: two soldiers using walk/run and two officers using walk/run. |
| Scene 01 / Scene 02 visual review | Actual character models were visible in the existing scenes. Screenshots are saved below. No gameplay or environment redesign was performed. |
| Play All / direct testing | Play All mode and direct Scene 02 selection both opened; direct Scene 02 was restarted twice after the final explicit-category refinement. One canvas and one health panel remained. A prior three-restart check also passed. |
| Console | Clean browser reloads showed no character load/page errors. Existing Three.js `Clock` and `PCFSoftShadowMap` deprecation warnings remain. A transient HMR unmount/undefined-category error occurred while live modules updated; a clean reload resolved it, and the updated scene call sites were then verified in the browser. |

Screenshots:

- [Scene 01 character view](docs/reports/CH01_CHARACTER_SCENE01_VISUAL.png)
- [Scene 02 character view](docs/reports/CH01_CHARACTER_SCENE02_VISUAL.png)

The screenshots show real GLB characters in the existing game environments. They do not establish full gameplay completion, cinematic close-ups, collision correctness, or performance.

## Files changed

### Runtime and tests

- Added `src/game/characters/characterTypes.ts`
- Added `src/game/characters/CharacterRegistry.ts`
- Added `src/game/characters/CharacterModel.tsx`
- Added `src/game/characters/CharacterAnimation.ts`
- Added `src/game/characters/CharacterFactory.tsx`
- Modified `src/world/fayid/FayidNpcRoster.ts`
- Modified `src/world/fayid/FayidNpcPopulation.tsx`
- Modified `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`
- Modified `src/game/chapters/chapter01/scenes/scene02-first-strike/Scene02FirstStrike.tsx`
- Modified `src/archive/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx` for explicit category typing only
- Modified `src/character-test/CharacterTestPage.tsx` and `src/character-test/character-test.css`
- Added `tests/characterSystem.test.ts`; modified `tests/fayidNpcPopulation.test.ts`

### Documentation and visual evidence

- Updated `CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md`
- Updated `docs/MASTER_PLAN.md`, `docs/DECISIONS.md`, `docs/ASSET_REGISTER.md`
- Updated `files/SOLDIER_CHARACTER_MASTER_PLAN.md`
- Updated `public/assets/models/Characters/README.md`
- Added `docs/reports/CH01_CHARACTER_SCENE01_VISUAL.png`
- Added `docs/reports/CH01_CHARACTER_SCENE02_VISUAL.png`

## Outstanding review and next steps

1. Resolve the five reported Scene 02 TypeScript errors in their owning task, then rerun the full project check and production build. They were not changed as part of this character integration.
2. Rerun tests and lint after the final code refinements.
3. Review the 1967 scene use against the models' 1973 production target; record evidence before claiming historical fit.
4. Verify Meshy account/plan commercial, modification, redistribution, and attribution terms. Until recorded, production distribution remains **BLOCKED**.
5. Add or select compatible authored idle, sitting, talking/look-up, and general-turn clips if those poses are required. Do not substitute invented animation.
6. Measure foot sliding/root motion and profile frame time, draw calls, skinning, GPU memory, and repeated scene remounts with representative NPC counts.
7. Walk through both objectives, dialogue, interactions, collisions, and scene transitions. Scene 03 is not implemented, and no third-person camera exists to test.

## Status

**Integrated and browser-inspected; awaiting automated revalidation, build repair, historical/licence review, performance profiling, and gameplay review.** No sprint approval status was changed.
