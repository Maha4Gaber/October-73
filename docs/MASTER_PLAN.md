# OCTOBER 73 — Master Plan (repository summary)

Authoritative source: `Master_Plan.pdf` (24 weekly sprints, 504 planned hours; also lists a Sprint 25 release/handoff). This file is a working summary; approved changes recorded here supersede the corresponding original PDF decisions.

## Locked decisions
- Historical focus: October 1973 War, Egyptian-side educational perspective; the player is an Egyptian soldier.
- World: the user requested a geographically shaped extent covering Sinai, the Suez Canal, the Gulf of Suez and both shores. This replaces the earlier selection of the four search rectangles as the world boundary. Central Suez — Ismailia, Great Bitter Lake, and Deversoir — remains the original core. The new boundary, detailed playable areas and expanded data remain to be prepared.
- Visual target: high-fidelity realism, achievable for a solo developer.
- Order: research/geography → terrain/environment → structures/props → exploration → narrative → optional simple gameplay → optimization/release.
- Stack: React + TypeScript + Vite + Three.js + React Three Fiber + Drei; QGIS (geospatial); Blender (3D).
- Timebox: ~3 h/day, 7 days/sprint = 21 h per sprint.

## Chapter 01, Scene 01 — `SC01_THE_WAIT`
The complete scene specification is [`SC01_The_Wait_Copilot_Brief.pdf`](../SC01_The_Wait_Copilot_Brief.pdf); the earlier [`October 73.md`](../October%2073.md) is an incomplete extract and should not be used as the sole dialogue source. This Fayid scene is set on 5 June 1967 as specified by the scene brief. It remains a chapter-specific setting and does not change the user's overall October 1973 game scope. Preserve the first-person, non-combat opening, parked-jeep start, exploration route, fictional supporting characters, Egyptian Arabic dialogue, quiet ending, and staged 6–8 minute pacing.

The scene's 1967 setting differs from the game's October 1973 focus and must remain a specific historical-timeline check, not a reason to redefine the project. Do not silently change the date or present 1967 dialogue, uniforms, buildings, vehicles, or locations as evidence for 1973. Treat the brief's fictional characters, assignment, dialogue, exact layout, and small objects as dramatization or unverified reconstruction; its coordinates and dimensions are production blockout values, not historical measurements.

The user wants SC01 to represent the Egyptian unit camp in Fayid, placed in the real Fayid area on the main world map, with realistic rather than primitive blockout assets; the user accepts a mix of real geography and fictionalized scene details. Do not equate this site with Fayid Air Base or Camp Fayed without evidence. A provisional map marker uses the Fayid locality gazetteer point, not an exact camp pin. A local modern DEM patch is now rendered in SC01 from the same streamed terrain archive used by the world map; the player and scene objects follow its sampled surface. Source spacing is about 56.8 × 56.7 m and heights are relative to the approximate locality point, not historical absolute elevations. SC01 now uses the generic CC0 Poly Haven Dirt Aerial 03 PBR material, tiled at its published 25 m scale, for dry-soil color and surface detail. This is an artistic reconstruction, not evidence of Fayid's ground conditions; the 1973 Landsat image remains regional context only and its 60 m delivered pixels cannot establish camp-scale vegetation or 1967 conditions. The 120 × 90 m layout and building positions remain fictional; finer historical evidence is still needed before claiming a precise camp footprint or ground conditions. See the planned SC01 models in [`ASSET_REGISTER.md`](ASSET_REGISTER.md).

