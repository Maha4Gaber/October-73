OCTOBER 73 — Character System Architecture & Production Plan Update

Act as a Senior Game Architect and Character Pipeline Technical Director.

I have created two original 3D character models using Meshy AI and want to introduce them as the standard character models throughout the entire OCTOBER 73 game.

The two assets will be located at:

- "public/assets/models/characters/egyptian_soldier.glb"
- "public/assets/models/characters/egyptian_officer.glb"

1. Inspect the Existing Project

Before making changes:

- Inspect the current project architecture.
- Identify how NPCs, characters, placeholder models, scenes, animations, and GLB assets are currently managed.
- Identify all existing scenes and their character implementations.
- Check the existing character movement and animation systems.
- Check how models are loaded, cached, cloned, and disposed.
- Do not assume that every character is implemented in the same way.
- Do not create a second character system if an equivalent system already exists.

2. Add a Centralized Character Asset Structure

Use this proposed structure, adapting it to existing project conventions when necessary:

public/assets/models/characters/

- egyptian_soldier.glb
- egyptian_officer.glb
- README.md

src/game/characters/

- CharacterRegistry.ts
- CharacterModel.tsx
- CharacterFactory.ts
- CharacterAnimation.ts
- characterTypes.ts

Responsibilities:

- CharacterRegistry: centralized model paths and character definitions.
- CharacterModel: reusable GLB loading and rendering.
- CharacterFactory: creates the appropriate character based on character role.
- CharacterAnimation: handles available character animations.
- characterTypes: shared TypeScript character types.

Avoid duplicate model loading and unnecessary copies of large assets.

3. Define Character Roles

Create two primary character categories:

Soldier

Asset: "egyptian_soldier.glb"

Used for:

- Egyptian soldiers.
- Ordinary military personnel.
- Soldier NPCs.
- Supporting military characters.

Officer

Asset: "egyptian_officer.glb"

Used for:

- Military officers.
- Officer NPCs.
- Supporting command personnel.

Keep character identity, dialogue, rank, role, and behavior separate from the visual model category.

A character's rank or identity must not be inferred only from the GLB filename.

Do not automatically treat the generic officer model as an accurate historical likeness of a named historical person.

4. Global Scene Compatibility

The character system must be reusable across:

- Chapter 01 — Scene 01.
- Chapter 01 — Scene 02.
- Chapter 01 — Scene 03 and future scenes.
- All later chapters and scenes.

New scenes should be able to use the same character registry without implementing another model-loading system.

5. Rig and Animation Inspection

Inspect both GLB files and determine:

- Whether each model contains a skeleton.
- Whether the skeleton is valid.
- Whether animation clips are embedded.
- Whether the model is textured.
- Whether the model has a reasonable origin and scale.
- Whether the model faces the expected forward direction.
- Whether its feet align with the ground.

Do not assume either model is rigged or animated.

If a model is not rigged, document the limitation and propose the appropriate next step. Do not fabricate animation clips or pretend an unrigged model can perform skeletal animation.

6. Update the Production Plan

Update the existing game production plan and character documentation.

Include:

- New character system architecture.
- Asset directory structure.
- Soldier and officer role definitions.
- Scene integration strategy.
- Rig and animation status.
- Placeholder replacement strategy.
- Testing strategy.
- Known limitations.

Do not implement the complete character replacement in this phase unless required for the architecture.

Create:

"CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md"

Do not delete existing project plans or scene documentation. Update relevant references and preserve the current approved narrative and gameplay.

Work autonomously and report all findings.
