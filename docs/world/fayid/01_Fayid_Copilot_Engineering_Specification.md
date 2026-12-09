Fayid Air Base — Engineering Specification

1967 Historical Environment Redesign

Project: October 73 — Historical FPS Environment
Environment: Fayid Air Base
Historical Target: 1967
Engine: Three.js / React Three Fiber
Repository: "D:\react three\october-73"
Primary Spatial Reference: Existing project GIS and terrain pipeline
Implementation Strategy: Preserve, audit, improve, and integrate existing systems. Do not rebuild the environment from scratch.

---

1. Project Objective

Redesign and improve the existing Fayid Air Base environment to represent a historically plausible Egyptian air base environment for the year 1967.

The redesign must improve:

- Terrain integration.
- Airfield ground surfaces.
- Runway, taxiway, apron, and road geometry.
- Building exteriors and approved interiors.
- Navigation and collision.
- Environmental materials.
- Lighting and atmosphere.
- Scene 01 integration.
- Asset organization and rendering performance.

The work must preserve the existing project architecture and reuse existing assets, geometry, data, and systems wherever technically appropriate.

This is an improvement and integration project, not a clean replacement project.

2. Non-Negotiable Preservation Rules

Before modifying anything, inspect the repository and identify the current implementation.

The following must be preserved unless the user explicitly approves a change:

1. Existing Sinai world geometry and world scale.
2. Existing world coordinate conventions.
3. Existing Fayid local coordinate system.
4. Existing GIS source data and terrain pipeline.
5. Existing 17 facility records.
6. Existing Scene 01 route and event sequence.
7. Existing Scene 01 dialogue and narrative content.
8. Existing NPC systems.
9. Existing atmosphere and audio systems.
10. Existing asset-loading infrastructure.
11. Existing working preview routes.
12. Existing Git history and user-created files.

Do not delete, rename, replace, or substantially restructure existing systems merely because a different implementation appears cleaner.

Do not create a second parallel implementation when an existing system can be extended safely.

Do not remove unused-looking components or loaders without proving that they are genuinely unused and obtaining approval.

3. Historical Accuracy Policy

The target year is 1967.

All historically meaningful elements must be classified as one of the following:

- Verified: Supported by a reliable historical source.
- Reconstructed: Built using reliable general evidence, but exact local details are unavailable.
- Fictional: Created for gameplay or narrative purposes.
- Unverified: Insufficient evidence to make a reliable claim.

Do not invent or confidently assert:

- Exact historical building locations.
- Exact runway dimensions.
- Exact aircraft types or markings.
- Exact vehicle types.
- Exact military equipment.
- Exact base boundaries.
- Exact building functions.
- Exact historical colors or insignia.

If reliable evidence is unavailable, use a visually plausible reconstruction and document the uncertainty.

The project must not present fictional reconstruction as verified historical fact.

4. Repository Instructions and Source of Truth

The repository contains multiple instruction documents.

Relevant Fayid-specific instruction file:

"docs/world/fayid/01_COPILOT_INSTRUCTIONS.md"

The existing ".github/copilot-instructions.md" describes a different project context and must not be treated as the authoritative Fayid design specification.

Do not modify ".github/copilot-instructions.md" as part of this task without explicit approval.

Use the Fayid-specific instructions, this engineering specification, existing technical documentation, and the actual implementation as the primary references.

If two documents conflict:

1. Preserve existing working behavior.
2. Identify the conflict.
3. Explain the technical consequence.
4. Recommend the smallest safe resolution.
5. Stop for approval before making a consequential change.

5. Coordinate System and GIS

5.1 Existing coordinate conventions

The current project uses:

- "+X": East.
- "+Z": South.
- "+Y": Vertical.
- Fayid local coordinates: meters.
- Local origin: Existing Fayid planning center.

Do not change these conventions.

Do not rotate, rescale, or relocate the existing world to simplify the redesign.

5.2 GIS as the primary spatial reference

Use the existing GIS and terrain pipeline as the spatial and elevation reference.

Do not block the project waiting for a new GIS dataset or a new historical survey.

The current GIS data is based on Copernicus DEM GLO-30. It is a modern Digital Surface Model (DSM), not a historical 1967 ground survey and not a guaranteed bare-earth DTM.

