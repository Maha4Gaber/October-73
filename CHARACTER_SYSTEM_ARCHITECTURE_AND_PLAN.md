# OCTOBER 73 — Character System Architecture and Plan

## Status and scope

This document records the shared runtime architecture and current integration of the user-provided Egyptian soldier and officer models. The active Chapter 01 Scene 01 and Scene 02 named NPCs and shared Fayid NPC population use the centralized visual system. Existing identity, dialogue, movement, interaction, collision, camera, and scene-flow ownership remains in the gameplay systems.

The character-asset production roadmap in [`files/SOLDIER_CHARACTER_MASTER_PLAN.md`](files/SOLDIER_CHARACTER_MASTER_PLAN.md) remains a separate, 14-sprint production plan. This document connects its export requirements to the game runtime without starting or approving a character-production sprint.

## Existing project findings

- The active application currently hosts Chapter 01 Scene 01, Scene 02, and a neutral Scene 03 handoff. Scene 03 has no playable character implementation yet.
- Scene 01 and Scene 02 keep their existing `FayidNpcCharacter` actor/controller interface, now backed by the shared GLB renderer. The Fayid NPC population retains its own roster, movement/state logic, carried props, and L0/L1/L2 distance tiers.
- Scene actor identity, dialogue, interactions, movement, collision, and scene progression are owned by the existing scene/NPC code. They must remain independent of the selected visual model.
- The player camera is first-person. There is no established third-person character-follow system or player-body renderer to preserve.
- `FayidAircraftModel` and `FayidAlternativeDressing` use React Three Fiber's cached `useLoader` pattern and clone static scenes. `src/world/assets/glbAsset.ts` is a separate direct-loader path with explicit asset disposal; its disposal helper must not be used on shared cached character resources.
- `src/character-test/CharacterTestPage.tsx` is an isolated runtime inspection viewer for both supplied models; it uses the same centralized loader/model component as gameplay.
- `docs/PROJECT_BRIEF.md` is absent. Existing game scope and scene requirements are recorded in `docs/MASTER_PLAN.md`, `docs/DECISIONS.md`, and the Chapter 01 scene specifications.
- The two GLBs are in `public/assets/models/Characters/` (capital `C`), and the registry uses the same case in its URLs. Both loaded successfully in the browser through Vite. Production build verification remains blocked by unrelated pre-existing TypeScript errors; verify exact path case again in deployment CI.

## Local model inspection

Static GLB metadata was followed by runtime loading through the game's React Three Fiber `useLoader(GLTFLoader)` path and visual browser inspection in the dedicated viewer and active scenes.

| Asset | Runtime structural findings | Embedded content | Animation names | Remaining verification |
|---|---|---|---|---|
| `egyptian_soldier.glb` | 11,461,612 bytes; one mesh and one skinned mesh; 46/46 bones; runtime height 1.900 m, normalized to 1.75 m (scale 0.921); ground offset 0.000 m. | One material; three embedded images/textures. | `Running` (0.633 s), `Walking` (1.033 s), `Agree_Gesture` (13.000 s), `Alert` (4.000 s), `Arise` (1.833 s), `BeHit_FlyUp` (1.500 s), `Casual_Walk` (4.167 s), `Dead` (2.967 s), `RunFast` (0.467 s), `Unsteady_Walk` (2.967 s). No named idle or general turn. | Foot-slide amount, animation quality, sustained gameplay root-motion behavior, and scene-date uniform/equipment suitability. |
| `egyptian_officer.glb` | 6,360,968 bytes; one mesh and one skinned mesh; 65/65 bones; runtime height 1.750 m, scale 1.000; ground offset -0.000 m. | One material; one embedded image/texture. | `Casual_Walk` (4.167 s), `Cautious_Crouch_Walk_Forward` (1.125 s), `Crouch_and_Step_Back` (2.667 s), `Hit_Reaction` (1.625 s), `Idle` (4.000 s), `Lean_Forward_Sprint` (0.542 s), `Rifle_Aim_Turn_Right` (1.792 s), `Run_02` (0.667 s), `Sneaky_Walk` (2.833 s), `Standing_Reload` (3.292 s). | Foot-slide amount, sustained gameplay root-motion behavior, suitability of the weapon-specific turn clip, and scene-date uniform/equipment suitability. |

