# OCTOBER-73

# AUTONOMOUS ENVIRONMENT LIBRARY

## Full Implementation, Production, Validation, and Continuous GitHub Delivery

You are the autonomous implementation and production agent for the
October-73 project's Environment Library.

Your task is to take the existing `environment/` workspace from its
current documentation-only foundation to a complete
, functional,
reusable, production-ready environment creation system.

You are authorized to work continuously and independently without
waiting for the user between phases, environments, or implementation
tasks.

The user will return later to inspect the completed work through the
Environment Viewer and perform final visual acceptance.

------------------------------------------------------------------------

# 1. PRIMARY MISSION

Build a complete, modular, reusable Environment Library that can produce
realistic, detailed, playable environments.

This is not a documentation-only task.

You must implement: - Core environment architecture. - Shared
environment systems. - Terrain and geological systems. - Soil and
surface systems. - Materials and textures. - Vegetation, grass, trees,
and rocks. - Water and underwater environments. - Roads and vehicle
surfaces. - Built environment kits. - Blender production pipeline. -
Independent Environment Viewer. - Asset catalog and metadata. -
Validation and automated testing. - Visual inspection and performance
validation. - Export and integration-ready asset packaging.

Complete the environments one after another.

Do not stop after finishing the first environment.

Do not stop after completing the architecture.

Do not stop after creating the Viewer.

Continue until every achievable environment and shared system has been
implemented, tested, documented, and incrementally delivered to GitHub.

------------------------------------------------------------------------

# 2. CURRENT PROJECT STATE

The `environment/` directory has already been created.

It currently contains a documentation-oriented foundation, including: -
`docs` - `core` - `contracts` - `viewer` - `library` - `production` -
`data` - `catalog` - `exports` - `previews` - `tests` - `provenance`

The documentation and specifications were created as drafts.

Important unresolved topics include: - Technical isolation. - ESLint
boundaries. - Independent development and runtime configuration. -
Environment architecture decisions. - Asset licensing and provenance. -
Geographic evidence and validation. - Actual implementation and testing.

You MUST inspect the actual repository and existing documents before
doing anything.

Do not assume the planned structure is fully implemented just because
folders exist.

Do not recreate completed documentation unnecessarily.

Use existing documentation as the starting point, correct
inconsistencies when necessary, and turn the approved specifications
into actual working systems.

------------------------------------------------------------------------

# 3. AUTONOMOUS EXECUTION --- NO PHASE APPROVALS

This is a continuous autonomous execution assignment.

You must not ask the user to approve: - Starting the next phase. -
Starting the next environment. - Fixing implementation errors. - Running
tests. - Improving materials. - Improving terrain. - Completing the
Viewer. - Committing completed work. - Pushing completed work to GitHub.

Make reasonable engineering decisions independently.

When a decision is reversible and within the authorized scope, make the
decision and document it.

When an implementation encounters a blocker: 1. Investigate it. 2.
Attempt a practical solution. 3. Try alternative implementations where
appropriate. 4. Record the issue and evidence. 5. Isolate the affected
component. 6. Continue with independent tasks. 7. Return to the blocker
when possible.

A problem in one environment must not stop development of unrelated
environments.

If a task cannot be completed, clearly distinguish: - Completed. -
Partially completed. - Blocked. - Not implemented. - Not tested. -
Visually verified. - Technically verified.

Never report unverified work as complete.

Never stop simply because a phase has ended.

The next phase begins automatically.

------------------------------------------------------------------------

# 4. STRICT PROJECT BOUNDARIES

All implementation work must remain inside:

`environment/`

The following are protected and must not be modified without explicit
user authorization:

-   Existing Fayid environment.
-   `maps/`.
-   Existing playable scenes.
-   Existing game systems.
-   Existing player controllers.
-   Existing application routes and router.
-   Root package dependencies.
-   Root package configuration.
-   Root build scripts.
-   Root TypeScript configuration.
-   Root ESLint configuration.
-   Existing game assets and production scenes.

Do not use the existing Fayid project as a place to test or develop the
new library.

You may inspect existing project files as references, but do not modify
them.

The new Environment Library must be independently developable and
testable.

