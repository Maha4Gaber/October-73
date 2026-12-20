# OCTOBER 73 — Master Plan (repository summary)

Authoritative source: `Master_Plan.pdf` (24 weekly sprints, 504 planned hours; also lists a Sprint 25 release/handoff). This file is a working summary; approved changes recorded here supersede the corresponding original PDF decisions.

## Locked decisions
- Historical focus: October 1973 War, Egyptian-side educational perspective; the player is an Egyptian soldier.
- World: the user requested a geographically shaped extent covering Sinai, the Suez Canal, the Gulf of Suez and both shores. This replaces the earlier selection of the four search rectangles as the world boundary. Central Suez — Ismailia, Great Bitter Lake, and Deversoir — remains the original core. The new boundary, detailed playable areas and expanded data remain to be prepared.
- Visual target: high-fidelity realism, achievable for a solo developer.
- Order: research/geography → terrain/environment → structures/props → exploration → narrative → optional simple gameplay → optimization/release.
- Stack: React + TypeScript + Vite + Three.js + React Three Fiber + Drei; QGIS (geospatial); Blender (3D).
- Timebox: ~3 h/day, 7 days/sprint = 21 h per sprint.

## Chapter 01, Scene 01 — `CH01_SC01`
The current scene specification is [`October_73_Chapter_01_Scene_01_Complete_Plan.md`](../October_73_Chapter_01_Scene_01_Complete_Plan.md). It replaces the prior `SC01_THE_WAIT` scene brief for this scene only. Begin inside a historically informed Fayid Airport operations-building reconstruction on 5 June 1967, in first person, with immediate control. Do not include an airport arrival, vehicle, or preceding scene. This chapter-specific 1967 setting does not redefine the game's overall October 1973 focus.

The room layout, furniture, props, Duty Officer, Young Airman, interactions, telephone exchange, disturbance, and all dialogue are fictional dramatization or provisional placeholders unless separately verified. Do not present dialogue as a transcript, invent exact times or damage, or claim the reconstruction is the authenticated Fayid building. The 5 June 1967 date is the requested setting; exact chronology and Fayid-specific building details remain subject to historical review.

The previous playable `SC01_THE_WAIT` implementation is preserved under `src/archive/game/chapters/chapter01/scenes/scene01-the-wait/`. The current playable entry is `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`. It uses a compact procedural room blockout, the existing project NPC placeholder renderer, first-person movement and collision, data-driven RTL subtitle sequences, one-time scene-flow events, objective updates, and synthesized placeholder audio. The generic clock has no hands or displayed time; the wall map and paperwork are not authentic operational documents.

### Sprint 09 user-requested addendum — SC01 visuals and controls

The user requested adding this work to Sprint 09 without replacing its historical-structures and fortification research:
- Give SC01 building walls a natural, weathered masonry surface; use only reviewed, licensed texture maps and record the asset.
- Use the user-provided Poly Haven Sand 01 PBR maps for fine sand detail, blended with the registered Dirt Aerial 03 diffuse map for broad variation. Keep runway, apron, and road surfaces separate.
- Increase normal walking speed slightly and add sprint while holding `Shift`.
- Use a sky-only HDRI for the visible sky and environment lighting; retain the warm haze and directional sun, and do not build procedural cloud puffs for SC01.
- Replace click-drag camera look with click-to-capture mouse-look; `Escape` releases the pointer.

These are artistic reconstruction and gameplay changes, not evidence about Fayid's 1967 or 1973 buildings, ground, weather, or sky. Use the existing Three.js/R3F/Drei dependencies; do not add packages or disturb the terrain geometry. The user-provided 2K Sand 01, Plaster Brick 01, and Qwantani Sunset Pure Sky files are placed under `public/assets`; record their Poly Haven CC0 sources before use. The HDRI is a sky/background and lighting source, not a ground material. Keep Sprint 09's unresolved historical research open and do not mark the sprint approved or complete based only on this addendum.

#### Follow-up user visual feedback

- Display the Dirt Aerial 03 diffuse image once across the SC01 terrain instead of repeating its color pattern. Keep Sand 01 normal/roughness maps as fine PBR detail; they may repeat at their source scale. The HDRI remains a sky/environment source only.
- Remove the extra sand color multiplier and ground vertex-color tint from the main scene. No scene-wide color-grading pass was found; retain the physical HDRI, daylight, and atmosphere.
- Keep accessible building roofs visible while interiors are shown. Near every configured accessible doorway, display an Arabic `E` prompt and let the player open or close that door; closed doors block passage.
- The user confirmed that `jeep.glb` is Poly Pizza's [Humvee by madtrollstudio](https://poly.pizza/m/Ebryot9iKM), listed under CC BY 3.0; attribution is included in the scene details and asset register. SC01 now renders that same model around the seated player as well as on foot. The single low-poly mesh has limited cabin detail and no animated door, and it is not a period-verified vehicle.
- Latest code verification passed, but the browser review is still pending; see `docs/reports/SPRINT_09_REPORT.md`.