All 10 clips on each asset loaded and their track targets resolved against that asset's own hierarchy; every clip includes a `mixamorigHips.position` track reported as a root-translation candidate. This runtime target check does not prove that the clips deform every joint well or eliminate foot sliding. The game's movement root remains independently controlled; no clip is retargeted between rigs. The soldier's lack of an idle clip is handled as a static bind pose, not fabricated animation.

## Implemented shared architecture

Keep the existing scene and NPC systems as the owners of character identity and behavior. Add a reusable visual/model layer under `src/game/characters/` and adapt the existing renderer to consume it:

```text
Scene actor data
  identity, rank, dialogue, behavior, gameplay role, visualCategory
          |
Existing FayidNpcCharacter / FayidNpcPopulation
  placement, state, movement, interaction, collision, LOD
          |
CharacterFactory(visualCategory)
          |
CharacterRegistry -> CharacterModel -> CharacterAnimation
          |
Cached GLTF source -> SkeletonUtils.clone per animated actor
```

### Module responsibilities

- `characterTypes.ts`: shared visual-category and animation-action types. Keep identity/rank/behavior types in the owning game/NPC domain where they already belong.
- `CharacterRegistry.ts`: the two model URLs and model-specific clip metadata. Resolve URLs using the app base path; keep only one canonical URL per asset.
- `CharacterModel.tsx`: load a model through the established cached R3F loader path, preserve the original GLTF hierarchy/materials, and render an independently bound rig clone.
- `CharacterAnimation.ts`: map supported game actions to exact clip names for each model, own the per-instance mixer, cross-fade only between available clips, and report missing actions rather than inventing fallback animation.
- `CharacterFactory.ts`: choose only the visual model for an explicit `visualCategory`. It must not infer a character's identity, rank, dialogue, or historical status from a filename.

The registry distinguishes `soldier` and `officer` as visual categories. The 42-entry roster carries the result of a centralized role-to-category mapping, and every named `FayidNpcCharacter` caller supplies its category explicitly. Actor IDs, dialogue keys, rank/identity, behavior, and gameplay role remain separate; no filename or category default determines a named actor's identity.

### Loading, cloning, animation, and cleanup

1. Reuse the repository's R3F loader cache so each source GLB is loaded once per URL.
2. Keep the cached source scene immutable. Use `SkeletonUtils.clone` for each separately animated rig so cloned skinned meshes have correctly rebound bones.
3. Give each animated clone one `AnimationMixer`; advance it from the R3F frame loop with frame delta. On unmount, stop its actions and uncache its root.
4. Do not dispose shared cached source geometry, materials, or textures when one actor unmounts. Use an explicit shared-asset lifetime policy; do not call the direct-loader `disposeGlbAsset` helper on a cached character source.
5. Keep actor root position/rotation under the existing movement and scene systems. Before using walk/run clips, determine whether they contain root motion; do not apply clip root translation on top of controller movement.
6. Preserve model hierarchy and materials. Make scale/orientation/ground adjustments at a documented wrapper/root transform rather than modifying the original GLB.

## Scene and camera integration

1. The shared visual layer replaces the former procedural human bodies in the 42-entry Fayid population and the 11 named Scene 01/02 NPC placements. Existing actor IDs, positions, motion inputs, interaction ownership, carried props, and scene flow remain in the gameplay layer.
2. Scene 03 is a neutral handoff without playable characters; later scenes can use `CharacterFactory` and the registry without creating another loader.
3. Existing L0/L1/L2 tier decisions are preserved. L0/L1 receive per-instance mixers; L2 clones the GLB rig without a mixer. L2 still renders the full model; no derived low-poly LOD asset was created.
4. The first-person camera and player movement were not changed. The player body is not rendered by the existing first-person system, so player self-occlusion was not applicable. NPC visibility and shadows were inspected in the two active scenes. No third-person system exists to test, and no first-person arms asset was identified.

### Historical and narrative gate

The user's character-production plan targets a 1973 infantry character. The active Chapter 01 Scene 01 specification places its scene on 5 June 1967, and Scene 02 continues that Chapter 01 storyline. The generic soldier/officer models therefore must not be assigned to those scenes as historically accurate uniforms until their appearance is reviewed against the relevant scene date and evidence. This does not change the approved narrative or prevent implementation of the reusable visual architecture.