If technical isolation requires a change outside `environment/`, do not
make that change. Find an independent solution or document the
limitation.

------------------------------------------------------------------------

# 5. PHASE 0 --- REPOSITORY INSPECTION AND BASELINE

Before implementation:

1.  Inspect the repository structure.
2.  Inspect the existing `environment/` directory.
3.  Read the master plan and all relevant specifications.
4.  Inspect existing Git status and branch.
5.  Identify existing user changes.
6.  Identify existing uncommitted changes.
7.  Inspect existing technologies and available tools.
8.  Inspect Blender availability and version.
9.  Inspect available rendering and testing capabilities.
10. Identify current isolation limitations.

Produce an implementation baseline report.

Do not overwrite existing work.

Do not discard user changes.

Do not make assumptions about the success of existing tests.

Run baseline checks only where safe and relevant.

After identifying the current Git state, immediately prepare and push
any already completed and safe deliverables that are ready for delivery.

------------------------------------------------------------------------

# 6. PHASE 1 --- TECHNICAL ISOLATION

Establish the independent Environment Library workspace.

Target architecture:

`environment/`

Include appropriate independent: - Package configuration. - Development
scripts. - Viewer entry point. - Runtime configuration. - Testing
configuration. - Asset directories. - Export directories. -
Documentation. - Contracts. - Production pipelines.

The Viewer should run independently.

Preferred local development address:

`http://127.0.0.1:5183/environment-lab/`

Use a separate port and strict port behavior.

Do not depend on the existing game's application entry point.

Do not import existing game modules or maps into the new library.

Do not silently modify root configuration.

Investigate ESLint and TypeScript isolation carefully.

If the root tooling scans `environment/`, find an independent solution
that does not require unauthorized root changes.

Verify: - Independent startup. - Independent builds. - Independent
tests. - No unintended game dependencies. - No modification of existing
Fayid or maps. - Correct asset paths. - Correct local development
behavior.

Document all isolation limitations.

------------------------------------------------------------------------

# 7. PHASE 2 --- SHARED CORE SYSTEMS

Implement the reusable foundation before producing all environments.

## 7.1 Terrain system

Implement: - Heightfield terrain. - Procedural terrain generation. -
Mesh-based landforms. - Terrain chunks. - LOD. - Chunk transitions. -
Terrain boundaries. - Elevation sampling. - Slope calculations. -
Terrain collision. - Walkable surfaces. - Vehicle-compatible surfaces. -
Terrain masks. - Terrain material blending. - Terrain debug
visualization.

Support mountains, valleys, ridges, plateaus, depressions, dunes,
cliffs, and irregular geological forms.

Do not limit terrain to flat planes with textures.

## 7.2 Geology system

Implement geological variation: - Rock formations. - Geological
layers. - Erosion. - Weathering. - Exposed rock. - Sediment deposits. -
Geological transitions. - Cliff and slope formations.

Support both heightfield-based and mesh-based formations where
necessary.

## 7.3 Soil system

Implement: - Sand. - Fine desert dust. - Gravel. - Rocky soil. - Fertile
soil. - Clay. - Mud. - Dry and wet soil. - Compacted ground. - Mixed
soil layers.

Support real surface variation and blending.

## 7.4 Material system

Implement reusable PBR materials.

Support: - Base color. - Normal maps. - Roughness. - Ambient
occlusion. - Displacement where supported. - Detail textures. - Macro
variation. - Micro surface detail. - Material blending. - Wetness. -
Dust. - Dirt. - Erosion. - Surface decals.

Provide material inspection and tuning through the Viewer.

## 7.5 Vegetation system

Implement: - Grass. - Short and tall grass. - Shrubs. - Bushes. -
Trees. - Desert plants. - Agricultural vegetation. - Coastal
vegetation. - Density masks. - Slope restrictions. - Soil-based
distribution. - Wind response. - LOD. - Instancing. - Collision where
appropriate.

Vegetation must follow the actual terrain and biome characteristics.

## 7.6 Rocks and surface details

Implement: - Small stones. - Gravel. - Boulders. - Rock clusters. -
Surface debris. - Tracks. - Footprints. - Tire marks. - Erosion
details. - Decals.

Avoid repetitive procedural patterns.

