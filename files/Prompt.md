OCTOBER 73 — Scene 02: Aircraft Animation, Airbase Scale & Cinematic Survival Gameplay

Act as a senior gameplay engineer, cinematic designer, AI/animation developer, and technical director.

Implement the following improvements in the existing Scene 02. Work autonomously. Inspect the current architecture and reuse existing systems wherever possible. Do not stop after writing a plan: implement, test, and document the changes.

Preserve the existing narrative, Arabic dialogue, modern Fayid Airbase environment, player controls, scene selector, and Play All behavior.

1. Fix Aircraft That Remain Frozen in the Sky

The current screenshot shows an aircraft suspended in the air without meaningful movement.

Investigate the existing aircraft animation and cinematic implementation.

Requirements:

- Aircraft must move continuously and smoothly while visible.
- Do not leave aircraft frozen at a fixed position after their cinematic appearance.
- Use the existing aircraft models from the project.
- Add appropriate movement animation using the existing animation or scene-update architecture.
- Ensure aircraft movement remains consistent with the cinematic camera and normal gameplay camera.
- Avoid sudden teleportation, rotation jumps, or unnatural changes in direction.
- When an aircraft leaves the visible cinematic area, handle its exit cleanly.
- Ensure aircraft animations do not stop unexpectedly when the player regains control.
- Avoid creating unnecessary aircraft instances or memory leaks.

If the project uses React Three Fiber, implement animation through the appropriate frame-update mechanism and avoid unnecessary React state updates on every frame.

The cinematic should communicate an ongoing attack through broad visual storytelling. Do not attempt to recreate precise historical aircraft routes, attack choreography, or tactical positioning.

2. Review and Reduce the Fayid Airbase World Scale

The screenshot shows a distance of approximately 668 meters to the communications building, even after the player has already moved.

This distance feels excessive for the intended gameplay section.

Before changing the environment:

1. Inspect the current world-unit scale.
2. Inspect the actual positions of the player and communications building.
3. Inspect how the objective distance is calculated.
4. Check whether meters are being calculated correctly from world units.
5. Determine whether the problem is caused by the environment scale, incorrect target coordinates, or distance-conversion logic.

Then implement the appropriate correction.

World-scale requirements

- Reduce unnecessary walking distances across the playable airport.
- Preserve enough environmental space to make the airport feel believable.
- Maintain recognizable airport proportions and spatial relationships.
- Preserve the relative placement of buildings, aircraft, roads, runways, and landmarks.
- Update collisions, navigation, character movement, interaction ranges, and waypoint calculations consistently if the world scale changes.
- Do not shrink only the visible environment while leaving collision geometry and gameplay coordinates unchanged.
- Do not make the airport so small that it feels like a miniature model.

The player should experience a believable walk to the communications building without excessive empty travel.

Distance display

- Ensure the distance shown in the HUD is accurate.
- Display a reasonable rounded distance in meters.
- Update it as the player moves.
- Ensure it reaches zero or disappears when the destination is reached.
- Confirm that the waypoint and displayed distance refer to the same destination.

Do not simply hide or hardcode the distance to make it look smaller.

3. Expand Scene 02 Into a Cinematic Survival Sequence

The current Scene 02 should become a more immersive playable sequence.

The player is Salah. He must move toward the communications building while the airfield remains in a state of attack and disruption.

The sequence should combine:

- Normal first-person movement.
- Background cinematic events.
- Environmental danger.
- Player decision-making.
- Health and damage feedback.
- A fair restart system.

3.1 Cinematic atmosphere while moving

As the player moves toward the communications building:

- Keep the existing modern Fayid Airbase environment.
- Show the ongoing effects of the attack in the surrounding airfield.
- Use existing aircraft models and continuous aircraft animation.
- Include multiple smoke sources and environmental effects.
- Allow distant explosions and visual effects to occur in the background.
- Keep the player in control during the playable part of the sequence.
- Use short cinematic camera moments only when they genuinely improve storytelling.
- Return control to the player smoothly after each cinematic moment.

The environment should feel active rather than static.

Do not turn the whole sequence into a long cutscene. The player should remain involved.

3.2 Environmental danger and avoidance

Introduce gameplay danger zones around the environment.

- The player should be able to recognize when an area is dangerous.
- Use visual and audio cues to communicate nearby danger.
- The player should have a reasonable opportunity to move away from danger.
- Avoid unavoidable damage that gives the player no chance to react.
- Do not make the entire route dangerous at the same time.
- Keep the route to the communications building achievable.
- Do not block the objective with an unavoidable explosion or collision.

Use the existing environment and gameplay systems. Do not invent historically precise attack positions or a documentary reconstruction of the attack's tactical sequence.

3.3 Explosion proximity and player damage

When the player is sufficiently close to an environmental explosion:

