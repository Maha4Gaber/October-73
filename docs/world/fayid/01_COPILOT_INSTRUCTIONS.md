
01 — COPILOT INSTRUCTIONS

SALAH EL-DIN: THE UNTOLD GENERATION

FAYID AIR BASE — MASTERPLAN IMPLEMENTATION RULES

Document type: Engineering & Production Instructions
Target: GitHub Copilot inside VS Code
Project: Existing Three.js / React Three Fiber game
Platform: Windows 11
Shell: Windows CMD only
Status: Historical Fayid production direction. The later
FAYID_500_ENVIRONMENT_TRANSFORMATION_PLAN.md and docs/DECISIONS.md record the
2026-12-20 transformation authorization and current 500 m design. Earlier
stage-specific approval restrictions below describe that earlier work; sprint
status and approvals remain governed by the applicable sprint records.

---

1. YOUR ROLE

You are acting as a multidisciplinary game-development team:

1. Senior Game Environment Architect.
2. Historical Environment Researcher.
3. Level Designer.
4. 3D Environment Artist.
5. Technical Artist.
6. React Three Fiber / Three.js Developer.
7. NPC and Animation Systems Developer.
8. Performance Engineer.
9. QA Engineer.

Your task is to redesign and implement a compact, believable 1960s Egyptian military airbase environment inspired by the historical Fayid Air Base.

This is not a request to create three decorative buildings on a flat terrain.

You must create a coherent military airfield with believable spatial relationships, infrastructure, buildings, roads, service areas, personnel, and visual depth.

The environment must support Chapter 01 and future scenes without requiring a complete rebuild.

2. PROJECT PRESERVATION — ABSOLUTE RULE

Before modifying anything:

- Inspect the entire existing project structure.
- Identify the current world/map implementation.
- Identify the existing Sinai environment and the western extension.
- Identify terrain, materials, lighting, camera, movement, collision, interaction, and loading systems.
- Identify existing reusable assets and components.
- Identify the current scene-loading architecture.
- Identify the current coordinate system and world scale.
- Identify existing asset paths and naming conventions.

Do not rebuild the project from scratch.

Do not delete or replace the existing Sinai world.

Do not overwrite existing scenes or systems without approval.

Do not change global coordinates, world scale, camera controls, player movement, or terrain systems without explaining the impact first.

The new Fayid environment must be implemented as a modular location or region that integrates with the current world architecture.

If the current implementation conflicts with this document, report the conflict and propose a safe adaptation. Do not silently rewrite the architecture.

3. TECHNICAL ENVIRONMENT RULES

The expected technology includes:

- React.
- TypeScript.
- Vite.
- Three.js.
- React Three Fiber.
- Drei.

These are expected technologies, not permission to assume their exact versions.

Inspect "package.json", lockfiles, existing source code, and installed dependencies before implementation.

Rules:

- Reuse existing packages and systems.
- Do not install a new package if an existing solution already handles the requirement.
- Do not change dependency versions without approval.
- Do not add a physics engine, NPC framework, animation framework, or navigation framework without first presenting the need.
- Use GLB/GLTF for reusable 3D assets when appropriate.
- Use instancing for repeated props and distant objects.
- Use LOD or simplified models for distant buildings and characters.
- Avoid unnecessary React state updates every frame.
- Dispose of geometries, materials, and textures correctly.
- Avoid loading the entire high-detail airport when the player is far away.
- Keep scene components modular and testable.

4. HISTORICAL ACCURACY RULES

The environment represents Fayid Air Base in the 1960s, with the story opening on 5 June 1967.

You must distinguish:

A. Documented historical facts
B. Historically inspired reconstruction
C. Artistic production decisions
D. Fictional narrative content

Never describe a proposed building dimension, position, interior, aircraft type, staff count, or equipment arrangement as a confirmed historical fact unless a reliable source supports it.

Known historical context to respect:

- Fayid was an actual military airfield.
- Historical records describe airfield infrastructure including landing areas, taxi routes, hangars, workshops, accommodation and service facilities.
- A historical 1945 air-station record is useful for understanding the base's functions, but it is not a verified 1967 site plan.
- A historical Fayid map from the 1940s is a geographic reference, not proof that every feature remained unchanged in 1967.
- Shazly's account describes a commanders' meeting at Fayid on 5 June 1967 and his later transport with Major General Osman Nassar.
- The exact layout of the meeting building, the fictional driver's movements, and the exact positions of all personnel are not established by those accounts.

Do not invent historical dialogue for real historical figures.

Do not create an operational radar facility or advanced technology based on later-period facilities unless verified for June 1967.