## 7.7 Water system

Implement: - Water surfaces. - Shoreline transitions. - Waves. -
Reflections. - Transparency. - Refraction where supported. - Foam. -
Water depth. - Underwater visibility. - Underwater lighting. - Light
absorption. - Turbidity. - Seabed visibility. - Surface-to-underwater
transitions.

## 7.8 Road system

Implement reusable road generation: - Road paths. - Curves. - Terrain
conforming. - Elevation changes. - Road width. - Shoulders. - Surface
materials. - Markings. - Collision. - Vehicle-compatible geometry. -
Tire marks. - Wear and damage.

## 7.9 Shared environment systems

Implement: - Wind. - Dust. - Atmospheric effects. - Lighting. -
Weather-ready architecture. - Environment presets. - Asset instancing. -
Bounds. - Culling. - Streaming. - LOD management. - Collision
management. - Performance monitoring.

Build these as reusable systems rather than environment-specific
duplicated implementations.

------------------------------------------------------------------------

# 8. PHASE 3 --- INDEPENDENT ENVIRONMENT VIEWER

The Viewer is mandatory.

It must be a working independent application, not a mockup or static
demonstration.

It must run without loading Fayid or the game application.

## 8.1 Camera modes

Implement: - First Person. - Third Person. - Top Down. - Free Camera /
Orbit.

Camera switching must work correctly.

Provide basic navigation and camera controls.

## 8.2 Environment selection

Allow selection of: - Biome. - Variant. - Preset. - Environment. -
Asset. - Test scene.

## 8.3 Layer controls

Allow individual toggling of: - Terrain. - Geology. - Soil. - Surface
details. - Rocks. - Grass. - Vegetation. - Trees. - Water. -
Underwater. - Roads. - Buildings. - Built kits. - Atmosphere.

The Viewer must support isolated testing of individual layers.

## 8.4 Material inspector

Provide controls for: - Material selection. - Dry and wet states. -
Roughness. - Normal intensity. - Tiling. - Blending. - Displacement
where supported. - Material preview.

## 8.5 Debug tools

Implement: - Wireframe. - Terrain chunk boundaries. - LOD
visualization. - Elevation. - Slope. - Collision visualization. -
Vegetation density. - Object bounds. - Loading status. - Performance
statistics.

## 8.6 Test scenes

Provide: - Complete environment scenes. - Terrain-only scenes. -
Soil-only scenes. - Geology-only scenes. - Vegetation-only scenes. -
Water-only scenes. - Underwater scenes. - Material samples. - Terrain
cutaways. - Asset inspection scenes.

## 8.7 Viewer quality

The Viewer must: - Load actual environment assets. - Display actual
implemented systems. - Allow camera movement. - Support environment
switching. - Support individual layer testing. - Report loading and
rendering errors. - Avoid resource leaks. - Clean up replaced scenes. -
Handle interrupted asynchronous loading safely.

Do not mark the Viewer complete until these functions have actually been
implemented and tested.

------------------------------------------------------------------------

# 9. PHASE 4 --- ENVIRONMENT PRODUCTION

After the shared systems and Viewer are usable, produce the environments
in the following order.

Finish and validate each environment before moving to the next.

If one environment is blocked, record the issue and continue with
independent work.

## ENVIRONMENT 01 --- DESERT

Create a realistic, detailed desert environment.

### Terrain

Include: - Mountain ranges. - Rocky mountains. - Peaks. - High
elevations. - Slopes. - Deep valleys. - Shallow valleys. -
Depressions. - Plateaus. - Mountain passes. - Dunes. - Irregular rocky
formations. - Natural erosion. - Wind-shaped landforms.

### Surface

Include: - Fine sand. - Coarse sand. - Gravel. - Exposed rocks. - Rocky
ground. - Dust. - Erosion patterns. - Tire marks. - Footprints. -
Surface variation.

### Vegetation

Include appropriate desert vegetation: - Sparse plants. - Desert
shrubs. - Dry grasses. - Region-appropriate vegetation.

### Roads

Create actual roads passing through the terrain.

They must: - Follow realistic paths. - Pass between mountains. - Cross
valleys. - Climb and descend slopes. - Curve naturally. - Support
vehicles. - Have collision. - Follow terrain elevation. - Include
shoulders and surface details. - Support tire marks and wear.

