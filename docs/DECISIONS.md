# Project Decisions

## Sprint 09 SC01 visuals and controls

- The user selected `docs/MASTER_PLAN.md` as the applicable game roadmap and requested that the SC01 visual/control improvements be added to Sprint 09, preserving its existing historical-structure research.
- Sprint input: hold `Shift` with a movement key to sprint; increase normal walking speed slightly.
- Mouse look: click the game canvas once to capture the pointer, use `Escape` to release it, and display a retryable error if the browser refuses capture.
- Keep the feature within the existing React Three Fiber/Three.js dependencies. Any new texture must have a verified license and an asset-register entry before use.
- Texture and sky choices are artistic reconstruction, not historical evidence.

## Updated SC01 visual direction

- The user changed the sky preference from authored 3D cloud puffs to a sky-only Poly Haven Qwantani Sunset Pure Sky HDRI. The active SC01 scene uses that HDRI for the background/environment while retaining its warm haze and directional sunlight; procedural cloud puffs are not rendered.
- Use Poly Haven Sand 01 PBR at its published 1.5 m tile scale for fine ground detail. Blend broad-scale color from the already registered Dirt Aerial 03 map; keep the runway, apron, and road surfaces distinct.
- Use the user-provided Poly Haven Plaster Brick 01 PBR maps only on exterior plaster/masonry walls. Its damp/moss detail is an art asset, not historical evidence; inspect the result for fit with the dry visual target.
- The game-specific work follows the previously user-selected `docs/MASTER_PLAN.md`. `files/SOLDIER_CHARACTER_MASTER_PLAN.md` is a separate character-asset pipeline and its Sprint 09 is not this game-environment task. `docs/PROJECT_BRIEF.md` was absent at the time of this decision; the later brief summarizes documented decisions and does not replace their sources.

## Sprint 09 follow-up visual feedback

- Use the Dirt Aerial 03 diffuse map once across the SC01 terrain. Keep Sand 01 normal/roughness as detail maps; the sky HDRI is not a ground texture.
- Remove the extra sand color multiplier and terrain vertex-color tint from the SC01 ground material. Do not add a scene-wide color-grade pass; retain scene lighting and atmosphere.
- Keep roofs visible during interior views. Accessible doors show an Arabic `E` prompt and toggle open/closed; closed doors block movement through their doorway.
- The user confirmed `jeep.glb` as Poly Pizza's [Humvee by madtrollstudio](https://poly.pizza/m/Ebryot9iKM), listed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). The scene details and asset registers provide the required creator/source/license attribution. Use this same model in both on-foot and seated first-person views; its single low-poly mesh has limited cabin detail and no animated door, and is not a period-verified vehicle.
- The initial scene loading fallback used a dark navy page background that appeared before terrain and model assets finished loading. Match the loading background to the scene's warm HDRI fallback; keep the separate end-of-story fade because it is an intentional narrative transition, not a scene-wide color grade.

## SC01 MP4 recording

- Since the scene had no existing recorder, add an in-game control that uses browser screen sharing and `MediaRecorder` to capture a selected game tab/window and download an MP4.
- Use only browser-supported MP4 MIME types; never rename WebM data or silently use a different format. Surface screen-share denial, unsupported capture, and recording failures.
- Request shared audio where supported; the user must enable tab/window audio in the browser's share dialog when available. No dependencies or server-side conversion are needed.
- Keep this as a Sprint 09 follow-up; it does not close historical research or visual review.

## Sprint 09 approval

- On 2026-12-13 the user explicitly approved Sprint 09 and requested Sprint 10 after being informed that historical research, visual review, and MP4 browser verification remained open. These items remain unresolved and approval does not constitute historical or technical validation.
- The user confirmed that `docs/sprint-reports/SPRINT-09.md` accurately describes the seated vehicle: the same Humvee model is rendered around the player, with limited cabin detail. The older `docs/reports/SPRINT_09_REPORT.md` exterior-only description was corrected; visual review and historical limitations remain.

## Sprint 10 pipeline example