- Apply damage based on proximity and the configured gameplay rules.
- Make damage fall off with distance.
- Avoid applying repeated damage every frame for the same explosion.
- Use a brief visual/audio feedback effect when the player is hurt.
- Ensure the health system is synchronized with the HUD.
- Prevent damage from occurring through walls or unrelated geometry when the existing collision architecture can support that check.

The player must not lose all health from a single distant or unavoidable effect.

3.4 Health HUD

Add a clear health indicator to the gameplay HUD.

Requirements:

- Display the player's current health.
- Start the scene with full health.
- Update immediately after damage.
- Make low health visually noticeable without obscuring the game.
- Keep the visual style consistent with the existing HUD.
- Support Arabic RTL layout.
- Avoid covering the objective text or scene selector.

Use a simple, readable health bar or equivalent indicator.

3.5 Death and restart behavior

If health reaches zero:

- Trigger a clear death/failure state.
- Briefly communicate that Salah has been incapacitated.
- Restart Scene 02 from its beginning.
- Reset player position, health, objective sequence, cinematic state, aircraft state, damage zones, audio, and scene-specific events.
- Ensure no duplicate NPCs, aircraft, smoke systems, or audio instances remain after restarting.
- Do not restart the entire Chapter 01.
- Preserve the selected scene-testing mode.

The restart must be reliable even after several consecutive attempts.

3.6 Fair difficulty and playability

The sequence should feel tense but remain completable.

- Tune explosion damage and danger frequency through centralized configuration.
- Avoid excessive damage.
- Avoid situations where the player cannot survive regardless of their decisions.
- Provide a viable path toward the communications building.
- Ensure the player can understand why damage occurred.
- Test the complete route multiple times.
- Adjust the difficulty based on actual gameplay testing.

Do not make the experience artificially easy, but do not make survival depend on luck.

4. Preserve the Objective Sequence and Navigation

Keep the existing objective system.

The active objective must guide the player toward the communications building.

- Keep the waypoint visible when the destination is outdoors.
- Update the waypoint if the destination changes.
- Keep the displayed distance accurate.
- Remove or update the waypoint after reaching the destination.
- Do not show outdoor route lines inside buildings.
- Preserve the existing Arabic objective text and interaction instructions.

The new survival mechanics must not interrupt or break the objective sequence.

5. Historical Presentation Guardrails

This is a historical educational game, not a claim to reproduce every operational detail of the historical attack.

Use broad environmental storytelling and clearly dramatized gameplay events.

Do not invent precise historical aircraft routes, attack timings, tactical positions, weapon specifications, or a documented sequence of individual strikes.

Keep fictional gameplay events distinct from verified historical events. Do not present invented events or dialogue as historical testimony.

6. Performance and Technical Requirements

- Reuse existing aircraft models, particle systems, audio infrastructure, and environment assets.
- Avoid unnecessary dependencies.
- Avoid per-frame React state updates for continuous animations.
- Prevent duplicate animation loops.
- Clean up event listeners, timers, audio, particles, and scene resources correctly.
- Ensure restarting Scene 02 does not cause resource-disposal errors.
- Preserve the modern Fayid Airbase environment.
- Preserve the individual-scene selector and Play All default.
- Maintain first-person controls and existing interactions.
- Keep the scene playable at stable performance with multiple smoke and explosion effects.

7. Required Testing

After implementation, perform these checks:

1. Confirm aircraft move continuously and never remain frozen in the air.
2. Confirm aircraft models are reused from the existing project assets.
3. Verify the actual distance to the communications building.
4. Confirm the HUD distance decreases correctly as the player moves.
5. Confirm the world scale and collision geometry remain consistent.
6. Test movement from the Scene 02 starting point to the communications building.
7. Confirm environmental danger is readable and avoidable.
8. Confirm explosion proximity causes appropriate damage.
9. Confirm health decreases and the HUD updates correctly.
10. Confirm health reaching zero restarts Scene 02 correctly.
11. Repeat the restart test several times.
12. Confirm audio, aircraft, smoke, and NPCs are not duplicated after restarting.
13. Confirm the objective sequence still works.
14. Confirm the player can complete the sequence.
15. Confirm Play All and direct Scene 02 testing both still work.

Run the relevant project checks:

- Tests
- TypeScript
- ESLint
- Production build

If browser/runtime access is available, visually inspect the scene and perform a real gameplay test. Do not claim that visual or gameplay testing was completed unless it was actually performed.

8. Required Report

Create:

"CH01_SC02_CINEMATIC_SURVIVAL_AND_SCALE_REPORT.md"

Include:

- Root cause of the frozen aircraft.
- Aircraft models reused.
- How aircraft animation was implemented.
- Root cause of the excessive displayed distance.
- Whether world scale or distance calculation was corrected.
- Any changes to airport dimensions and gameplay coordinates.
- How environmental danger works.
- How explosion proximity damage works.
- Health HUD implementation.
- Death and restart implementation.
- Difficulty configuration.
- Test results.
- Actual gameplay/visual validation status.
- Remaining limitations.

Implement the complete feature set. Do not stop after creating the report.