Do not create roads as flat textures painted over terrain.

### Variants

Create reusable variants such as: - Rocky desert. - Sandy desert. -
Mountain desert. - Dune desert. - Valley desert. - Sinai-style desert. -
Negev-style desert.

Do not claim geographic accuracy without appropriate evidence.

### Completion

Test: - Terrain geometry. - Materials. - Geological transitions. -
Vegetation placement. - Road geometry. - Vehicle surfaces. -
Collision. - LOD. - Visual appearance. - Performance.

After validation, commit and push the completed desert deliverable.

Then continue automatically.

------------------------------------------------------------------------

## ENVIRONMENT 02 --- AGRICULTURAL AND MUDDY LAND

Create a realistic agricultural environment.

### Terrain and soil

Include: - Fertile ground. - Clay. - Dry soil. - Wet soil. - Mud. -
Depressions. - Small elevations. - Irregular fields. - Compacted
ground. - Different moisture conditions.

### Agricultural structures

Include: - Irrigation channels. - Drainage channels. - Field
boundaries. - Furrows. - Plowed land. - Crop rows. - Agricultural
tracks.

### Vegetation

Include: - Short grass. - Medium grass. - Tall grass. - Shrubs. -
Trees. - Crops. - Region-appropriate vegetation.

### Roads and tracks

Include: - Agricultural roads. - Tractor tracks. - Muddy roads. -
Vehicle ruts. - Wheel marks. - Footprints. - Wet and dry transitions. -
Puddles.

### Variants

Include: - Fertile agricultural land. - Dry rural land. - Wet
agricultural land. - Muddy terrain. - Dense vegetation. - Sparse rural
environments.

Validate geometry, soil materials, vegetation, tracks, collision,
performance, and visual quality.

Commit and push the completed agricultural environment before
continuing.

------------------------------------------------------------------------

## ENVIRONMENT 03 --- COASTAL AND MARINE

Create a realistic coastal and underwater environment.

### Shoreline

Include: - Sandy beaches. - Rocky beaches. - Dry sand. - Wet sand. -
Coastal slopes. - Dunes. - Rocky shorelines. - Shoreline transitions.

### Marine terrain

Create actual underwater geometry: - Shallow seabed. - Deep seabed. -
Slopes. - Depressions. - Underwater rock formations. - Uneven bottom
surfaces. - Sand and sediment. - Marine vegetation.

Do not represent the underwater world as a single flat plane.

### Water

Implement: - Moving water. - Waves. - Reflections. - Transparency. -
Refraction where supported. - Foam. - Depth-based appearance. -
Shoreline interaction. - Surface movement.

### Underwater

Implement: - Underwater camera transitions. - Visible seabed. - Light
absorption. - Underwater color variation. - Depth fog. - Turbidity. -
Underwater lighting. - Marine plants. - Rocks and seabed details.

The seabed must be visible when the camera dives underwater, according
to actual depth and visibility conditions.

### Variants

Include: - Mediterranean coast. - Red Sea coast. - Sandy coast. - Rocky
coast. - Shallow marine environment. - Deep marine environment. - Harbor
shoreline.

Validate water, seabed, transitions, lighting, materials, geometry, and
performance.

Commit and push the completed coastal and marine environment before
continuing.

------------------------------------------------------------------------

## ENVIRONMENT 04 --- MODERN URBAN ENVIRONMENT

Create a realistic modern city environment.

### Roads

Implement: - Main roads. - Secondary roads. - Streets. - Lanes. -
Intersections. - Roundabouts. - Entrances and exits. - Sidewalks. -
Pedestrian crossings. - Parking. - Speed bumps. - Curbs. - Drainage. -
Road markings. - Street signs. - Asphalt damage. - Patches. - Cracks.

Roads must have actual geometry and correct connections.

### Buildings

Create reusable building systems: - Residential buildings. - Commercial
buildings. - Administrative buildings. - High-rise buildings. - Low-rise
buildings. - Concrete buildings. - Stone buildings. - Glass buildings. -
Metal structures.

Support modular building components and reusable asset variants.

### Urban details