- The game roadmap permits a generic prop when historical landmark geometry is unverified. Use a separate working copy of the previously reviewed fictional earth-bank blockout for an isolated Blender/GLB pipeline review; do not place it on the map or describe it as a 1973 structure.
- The project-created source has no assigned redistribution licence. Local technical review is permitted, but external redistribution is blocked until rights are decided and recorded.

## Sprint 11 route provenance

- Review the existing project-authored Fayid layout as fictional, with source ID `SC01-FICTIONAL-PLAN`. Its local metre coordinates are not surveyed historical positions, and its JSON export is not a georeferenced GIS layer.
- Do not trace historical roads from the operational overview or the coarse Landsat imagery. Historical digitization and alignment remain blocked until an appropriate dated source and its rights and registration are verified.

## Independent fictional airbase comparison

- On 2026-12-13 the user selected the fictional alternative and requested that SC01 gameplay and events be integrated into it, while retaining the original scene separately. This selection does not approve Sprint 11.
- `#fayid-alternative` is currently an orbit-only visual prototype, not yet integrated with SC01, a historical reconstruction, an operational airfield design, or a safety assessment. It uses new local coordinates and routes and reuses the existing building models, wall/ground textures and CC0 MiG-21 model. The user-provided illustration is a visual reference only and has not been embedded; its provenance and reuse rights remain unverified.
- Its distant lake and desert relief are illustrative geometry, not the existing GIS terrain or a geographically registered shoreline. The alternative does not yet include walking, gameplay, collision, aircraft movement, detailed vehicle parking, or validated vehicle turning/aircraft clearances. Separation from fuel is visual only, not a demonstrated safety distance. Visual fidelity and label legibility require user review.
- In development, hot module replacement while the 3D labels were mounted produced React unmount errors. A fresh load, facility selection and navigation to the existing greybox were checked separately; hot-reload stability remains unverified.
- This comparison does not approve Sprint 11, resolve its historical-source blocker, or authorize Sprint 12.

## Alternative environment-detail follow-up