The project reprojects GIS data into EPSG:32636.

The existing "SCENE01_FAYID_ANCHOR" is an approximate locality/planning anchor. It must not be described as a verified historical coordinate for the air base.

The GIS is suitable as the current project spatial reference, but it does not prove the exact 1967 layout of buildings, roads, or airfield infrastructure.

5.3 Terrain integration requirements

Inspect the current terrain implementation before changing it.

The redesign must:

- Preserve existing GIS source data.
- Preserve existing terrain mapping.
- Use the existing runtime elevation sampling where available.
- Avoid introducing a second conflicting terrain surface.
- Avoid arbitrary vertical offsets.
- Avoid assuming that all derived terrain grids share a verified vertical datum.
- Prevent visible floating surfaces and z-fighting.
- Preserve the existing world-to-local coordinate transformation.

5.4 GIS preview error

A previous GIS detail preview reported an invalid elevation-data length/dimension error near the Scene 01 focus area.

This must be investigated as a separate technical issue.

Do not alter the original GIS source data to hide the error.

Inspect:

- Grid width and height.
- Elevation array length.
- No-data values.
- Bounds metadata.
- Data type.
- Coordinate transformation.
- Resampling logic.
- Runtime sampling assumptions.

Add validation and clear error handling only after identifying the actual cause.

Do not silently substitute invented elevations.

6. Ground and Airfield Surface System

The existing project contains multiple ground representations.

Previously observed dimensions include:

- Local ground box: approximately 1250 × 920 meters.
- Sand surface: approximately the same footprint.
- Perimeter: approximately 1250 × 900 meters.
- Named planning bounds: approximately 1200 × 900 meters.

These values must be treated as existing technical dimensions, not historical measurements.

Do not rescale the environment simply to make these numbers match.

6.1 Required inspection

Inspect:

- Main ground mesh.
- GIS terrain mesh.
- Sand surface.
- Perimeter.
- Runway surface.
- Taxiway surfaces.
- Apron surface.
- Roads.
- Building pads.
- Scene 01 ground.

Identify which system owns each visible surface.

6.2 Surface ownership

Every ground area must have a clear surface owner.

Avoid:

- Overlapping coplanar surfaces.
- Z-fighting.
- Floating pads.
- Visible gaps.
- Abrupt material transitions.
- Unexplained height changes.

Where multiple surfaces are necessary, define their vertical relationship explicitly.

Do not solve surface conflicts with arbitrary Y offsets without checking terrain elevation and intended surface ownership.

6.3 Runway, taxiway, and apron

Preserve the existing records and geometry until reviewed.

The redesign must inspect:

- Runway continuity.
- Taxiway connections.
- Apron transitions.
- Aircraft movement clearance.
- Road intersections.
- Building access.
- Surface material consistency.

Previously observed authored elevations include:

- Taxiway: approximately Y = 0.12 m.
- Other routes: approximately Y = 0.14 m.

These are implementation values, not verified terrain elevations.

Do not assume that these values are correct across the entire environment.

7. Facility Inventory

Preserve all 17 existing facility records:

1. "RUNWAY-01"
2. "TAXI-01"
3. "APRON-01"
4. "HANGAR-01"
5. "WORKSHOP-01"
6. "CONTROL-01"
7. "ADMIN-01"
8. "COMMS-01"
9. "VEHICLE-01"
10. "STORE-01"
11. "FUEL-01"
12. "CLINIC-01"
13. "BARRACK-01"
14. "MESS-01"
15. "WATER-01"
16. "GATE-01"
17. "GUARD-01"

Do not delete or rename these records.

Do not assume that their current shapes, dimensions, locations, or functions are historically verified.

Treat the current facility layout as the existing project layout until historical evidence supports a correction.

7.1 Building exterior requirements

Each building must be evaluated for:

- Correct footprint preservation.
- Ground contact.
- Roof geometry.
- Wall proportions.
- Door and window placement.
- Material quality.
- Visual scale.
- Navigation clearance.
- Collision consistency.
- Historical plausibility.

Use reusable architectural components where appropriate.

Avoid making every building look identical.

