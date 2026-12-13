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
- The game-specific work follows the previously user-selected `docs/MASTER_PLAN.md`. `SOLDIER_CHARACTER_MASTER_PLAN.md` is a separate character-asset pipeline and its Sprint 09 is not this game-environment task. `docs/PROJECT_BRIEF.md` is absent; do not invent its contents.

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
