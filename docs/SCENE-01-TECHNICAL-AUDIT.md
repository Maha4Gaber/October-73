# Chapter 01, Scene 01 — Technical Audit

Date: 2026-12-03  
Scope: Read-only review before implementation of `SC01_THE_WAIT`.

## Current project structure

- `src/main.tsx` mounts `src/app/App.tsx`.
- `App.tsx` currently renders a smoke-test cube by default. Its `#terrain` hash displays `TerrainPrototype`; it is not a chapter or scene router.
- `TerrainPrototype.tsx` is a GIS terrain/reference viewer with orbit and debug-fly camera modes, not a playable world scene.
- The game, player, interaction, narrative, audio, data, and UI directories are placeholders. No first-person player, collision, dialogue, scene transitions, or save/checkpoint implementation was found.

## Existing systems and reuse

| Area | Finding | Reuse decision |
|---|---|---|
| Rendering | React, Three.js, React Three Fiber, and Drei are already installed and used. | Use the existing stack; no new rendering dependency is needed. |
| World/terrain | `TerrainPrototype` loads terrain and reference data and supports regional terrain previews. `worldGrid.ts` contains world-coordinate helpers. | Preserve it; do not rebuild or relocate terrain for this scene. Decide separately how a scene-local blockout maps to the world. |
| Camera/input | `OrbitControls` serves the prototype viewer. `DebugFlyCamera` supports keyboard flight bounded to a rectangular area, but has no terrain collision and is explicitly a debug camera. | Do not treat either camera as the finished first-person controller. A game controller and pointer-look behavior are new work. |
| Environment | `EnvironmentLayer` renders instanced scrub placeholders only. | Keep as a possible organizational/rendering precedent, not as the scene environment system. |
| Asset loading | Terrain/reference assets are fetched directly by the prototype. `public/assets/models` and `textures` contain only placeholders; no general scene-asset manifest or loader was found. | Audit licensing and loading needs before adding models; no model is ready to reuse. |
| Interaction/narrative/UI | Source directories are placeholders; no inspectable-object or dialogue system was found. | Implement the minimal scene-specific interaction and dialogue flow when the blockout is ready. |
| Audio | `src/audio` and `public/assets/audio` contain placeholders only. | Audio playback and scene assets are new work; defer until the playable loop is established. |
| Persistence | No save or checkpoint implementation was found. | Not required for the first scene slice; avoid introducing persistence without a scene requirement. |

## Risks and constraints

- Keep the scene isolated from the terrain preview and preserve the existing terrain assets and coordinate data.
- The brief's 120 × 90 m area and waypoint coordinates are production blockout values, not surveyed historical positions.
- The brief dates the Fayid scene to 5 June 1967, while the project is about the 1973 war. This is a narrow historical-timeline check before presenting narrative or period-specific assets as 1973; it does not prevent building a technical scene shell.
- Existing debug-fly bounds are not player collision or walkable-area boundaries.

## Recommended next implementation slice

Create a minimal, separately addressable `SC01_THE_WAIT` scene shell and graybox using the brief's local dimensions and route. Keep its geometry movable and visibly provisional, leave the terrain preview untouched, and verify that it renders before adding the player controller, vehicle model, dialogue, or historical props.

No code or assets were changed during this audit; no tests were run.
