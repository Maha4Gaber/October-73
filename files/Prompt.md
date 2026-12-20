Task: Integrate and Test a Rigged GLB/GLTF Character in an Existing React Three.js Game

Project Context

I have an existing 3D cinematic game developed using React, Three.js, and potentially React Three Fiber (R3F).

I have a real human character model in GLB/GLTF format with an existing rigged skeleton.

I want to replace the placeholder human shapes and dummy characters currently used in the existing game scenes with my actual character model.

Your task is to integrate the character into the existing project and test it in the actual game environments.

IMPORTANT: Work within the existing project architecture. Do not rebuild the game or create replacement scenes.

STEP 1: Inspect the Existing Project

Before making changes:

- Inspect the existing project structure.
- Identify all game scenes and existing placeholder characters.
- Locate the scene components and character controllers.
- Identify the camera systems and their First-Person / Third-Person transitions.
- Inspect existing lighting, environment, collision, and animation systems.
- Identify the existing 3D asset loading approach.

Do not modify anything until you understand the current implementation.

STEP 2: Import the GLB Character

Load the provided GLB/GLTF model using Three.js GLTFLoader or the existing R3F loading system.

Requirements:

- Preserve the original model hierarchy.
- Preserve materials, textures, and mesh structures.
- Preserve the existing skeleton and bone hierarchy.
- Verify that the model loads without errors.
- Check model dimensions and adjust its scale to fit the existing game world.
- Correct the model's position and orientation.
- Ensure the character's feet align with the ground.

Use SkeletonUtils.clone when necessary if the same rigged model needs to appear multiple times in the scene.

Avoid modifying the original imported asset.

STEP 3: Replace Placeholder Characters

Replace existing human placeholder meshes, capsules, and dummy shapes with the actual GLB character.

For every replacement:

- Maintain the original position.
- Maintain the original rotation.
- Maintain the original approximate scale.
- Preserve the original scene relationships.
- Preserve gameplay interactions and object references.
- Keep existing character placement and scene composition.

Do not remove unrelated environment objects.

STEP 4: Rig and Animation Validation

Since the GLB model already contains a rig, inspect its skeleton and animation clips.

Use Three.js AnimationMixer and AnimationAction, or the existing animation system.

Test:

- Idle.
- Walking.
- Running.
- Turning.
- Animation transitions.
- Bone deformation.
- Foot placement.
- Root motion behavior.

If animations are included in the GLB, use them.

If no compatible animation clips exist, report this instead of inventing animations.

Ensure animation mixers are updated correctly inside the render loop and cleaned up when components unmount.

STEP 5: First-Person Camera Integration

Integrate the character with the existing First-Person camera system.

Requirements:

- Maintain the current camera position and movement logic.
- Prevent the character's head and body from obstructing the camera.
- Test first-person visibility.
- Handle body and head visibility appropriately.
- Ensure camera rotation does not conflict with character rotation.

If first-person arms or hands are available, test their compatibility with the existing camera.

Do not change the existing camera system unnecessarily.

STEP 6: Third-Person Camera Integration

Integrate the full character model into the existing Third-Person system.

Test:

- Full-body visibility.
- Character following the camera.
- Character facing the correct movement direction.
- Smooth movement and rotation.
- Walking and running animations.
- Camera distance and clipping.
- Character-ground alignment.

Maintain the existing camera controls.

STEP 7: Cinematic Scene Integration

Test the character in the existing cinematic sequences.

Focus on:

- Wide cinematic shots.
- Medium character shots.
- Close-up facial shots.
- Character positioning relative to the camera.
- Lighting and shadows.
- Material appearance.
- Camera transitions between First-Person and Third-Person.

Preserve the existing cinematic camera sequences and scene timing.

STEP 8: Military Base Scene Test

Use the existing fortified military base environment as the primary integration test.

Verify:

- Character scale relative to buildings, doors, walls, and military equipment.
- Ground collision.
- Walking around the military environment.
- Correct shadows and lighting.
- No clipping through objects.
- No floating or sinking into the ground.
- Natural character appearance from different camera angles.

STEP 9: Technical Quality Assurance

Check for:

- GLB loading errors.
- Missing textures.
- Broken materials.
- Skeleton compatibility problems.
- Incorrect bone transformations.
- Animation glitches.
- Memory leaks.
- Duplicate animation mixers.
- Incorrect object disposal.
- Rendering performance issues.
- Console errors.

Optimize the character only if necessary without reducing visual quality significantly.

STEP 10: Final Deliverables

Provide:

1. The integrated character model inside the existing game scenes.
2. A list of modified project files.
3. A list of successfully tested scenes.
4. Screenshots showing the actual character in the military base.
5. First-Person and Third-Person test results.
6. Animation test results.
7. Any remaining technical issues.

IMPORTANT RESTRICTIONS:

- Do not redesign existing scenes.
- Do not replace the existing environments.
- Do not delete original assets.
- Do not break existing gameplay logic.
- Do not change the established cinematic camera system.
- Do not use placeholder characters as the final result.
- Do not claim a test passed unless it was actually executed.

Work incrementally and verify each integration stage before proceeding to the next.

FINAL GOAL:
Successfully replace the existing placeholder human characters with my actual rigged GLB/GLTF character model and verify that it works correctly in all existing game scenes using React Three.js.y the actual distance to the communications building.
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
