OCTOBER 73 — Scene 02 Visual, Gameplay Flow & Scene Selection Improvements

Act as a senior game developer, technical artist, UI/UX designer, and gameplay systems engineer.

Inspect the existing repository and implement the improvements below. Work autonomously: do not stop to ask questions or wait for approval. Preserve existing working functionality and modify the current implementation rather than rebuilding systems unnecessarily.

1. Use the Correct Modern Fayid Airbase Environment

The project already contains more than one version of the Fayid Airbase environment.

- Identify and use the newer, modern Fayid Airbase environment that was created for the project.
- Do not use the older/first airport environment shown in the current Scene 02 result.
- Inspect the existing environment assets, scene configuration, and references to determine which version is the intended modern airport.
- Reuse the existing modern environment across Chapter 01.
- Do not create a duplicate airport, replace the modern environment, or introduce a different airport.
- Ensure Scene 02 starts in the correct location and remains geographically consistent with Scene 01.

If there is ambiguity between environment assets, inspect their usage and project history before choosing. Document which environment was selected and why.

2. Remove Building Textures Where Appropriate

Review the airport buildings and their materials.

- Remove the current building texture maps where they create the dark, noisy, dirty appearance seen in the screenshot.
- Prefer clean, carefully selected materials with appropriate base colors, roughness, and subtle surface variation.
- Preserve building geometry, windows, doors, architectural details, and lighting interactions.
- Do not make buildings look completely untextured or artificially flat.
- Avoid unnecessary texture removal from aircraft, ground surfaces, props, and other assets unless there is a clear visual reason.

The goal is a cleaner and more readable environment, not a loss of visual detail.

3. Use Existing Aircraft Models

The project already contains aircraft models in its assets/models directories.

- Search the existing model assets and identify aircraft suitable for the Scene 02 cinematic.
- Use the actual existing aircraft models instead of the primitive or custom placeholder aircraft currently being used.
- Reuse the existing models and their materials.
- Do not create replacement aircraft if suitable models already exist.
- Verify scale, orientation, placement, lighting, and visibility.
- Make sure aircraft are visually recognizable from the player's camera and from the cinematic camera.
- Avoid displaying aircraft at an excessively small scale or placing them where they are difficult to see.

Keep the cinematic generic and historically responsible. Do not introduce unverified aircraft specifications or tactical details.

4. Improve and Increase Smoke Effects

The current scene appears to have only one visible smoke location.

Improve the airfield atmosphere:

- Add multiple smoke sources across appropriate areas of the airfield.
- Use the existing particle/effect system if available.
- Create variation in smoke density, height, size, opacity, and movement.
- Avoid making every smoke source identical.
- Ensure smoke is visible from the player's normal camera position.
- Use performance-conscious particle counts and reuse existing effect infrastructure.
- Avoid excessive smoke that obscures navigation, objectives, characters, or important scene elements.

The result should communicate that the airfield is under attack without turning the entire screen into smoke.

5. Make the Objective HUD Dynamic and Sequence-Aware

The objective text currently appears in the top-right corner. Keep its general placement and visual identity, but make it work properly for every player objective, not just the main objective.

Every time the player receives a new task:

- Update the objective HUD immediately.
- Display the current task clearly in Arabic.
- Show only the active objective as the primary instruction.
- Update the text when the player completes an interaction or reaches a required location.
- Do not leave an old objective visible after it has been completed.
- Ensure objective transitions are connected to actual gameplay conditions, not arbitrary timers.

Scene 02 objective sequence

Inspect the existing narrative and gameplay implementation, then organize the tasks in the correct logical order.

For example, if Salah must inspect the papers before answering the telephone, the player must be instructed to inspect the papers first. The telephone objective must appear only when the story reaches that step.

Likewise:

- Clearly instruct the player when to speak to a character.
- Clearly instruct the player when to inspect an object.
- Clearly instruct the player when to use the telephone or radio.
- Clearly instruct the player when to help the injured soldier.
- Clearly instruct the player when to leave a building or regroup.

Do not invent new story events or change the approved narrative. Preserve the intended story and make its existing sequence understandable through gameplay objectives.

Navigation markers

When the player needs to move to a specific location outside buildings:

- Show a clear directional marker or waypoint leading to the destination.
- Make the destination recognizable from normal gameplay.
- Update or remove the marker when the objective changes or is completed.
- Prevent the marker from pointing to an incorrect or outdated destination.

When the player is inside a building, do not show an outdoor route line or an intrusive navigation path. Use the objective text and contextual interaction indicators instead.

Navigation must be optional guidance, not a replacement for the environment or exploration.

6. Improve the Overall Game Color Grading and Lighting

This is a game-wide visual improvement, not a Scene 02-only adjustment.

The screenshot currently looks excessively dark, muddy, and brown.