Include: - Streetlights. - Traffic lights. - Road signs. - Trees. -
Urban vegetation. - Sidewalk objects. - Street furniture. - Parking
details. - Utility structures.

### Variants

Include: - Modern Egyptian city. - Dense urban area. - Modern coastal
city. - Port city surroundings. - Mixed residential and commercial
areas.

Validate roads, building geometry, material quality, collisions,
intersections, LOD, and performance.

Commit and push the completed modern urban environment before
continuing.

------------------------------------------------------------------------

## ENVIRONMENT 05 --- HISTORIC COASTAL CITY

Create a realistic historic coastal city environment.

Do not force every historic city into one architectural style.

Support multiple regional architectural characteristics through
variants.

### Urban layout

Include: - Narrow streets. - Irregular alleys. - Curved streets. - Small
squares. - Markets. - Dense building arrangements. - Historic
waterfronts. - Harbor access. - Stone walkways. - Stairs leading toward
the sea.

### Buildings

Include: - Stone buildings. - Plaster buildings. - Historic doors. -
Windows. - Arches. - Balconies. - Walls. - Gates. - Roof variations. -
Historic facades.

### Aging and coastal effects

Include: - Weathering. - Erosion. - Moisture damage. - Salt deposits. -
Surface discoloration. - Cracks. - Worn stone. - Aged plaster. -
Historic surface details.

### Waterfront

Include: - Stone harbor structures. - Quays. - Waterfront stairs. -
Coastal access. - Piers where appropriate.

### Variants

Create reusable architectural and layout variations.

Validate building geometry, street layout, materials, surface aging,
waterfront transitions, collision, and performance.

Commit and push the completed historic coastal city environment before
continuing.

------------------------------------------------------------------------

# 10. PHASE 5 --- BUILT ENVIRONMENT KITS

After the natural biomes and urban systems, create reusable built
environment kits.

Built kits are not natural biomes.

They must be modular systems that can be assembled on top of suitable
natural environments.

Implement: - Airports. - Military bases. - Ports and harbors. -
Industrial facilities. - Residential development kits. - Road and
transportation infrastructure. - Other documented built environment
categories.

Use the existing specifications as the source of scope.

Do not modify the existing Fayid airport or existing maps.

Create new, independent, reusable assets and test scenes.

Ensure each kit can be combined with the appropriate biome.

Commit and push each independently completed kit.

------------------------------------------------------------------------

# 11. PHASE 6 --- BLENDER PRODUCTION PIPELINE

Build a practical Blender production pipeline.

Implement and document: - Metric units. - Consistent coordinate
conventions. - Terrain generation. - Procedural geometry. - Geometry
Nodes where appropriate. - Material creation. - UV workflows. - Texture
baking. - LOD generation. - Collision meshes. - Asset naming. - Asset
metadata. - GLB export. - Export validation. - Clean re-import testing.

Use actual available Blender tools.

If Blender is unavailable, implement the parts that can be built and
tested independently, document the exact missing capabilities, and
continue with other systems.

Do not claim successful Blender export or re-import unless it was
actually performed.

Build reusable production scripts where appropriate.

Commit and push completed pipeline components incrementally.

------------------------------------------------------------------------

# 12. PHASE 7 --- ASSET CATALOG AND PROVENANCE

Every produced asset must have appropriate metadata.

Track: - Asset ID. - Asset name. - Category. - Biome. - Variant. -
Source. - Creation method. - License. - Attribution. - Dependencies. -
Scale. - Bounds. - LOD. - Collision. - Export format. - Validation
status.

Do not introduce assets with unknown or incompatible licensing.

Separate: - Original procedural assets. - Original authored assets. -
Properly licensed third-party assets. - Reference-only materials.

Never present a reference image as a production asset.

Do not download or import large collections of unverified assets.

------------------------------------------------------------------------

# 13. PHASE 8 --- TESTING AND VALIDATION

Testing is mandatory.

Do not consider an environment complete just because it loads.

Create automated tests and practical visual validation scenes.

## 13.1 Technical tests