Begin implementation in small vertical slices, without rebuilding or moving the existing terrain:
1. **Technical audit (complete):** the read-only reuse/gap report is in [`SCENE-01-TECHNICAL-AUDIT.md`](SCENE-01-TECHNICAL-AUDIT.md). It found a terrain viewer and debug-fly camera, but no playable first-person controller, collision, dialogue, scene routing, or audio system.
2. **Scene foundation (initial blockout and modern terrain integration implemented):** set up the scene as a movable local-coordinate composition, apply Fayid-area elevation data, and block out its playable bounds and route. Keep unsupported geometry and placement explicitly fictional.
3. **Playable loop (browser interaction verified):** the player starts seated, looks by dragging the mouse, hears the 45-second opening monologue, then exits with a smooth `E` transition and walks with `W/A/S/D` within the bounds and simple scene obstacles. The jeep remains parked; no driving, weapons, combat, sprinting, or jumping.
4. **Environment and interaction (graybox implemented; latest interactions need verification):** editable blockout buildings/props and the route through the waiting area, shelter, operations-building viewpoint, and return point are in place. At P3, `E` starts the Mahmoud/Fawzy conversation; leaving the conversation area ends it. P4 water-container and notice-board inspection, the P5 arrival trigger, and the P6 return trigger are implemented in code, pending a browser walkthrough. Keep restricted interiors inaccessible.
5. **Narrative and presentation (dialogue triggers implemented; verification pending):** opening, P3 conversation, complete optional Mahmoud and Fawzy exchanges, the P5 internal monologue, and the P6 return monologue are stored separately from presentation and played as RTL Arabic subtitles. Keep dramatized dialogue distinct from documented quotations; radio-operator ambience, aircraft, and period-specific uniforms/vehicles still require source review.
6. **Verification and review:** test each slice, run type-check, lint, tests and build, and complete a browser walkthrough. Record sources, confidence, limitations and manual checks in a sprint report, then wait for user review before the next scene.

Current slice: the graybox, basic player loop, opening sequence, P3 conversation, optional character exchanges, P5 monologue, and P6 return/ready transition are implemented in `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx`, reachable at `#scene-01`. SC01 now loads a native-spacing Fayid-area DEM patch from the same regional archive as the world map; scene objects and player height follow the sampled surface. Earlier browser QA verified the scene interactions and mouse capture. The latest full check passed type-check, lint, 120 tests, and production build; two existing lint warnings and the large-bundle warning remain. A current visual browser walkthrough is pending because the preview task could not start and the previously open page showed a terrain-fetch failure.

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

The user requested Sprint 11 after approving Sprint 10. `#fayid-routes` reviews the existing fictional SC01 routes and taxiway, with local centre lines, widths, a source identifier and a downloadable local-coordinate JSON. It is not a historical or GIS-derived road network. The existing operational-map overlay lacks validated alignment and is too general for precise roads; the 1973 Landsat imagery cannot resolve camp-scale roads. Historical road sourcing, QGIS digitization, georeferencing and comparison with the source remain blocked. See `docs/reports/SPRINT_11_REPORT.md`; do not treat the sprint as approved or start Sprint 12.

The user approved the newer fictional SC01 gameplay scene on 2026-12-14. The root URL and existing hash URLs now open that scene, which uses the existing geographic terrain rather than the illustrative lake from the orbit preview. Old review pages and the original scene are no longer exposed in the application; their source files remain in place as an archive. Their shared data and assets are retained, and legacy rendering code is lazy-loaded separately. This does not constitute Sprint 11 historical approval. See `docs/DECISIONS.md` and `docs/reports/SPRINT_11_REPORT.md` for limitations.

The alternative's service roads approach the building entrances or their existing entry platforms, with pedestrian connections for several secondary doors. These are illustrative connections, not a safety assessment; review them visually before choosing either layout.

An incomplete surroundings pass adds sparse reused grass, simple service props, and user-provided CC0 palms, rocks and reduced trees in the alternative only. Direct downloads were blocked by HTTP 403; the user supplied the files. Placement and tree quality need visual review, and remaining image-specific details are not complete. See `docs/DECISIONS.md` and `docs/world/fayid/FAYID_ASSET_REGISTER.md`.

### Next scene steps
1. Browser QA verified both P4 inspections, the P5/P6 dialogue flow, the final ready fade, and the post-fade movement lock. P5 now waits until both P4 props have been inspected. Build/tests and the operations-building boundary check remain outstanding.
2. Add the distant radio operator and quiet ambient lines/audio without inventing operational orders; then complete remaining character movement and environment blockout.
3. Start asset work only after checking existing installations and references. No new npm dependencies are currently needed. Blender is for the later custom-model phase; use only individually reviewed, licensed assets/textures, record sources and licenses, and keep historical references distinct from imported game assets.
4. Complete timeline/history review, performance checks, full scene-restart walkthrough, and the scene QA report before treating SC01 as complete.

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