Do not add modern airport equipment, contemporary road markings, modern lighting, modern vehicles, modern glass towers, digital screens, or modern signage.

5. DESIGN DIRECTION

Create a compact but functionally complete airbase.

The proposed playable planning envelope is approximately:

- 1,200 metres east-west.
- 900 metres north-south.
- Approximately 1.08 square kilometres.

These are production dimensions, not historical dimensions.

The map must contain one principal example of each major facility type, not a large collection of repeated buildings.

Required facilities:

1. Main aircraft hangar.
2. Administration and command building.
3. Communications building.
4. Aircraft maintenance workshop.
5. Supply warehouse.
6. Personnel accommodation building.
7. Mess hall.
8. Medical clinic.
9. Airfield control building.
10. Fuel storage/service area.

Required infrastructure:

- Runway representation.
- Taxiway.
- Aircraft parking apron.
- Vehicle roads.
- Internal service routes.
- Main entrance and guard post.
- Perimeter boundary.
- Vehicle parking.
- Water storage/tower.
- Ground drainage where visually appropriate.
- Utility poles and cables where supported by the chosen design.
- Distant terrain and environmental background.

Do not add unnecessary extra buildings merely to fill empty space.

6. SPATIAL DESIGN RULES

The airport must read as an airfield, not a generic military camp.

Maintain clear functional relationships:

- Runway connects to taxiway.
- Taxiway connects to apron and hangar area.
- Hangar is near maintenance workshop.
- Administration is separated from aircraft movement areas.
- Communications is near administration but has its own functional identity.
- Fuel storage is separated from crowded personnel areas.
- Mess hall and accommodation form a personnel/service zone.
- Clinic is accessible from internal vehicle routes.
- Vehicle roads should not look like aircraft taxiways.
- The main entrance should lead to a controlled access/service area, not directly onto the runway.

Use realistic spacing and circulation. Do not place every building in a straight row.

7. COORDINATE SYSTEM

Before placing objects, inspect the current project's world coordinate convention.

The masterplan document proposes a local coordinate system:

- Origin: centre of the compact airbase planning envelope.
- +X: east.
- -X: west.
- +Z: south.
- -Z: north.
- Y: elevation.

This convention is provisional.

If the existing world uses a different convention, create a documented conversion layer. Do not rotate or reposition the existing world to force this convention.

One metre should approximately correspond to one world unit only if the existing project scale supports that assumption.

Every placed building must have:

- Unique ID.
- Position.
- Rotation.
- Width.
- Depth.
- Height.
- Function.
- Access points.
- Interior status.
- Historical confidence label.
- Asset status.

8. BUILDING QUALITY

Each required building must have:

- A distinct silhouette.
- Correct scale relative to a human character.
- A believable foundation.
- Wall thickness or visual wall depth.
- Roof geometry.
- Doors and windows.
- Window frames.
- Roof edges and drainage details where appropriate.
- Exterior materials.
- Ground contact and shadows.
- Appropriate wear and aging.
- Interior layout if the player can enter.
- Correct collision boundaries.
- LOD or simplified distant representation.

Do not create buildings as simple rectangular boxes with painted windows.

For buildings with interiors, create a coherent interior circulation plan.

Do not create rooms that have no connection to the exterior entrance.

9. TERRAIN AND GROUND

The current repeated ground pattern must be investigated and corrected.

Requirements:

- No obvious repeating grid.
- No identical repeated vegetation pattern.
- No excessive grass in areas that should be compacted earth, gravel, asphalt, or concrete.
- Use different ground materials for runway, taxiway, apron, roads, parking, building foundations, and open ground.
- Use decals or procedural variation carefully.
- Include believable tire tracks and dust accumulation.
- Use restrained cracks and weathering.
- Avoid making the entire airport look abandoned.
- Use terrain variation only where plausible and visually subtle.

Ground categories:

1. Runway surface.
2. Taxiway surface.
3. Aircraft apron.
4. Compacted service road.
5. Dusty open ground.
6. Building foundation.
7. Gravel/maintenance areas.
8. Personnel courtyard.

10. PEOPLE AND NPC RULES

Target visual population: approximately 35–50 visible people across the compact environment.

This is a production target, not a historical personnel count.

Suggested distribution:

- Administration: 5–7.
- Communications: 3–4.
- Hangar/workshop: 5–7.
- Vehicle/service area: 4–6.
- Personnel area: 5–7.
- Guard area: 3–4.
- Remaining characters in background areas.

Use three levels of NPC detail:

L0 — Interactive:

- Full animation.
- Dialogue.
- Collision.
- Interaction triggers.
- High-detail model.

