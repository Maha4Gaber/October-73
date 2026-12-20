# Fayid 500 - Phase 9 playable gameplay foundation

## Deliverables

- Player controller: `src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Player.tsx`
- Integrated scene: `src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Scene.tsx`
- Validation JSON: `Fayid_Airport_500/Tests/phase9_*.json`

## Player and controls

The existing `egyptian_soldier.glb` is used as a placeholder military character. Walk and run clip names are `Walking` and `Running`; idle uses the model bind pose because no soldier idle clip was verified.

Controls:

- WASD / arrow keys for movement.
- Shift for running.
- V switches First Person and Third Person.
- C toggles a simple cinematic pause/resume state.
- E triggers the nearest real building interaction.
- Escape releases pointer lock.
- Touch buttons provide W/A/S/D alternatives.

## Movement and collision

The player spawns at `(-100, 170)`. It remains inside the 500 m navigation bounds, receives a first-person eye height of 1.72 m, and uses building footprint proxies plus a perimeter gate proxy.

Browser collision validation stopped at `z = 97.4285` against `ADMIN-01` and did not pass through it.

## Mission

The objective is to reach `ADMIN-01` near `(0, 90)`. Browser movement completed it at `(-2.28094, 97.66775)`.

## Cinematic and interaction

Pressing C paused movement and pressing C again restored control. Pressing E near ADMIN-01 displayed `مبنى ADMIN-01`.

## Browser evidence

- `Preview/phase9_player_third_person.png`
- `Preview/phase9_first_person.png`
- `Preview/phase9_camera_switch.png`
- `Preview/phase9_interaction_prompt.png`
- `Preview/phase9_mission_progress_or_completion.png`
- `Preview/phase9_mission_completion.png`
- `Preview/phase9_cinematic_paused.png`
- `Preview/phase9_cinematic_restored.png`

## Limitations

- Soldier period uniform accuracy remains unverified.
- Jumping is not implemented.
- Collision is based on simplified building footprints and perimeter proxy, not visual-mesh raycasts.
- The mission framework is a small reusable UI/state foundation, not a full mission data system.
- Touch controls are basic on-screen buttons, not full virtual joysticks.
- Gamepad support remains unimplemented.
