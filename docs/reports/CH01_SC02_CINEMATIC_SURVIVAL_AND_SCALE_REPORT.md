# CH01 Scene 02 — Cinematic Survival and Scale Report

## Summary

Scene 02 now has aircraft that complete recurring flybys instead of freezing at the end of their path, a shorter and consistently scaled Chapter 01 playable space, avoidable environmental blast hazards, health feedback, and an automatic Scene 02-only restart after incapacitation. The existing Fayid environment, objective sequence, scene selector, Arabic dialogue, Play All behavior, and scene transition remain in place.

The alternative airbase and all added attack beats are fictional gameplay staging, not a historically surveyed site plan or tactical reconstruction.

## Root causes and corrections

### Frozen aircraft

- **Root cause:** `AttackingAircraft` clamped flight progress to `1`; after reaching the final position, each aircraft remained visible at the endpoint while the cinematic-start state remained active.
- **Correction:** A frame-driven flight state advances every aircraft through a 6.2-second pass, hides it after it leaves the view, keeps it hidden during a 3.8-second turnaround, then begins another pass from its offscreen start. Transform updates use `useFrame`; there are no per-frame React state updates or additional model instances.
- **Models:** The existing `assets/models/vehicles/mig21.glb` is reused by `FayidAircraftModel`. Its presence is only a visual stand-in; neither its historical identity in this attack nor the authored flight path is asserted as fact.

### Communications distance and world scale

- `FAYID_COORDINATE_SYSTEM` declares the alternative layout's coordinates in metres. The communications door is derived from `COMMS-01` at `[440, -290]`; the Scene 02 spawn is near `ADMIN-01` at `[10, 231.85]`. Their straight-line distance is approximately **673 m** before the correction.
- The previous distance calculation was Euclidean and referred to the communications-door target; there was no metres-conversion bug. The large value was caused by the fictional facilities' placement and the overall playable-area scale.
- **Correction:** Chapter 01 geometry, player coordinates, camera height, aircraft, props, terrain and environmental effects share a uniform `0.65` transform in Scenes 01 and 02. The authored layout coordinates are unchanged. Movement deltas and player coordinates are converted before collision and interaction queries; interior focus, eye height, waypoint bearing, and distance use the matching coordinate conversion.
- Stable initial-position tuples prevent objective-driven React renders from rerunning the first-person controller's camera initialization and resetting the player.
- The waypoint and distance continue to target the same communications door. The HUD displays rounded **straight-line gameplay metres**, not the length of the walkable road route. At the Scene 02 spawn this computes to approximately **438 m** after scaling. This is a source-coordinate calculation; it has not been measured in a live runtime walkthrough.
- Airport positions and their relative layout were not moved. Facility spacing, footprints, runway, buildings, NPCs and collision geometry are uniformly scaled together rather than shrinking only the visible environment.

## Survival gameplay

- **Active objective:** Existing gameplay state still advances from helping the injured soldier to the communications objective. Outdoor navigation continues to point to the active destination and is hidden when inside buildings.
- **Danger:** Three authored route danger zones become active during the outdoor communications and return stages. A player entering a zone's **36 m warning radius** sees a pulsing amber ground ring and hears a brief synthesized warning cue. Leaving before the **3.2 s fuse** cancels the pending blast. Each zone can detonate only once per scene run.
- **Damage:** The blast radius is **15 m**, with linear damage falloff, a **42-point maximum per event**, synthesized blast audio and a restrained camera shake. The initial health is **100**; no single event can incapacitate Salah. Blast visibility is checked by sampling the existing Scene 02 collision function along the segment between the player and blast.
- **Feedback and HUD:** Health is shown as an Arabic-labelled progress bar. Low health changes its color; a brief red edge flash and synthesized low hit tone signal damage.
- **Death/restart:** At zero health, movement and interactions stop and an Arabic incapacitation message appears for 2.2 seconds. The App then restarts only Scene 02 through its existing scene-start function. That increments the run key, remounts the scene with default phase, health, aircraft, NPC and hazard state, and replaces the old audio object with a fresh one. The selected direct-scene or Play All mode is not changed.
- **Difficulty:** Fuse, warning radius, blast radius, damage cap and initial health are centralized in `scene02Survival.tsx`. Their playability has not yet been tuned through a complete manual playthrough.

All three hazard coordinates and the sequence/timing are fictional design choices. They are not verified strike points, attack timing or tactical positions. All Scene 02 dialogue remains fictional dramatization.

## Files created

- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02AircraftMotion.ts`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02Survival.tsx`
- `docs/reports/CH01_SC02_CINEMATIC_SURVIVAL_AND_SCALE_REPORT.md`

## Files modified