#### MP4 recording addendum

- The user asked for game recordings to be saved as MP4. Because SC01 had no in-game recorder, add a browser screen-capture control that records the selected game tab/window, then downloads the actual MP4 produced by `MediaRecorder`.
- Do not rename WebM data to `.mp4` or silently fall back to another format. If the browser lacks MP4 encoding or the user denies screen sharing, report the reason and do not create a file.
- Include shared audio when the browser offers it and the user enables it. Keep this work in Sprint 09; historical research and visual approval remain open.

### Sprint 10 — asset pipeline review

The user approved Sprint 09 with its disclosed outstanding work and requested Sprint 10. The first pipeline example is an isolated, fictional earth-bank module, not a historically verified landmark or map placement. A separate working Blender file, UVs, PBR material and GLB were created from the existing project-created illustrative blockout. The `#asset-pipeline` route provides a loader/error/cleanup review. The asset's explicit redistribution licence remains unassigned; do not redistribute it until rights are established. See `docs/reports/SPRINT_10_REPORT.md` for checks and limitations. The user approved Sprint 10 on 2026-12-13; approval does not resolve the redistribution restriction.

### Sprint 11 — road and path review

The user requested Sprint 11 after approving Sprint 10. `#fayid-routes` reviews the existing fictional SC01 routes and taxiway, with local centre lines, widths, a source identifier and a downloadable local-coordinate JSON. It is not a historical or GIS-derived road network. The existing operational-map overlay lacks validated alignment and is too general for precise roads; the 1973 Landsat imagery cannot resolve camp-scale roads. Historical road sourcing, QGIS digitization, georeferencing and comparison with the source remain blocked. The sprint originally awaited approval; the user explicitly approved it on 2026-12-15 despite these outstanding gaps. See `docs/reports/SPRINT_11_REPORT.md`. This approval does not establish historical validation or itself start Sprint 12.

The user approved the newer fictional SC01 gameplay scene on 2026-12-14. The root URL and existing hash URLs now open that scene, which uses the existing geographic terrain rather than the illustrative lake from the orbit preview. Old review pages and the original scene are no longer exposed in the application; their source files remain in place as an archive. Their shared data and assets are retained, and legacy rendering code is lazy-loaded separately. This does not constitute Sprint 11 historical approval. See `docs/DECISIONS.md` and `docs/reports/SPRINT_11_REPORT.md` for limitations.

The alternative's service roads approach the building entrances or their existing entry platforms, with pedestrian connections for several secondary doors. These are illustrative connections, not a safety assessment; review them visually before choosing either layout.

An incomplete surroundings pass adds sparse reused grass, simple service props, and user-provided CC0 palms, rocks and reduced trees in the alternative only. Direct downloads were blocked by HTTP 403; the user supplied the files. Placement and tree quality need visual review, and remaining image-specific details are not complete. See `docs/DECISIONS.md` and `docs/world/fayid/FAYID_ASSET_REGISTER.md`.

### Scene 01 implementation status

- The replacement scene is playable from inside the operations-building blockout. It includes first-person movement/collision, interactions, Arabic subtitles, the fictional telephone disturbance, objective progression, and a corridor ending. The previous scene remains archived.
- The room, props, uniforms and NPC models are placeholders or historically informed reconstruction, not verified Fayid-specific assets. Dialogue and the call are fictional dramatic writing. No exact event time, real operational order, or next-scene transition is asserted.
- User visual review moved both chairs beside the duty desk, placed the map on a side wall, corrected the open door leaf and corridor exit, replaced the interaction outline with a soft material-level pulse on the target itself, removed hard shadows from room walls and the open door leaf, added a simplified hand-drawn Sinai outline to the placeholder map, and redesigned the filing cabinets with smaller four-drawer fronts and handles. The cabinets now sit against the right wall with their drawer fronts facing into the room/player. These are readability/art adjustments; the map and room remain unverified reconstructions.
- Automated type checking, linting and production build pass; the latest full run passed all 146 tests. Two existing ESLint warnings and Vite's large-chunk warning remain. Detailed results are recorded in the implementation report.
- The end-screen pointer handling and player-camera reset have been corrected in code. A full browser re-test of mouse restart after the latest correction remains outstanding; browser pointer-lock refusal is reported in-game and keyboard movement remains available.
- Complete historical/source review, final asset replacement, performance review and manual visual approval remain outstanding. See `docs/reports/CH01_SC01_IMPLEMENTATION_REPORT.md`. Sprint 11 was approved by the user on 2026-12-15 despite its separate historical-source and GIS gaps; this scene work does not validate those gaps or start Sprint 12.

### Chapter 01 Scene 02 — revised Fayid opening