Inspect the project's global lighting, tone mapping, color management, fog, materials, and post-processing.

Improve the overall visual presentation while preserving the historical atmosphere:

- Increase readability of buildings, characters, aircraft, and important objects.
- Improve exposure and ambient lighting.
- Balance shadows so they retain depth without hiding important details.
- Adjust overly dark brown/black materials.
- Improve color separation between the sky, ground, buildings, and characters.
- Keep the environment visually coherent and historically appropriate.
- Avoid oversaturated colors, unrealistic brightness, or a cartoon appearance.

Apply changes through shared/global rendering settings or reusable environment configuration wherever appropriate.

Do not solve the issue by applying a temporary brightness boost to Scene 02 only.

Check other existing scenes to ensure the global changes improve consistency without damaging their visual appearance.

7. Add a Scene Selection Dropdown for Testing

I need to test individual scenes without replaying the entire chapter from the beginning.

Implement a scene selection dropdown or compact scene selector on the side of the game interface.

Required behavior

Default mode: Play All Scenes

- When the game starts normally, the default selection must be Play All Scenes.
- In this mode, Chapter 01 scenes play sequentially.
- Scene transitions must happen automatically.
- Do not stop at a scene-completion screen or require the player to manually press Continue between scenes unless the existing narrative explicitly requires player interaction.

Individual scene testing

The selector must also allow me to choose a specific scene directly, such as:

- Scene 01 — The Waiting Room
- Scene 02 — The First Strike
- Scene 03 — No Clear Orders
- Other implemented Chapter 01 scenes as they become available.

When an individual scene is selected:

- Start that scene directly.
- Initialize the correct scene state, player position, camera, objectives, NPCs, audio, and required environment.
- Do not require the player to complete previous scenes.
- Ensure the scene can be tested repeatedly without stale state from a previous run.

When the selector is set to Play All Scenes, preserve the normal sequential chapter flow.

UI requirements

- Keep the selector compact and visually unobtrusive.
- It should not obstruct gameplay or important HUD elements.
- Make it accessible during development/testing.
- If the project already has a debug/development UI, integrate the selector into it instead of creating a duplicate system.
- Ensure the default behavior remains Play All Scenes in the normal game launch.

Do not make individual-scene testing dependent on manually editing source code.

8. Investigate the Scene 02 Audio Disposal Warning

The screenshot displays a warning similar to:

"Scene 02 audio has already been disposed."

Investigate the audio lifecycle and scene transition logic.

- Find the source of the warning.
- Check whether audio resources are being disposed more than once.
- Check whether React component cleanup, scene transitions, and audio manager cleanup are conflicting.
- Ensure audio can start, stop, and transition correctly.
- Prevent duplicate disposal and stale audio references.
- Preserve proper cleanup when leaving a scene.
- Verify that replaying Scene 02 works correctly.

Do not simply hide or suppress the warning. Fix the underlying lifecycle issue.

9. Technical and Quality Requirements

- Inspect the current architecture before modifying files.
- Reuse existing systems, models, materials, and components wherever possible.
- Avoid unnecessary dependencies.
- Preserve first-person controls and interactions.
- Preserve Arabic RTL dialogue and objective presentation.
- Avoid camera jumps, clipping, broken collisions, and inaccessible objectives.
- Ensure scene transitions do not reset the player incorrectly.
- Keep performance stable, especially with multiple smoke effects.
- Do not remove existing functionality that is unrelated to these changes.

10. Validation and Reporting

After implementation:

1. Run the relevant automated tests.
2. Run TypeScript checks.
3. Run ESLint.
4. Run the production build.
5. Fix regressions introduced by these changes.
6. Inspect the scene visually if browser/runtime access is available.
7. Test Scene 02 directly through the scene selector.
8. Test Play All Scenes from the beginning.
9. Verify that transitions between scenes happen automatically.
10. Verify that objectives update in the correct order.
11. Verify that navigation markers appear outdoors and are absent indoors.
12. Verify that aircraft and multiple smoke sources are visible.
13. Verify that the audio disposal warning is fixed.

Do not claim visual validation if you could not actually run and inspect the scene.

Required final report

Create or update:

"CH01_SC02_VISUAL_AND_GAMEPLAY_IMPROVEMENTS_REPORT.md"

Include:

- Files changed.
- Which modern Fayid Airbase environment was selected.
- Which existing aircraft models were reused.
- How smoke effects were improved.
- How the objective sequence works.
- How outdoor navigation markers work.
- Which global lighting/color settings were changed.
- How the scene selector works and its default mode.
- The root cause and fix for the audio disposal warning.
- Test, TypeScript, ESLint, and build results.
- Any remaining limitations.
- Whether an actual visual/browser review was completed.

Work autonomously until implementation and validation are complete. Do not stop after writing a plan or report; implement the changes in the existing project.
