MAPS PHASE 2 — FINAL VISUAL CORRECTION & INTERACTIVE MAP INSPECTION VIEWER

Status: IN_PROGRESS — Continue Existing Work

We are working exclusively on the Maps project.

Current map:
"maps/Fayid_Airport_500/"

Current working version:
"Blender/Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.blend"

The road correction has been performed, but Phase 2 is not approved.

This task has THREE priorities:

1. Match Blender and R3F colors and visual appearance.
2. Fix remaining road, apron, and environmental defects.
3. Upgrade the map preview page with interactive top-down and player-eye inspection cameras.

Do not start Phase 3.

Do not add gameplay systems.

Do not modify the old game roadmap or legacy scenes.

---

PART 1 — BLENDER AND R3F COLOR MATCHING

1.1 Investigate the actual cause

The current comparison reports:

- R3F terrain appears darker and more saturated.
- Buildings appear darker.
- Runway appears darker.
- Background colors differ.
- Blender looks brighter and has more visible color variation.

Do not simply increase brightness globally.

Inspect the actual rendering pipeline in both environments.

Compare:

- Blender Color Management.
- Blender view transform.
- Exposure.
- Gamma.
- Look and contrast settings.
- Three.js toneMapping.
- toneMappingExposure.
- Output color space.
- Texture color-space assignments.
- Base Color factors.
- Roughness values.
- Normal maps.
- Ambient and directional lighting.
- World/background illumination.
- Shadow intensity and ambient occlusion.
- Material loading and GLB texture interpretation.

Pay special attention to sRGB versus linear color interpretation.

Ensure color textures are interpreted as sRGB and non-color data such as normal and roughness maps use appropriate non-color interpretation.

1.2 Establish a matching reference

Use the same:

- Camera position.
- Camera target.
- Field of view.
- Viewport dimensions.
- Environment orientation.
- Material version.

Create a controlled comparison between Blender and R3F.

Match color-management and lighting settings as closely as the two renderers allow.

Do not artificially brighten the R3F output to conceal incorrect material values.

Do not change the original material palette without understanding the cause.

1.3 Materials to inspect

Prioritize:

- Desert sand.
- Compacted soil.
- Gravel.
- Airport concrete.
- Runway asphalt.
- Taxiway.
- Apron.
- Original building materials.
- Roads.

Check the actual GLB textures and material assignments.

Preserve natural Egyptian desert colors.

Avoid overexposure, washed-out surfaces, excessive saturation, and overly dark ground.

1.4 Required visual evidence

Capture matching Blender and R3F screenshots showing:

1. Full airport overview.
2. Sand close-up.
3. Runway close-up.
4. Apron close-up.
5. Building close-up.

Save both versions and document the actual rendering settings.

---

PART 2 — FIX REMAINING ENVIRONMENT DEFECTS

Use the current v6 corrected road layout as the baseline.

Create another backup before modifying it.

2.1 Apron edges

The previous report identified irregular edges and apparent small gaps.

Inspect the actual geometry.

Correct:

- Visible gaps.
- Irregular road-to-apron transitions.
- Overlapping coplanar surfaces.
- Z-fighting.
- Unnatural sharp edges.
- Terrain showing through surfaces.
- Floating surface sections.

Keep the apron dimensions and intended operational area unchanged.

2.2 Administration road pole

The previous report identified a pole on or close to the administration road.

Inspect its actual location and dimensions.

Determine whether it is:

- A real obstacle.
- A misplaced environmental object.
- A useful pole that needs relocation.
- A false visual impression caused by camera perspective.

If it obstructs vehicle access, relocate only its independent map instance to a suitable position.

Preserve the original asset.

Validate vehicle clearance using the actual road width and obstacle dimensions.

2.3 Gate and entrance

Inspect the airport entrance.

The previous report says the gate is closed and entry gaps have not been validated.

Check:

- Entrance opening.
- Gate alignment.
- Road access.
- Fence continuity.
- Clearance width.
- Turning geometry.

Do not assume that a closed gate means the entrance is geometrically incorrect.

The inspection viewer should allow us to inspect this area closely.

2.4 Ground contact

Inspect:

- Building foundations.
- Road edges.
- Rocks.
- Small environmental props.
- Poles.
- Terrain transitions.

Fix visible floating or buried objects.

Do not change original building geometry.

---

PART 3 — INTERACTIVE MAP INSPECTION PAGE

This is an important user-facing requirement.

Upgrade the existing map preview page so the user can inspect the environment from two camera modes.

This is an environment inspection tool only.

It is NOT a gameplay system.

Do not add a playable character, combat, missions, or gameplay controls.

3.1 Camera Mode Selector

Add a clear camera-mode selector to the preview interface:

- TOP VIEW
- PLAYER VIEW

The selected mode must be visually clear.

TOP VIEW

Provide a true overhead orthographic view.

Features:

