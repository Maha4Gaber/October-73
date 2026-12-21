# Fayid 500 - Phase 10 first cinematic mission

## Deliverables

- Mission state: `src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Mission.ts`
- Mission UI and character integration: `src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Scene.tsx`
- Mission test: `tests/fayidAirport500Mission.test.ts`
- Validation JSON: `Fayid_Airport_500/Tests/phase10_*.json`

## Mission flow

The mission starts with a 6.5-second opening title and establishing camera shot, then displays the briefing, restores gameplay, and progresses through:

1. Reach ADMIN-01.
2. Interact with the mission officer at the administration area.
3. Reach HANGAR-01.
4. Trigger the hangar dialogue.
5. Confirm completion.
6. Restart or return to the legacy scene.

## Character and dialogue

The mission uses the existing `egyptian_officer.glb` at `(0, 99)` with its `Idle` clip. It is a visual placeholder and is not claimed as a historically authenticated named officer or uniform.

## Browser evidence

- Opening cinematic: `Preview/phase10_opening_cinematic.png`
- Briefing: `Preview/phase10_mission_briefing.png`
- Player gameplay: `Preview/phase10_player_gameplay.png`
- Administration interaction: `Preview/phase10_admin_interaction_dialogue.png`
- Hanger objective: `Preview/phase10_hangar_objective.png`
- Dialogue: `Preview/phase10_dialogue_sequence.png`
- Mission completion: `Preview/phase10_mission_completion.png`
- Mission restart: `Preview/phase10_mission_restart.png`

## Actual validation

- The opening title and 6.5-second camera lock were visible.
- The briefing appeared and the `بدء المهمة` button started control.
- The player reached ADMIN-01 at approximately `(-2.2615, 97.66625)`.
- Pressing E at ADMIN-01 advanced the objective to HANGAR-01.
- The player reached the hangar area at approximately `(54.64251, -110.48425)`.
- Pressing E displayed the hangar dialogue and `متابعة`.
- Pressing `متابعة` opened the completion screen.
- Restart returned to the opening cinematic.
- Returning to `/` restored the legacy Fayid scene and selector.

## Regression

Phase 9 movement, camera switching, collision and player character remain in the same scene component. Existing Scene 01, Scene 02 and legacy scale `0.65` were not modified.

## Known limitations

- Placeholder officer dialogue is not recorded voice acting.
- The hangar character framing is a dialogue/UI moment, not a detailed cinematic rig.
- Mission failure, checkpoint persistence and full mission save systems remain outside this phase.
