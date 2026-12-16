I need you to revise the existing implementation of Chapter 01, Scene 02 according to the following updated creative direction.

IMPORTANT: Do not rebuild Scene 02 from scratch. Modify the existing implementation while preserving all working gameplay, interactions, dialogue, tests, and systems.

CHANGE 1 — THE ENTIRE CHAPTER TAKES PLACE AT FAYID AIRBASE

The complete Chapter 01 must take place within the existing Fayid Airbase environment already created in the project.

The airport environment is already available and must be reused throughout all Chapter 01 scenes.

Requirements:

- Reuse the existing airport environment.
- Allow the player to move between its existing areas whenever the narrative requires.
- Use the existing operations building, exterior areas, airfield, runways, and aircraft areas where available.
- Do not create a second airport.
- Do not replace or duplicate the existing environment.
- Do not move Chapter 01 to unrelated locations.
- Preserve continuity of geography and player position between scenes.
- Add only the missing props, interactions, and effects required by the story.

CHANGE 2 — REPLACE THE OPENING OF SCENE 02

The new opening must work as follows:

Step 1: Salah exits the operations building

Scene 02 begins with Salah leaving the operations building.

He is now outside in the existing Fayid Airbase environment.

The player remains in first-person perspective and has control of movement.

Step 2: He hears aircraft overhead

While walking outside, Salah begins hearing aircraft engines in the sky.

The sound gradually becomes more noticeable.

Nearby personnel start reacting to the sound.

One or two soldiers look upward.

Salah stops and raises his head toward the sky.

Step 3: Cinematic aircraft reveal

Trigger a short cinematic sequence.

Show enemy aircraft flying over the airbase and attacking Egyptian aircraft on the airfield.

The sequence must communicate the surprise and scale of the attack without inventing precise historical aircraft models, weapons, flight paths, attack timings, or tactical details.

Use generic, historically appropriate aircraft visuals if exact models have not been verified.

The cinematic should:

- Establish that the aircraft are attacking Fayid Airbase.
- Show the danger to aircraft on the ground.
- Use believable environmental effects and sound.
- Avoid exaggerated Hollywood action.
- Avoid presenting invented tactical details as historical fact.

After the cinematic, return control to the first-person player.

Step 4: Return to the human experience

After the attack becomes visible, Salah hears explosions and people shouting.

He sees smoke and confusion around the airbase.

He must return toward the operations building to help the people inside.

This return must be physically consistent with the existing airport layout.

Step 5: Continue the existing Scene 02

Keep the existing implemented gameplay wherever possible:

- Help the injured soldier.
- Encounter communication failure.
- Interact with the radio operator.
- Navigate the damaged building.
- Help personnel.
- Exit the building.
- Reach the exterior regrouping point.
- Play the existing final dialogue.
- Transition to Scene 03.

Do not remove working features simply because the opening has changed.

IMPORTANT IMPLEMENTATION RULES

1. Inspect the existing Scene02FirstStrike.tsx and App.tsx before editing.
2. Inspect the actual existing Fayid Airbase environment and reuse it.
3. Preserve all working systems and interactions.
4. Ensure the player can physically move between the exterior and operations building.
5. The cinematic must not permanently take control away from the player.
6. Restore first-person control correctly after the cinematic.
7. Avoid camera clipping and sudden camera-position jumps.
8. Make sure the scene can be completed without softlocks.
9. Keep Arabic dialogue and subtitles working correctly.
10. Update the scene documentation and implementation report.
11. Run tests, TypeScript checks, lint, and production build.
12. Fix any new errors introduced by your changes.

FINAL ACCEPTANCE CRITERIA

The revised Scene 02 must follow this exact narrative order:

1. Salah exits the operations building.
2. He hears aircraft overhead.
3. He looks toward the sky.
4. A cinematic shows enemy aircraft attacking Egyptian aircraft at Fayid Airbase.
5. Control returns to the player.
6. Salah reacts to the attack and returns to help people inside the operations building.
7. The existing injured-soldier sequence continues.
8. The communications sequence continues.
9. Salah exits and reaches the regrouping point.
10. The existing dialogue and transition to Scene 03 play correctly.

The entire scene must use the existing Fayid Airbase environment.

Do not stop after analysis. Implement the changes, validate them, and provide a report describing exactly what changed.

Work autonomously. Do not ask me for approval.
