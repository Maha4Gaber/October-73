OCTOBER 73 — Global Character Model Integration & Scene Testing

Act as a Senior React Three Fiber Developer, Three.js Character Technical Artist, and Gameplay Integration Engineer.

Implement the centralized character system using the two existing original GLB assets:

- "public/assets/models/characters/egyptian_soldier.glb"
- "public/assets/models/characters/egyptian_officer.glb"

Use the architecture documented in "CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md", while respecting the actual existing repository architecture.

Work autonomously. Do not stop after creating a plan. Implement, integrate, test, and document the result.

1. Inspect Both GLB Models

Load and inspect both models.

For each model, verify:

- GLB loading succeeds.
- Geometry is present.
- Materials and textures load correctly.
- Skeleton and bones are present if the model is rigged.
- Embedded animation clips are available if any.
- Model scale is appropriate.
- Model orientation is correct.
- Character stands on the ground without floating or sinking.
- Character is visible under the game's lighting.

Do not silently substitute placeholder models if loading fails.

Report missing files or unsupported model properties clearly.

2. Implement Reusable Character Loading

Implement or update the centralized character loader.

Requirements:

- Load each GLB efficiently.
- Cache shared model resources.
- Avoid downloading the same model repeatedly for every NPC.
- Use safe cloning for multiple character instances.
- Ensure independently animated characters do not unintentionally share mutable skeleton state.
- Dispose of resources correctly.
- Avoid memory leaks during scene changes and restarts.

Use the existing React Three Fiber and Three.js architecture.

3. Replace Existing Character Placeholders

Inspect every implemented scene and identify all human character placeholders.

Replace them according to their role:

- Soldier placeholders → "egyptian_soldier.glb"
- Officer placeholders → "egyptian_officer.glb"

Preserve:

- Existing character positions.
- Existing character IDs.
- Dialogue and voice assignments.
- Interaction triggers.
- Story events.
- Character movement logic.
- Scene-specific behavior.
- Existing collision and navigation behavior.

Do not replace non-human objects or unrelated models.

Do not change the approved story or dialogue.

4. Apply the System Across All Scenes

Use the centralized character system throughout the game.

Inspect all existing scene files, including but not limited to:

- Chapter 01 Scene 01.
- Chapter 01 Scene 02.
- Chapter 01 Scene 03, if implemented.
- Other implemented scenes and chapters.

Do not limit the implementation to Scene 02.

For scenes that are not yet implemented, ensure the shared character system is ready for future use, but do not create fictional scenes just to demonstrate the models.

5. Character Animation

If the GLB contains a valid rig and animation clips:

- Connect the clips to the existing animation system.
- Use appropriate animations when available.
- Support idle behavior.
- Support walking behavior where the character actually moves.
- Support other available actions only when suitable clips exist.
- Ensure animations transition smoothly.
- Avoid sliding feet where possible.
- Ensure animation state does not reset unexpectedly during dialogue or interaction.

If the models are rigged but have no embedded animation clips, document that distinction and integrate the rig without inventing clips.

If a model is unrigged, preserve its appearance and report that skeletal animation requires a rigging step before implementation.

Do not break existing character movement just because animation clips are unavailable.

Additional Requirement — Rigged Character Animation Integration

Both supplied GLB character models are rigged and contain skeletal structures.

Treat them as rigged character assets and perform a detailed skeleton inspection.

For each model:

1. Identify the skeleton hierarchy and bone structure.
2. Inspect all embedded animation clips.
3. Identify animation names and durations.
4. Verify that the animation clips target the correct skeleton.
5. Check for missing or incorrectly mapped bones.
6. Verify that the character's root motion and ground alignment are correct.

Animation Integration

Use Three.js AnimationMixer and the existing React Three Fiber animation architecture.

Implement a reusable animation controller that supports:

- Idle
- Walk
- Run, if available
- Turn, if available
- Other embedded animations when appropriate

Use smooth crossfades between animation states.

Do not assume that animation clips exist simply because the model is rigged.

If required animations are missing, report exactly which clips are missing and keep the animation controller ready for additional clips.

Multiple Character Instances

When multiple soldiers or officers use the same GLB:

- Ensure every animated character has an independent skeleton instance.
- Use safe skeleton-aware cloning.
- Ensure one character's animation does not affect another character.
- Share immutable geometry and materials where safe.
- Avoid duplicate asset downloads.

Animation Testing

Test at least:

- One soldier standing idle.
- One soldier walking.
- One officer standing idle.
- One officer walking.
- Multiple soldiers animating simultaneously.
- Multiple officers animating simultaneously.
- Scene transitions and scene restarts.

Verify that characters do not slide excessively, float, sink into the floor, or deform incorrectly.

Document the actual available clips and any missing animation requirements in the integration report.



6. Character Appearance and Consistency

Ensure:

- Soldier models use consistent sizing.
- Officer models use consistent sizing.
- Characters do not float above the ground.
- Characters do not sink into floors.
- Models do not clip through walls or other characters.
- Character orientation matches dialogue and interaction targets.
- Faces and bodies remain visible under the global lighting.
- Materials and textures are preserved.
- Existing environment color grading is not unintentionally altered.

Create per-character configuration for scale and offsets when necessary, rather than hardcoding different adjustments throughout individual scenes.

7. Historical and Narrative Integrity

The generic soldier and officer models are visual character categories.

Keep individual character identities, ranks, dialogue, and historical roles separate.

Do not automatically claim that the generic officer model accurately depicts Major General Saad El-Din El-Shazly or any other real historical person.

Preserve the approved narrative and existing character identities.

8. Performance

- Reuse cached GLB assets.
- Avoid loading duplicate copies unnecessarily.
- Avoid excessive draw calls where possible.
- Use instancing only when compatible with character animation and individual behavior.
- Avoid unnecessary React state updates during animation.
- Prevent resource leaks when switching scenes.
- Preserve acceptable frame rate when several NPCs are visible.

9. Required Testing

Test the following:

Asset tests

- Soldier GLB loads.
- Officer GLB loads.
- Materials and textures are correct.
- Scale and orientation are correct.
- Rig and animation availability are reported accurately.

Scene tests

- Scene 01 displays the correct soldier and officer models.
- Scene 02 displays the correct soldier and officer models.
- Every other implemented scene uses the correct character category.
- NPC dialogue still works.
- Interactions still work.
- Character positions and collisions remain correct.
- Scene transitions do not create duplicate characters.

Repeated-use tests

- Enter and leave Scene 02 several times.
- Restart Scene 02 several times.
- Switch between individual scene testing and Play All.
- Verify that models are not duplicated.
- Verify that animations and audio do not leak between scene instances.

10. Validation

Run:

- Automated tests.
- TypeScript checks.
- ESLint.
- Production build.

If browser/runtime access is available, inspect actual gameplay in every implemented scene.

Do not claim visual validation unless it was actually performed.

11. Required Report

Create:

"CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md"

Include:

- Files changed.
- Soldier and officer asset paths.
- GLB loading results.
- Rig and animation inspection results.
- Scenes updated.
- Number of soldier instances and officer instances integrated, if measurable.
- Placeholder models replaced.
- Any remaining placeholders.
- Performance considerations.
- Test results.
- Visual inspection results.
- Known limitations and next steps.

Do not stop after creating the report. Complete implementation and validation first.