- View the complete 500 × 500 metre map.
- Pan across the map.
- Zoom in and out.
- Rotate the view if useful.
- Reset to the full-map overview.
- Focus on selected map areas.

PLAYER VIEW

Provide a first-person-height inspection camera.

Requirements:

- Camera positioned at a realistic human eye height above the terrain.
- User can look left and right.
- User can look up and down.
- User can move around the map for inspection.
- User can move forward, backward, left and right relative to the camera's horizontal direction.
- Mouse controls camera rotation.
- Smooth camera movement.
- Adjustable movement speed.
- Collision or terrain-height protection to prevent the camera from passing through the ground or major structures.

This is a free inspection camera, not a player character.

3.2 Camera Controls

Provide clear on-screen instructions.

Suggested desktop controls:

TOP VIEW:

- Mouse drag: Pan.
- Mouse wheel: Zoom.
- Reset button: Restore full-map view.

PLAYER VIEW:

- Mouse movement while pointer is captured: Look around.
- W / A / S / D: Move.
- Mouse wheel: Adjust inspection movement speed or use a separate speed control.
- ESC: Release mouse capture.
- R: Reset camera to the starting inspection position.

Use pointer lock only when appropriate and provide a visible way to release it.

Prevent browser shortcuts and camera controls from interfering with normal page interaction.

3.3 Mobile Support

Provide touch controls:

TOP VIEW:

- One-finger drag: Pan.
- Pinch: Zoom.

PLAYER VIEW:

- Touch drag: Look around.
- On-screen directional movement controls.
- Clear exit and reset controls.

Keep the interface usable on smaller screens.

3.4 Inspection Camera Navigation

Add useful navigation features:

- Reset view.
- Full map.
- Focus on runway.
- Focus on apron.
- Focus on administration.
- Focus on hangar.
- Focus on airport entrance.

Use actual map object coordinates.

Do not invent focus locations.

3.5 Visual Interface

Keep the preview page clean and professional.

Add a compact inspection toolbar.

Show:

- Current camera mode.
- Camera controls.
- Current inspection location if available.
- Reset camera.
- Focus shortcuts.

Do not cover the airport with large UI panels.

Allow the user to hide or minimize the toolbar.

Ensure camera controls do not interfere with existing preview quality settings.

3.6 Camera Implementation Constraints

Inspect the existing R3F preview architecture before implementation.

Reuse the existing camera and control infrastructure where appropriate.

Avoid adding duplicate rendering canvases.

Avoid unnecessary dependencies.

Ensure camera state transitions are clean.

When switching between TOP VIEW and PLAYER VIEW:

- Preserve the map rendering.
- Set an appropriate camera position and orientation.
- Avoid sudden uncontrolled camera jumps.
- Keep camera controls active only for the selected mode.

Do not modify the GLB asset just to implement the inspection camera.

---

PART 4 — VALIDATION

Run the actual project checks.

The previous TypeScript and ESLint checks timed out.

Do not treat a timeout as a successful check or as a code failure.

Rerun them with an appropriate timeout using the existing project tooling.

Verify:

- TypeScript.
- ESLint.
- Existing automated tests.
- Production build.
- Browser console.
- Preview loading.
- Camera mode switching.
- Top-view pan and zoom.
- Player-view rotation and movement.
- Camera collision and terrain protection.
- Mobile interaction.
- No regression in existing preview quality modes.

Do not report a check as successful without an actual completed result.

---

PART 5 — REQUIRED REPORTS AND SCREENSHOTS

Create:

- "MAPS_PHASE2_VISUAL_COLOR_CORRECTION_REPORT.md"
- "maps_phase2_color_management_validation.json"
- "maps_phase2_material_consistency_validation.json"
- "maps_phase2_apron_edge_validation.json"
- "maps_phase2_obstacle_clearance_validation.json"
- "maps_phase2_inspection_camera_validation.json"
- "maps_phase2_final_visual_review.json"

Capture actual screenshots:

1. Blender/R3F matching overview.
2. Blender/R3F sand comparison.
3. Blender/R3F runway comparison.
4. Corrected apron edges.
5. Corrected administration road.
6. Airport entrance inspection.
7. TOP VIEW full map.
8. TOP VIEW close-up.
9. PLAYER VIEW facing administration.
10. PLAYER VIEW facing hangar.
11. PLAYER VIEW close-up of terrain.
12. Camera mode switching.

---

FINAL ACCEPTANCE

Phase 2 remains IN_PROGRESS until:

- R3F colors are visually consistent with Blender.
- Material color-space handling is correct.
- Apron edges and transitions are clean.
- Administration road obstacles are resolved.
- Entrance and gate geometry are reviewed.
- Ground contact defects are corrected.
- TOP VIEW works with pan and zoom.
- PLAYER VIEW works with free camera rotation and movement.
- Camera controls work on desktop and mobile.
- All required checks have actual recorded results.
- Actual screenshots and reports are available.

Do not start Phase 3.

The user must be able to inspect the environment independently from above and from human eye level before approving the map.