- `src/game/chapters/chapter01/chapter01FayidSpace.ts`
- `src/game/chapters/chapter01/scenes/scene01-fayid-operations/Scene01Operations.tsx`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/Scene02FirstStrike.tsx`
- `src/game/chapters/chapter01/scenes/scene02-first-strike/scene02FirstStrikeAudio.ts`
- `src/app/App.tsx`
- `tests/scene02FirstStrike.test.ts`
- `docs/DECISIONS.md`
- `docs/MASTER_PLAN.md`

## Validation status

### Scene 01 startup correction (2026-12-16)

Scene 01 referenced `CH01_WORLD_SCALE` without importing it, causing a runtime
`ReferenceError`. The missing import was added. A browser reload displayed the
operations room, and a further reload recorded no page errors during an
eight-second observation. This does not constitute a complete gameplay test.
`npm.cmd run type-check` was retried but could not start: `OpenThread failed:
Access is denied`.

### Partial Scene 02 browser review (2026-12-16)

- The direct Scene 02 selection loaded, walking advanced the opening objective,
  and the objective changed to looking at the sky. Browser automation was
  denied pointer lock, so a synthetic mouse event was used solely to exercise
  the subsequent sequence; normal mouse-look was not verified.
- The sequence advanced to returning to the operations building. The door
  interaction worked, the injured-soldier interaction advanced, and moving the
  soldier to safety changed the objective to communications. The outdoor
  waypoint showed approximately 437 m.
- The outdoor sky rendered black; smoke was visible but faint against it.
  Striped rendering artifacts appeared on the interior floor, and characters
  overlapped at the doorway. The door prompt repeated the `E` key label.
- This was a partial visual and gameplay review, not a complete playthrough.
  Aircraft visibility and repeated movement, audio, hazard damage, restart,
  the communications sequence and the Scene 03 transition were not verified.

### Browser-review fixes (2026-12-16)

- Both playable cameras now include the existing scaled sky dome in their far
  clipping range. After restarting Scene 02, the sky and multiple smoke sources
  were visible; smoke opacity was increased and the two smaller emitters use
  56 particles each. Aircraft were visible at different positions in successive
  screenshots, but a full cycle and repeated passes were not measured.
- The operations-room floor was separated from the coplanar exterior
  foundation, and its corridor section no longer overlaps the room section.
  The previously observed floor stripes were absent in the inspected Scene 01
  and Scene 02 views.
- After the injured soldier reaches safety, the two assisting characters move
  to separate positions beside the entrance rather than occupying the doorway.
  A browser walkthrough reached the communications objective with the doorway
  unobstructed. The door prompt now shows `E` once; a browser-side check also
  verified the radio and exit-door prompt strings.
- The walkthrough again used a synthetic mouse movement after browser pointer
  lock was unavailable; it did not validate normal pointer-lock interaction.
  `npm.cmd run check` could not start: `OpenThread failed: Access is denied`.
  The added prompt tests were not run. Audio, hazards, the full communications
  route, death/restart and the final handoff remain unverified.

| Validation | Result |
|---|---|
| Focused Scene 02 tests | New cases cover scaled distance/coordinate round-tripping, aircraft pass/hide/repeat state, blast falloff and health-to-zero arithmetic. They could not be executed: VS Code test discovery found no matching test items. |
| TypeScript diagnostics | VS Code `problems` reported no diagnostics in the changed TypeScript/TSX files. This is editor diagnostics, **not** a successful `tsc` run. |
| TypeScript compiler | Not run. `npm.cmd run type-check` could not start because the command runner reported `OpenThread failed: Access is denied`. |
| ESLint | Not run. The combined project task could not start because no terminal was available. |
| Full tests | Not run for the same task-runner limitation. |
| Production build | Not run for the same task-runner limitation. |
| Browser/visual review | Partial review at `http://localhost:5173/`; see the dated findings above. An earlier attempt at `http://127.0.0.1:4179/` returned `ERR_CONNECTION_REFUSED`. |
| Full gameplay route and repeated death restart | Not tested in-browser. Do not treat the authored unit-test cases or editor diagnostics as runtime verification. |

Attempts made: `npm.cmd run type-check`; VS Code task `CONTROL-01 project checks`; targeted VS Code test discovery for `tests/scene02FirstStrike.test.ts`; and opening the existing local preview URL. The shell/task runner and preview server prevented execution, rather than producing failing application checks.

## Remaining limitations

- The 438 m figure is the straight-line distance at the spawn, not a route-distance measurement; the complete road path and repeated survival/restart loop need real gameplay testing.
- The 0.65 world scale is a gameplay scale applied consistently to both Chapter 01 scenes; visual validation of the resized airport and navigation/collision alignment remains outstanding.
- Aircraft passes and danger-zone events are broad fictional staging. The model, placement, timing and damage tuning are not historical claims.
- Automated TypeScript, lint, test and build checks remain outstanding because the available task runner could not start a terminal. No visual or end-to-end gameplay validation is claimed.