The named officer model is a generic visual category, not an authenticated likeness of any named historical person. Character names, ranks, dialogue, and historical claims remain scene data and require their own evidence review.

## Licensing and asset handling

The user identifies both files as original models created using Meshy AI. The exact generation account/plan and applicable commercial-use, modification, redistribution, and attribution terms are not yet documented. Their licence status is therefore **BLOCKED for production distribution** until the applicable terms are verified and recorded in [`docs/ASSET_REGISTER.md`](docs/ASSET_REGISTER.md). The source GLBs are preserved and have not been edited or relocated.

## Validation plan for the implementation phase

- Loader: load each URL through the app's GLTFLoader path; fail visibly on errors; check embedded images/materials and browser console.
- Rig: inspect skeleton bone count and hierarchy at runtime; verify skin binding and deformation by playing each clip. Static node-index checks are not a deformation test.
- Fit: measure the runtime bounding box, confirm ground contact, expected forward direction, scene scale, and wrapper transform in a human-reviewed viewer.
- Animation: test available idle/walk/run/turn/react actions where clips exist; verify cross-fades, mixer count, root motion, foot sliding, and repeated mount/unmount. Report unsupported actions explicitly; the soldier has no named idle clip.
- Gameplay: compare before/after transforms and verify interactions, movement, collision, dialogue, NPC paths, scene restarts, audio ownership, and objective progression in both active scenes.
- Camera/cinematics: check first-person occlusion and representative wide, medium, close-up, and transition shots. No existing third-person feature is available to test.
- Performance/lifecycle: profile representative nearby and distant actor counts, skinning, shadows, draw calls, frame time, and memory over scene switches/restarts. Verify no duplicate mixers or disposed shared resources.
- Historical review: check scene-date clothing and equipment against documented sources before marking a model accepted for that scene.
- Build/path: verify exact filename case in a production build on a case-sensitive environment.

## Current validation status and limitations

- Browser GLTFLoader/runtime inspection: both models loaded, produced 46/46 and 65/65 bones, one skinned mesh each, 3 and 1 textures, and 10 clips each with no unresolved track targets.
- Browser visual review: actual models rendered in the character viewer and Scene 01/Scene 02; four independent clones animated together in the viewer. Scene 01 and Scene 02 screenshots are saved under `docs/reports/CH01_CHARACTER_SCENE0*_VISUAL.png`.
- Browser repeat-use review: Scene 02 was directly selected and restarted three times; one canvas and one health panel remained. A clean reload followed a transient HMR error during the required-prop code update; the clean-load scene test produced only existing Three.js deprecation warnings.
- Automated tests: 31 files / 158 tests passed before the final explicit `visualCategory` call-site tightening and character-viewer fallback adjustment. A post-adjustment rerun was attempted but the VS Code task runner reported no terminal; VS Code test discovery found no matching Vitest test items.
- ESLint: last full run had 0 errors and 2 pre-existing warnings, before the final call-site tightening.
- TypeScript and production build: **blocked** by five existing errors in `Scene02FirstStrike.tsx`, `scene02Survival.ts`, and `tests/scene02FirstStrike.test.ts`; Vite bundling did not run. These errors are unrelated to the character integration and were not altered.
- Performance profiling, longer gameplay walkthrough, dialogue completion, measurable foot sliding, memory profiling, and historical/rights review remain outstanding. Meshy terms remain **BLOCKED for production distribution**; the models' 1973 design target is not historically verified for Chapter 01's 1967 setting.

## Related project records

- Game roadmap: [`docs/MASTER_PLAN.md`](docs/MASTER_PLAN.md)
- Decisions and date-suitability gate: [`docs/DECISIONS.md`](docs/DECISIONS.md)
- Asset provenance/licence record: [`docs/ASSET_REGISTER.md`](docs/ASSET_REGISTER.md)
- Character production roadmap: [`files/SOLDIER_CHARACTER_MASTER_PLAN.md`](files/SOLDIER_CHARACTER_MASTER_PLAN.md)
- Asset-folder notes: [`public/assets/models/Characters/README.md`](public/assets/models/Characters/README.md)