- The user approved the preceding entrance-road adjustments and requested details around the alternative facilities based on the supplied fictional illustration. This does not select or approve the entire alternative over the existing scene.
- The initial detail pass reuses the already registered CC0 lawn-tuft model, tinted dry and placed away from the alternative routes, airfield surfaces and structures. Project-authored illustrative crates, drums, entrance sandbags, two water tanks and an open-sided fuel-area boundary are also added; their shapes and locations are not historical evidence or an engineering safety design.
- The existing grass is a short lawn model, not an authentic desert species; it is a provisional visual substitute.
- Direct downloads initially returned HTTP 403; the user subsequently provided the original Date Palm Tree GLB and Rock 07 and Island Tree 02 archives. Their original files are preserved under `research/assets/fayid-alternative/raw/` as well as in the user's Downloads.
- The alternative now uses Mint's generated [Date Palm Tree](https://mint.gg/free-3d-models/date-palm-tree), Jenelle van Heerden's [Rock 07](https://polyhaven.com/a/rock_07), and Rob Tuytel and Rico Cilliers' [Island Tree 02](https://polyhaven.com/a/island_tree_02). The sources were checked on 2026-12-13 and list CC0, permitting commercial use, modification and redistribution without mandatory attribution. See the Fayid asset register for the source copies and modified preview.
- The island tree is a coastal asset, not evidence of Fayid vegetation. Its reduced preview has 128,665 triangles, down from 1,072,212, and its visual quality needs close review. A multithreaded Blender reduction crashed; a single-threaded export produced a file that was independently re-imported. Trees, rocks and grass are illustrative choices, not verified historical details.
- These additions are a preliminary surroundings pass, not a complete reproduction of every image detail; the simple parked vehicles and other details still need artistic review. The original scene remains preserved; the user selected the alternative for gameplay integration.
- In response to the user's brightness feedback, the alternative preview alone uses additional ambient light and higher exposure. Its wall diffuse texture is lightened in memory while retaining the original normal and roughness maps; source textures and the existing SC01/greybox are unchanged. The result remains subject to visual review.
- For the requested integration, the user chose to keep the existing geographic terrain and adapt the new layout to it, rather than replace it with the illustrated flat ground and lake. The user also chose a shorter event route, allowing some events to move, to preserve approximately the original scene pacing.
- `#scene-01-alternative` now connects this layout to SC01 on the existing geographic terrain; `#scene-01` retains the original playable layout. The shorter route places a separate radio inside administration, without moving or relabeling COMMS-01. It uses a nearby observation point rather than the distant apron. Trees, rocks, facilities, roads and doors are included; not every decorative object has a collision boundary.
- A browser walkthrough reached the opening, vehicle exit, administration door, conversation, radio inspection, observation monologue and return ending. Terrain-to-building alignment and appearance across the full large layout still need visual review. The added ambient light and exposure apply only to the alternative playable scene.
- At the user's request, the alternative playable scene displays the buildings' original plain wall materials without the plaster texture maps. The alternative orbit preview, original playable scene and source textures are preserved.

## Approved gameplay entry and archived review views

- On 2026-12-14 the user approved the newer playable scene and requested removal of the old scene and road-review views from normal gameplay, while preserving the old files as an archive. The root entry and existing hash URLs now all open the approved scene. Road geometry and in-game navigation arrows remain.
- Legacy source files remain in their original locations, alongside shared components and assets; they are not a separate packaged archive. Legacy airbase and aircraft rendering are separate lazy-loaded chunks, so the approved scene does not request them. Development review pages are no longer linked or routed from the application. This is a scene decision, not approval of Sprint 11's outstanding historical research.

## Scene 01 reset

- On 2026-12-15 the user requested that the current playable scene be archived and that work restart from the supplied Scene 01 plan. The prior scene source was moved to `src/archive/game/chapters/chapter01/scenes/scene01-the-wait/`; its assets are preserved. The temporary reset notice shown during implementation has since been replaced by the new scene.
- Existing environment components and tests that still use archived modules now import them from the archive path. This archival change did not establish historical validation; Sprint 11 was separately approved on 2026-12-15 despite its documented source and GIS gaps.
- The user reissued the implementation request with `October_73_Chapter_01_Scene_01_Complete_Plan.md` as the active specification. The replacement is scoped to the Fayid operations-building scene and does not change the global October 1973 setting. Its historical reconstruction and scripted dialogue remain clearly identified as provisional/fictional.
- Scene 01 is implemented at `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`. It provides a playable first-person room blockout, structured Arabic/English dialogue data, one-time interactions/events, objective progression, placeholder audio, and a corridor ending. The room, map, paperwork, props and NPCs are not verified Fayid-specific assets; the dialogue and telephone exchange are fictional.
- Restart resets the scene state and remounts the player controller so the camera returns to its initial spawn. The completion overlay disables canvas pointer input and remains interactive. The latest browser run did not complete a mouse-driven restart re-test; see `docs/reports/CH01_SC01_IMPLEMENTATION_REPORT.md`. Sprint 11 is approved despite its separate historical road-source and GIS gaps; that approval does not validate those gaps.
- On 2026-12-15 the user requested visual corrections: move both chairs to the duty desk, mount the map on a side wall, make the corridor door visibly open, expose an open exit at the corridor end, and outline the current interactable with a subtle white pulse. These changes improve readability only; they do not authenticate the room layout.
- On 2026-12-15 the user requested a less intense focus effect that fades on the target component rather than appearing as a separate frame, correction of an implausible wall shadow, a line-drawn Sinai on the map, and improved filing boxes. The frame is replaced by a subtle pulsing material tint on the focused object, room walls and open door leaf no longer cast hard shadows, a simplified Sinai outline is drawn directly on the placeholder map, and the cabinets are smaller four-drawer steel-style units with collision adjusted to their new footprint. The illustration is schematic and not a verified period map or Fayid interior reference.
- The user further requested that the cabinets face the player with their backs to the wall. Both units now sit against the right interior wall with drawer fronts facing into the room; their placement and collision bounds are updated together.
- On 2026-12-15 the user explicitly approved Sprint 11 despite the remaining historical-source, QGIS digitization and source-comparison gaps, and selected the current Fayid Operations Scene 01 as Scene 02's predecessor. The Scene 02 plan's older “The Waiting Room” label is superseded for continuity; its playable start must continue from the current operations-building scene without replaying the opening. Approval does not resolve or validate the historical gaps.

## Chapter 01 Scene 02

- Implement Scene 02 as the continuation of the current Fayid Operations Scene 01, not the superseded “The Waiting Room” opening. Reuse the operations room, first-person controller, NPC system and particle effects.
- Treat all Scene 02 dialogue as fictional dramatization. Use runtime-synthesized effects and project-authored greybox damage/smoke; do not imply historical recordings or verified building details.
- At completion, emit the handoff event to `CH01_SC03_NO_CLEAR_ORDERS`. Until a Scene 03 specification is available, show a neutral handoff screen and do not invent Scene 03 gameplay.
- Chapter 01 Scene 01 and Scene 02 use the selected modern `FayidAlternativeWorld` environment, with shared operations-building origin/spawn coordinates in `chapter01FayidSpace.ts`. This fictional local layout is not a surveyed historical map; gameplay must not create or substitute a second airport.
- Scene 02's revised opening starts at the Scene 01 operations-building exit. Salah must look upward before the short cinematic begins; the player then regains control and returns inside to continue the rescue and communications sequence.
- The existing registered CC0 MiG-21 model supplies visible aircraft geometry for the ground scene and cinematic. Its use is a visual stand-in only; do not identify it as the historical attacking aircraft or treat the authored flight path and impact locations as verified tactics.
- The Chapter 01 environment wrapper disables the noisy building wall maps while preserving building geometry and materials. Shared AgX/sRGB renderer settings and daylight lighting are used by both playable scenes and the alternative preview.
- The objective compass is shown only while the player is outdoors and follows the current destination; interaction and location events, rather than a fixed task timer, advance gameplay objectives. Radio use is required to complete the existing communications sequence.
- The App owns Scene 02 audio creation and disposal. Scene cleanup and regroup no longer dispose the same audio instance, avoiding stale activations during React StrictMode effect replay; direct scene selection creates a fresh scene/audio state.
- Current automated results and visual-review status are recorded in `docs/reports/CH01_SC02_VISUAL_AND_GAMEPLAY_IMPROVEMENTS_REPORT.md`. Do not treat prior revision checks as validation of this version.

## Chapter 01 Scene 02 survival and world scale

- The alternative layout's coordinates are explicitly metres. The communications door was about 673 m in a straight line from the Scene 02 spawn; the displayed distance used the correct Euclidean calculation, while the fictional facility placement caused the long travel.
- Chapter 01 playable geometry and player coordinates use a shared uniform 0.65 transform. Player movement, collision, interactions, interior focus, height and waypoint calculations convert between authored layout coordinates and rendered gameplay coordinates; the source layout coordinates remain unchanged. The waypoint distance is now the same straight-line destination distance in gameplay metres.
- Aircraft passes reuse the existing GLB models. Each pass moves along its authored broad cinematic path, exits the visible area, remains hidden during a turnaround pause, and repeats without resetting while visible. This is staged dramatization, not a historical flight path.
- Scene 02 danger areas warn before a one-time blast; proximity damage falls off by distance, has a per-event cap, and checks collision-based occlusion. Three route zones permit player choice; health is reset by remounting only Scene 02 with a fresh audio instance when Salah is incapacitated.
- Hazard positions, their event order and damage configuration are gameplay design, not verified historical attack locations, tactics or timing. See `docs/reports/CH01_SC02_CINEMATIC_SURVIVAL_AND_SCALE_REPORT.md` for validation limitations.

## Shared character model architecture

- The user designated the supplied `egyptian_soldier.glb` and `egyptian_officer.glb` as the shared soldier and officer visual categories. The centralized model/animation layer is integrated into the existing active Scene 01 and Scene 02 NPC systems; it does not replace their ownership of identity, dialogue, behavior, placement, collision, interactions, or scene flow.
- Keep each actor's identity, rank, narrative role, behavior, and dialogue separate from the model category. Scene data must assign a visual category explicitly; a filename must never determine a named identity or historical person.
- The character-asset production roadmap and the game roadmap remain separate plans with an explicit runtime integration point. This decision does not start a production sprint or authorize replacing scene actors.
- The current character production target is a 1973 infantry asset, whereas active Chapter 01 material specifies a 5 June 1967 setting. The models' period fit is unverified; do not assign them to a dated scene as historically accurate until appearance/equipment is reviewed against dated evidence. The generic officer model is not a verified historical likeness.
- The user identifies both files as original Meshy AI creations. Applicable generation-plan and distribution terms are not recorded; production distribution remains blocked pending verification in `docs/ASSET_REGISTER.md`.
- The existing canonical path is `public/assets/models/Characters/` (capital `C`); the registry uses that exact spelling. Do not create duplicate lowercase copies. Recheck case on a case-sensitive production build.
- Browser GLTFLoader tests confirmed both rigs and all clip targets load; Scene 01 and Scene 02 were visually inspected and screenshots saved. A build remains blocked by unrelated Scene 02 TypeScript errors; performance, full dialogue/gameplay completion, foot-slide measurement, historical fit, and licensing review remain open. See `CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md`.

## Fayid 500 m environment planning baseline

- On 2026-12-20 the owner approved transforming the existing Fayid environment, preserving its assets and systems, into an independent 500 x 500 m environment using one Three.js unit per metre. That initial decision authorized planning only.
- The transformed environment will use a new runway approximately 440 m long, not the existing 650 m runway. The original runway and legacy files remain intact. This is a fictional design target, not a historical measurement or operational aviation specification.
- Do not change the existing Chapter 01 0.65 scale during the planning update. Any later scene integration must explicitly address coordinates, character and camera scale, collision, interactions, gameplay distances and scene effects.
- The updated inventory, preservation matrix, proposed layout, production workflow, integration and test plan are in [Fayid 500 m Environment Transformation Plan](world/fayid/FAYID_500_ENVIRONMENT_TRANSFORMATION_PLAN.md). Exact layout and all runtime/visual checks remain open; the recorded older build errors have not been rechecked for this update.
- Later on 2026-12-20 the owner authorized implementation and gameplay integration of the transformation, with source assets, the original layouts, existing scene behavior and the legacy scale protected. This authorization supersedes the earlier planning-only restriction; it does not by itself mark a sprint approved or any implementation validated.

## Sprint 12 — Fayid 500 m implementation

- Implementation Sprint 12 is created for the recovered 500 x 500 m Fayid transformation work. Sprint 11 remains approved separately and is not restarted or re-approved.
- Continue independently of unresolved historical sourcing and QGIS digitization. Any unverified layout, route or feature remains fictional and must not be presented as historical evidence.
- Preserve the original runway, alternative layout, legacy Chapter 01 0.65 scale and existing scenes. The new 440 m runway and one-unit-per-metre preview are isolated from those legacy definitions until scene integration is explicitly tested.

## Fayid 500 Phase 11 status clarification

- The owner confirmed that the historical game Sprint 11 and Fayid 500 Phase 11 are separate. The 2026-12-15 game Sprint 11 approval remains recorded; Fayid 500 Phase 11 is blocked and unapproved.
- Do not start Fayid 500 Phase 12. The current request is limited to extracting the original airport buildings and correcting the environment.

## Independent maps project

- On 2026-12-22 the owner directed that map environments follow the independent
  [maps roadmap](../maps/MAPS_ROADMAP.md). Maps Phase 2 addresses terrain only;
  game milestones and the earlier Fayid phase numbering are not prerequisites.
- Prior original-building integration remains experimental and unverified.
  Preserve the airport and source assets, and do not start Maps Phase 3 without
  completing, documenting and reviewing Maps Phase 2.
- Subsequently, the owner approved Maps Phases 1 and 2, explicitly started
  Phase 3, and confirmed that Phase 3 may proceed despite the open Phase 2
  items. This supersedes the preceding prerequisite, not the findings in the
  Phase 2 report; those outstanding checks remain unresolved.