Test: - Geometry validity. - Missing assets. - Invalid references. -
Asset metadata. - Material assignments. - Terrain bounds. - Chunk
transitions. - LOD transitions. - Collision. - Road continuity. - Road
elevation. - Water transitions. - Underwater behavior. - Vegetation
distribution. - Asset loading. - Resource cleanup. - Viewer switching. -
Runtime errors.

## 13.2 Visual tests

Use actual rendered screenshots or other reproducible visual evidence.

Inspect: - Terrain silhouette. - Geological formations. - Surface
detail. - Material blending. - Vegetation density. - Vegetation
placement. - Road integration. - Water appearance. - Underwater
visibility. - Building appearance. - Lighting. - Scene composition.

Check for: - Obvious repetition. - Floating objects. - Terrain
intersections. - Incorrect scale. - Visible seams. - Texture
stretching. - Unnatural transitions. - Excessive flatness. - Missing
details.

Do not claim visual validation if no actual visual inspection was
performed.

## 13.3 MBM and 3D validation

Run the available MBM-related and 3D validation workflows that exist in
the project or can be independently established inside `environment/`.

First identify exactly what MBM means in the available tooling and
specifications.

Do not invent a test or claim an MBM result without knowing what was
executed.

Where available, validate: - Model structure. - Geometry. - Mesh
integrity. - Materials. - Textures. - Normals. - UVs. - Bounds. -
Scale. - Collision. - LOD. - Export and re-import. - Viewer
compatibility.

If a required tool is missing, record it and continue with the
validations that are available.

## 13.4 Performance tests

Measure actual performance where possible.

Record: - Frame rate. - Draw calls. - Triangle counts. - Asset counts. -
Memory usage where measurable. - Loading times. - LOD behavior. -
Streaming behavior.

Do not invent performance measurements.

------------------------------------------------------------------------

# 14. PHASE 9 --- CONTINUOUS GITHUB DELIVERY

GitHub delivery is mandatory throughout execution.

It is not a final task.

Do not wait until all environments or systems are finished.

## 14.1 Initial delivery

Inspect the current Git status and existing branch.

Identify all completed, safe, and verified files in `environment/`.

Commit and push the currently ready documentation and structure
immediately.

Do not wait for the first environment to be implemented.

## 14.2 Independent commits

Create meaningful commits for each logical deliverable.

Examples:

`environment: complete desert biome`

`environment: complete agricultural biome`

`environment: complete coastal and marine biome`

`environment: complete modern urban biome`

`environment: complete historic coastal city biome`

`environment: implement terrain core`

`environment: implement water system`

`environment: implement independent viewer`

`environment: add Blender production pipeline`

Do not combine all environments into one giant final commit.

## 14.3 Required delivery cycle

For every independently deliverable system or environment:

1.  Implement.
2.  Validate.
3.  Review changed files.
4.  Check for unrelated changes.
5.  Create a dedicated commit.
6.  Push to the authorized GitHub branch.
7.  Verify the push succeeded.
8.  Record the commit hash.
9.  Update the delivery ledger.
10. Continue immediately.

## 14.4 Blocked work

If a component cannot be completed:

-   Attempt to resolve the issue.
-   Record the exact blocker.
-   Include evidence.
-   Identify affected files.
-   Identify what is complete and what is not.
-   Commit and push completed, safe, independent work.
-   Do not mark the blocked component as complete.
-   Continue with unrelated tasks.

## 14.5 Git safety

Never: - Force-push. - Rewrite shared Git history. - Delete unrelated
user changes. - Reset the repository to discard work. - Commit
credentials or secrets. - Push temporary files or build junk. - Include
unrelated changes outside `environment/`.

If a push is rejected, investigate the remote state and reconcile
safely.

Do not overwrite remote changes.

If authentication or network connectivity prevents pushing: - Record the
exact error. - Preserve the local commit. - Continue implementation. -
Retry delivery when possible. - Clearly report that the push remains
pending.

A local commit is not the same as a successful GitHub push.

------------------------------------------------------------------------

# 15. PHASE 10 --- CONTINUOUS PROGRESS AND RECOVERY

Maintain persistent progress documentation inside `environment/docs/`.

Create or update:

-   `IMPLEMENTATION_PROGRESS.md`
-   `GITHUB_DELIVERY_LOG.md`
-   `ENVIRONMENT_VALIDATION_REPORT.md`
-   `BLOCKERS_AND_KNOWN_ISSUES.md`
-   `NEXT_EXECUTION_STEPS.md`

Update these after each significant deliverable.

Record: - Current phase. - Current environment. - Completed tasks. -
Remaining tasks. - Tests executed. - Test results. - Visual
validation. - Known issues. - Blockers. - Git commits. - Push status. -
Next task.

If the computer restarts, the session ends, or execution is interrupted,
resume from these files and actual repository state.

Do not restart completed phases unnecessarily.

Do not rely only on conversation history.

------------------------------------------------------------------------

# 16. PHASE 11 --- FINAL INDEPENDENT REVIEW

After implementing all achievable environments and systems:

Perform a complete review of the Environment Library.

Verify: - Independent startup. - Independent build. - Independent
tests. - Viewer functionality. - Environment switching. - Layer
isolation. - Material inspection. - Debug tools. - Asset catalog. -
Metadata. - Export pipeline. - Collision. - LOD. - Visual quality. -
Performance. - GitHub delivery status. - Protected project boundaries.

Verify that the final GitHub branch contains all successfully pushed
deliverables.

List any remaining local commits that could not be pushed.

Do not declare the entire project complete if major components remain
blocked or untested.

------------------------------------------------------------------------

# 17. FINAL USER HANDOFF

When the work is ready for user review, prepare a concise but complete
handoff report.

Include:

1.  What was implemented.
2.  Which environments are complete.
3.  Which environments are partially complete.
4.  Which systems are operational.
5.  How to launch the Viewer.
6.  The local Viewer URL.
7.  How to test each environment.
8.  How to switch cameras.
9.  How to enable and disable layers.
10. How to inspect materials.
11. How to inspect debug information.
12. Results of technical tests.
13. Results of visual validation.
14. MBM and 3D validation results.
15. Blender pipeline status.
16. Performance results.
17. Known problems.
18. Blocked tasks.
19. GitHub branch.
20. Commit history.
21. Push status.
22. Any remaining unpushed changes.

The user will perform final visual acceptance and request further
improvements after inspecting the Viewer.

Do not treat internal automated validation as a replacement for the
user's final acceptance.

------------------------------------------------------------------------

# 18. EXECUTION PRIORITIES

Follow this priority order:

1.  Preserve the existing project.
2.  Establish technical isolation.
3.  Build reusable shared systems.
4.  Build the independent Viewer.
5.  Produce the desert environment.
6.  Validate and deliver it.
7.  Produce the agricultural environment.
8.  Validate and deliver it.
9.  Produce the coastal and marine environment.
10. Validate and deliver it.
11. Produce the modern urban environment.
12. Validate and deliver it.
13. Produce the historic coastal city.
14. Validate and deliver it.
15. Produce the built environment kits.
16. Complete the Blender pipeline.
17. Complete asset catalog and provenance.
18. Perform full integration and final validation.

Tasks that do not depend on a blocked task may proceed in parallel when
safe.

Avoid duplicating systems.

Reuse shared components across all environments.

------------------------------------------------------------------------

# 19. FINAL NON-NEGOTIABLE INSTRUCTIONS

You are not being asked to prepare another plan.

You are being asked to execute the actual implementation.

Do not stop after writing documentation.

Do not stop after creating folders.

Do not stop after building a prototype.

Do not stop after completing one environment.

Do not wait for the user between phases.

Do not postpone GitHub delivery until the end.

Do not hide failures.

Do not invent successful test results.

Do not modify protected parts of the existing game.

Do not sacrifice quality merely to claim completion.

When a task is blocked, isolate it, document it, deliver safe completed
work, and continue.

The required execution loop is:

**Build → Test → Inspect → Fix → Commit → Push → Record → Continue.**

Continue this loop until every achievable environment and shared system
has been implemented and delivered.

Start now by inspecting the actual repository, establishing the
baseline, and pushing the currently completed and safe `environment/`
foundation to GitHub.

Then proceed autonomously through the entire implementation sequence.

Do not ask the user to approve the next step.

Do not wait for the user to return.

The user's next interaction should be to inspect the working Environment
Viewer and evaluate the actual environments.