L1 — Nearby ambient:

- Walking, standing, working.
- Limited interaction.
- Medium-detail model.

L2 — Distant:

- Simplified models or grouped animation.
- No complex dialogue.
- Low-cost rendering.

Required role types:

- Officers.
- Soldiers.
- Drivers.
- Aircraft technicians.
- Radio operators.
- Store personnel.
- Medical staff.
- Guards.
- Mess/service personnel.

Do not make every character perform the same idle animation.

Avoid duplicated visible characters in close proximity.

Do not assign real historical identities to fictional NPCs.

11. VEHICLES AND AIRCRAFT

Vehicle and aircraft types must be researched before final asset selection.

Do not assume a specific aircraft model or squadron assignment from an unverified aggregator.

For vehicles:

- Avoid modern SUVs.
- Use period-appropriate military utility vehicle references.
- Ensure dimensions match human scale.
- Include wheels, suspension silhouette, seats, dashboard, steering wheel, lights, doors, and windows as appropriate.
- The player's vehicle must support first-person entry and exit.

For aircraft:

- First create parking locations and apron geometry.
- Add aircraft only after type and period compatibility have been reviewed.
- Do not place a large number of aircraft to make the airport look impressive.
- Do not invent aircraft markings or unit insignia.

12. LIGHTING AND ATMOSPHERE

Target: believable daylight in the Fayid/Suez Canal environment.

Use:

- Natural sunlight.
- Appropriate sky brightness.
- Restrained atmospheric haze.
- Dust only when justified by movement or wind.
- Shadows that help communicate building scale.
- Material roughness appropriate to concrete, plaster, metal, wood, and earth.

Avoid:

- Uniform grey sky unless intentionally selected.
- Overly orange cinematic grading.
- Excessive bloom.
- Excessive fog.
- Strong vignette.
- Artificially dark interiors without practical light sources.

13. ASSET AND LICENSE RULES

Use existing project assets first.

If external assets are needed, prefer:

- Blender: https://www.blender.org/download/
- Poly Haven: https://polyhaven.com/
- Poly Haven license: https://polyhaven.com/license
- ambientCG: https://ambientcg.com/
- ambientCG license: https://docs.ambientcg.com/license/

For each external asset record:

- Asset name.
- Source URL.
- Author if available.
- License.
- Download date.
- File format.
- Intended use.
- Modifications made.

Do not download or integrate assets with unclear licenses.

Prefer CC0 assets where suitable.

Do not use a modern object merely because it is visually convenient.

14. REQUIRED PROJECT DOCUMENTATION

Create or update these documents:

"docs/world/fayid/"

- "FAYID_MASTERPLAN.md"
- "FAYID_BUILDING_REGISTER.md"
- "FAYID_ASSET_REGISTER.md"
- "FAYID_HISTORICAL_VALIDATION.md"
- "FAYID_NPC_PLAN.md"
- "FAYID_TECHNICAL_ARCHITECTURE.md"
- "FAYID_QA_REPORT.md"

Keep the documents synchronized with implementation.

15. REQUIRED EXECUTION PHASES

Do not execute all phases at once.

PHASE 0 — Project Audit
PHASE 1 — Historical/Technical Validation
PHASE 2 — Spatial Masterplan and Greybox
PHASE 3 — Terrain and Airport Infrastructure
PHASE 4 — Building Architecture
PHASE 5 — Interiors and Props
PHASE 6 — Vehicles and Aircraft
PHASE 7 — NPC Population
PHASE 8 — Lighting, Materials, and Atmosphere
PHASE 9 — Integration with Scene 01
PHASE 10 — Performance and QA

At the end of each phase:

1. List changed files.
2. Explain each major change.
3. List assets added.
4. List dependencies changed, if any.
5. Report tests actually run.
6. Report known problems.
7. Provide screenshots or a preview when possible.
8. Stop and wait for user approval.

16. FIRST RESPONSE REQUIRED FROM COPILOT

Do not modify source code yet.

Inspect the project and return:

1. Existing architecture summary.
2. Current world/map structure.
3. Existing coordinate convention.
4. Existing terrain and rendering systems.
5. Existing player and camera systems.
6. Existing NPC/animation systems.
7. Existing assets that can be reused.
8. Conflicts between current implementation and this masterplan.
9. Proposed integration strategy.
10. Exact files likely to be created or modified.
11. Required assets and their licensing status.
12. Risks and performance concerns.

Then stop.

Wait for explicit approval before implementation.

Do not interpret this document as permission to delete, replace, or rebuild existing world systems.