- Scene 02 begins at the same operations-building exit used by Scene 01 and renders the selected `FayidAlternativeWorld` rather than a second airport. The shared coordinates are project-authored continuity values, not historically surveyed measurements.
- Its revised opening stages the player's exit, growing aircraft-engine audio, NPC reactions, a short camera reveal of generic aircraft silhouettes and a restrained ground-impact effect, then restores first-person control and directs Salah back into the operations building.
- The existing injured-person, communications, return-to-exterior, regroup and Scene 03 handoff flow is retained. Dialogue remains fictional; aircraft identity, tactics, paths and timing are not asserted as historical.
- Chapter 01 playable geometry uses a shared uniform 0.65 gameplay-scale transform. Movement, collision, interactions, waypoint destinations and height are converted consistently; the comms-door straight-line distance is reduced from about 673 m to about 438 m at the Scene 02 spawn. The layout is fictional, not a historically surveyed map.
- Existing aircraft models move across repeated cinematic passes, then remain hidden during turnaround instead of freezing at the end of a pass. Scene 02 adds warned, avoidable one-shot blast zones, distance-falloff damage, health HUD and a Scene-02-only restart with fresh audio.
- The scene report distinguishes prior baseline checks from validation of this revision. Do not claim automated or full browser/gameplay validation where the current report says it could not be completed.

## Shared character model architecture

The supplied `egyptian_soldier.glb` and `egyptian_officer.glb` are integrated as the shared soldier/officer visual categories for active Chapter 01 Scene 01 and Scene 02 NPCs. The architecture and current implementation findings are documented in [`CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md`](../CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md); test details and screenshots are in [`CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md`](../CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md).

This is a shared visual layer for the existing NPC and scene systems, not a second behavior or identity system. Actor IDs, rank, dialogue, movement, interactions, collision, and scene timing remain in their current owning systems. Each scene actor and roster entry selects a visual category explicitly. The active 42-entry Fayid population and 11 named Scene 01/02 NPC placements use the centralized loader, skeleton-aware cloning, and per-instance animation controller. Scene 03 remains a non-playable handoff.

Both models loaded and rendered in the browser with their embedded materials/textures, valid skinned meshes, and 10 embedded clips each. The soldier has 46 bones, normalizes from 1.90 m to 1.75 m, and has no named idle/general turn clip; idle therefore uses the bind pose. The officer has 65 bones, a 1.75 m runtime height, and an `Idle` clip. No animation clips are invented or shared across the two rigs. The game roadmap's active Chapter 01 story is set in 1967, while the separate character-production plan targets 1973; period fit is unverified. The officer model is not a likeness of a named historical person. Meshy AI licence terms remain unverified, so production distribution remains blocked; see the asset register.

The production build remains blocked by five TypeScript errors in the existing Scene 02 survival implementation/tests; the affected lines were not changed in the character integration. Scene 01/02 browser screenshots are available in `docs/reports/`; full details and other outstanding validation are in the integration report.

## Non-goals (MVP)
No backend, database, multiplayer, complex AI, online accounts, combat, or gore. No modern imagery/roads/buildings presented as 1973 conditions. No unlicensed assets. No large raw DEM/imagery in Git.

## Evidence classes
Verified · Approximate reconstruction · Modern reference only. Never invent exact coordinates, dates, unit positions or licenses.

## Sprint index
| # | Name |
|---|---|
| 01 | Research, scope and evidence baseline |
| 02 | GIS foundation and georeferencing |
| 03 | Elevation data acquisition and terrain analysis |
| 04 | Historical imagery and current-reference comparison |
| 05 | Terrain pipeline prototype |
| 06 | World blockout and region/chunk architecture |
| 07 | Terrain refinement and water systems |
| 08 | Environment layout and natural assets |
| 09 | Historical structures and fortification research; user-requested SC01 visual/control addendum |
| 10 | 3D asset pipeline and first landmark |
| 11 | Roads, paths and movement corridors |
| 12 | Lighting, sky and visual atmosphere |
| 13 | Player controller and exploration |
| 14 | Collision, boundaries and region transitions |
| 15 | Points of interest and inspectable objects |
| 16 | Historical timeline and staged experience |
| 17 | Narrative, narration and learning design |
| 18 | Audio ambience and sound interactions |
| 19 | UI, map and accessibility |
| 20 | Optional simple mission objectives |
| 21 | Optimization pass I: assets and rendering |
| 22 | Optimization pass II: streaming and resilience |
| 23 | Quality assurance and historical audit |
| 24 | Polish, onboarding and guided demo |
| 25 | Release candidate, documentation and handoff |

## Workflow
Per sprint: inspect repo → report state/prereqs/tasks/risks → small vertical slices → run type-check, lint, test, build → sprint report from `docs/sprint-reports/TEMPLATE.md` → wait for user approval before the next sprint.

## Global definition of done
Runs locally from documented commands; production build succeeds; feature usable in browser with written manual test; no new critical console errors or broken asset paths; sources/licenses/confidence recorded; no regressions; sprint report with evidence; user has tested and approved.