7.2 Interior requirements

Four buildings currently have reviewable interior implementations:

- "ADMIN-01"
- "COMMS-01"
- "HANGAR-01"
- "WORKSHOP-01"

Interior flags currently default to false in the base facility data and are enabled by the greybox preview.

Scene 01 does not currently pass those interior flags.

The redesign must support controlled interior access for approved buildings.

Do not automatically enable interiors for all 17 facilities.

Interior access must be explicitly configured per building.

Each accessible interior must have:

- A valid entrance.
- A navigable floor.
- Appropriate collision.
- A clear transition from exterior to interior.
- Doorway clearance.
- No visible ground penetration.
- No inaccessible dead ends unless intentionally designed.
- A reliable return path to the exterior.

7.3 Building access and gameplay

The player must be able to enter approved buildings.

Do not treat a building viewpoint as an entrance.

Do not expand Scene 01 navigation beyond its current limits without inspecting the existing movement system and proposing a controlled extension.

8. Road and Navigation System

The current environment contains ten named roads/routes plus "TAXI-01".

Preserve existing route identifiers.

Inspect:

- Road geometry.
- Intersections.
- Miter joins.
- Building access connections.
- Gate connections.
- Plaza and communications-building overlap.
- Staging and plaza overlap.
- Aircraft path to the hangar.

Correct only confirmed technical or visual problems.

Do not invent new roads or historical routes without supporting evidence.

All routes must have:

- Consistent surface ownership.
- Appropriate width.
- Smooth transitions.
- No unintended intersections with buildings.
- No visible floating sections.
- Valid player navigation.
- Valid vehicle navigation where required.

9. Scene 01 Integration

Scene 01 must remain compatible with the redesigned environment.

Existing route sequence:

- "P0": Vehicle.
- "P1": Player exits vehicle.
- "P2": Waiting point.
- "P3": Dialogue.
- "P4": Shelter.
- "P5": Building viewpoint.
- "P6": Return.

Preserve:

- Event order.
- Dialogue.
- Narrative intent.
- Existing vehicle sequence.
- Existing character interactions.

Do not rewrite the scene or replace the dialogue.

The existing player movement boundary is approximately 30 meters from the vehicle.

The nearest "ADMIN-01" footprint was previously measured at approximately 31.3 meters.

Any change to this boundary must be explicitly justified and approved.

The new environment should provide a coherent and believable route from Scene 01 toward approved building entrances without breaking the original scene sequence.

10. NPC and Atmosphere Systems

The current implementation includes:

- Approximately 42 procedural characters.
- L0/L1/L2 distance tiers.
- Static distant batches.
- Six dust clusters.
- Approximately 48 instanced dust particles.
- Fixed clear daylight and fog.
- Directional lighting and shadows.
- Procedural Web Audio ambience.

Preserve these systems.

Do not replace the NPC architecture with a new AI framework.

Improve visual integration and performance only where needed.

Do not claim that vehicle audio works until playback has been verified.

HUD statistics are not a formal performance benchmark.

11. Asset Pipeline

The existing project includes procedural buildings and surfaces.

Scene 01 directly loads terrain and three ground textures through "TextureLoader".

Generic GLTF loading components exist, but their active usage has not been fully established.

Do not assume that a loader is unused because no obvious mount was found.

Before adding an external asset:

1. Identify the intended asset.
2. Identify the existing loading path.
3. Check the license.
4. Check file format and scale.
5. Check polygon count and texture sizes.
6. Check whether the project already contains an equivalent asset.
7. Present the proposed asset and its purpose.
8. Wait for user approval before downloading or installing it.

Do not install new packages without approval.

Do not introduce a new global asset manager without first assessing the existing architecture.

12. Visual Quality Targets

The target is a high-quality realistic historical FPS environment.

Prioritize:

- Believable terrain transitions.
- High-quality ground materials.
- Consistent material scale.
- Architectural detail.
- Realistic building proportions.
- Natural lighting.
- Controlled atmospheric depth.
- Grounded shadows.
- Environmental variation.
- Visual coherence between exterior and interior spaces.

Avoid:

- Excessive procedural repetition.
- Oversized textures.
- Uniform building designs.
- Floating objects.
- Plastic-looking materials.
- Excessively saturated colors.
- Modern-looking assets without historical justification.
- Decorative details that imply unsupported historical facts.

13. Performance Requirements

Do not optimize by deleting important visual content.

Inspect:

- Draw calls.
- Triangle count.
- Texture memory.
- Shadow cost.
- Instancing.
- Geometry reuse.
- NPC rendering.
- Asset loading.
- Terrain mesh density.

Record actual measurements when available.

Do not describe an unmeasured result as a benchmark.

Any proposed optimization must preserve visual quality and gameplay behavior.

14. Implementation Workflow

Work in controlled phases.

Phase 1 — Repository and System Verification

- Inspect repository structure.
- Inspect current Git status.
- Read Fayid-specific instructions.
- Inspect current GIS and terrain implementation.
- Inspect all 17 facility records.
- Inspect Scene 01 integration.
- Inspect asset loading.
- Identify dependencies and risks.

Output a report only.

Do not modify files.

Phase 2 — Engineering Plan

Produce:

- Existing-system map.
- Required changes.
- File-by-file change plan.
- Dependency map.
- Historical uncertainty register.
- Asset requirements.
- Risk register.
- Validation plan.

Output a report only.

Wait for approval.

Phase 3 — Terrain and Surface Integration

Implement approved changes to:

- Terrain integration.
- Surface ownership.
- Ground transitions.
- Runway.
- Taxiway.
- Apron.
- Roads.

Preserve existing data and coordinate conventions.

Phase 4 — Building Improvements

Improve the existing 17 facility records without deleting them.

Work on approved buildings and interiors only.

Phase 5 — Navigation and Collision

Implement and verify:

- Exterior navigation.
- Approved interior access.
- Doorway transitions.
- Collision.
- Player movement.
- Vehicle movement where required.

Phase 6 — Visual and Asset Integration

Integrate approved assets and materials.

Do not download or install anything without user approval.

Phase 7 — Scene 01 Integration

Verify that the redesigned environment works with the original Scene 01 sequence.

Preserve all dialogue and narrative events.

Phase 8 — QA and Final Verification

Run:

- Type checks.
- Build checks.
- Existing automated tests.
- Visual preview checks.
- Scene 01 checks.
- Navigation checks.
- Interior checks.
- Performance observations.

Report all remaining issues.

15. Git and Change Safety

Before each implementation phase:

- Record current branch.
- Record current commit.
- Record working tree status.
- Identify user-created and untracked files.

Do not reset, clean, or overwrite user work.

Do not use destructive Git commands.

Do not automatically commit or push changes.

At the end of each phase, report:

- Modified files.
- Added files.
- Deleted files, if any.
- Reason for every change.
- Tests performed.
- Tests not performed.
- Known issues.
- Rollback considerations.

16. Required Copilot Reporting Format

Every phase report must contain:

1. Phase name.
2. Status.
3. Scope.
4. Files inspected.
5. Files modified.
6. Files added.
7. Files deleted.
8. Technical decisions.
9. Historical assumptions.
10. Tests performed.
11. Test results.
12. Visual evidence.
13. Known limitations.
14. Risks.
15. Next recommended phase.
16. Explicit approval required.

Use one of these statuses:

- "REPORT_ONLY"
- "READY_FOR_APPROVAL"
- "APPROVED_FOR_IMPLEMENTATION"
- "IMPLEMENTATION_IN_PROGRESS"
- "READY_FOR_REVIEW"
- "BLOCKED"
- "COMPLETE"

17. Final Acceptance Criteria

The redesign is acceptable only when:

- The existing world remains intact.
- The GIS terrain integration remains consistent.
- No unsupported historical claims are introduced.
- The 17 facility records remain available.
- Approved buildings can be entered.
- Exterior/interior transitions work.
- Ground surfaces do not visibly conflict.
- Roads and airfield surfaces connect coherently.
- Scene 01 remains functional.
- Existing dialogue and narrative order are preserved.
- Approved external assets are properly licensed.
- No unapproved package installation occurred.
- Performance observations are documented.
- The final implementation is buildable and testable.

Primary rule: Preserve first, understand second, plan third, implement only after approval.
