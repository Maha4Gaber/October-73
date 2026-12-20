# SOLDIER CHARACTER — MASTER PRODUCTION PLAN

**Project:** EGY_Infantry_1973_Base
**Version:** 1.0
**Production Target:** AAA-Quality Reusable Game Character
**Platform:** Windows 11
**Primary Tool:** Blender
**Development Environment:** VS Code + GitHub Copilot Agent
**Production Pipeline:** 14 Sequential Sprints

---

# 1. PROJECT OVERVIEW

## 1.1 Main Objective

Create a historically inspired, realistic Egyptian infantry soldier character from the October 1973 War.

The character must be a modular, reusable 3D game asset, not a character tied to one specific game.

The final asset must support:

* Full-body character.
* First-person arms variant.
* Modular clothing.
* Modular equipment.
* Replaceable materials.
* Reusable skeleton and rig.
* Reusable animations.
* High-detail source mesh.
* Optimized game-ready mesh.
* Multiple LOD levels.
* FBX, GLB and Blender exports.
* Reuse in multiple game projects.

## 1.2 Production Philosophy

Use a hybrid professional character production pipeline:

1. Acquire a genuine human base mesh.
2. Verify its license.
3. Refine anatomy and topology.
4. Build historically appropriate clothing.
5. Create separate equipment assets.
6. Create UV layouts.
7. Develop PBR materials.
8. Build a humanoid rig.
9. Create and validate animations.
10. Optimize for real-time rendering.
11. Export and test.
12. Package the character as a reusable asset.

AAA quality is a production target, not an automatic result of using Blender or writing scripts. Visual review and manual artistic correction are mandatory.

## 1.3 Core Restrictions

* Never build a realistic human character from primitive cubes, spheres or cylinders.
* Never replace genuine anatomy with procedural primitive geometry.
* Use a genuine human base mesh.
* Never destroy the original source mesh.
* Never overwrite approved assets without permission.
* Never assume an asset is commercially usable just because it is free.
* Never invent historical facts.
* Never add unsupported modern military equipment.
* Never proceed to another sprint without approval.
* All user-facing instructions must be in Arabic.
* All operating-system commands must work on Windows 11 CMD or PowerShell.
* Do not require Ubuntu, Linux or WSL.

---

# 2. HISTORICAL CHARACTER DESIGN

## 2.1 Character Identity

Internal name:

EGY_Infantry_1973_Base

Character description:

* Adult Egyptian infantry soldier.
* Natural human anatomy.
* Historically inspired 1973 appearance.
* Short dark hair.
* Natural skin.
* Serious, neutral facial expression.
* Period-appropriate field clothing.
* Historical steel helmet.
* Historically supported equipment only.

## 2.2 Uniform

### Shirt

* Long-sleeved field shirt.
* Sand khaki appearance.
* Natural cotton-like fabric.
* Historically supported collar and closure.
* Chest pockets only when supported by references.
* Natural sleeve folds.
* Shoulder and cuff seams.
* Realistic fabric thickness.
* No modern tactical styling.

### Trousers

* Historically appropriate field trousers.
* Matching khaki color family.
* Natural waist and leg fit.
* Side seams.
* Knee and ankle folds.
* Historically supported pockets.
* No automatically added modern cargo-pocket design.

### Boots

* Separate mesh objects.
* Period-appropriate silhouette.
* Realistic sole.
* Natural ankle structure.
* Worn leather appearance.
* Subtle dust and surface wear.

## 2.3 Helmet

Historical reference:

Australian War Memorial, Egyptian Army Helmet, collection C259453.

Reference:
<https://www.awm.gov.au/collection/C259453>

Design direction:

* Steel helmet.
* Russian Model 1940-inspired silhouette, subject to historical reference verification.
* Olive drab painted surface.
* Defined outer rim.
* Correct shell thickness.
* Subtle scratches.
* Matte painted finish.
* Historically plausible interior construction.

Do not treat uncertain interior details as verified historical facts.

## 2.4 Equipment

Every equipment item must be a separate object.

Possible components:

* Belt.
* Pouches.
* Historical carrying equipment.
* Other reference-supported accessories.

Do not automatically add:

* MOLLE systems.
* Modern tactical vests.
* Modern communication devices.
* Modern helmets.
* Modern tactical eyewear.
* Unsupported modern accessories.

## 2.5 Historical Evidence Classification

Every historical feature must be classified as:

1. VERIFIED: directly supported by a reliable historical source.
2. INTERPRETED: reasonable artistic interpretation.
3. UNVERIFIED: insufficient evidence.

Unverified features must not be presented as historical facts.

---

# 3. COLOR AND MATERIAL SPECIFICATION

The following colors are initial artistic estimates, not verified historical color measurements.

| Component       | Color       | HEX     |
| --------------- | ----------- | ------- |
| Uniform         | Sand Khaki  | #B5A17A |
| Uniform Shadows | Deep Khaki  | #8E8061 |
| Faded Fabric    | Dusty Khaki | #C2B18B |
| Helmet          | Olive Drab  | #555B3D |
| Leather         | Dark Brown  | #55402D |
| Boots           | Brown Khaki | #65513A |
| Aged Metal      | Aged Steel  | #555653 |
| Dust            | Desert Dust | #B7A17C |

## 3.1 Fabric Material

Principled BSDF starting values:

* Metallic: 0.0
* Roughness: 0.78–0.92
* Subtle fabric normal detail.
* Fine cotton weave.
* Natural color variation.
* Subtle dirt.
* Realistic stitching.

## 3.2 Helmet Material

* Olive drab painted steel.
* Metallic response appropriate for painted metal.
* Medium to high roughness.
* Fine scratches.
* Subtle edge wear.
* No excessive gloss.

## 3.3 Leather

* Metallic: 0.0
* Roughness: 0.55–0.78
* Subtle grain.
* Natural wear.
* Slight edge discoloration.

## 3.4 Skin

* Natural skin tones.
* Subtle roughness variation.
* Controlled subsurface scattering.
* Realistic face detail.
* No excessive pore exaggeration.

---

# 4. TECHNICAL CHARACTER ARCHITECTURE

## 4.1 Modular Components

CHR_EGY_Infantry_1973

* Body

  * Head
  * Torso
  * Arms
  * Hands
  * Legs
  * Feet
* Uniform

  * Shirt
  * Trousers
* Equipment

  * Belt
  * Pouches
  * Optional Gear
* Helmet
* Boots
* Rig
* Materials

Each component must have:

* Clear naming.
* Correct origin.
* Appropriate scale.
* Appropriate parent or attachment relationship.
* Independent material assignment when required.
* Documented dependencies.

## 4.2 Naming Convention

Geometry:

* GEO_Body
* GEO_Shirt
* GEO_Trousers
* GEO_Helmet
* GEO_Boot_Left
* GEO_Boot_Right

Materials:

* MAT_Skin
* MAT_Khaki_Cotton
* MAT_Olive_Drab_Paint
* MAT_Aged_Leather

Rig:

* RIG_Human_Base

Animations:

* ANIM_Idle
* ANIM_Walk
* ANIM_Run
* ANIM_Crouch

## 4.3 Required Variants

* Full Body.
* First Person Arms.
* High Detail.
* Game Ready.
* LOD0.
* LOD1.
* LOD2.

---

# 5. PROJECT FOLDER STRUCTURE

Create the following structure:

SoldierCharacter/

* README.md
* CHANGELOG.md
* LICENSES.md
* .gitignore
* .github/

  * copilot-instructions.md
* docs/

  * PROJECT_BRIEF.md
  * HISTORICAL_RESEARCH.md
  * CHARACTER_SPEC.md
  * MATERIAL_SPEC.md
  * TECHNICAL_SPEC.md
  * SPRINT_STATUS.md
  * DECISIONS.md
  * QA_CHECKLIST.md
* references/

  * historical_photos/
  * uniform/
  * helmet/
  * equipment/
  * anatomy/
* blender/

  * source/
  * working/
  * approved/
* scripts/

  * common/
  * sprint_00/
  * sprint_01/
  * sprint_02/
  * sprint_03/
  * sprint_04/
  * sprint_05/
  * sprint_06/
  * sprint_07/
  * sprint_08/
  * sprint_09/
  * sprint_10/
  * sprint_11/
  * sprint_12/
  * sprint_13/
* assets/

  * base_body/
  * clothing/
  * equipment/
  * materials/
  * animations/
* textures/

  * body/
  * uniform/
  * helmet/
  * boots/
  * equipment/
* renders/

  * review/
  * approved/
* exports/

  * fbx/
  * glb/
  * reports/
* tests/

  * scripts/
  * reports/
* backups/

Do not delete existing user files when creating this structure.

---

# 6. PRODUCTION SPRINT ROADMAP

The project consists of exactly 14 sequential sprints.

| Sprint | Name                                  |
| ------ | ------------------------------------- |
| 00     | Environment Audit & Project Bootstrap |
| 01     | Historical Research & Design Lock     |
| 02     | Human Base Acquisition                |
| 03     | Body Refinement & Topology            |
| 04     | Uniform Blockout & Fit                |
| 05     | Uniform Detail & Stitching            |
| 06     | Helmet, Boots & Equipment             |
| 07     | UV & PBR Materials                    |
| 08     | Rigging & Skinning                    |
| 09     | Animation & Deformation QA            |
| 10     | Game-Ready Optimization               |
| 11     | Export & Reuse Package                |
| 12     | First-Person Arms Variant             |
| 13     | Final Art Review & Release            |

---

# 7. DETAILED SPRINT SPECIFICATIONS

## SPRINT 00 — ENVIRONMENT AUDIT & PROJECT BOOTSTRAP

### Objective

Prepare and validate the complete development environment.

### Tasks

1. Detect Blender version.
2. Detect Blender executable path.
3. Detect Blender Python environment.
4. Detect VS Code.
5. Detect Git.
6. Inspect available storage.
7. Inspect existing project files.
8. Create project folders.
9. Create README.
10. Create permanent Copilot instructions.
11. Create a Blender Python smoke test.
12. Execute the smoke test.
13. Generate a test .blend file.
14. Generate a test render.
15. Generate environment documentation.

### Required Outputs

* SPRINT_00_REPORT.md
* environment_info.txt
* blender_smoke_test.py
* project_structure_report.md
* bootstrap_test.blend
* bootstrap_preview.png

### Acceptance Criteria

* Blender executable detected.
* Blender Python execution successful.
* Project folders created.
* Test file saved successfully.
* Test render generated.
* No critical errors.
* All output paths documented.

Do not begin Sprint 01 without approval.

## SPRINT 01 — HISTORICAL RESEARCH & DESIGN LOCK

### Objective

Establish the historical and visual design specification.

### Tasks

1. Research Egyptian infantry appearance during October 1973.
2. Collect historical references.
3. Classify references by component.
4. Record sources and dates.
5. Record usage licenses.
6. Separate verified and uncertain details.
7. Define uniform design.
8. Define helmet design.
9. Define equipment design.
10. Establish initial color palette.
11. Establish material references.
12. Produce reference boards.
13. Create design approval document.

### Required Outputs

* HISTORICAL_RESEARCH.md
* CHARACTER_DESIGN_LOCK.md
* COLOR_PALETTE.md
* MATERIAL_REFERENCE.md
* reference_board.png

### Acceptance Criteria

* Main components have documented references.
* Unverified features are identified.
* No unsupported modern equipment.
* Design is documented before modeling.

## SPRINT 02 — HUMAN BASE ACQUISITION

### Objective

Acquire a genuine reusable human base mesh.

### Preferred Approach

Evaluate MakeHuman Community or another suitable legally reusable human base source.

### Tasks

1. Identify candidate base meshes.
2. Verify commercial-use rights.
3. Verify modification rights.
4. Record source and license.
5. Download or generate the selected asset.
6. Preserve original files.
7. Import a working copy into Blender.
8. Check scale and orientation.
9. Check mesh integrity.
10. Generate front, side and back previews.

### Required Outputs

* base_body_original.blend
* base_body_working.blend
* base_body_license.md
* base_body_front.png
* base_body_side.png
* base_body_back.png

### Acceptance Criteria

* Genuine human anatomy.
* No primitive-generated human substitute.
* Source license documented.
* Original asset preserved.
* Working copy opens correctly.

## SPRINT 03 — BODY REFINEMENT & TOPOLOGY

### Objective

Improve the human base for a professional character pipeline.

### Tasks

1. Review body proportions.
2. Review torso anatomy.
3. Refine shoulder and arm proportions.
4. Refine leg and foot anatomy.
5. Refine facial structure.
6. Inspect ears, eyes, nose and mouth.
7. Inspect hands.
8. Verify five fingers on each hand.
9. Improve topology around joints.
10. Review edge flow.
11. Create high-detail source.
12. Create working game mesh.
13. Validate mesh integrity.

### Required Outputs

* body_high_detail.blend
* body_game_mesh.blend
* body_topology_report.md
* body_front.png
* body_side.png
* body_back.png
* face_closeup.png
* hands_closeup.png

### Acceptance Criteria

* Natural anatomy.
* Clean mesh.
* Correct hands.
* Deformation-friendly joint topology.
* Original asset preserved.

## SPRINT 04 — UNIFORM BLOCKOUT & FIT

### Objective

Create the initial uniform geometry.

### Tasks

1. Create field shirt.
2. Create trousers.
3. Create boots.
4. Establish realistic thickness.
5. Fit clothing to body.
6. Separate clothing objects.
7. Check intersections.
8. Check silhouette.
9. Check front, side and back views.

### Required Outputs

* uniform_blockout.blend
* shirt_blockout.blend
* trousers_blockout.blend
* boots_blockout.blend
* uniform_fit_report.md

### Acceptance Criteria

* Separate objects.
* Natural fit.
* No major intersections.
* Historical design consistency.
* Clean object names.

## SPRINT 05 — UNIFORM DETAIL & STITCHING

### Objective

Develop realistic fabric and clothing details.

### Tasks

1. Refine collar.
2. Refine cuffs.
3. Add reference-supported closures.
4. Add reference-supported pockets.
5. Add stitching.
6. Add seams.
7. Add fabric folds.
8. Add fabric thickness details.
9. Add subtle wear.
10. Produce close-up previews.

### Required Outputs

* uniform_detailed.blend
* shirt_detail.png
* trousers_detail.png
* fabric_closeup.png
* stitching_closeup.png
* uniform_detail_report.md

### Acceptance Criteria

* Natural fabric behavior.
* Realistic seams.
* No unsupported pockets.
* No plastic-like fabric.
* Good close-up appearance.

## SPRINT 06 — HELMET, BOOTS & EQUIPMENT

### Objective

Build the helmet and modular equipment.

### Tasks

1. Model helmet.
2. Match documented silhouette.
3. Add correct rim and thickness.
4. Develop painted steel material.
5. Add subtle surface wear.
6. Refine boots.
7. Create belt.
8. Add verified equipment.
9. Separate modular parts.
10. Validate assembly and removal.

### Required Outputs

* helmet.blend
* boots_final.blend
* equipment_modular.blend
* equipment_reference_report.md

### Acceptance Criteria

* Helmet follows references.
* Equipment is modular.
* No unsupported modern gear.
* Independent object structure.
* Good close-up quality.

## SPRINT 07 — UV & PBR MATERIALS

### Objective

Develop a professional PBR material pipeline.

### Tasks

1. UV unwrap all required meshes.
2. Validate UV distortion.
3. Validate unintended overlap.
4. Create Base Color maps.
5. Create Roughness maps.
6. Create Normal maps where appropriate.
7. Create Ambient Occlusion maps where appropriate.
8. Develop skin material.
9. Develop cotton material.
10. Develop helmet material.
11. Develop leather material.
12. Develop metal material.
13. Validate under different lighting.

### Initial Texture Targets

* Body: 2K–4K.
* Uniform: 2K–4K.
* Helmet: 2K.
* Boots: 1K–2K.
* Equipment: 1K–2K.

These are starting targets and must be adjusted according to game requirements.

### Required Outputs

* UV_LAYOUTS/
* TEXTURES/
* PBR_MATERIALS.blend
* material_test_render.png
* uv_quality_report.md

### Acceptance Criteria

* Clean UV layouts.
* Materials work in Blender.
* Natural roughness.
* No excessive bump.
* Correct texture organization.

## SPRINT 08 — RIGGING & SKINNING

### Objective

Build a production-ready humanoid skeleton and skinning setup.

### Required Rig Components

* Root
* Pelvis
* Spine
* Chest
* Neck
* Head
* Clavicles
* Arms
* Forearms
* Hands
* Fingers
* Legs
* Feet
* Toes where required

### Tasks

1. Create Armature.
2. Build skeleton.
3. Configure bone hierarchy.
4. Bind body.
5. Create weight painting.
6. Test shoulder deformation.
7. Test elbow deformation.
8. Test wrist deformation.
9. Test knee deformation.
10. Test feet.
11. Test fingers.
12. Attach clothing.
13. Attach helmet and equipment.
14. Create test poses.

### Required Outputs

* character_rig.blend
* rig_structure.md
* weight_paint_report.md
* rig_test_poses/

### Acceptance Criteria

* Major joints deform correctly.
* No severe mesh collapse.
* Clothing follows the rig.
* Equipment remains attached.
* Fingers are controllable.

## SPRINT 09 — ANIMATION & DEFORMATION QA

### Objective

Create and validate the basic animation set.

### Required Animations

* Idle.
* Walk.
* Run.
* Crouch.
* Stand.
* Turn.
* Look Around.
* Hand Open.
* Hand Close.

### Tasks

1. Create or integrate compatible animations.
2. Verify skeleton compatibility.
3. Validate foot contact.
4. Check foot sliding.
5. Check clothing intersections.
6. Check equipment stability.
7. Check joint deformation.
8. Generate animation previews.
9. Document issues.

Mixamo may be evaluated when licensing and compatibility are verified.

### Required Outputs

* animations/
* animation_test.blend
* animation_preview/
* animation_qa_report.md

### Acceptance Criteria

* Required animations available.
* No critical deformation.
* No severe clipping.
* Stable equipment.
* Correct foot contact.

## SPRINT 10 — GAME-READY OPTIMIZATION

### Objective

Prepare the character for real-time game engines.

### Tasks

1. Preserve high-detail source.
2. Create optimized game mesh.
3. Optimize geometry.
4. Optimize materials.
5. Optimize textures.
6. Create LOD0.
7. Create LOD1.
8. Create LOD2.
9. Validate normals.
10. Compare silhouettes.
11. Generate performance report.

### Required Outputs

* character_high_detail.blend
* character_game_ready.blend
* character_LOD0.blend
* character_LOD1.blend
* character_LOD2.blend
* optimization_report.md

### Acceptance Criteria

* Visual identity preserved.
* LODs work.
* No destructive decimation.
* Performance decisions documented.
* Source mesh preserved.

## SPRINT 11 — EXPORT & REUSE PACKAGE

### Objective

Deliver an independently reusable asset package.

### Required Formats

* Blender.
* FBX.
* GLB.

### Tasks

1. Configure export scale.
2. Configure axis conversion.
3. Validate armature export.
4. Validate animation export.
5. Export Full Body.
6. Export game-ready version.
7. Export LODs.
8. Export textures.
9. Re-import exports into a clean Blender scene.
10. Validate materials.
11. Validate rig.
12. Validate animations.
13. Create reuse guide.

### Required Outputs

* exports/fbx/
* exports/glb/
* exports/textures/
* exports/reports/
* REUSE_GUIDE.md
* EXPORT_TEST_REPORT.md

### Acceptance Criteria

* Export successful.
* Re-import successful.
* Materials intact.
* Rig intact.
* Animation intact where applicable.
* No unverified portability claims.

## SPRINT 12 — FIRST-PERSON ARMS VARIANT

### Objective

Create a first-person arms asset.

### Tasks

1. Extract or prepare both arms.
2. Prepare hands.
3. Prepare matching sleeves.
4. Improve close-up hand details.
5. Create compatible rig.
6. Validate wrist transitions.
7. Validate sleeve fit.
8. Test first-person camera.
9. Test close-up deformation.
10. Export variant.

### Required Outputs

* first_person_arms.blend
* first_person_arms.fbx
* first_person_preview.png
* first_person_qa_report.md

### Acceptance Criteria

* Consistent uniform design.
* Good close-up quality.
* No sleeve gaps.
* Functional rig.
* Independent reusable asset.

## SPRINT 13 — FINAL ART REVIEW & RELEASE

### Objective

Complete final art, technical and licensing validation.

### Tasks

1. Review front view.
2. Review back view.
3. Review side view.
4. Review 3/4 view.
5. Review face.
6. Review hands.
7. Review uniform.
8. Review helmet.
9. Review equipment.
10. Review materials.
11. Review rig.
12. Review animations.
13. Review optimization.
14. Review exports.
15. Verify licenses.
16. Generate release package.
17. Update documentation.

### Required Outputs

RELEASE_v1.0/

* Blender/
* FBX/
* GLB/
* Textures/
* Documentation/
* Licenses/
* QA_Reports/

Also create:

* FINAL_ART_REVIEW.md
* RELEASE_NOTES.md

### Acceptance Criteria

* All required sprints approved.
* No unresolved critical defects.
* Export tests pass.
* Licenses documented.
* Reuse package complete.
* Final user approval received.

---

# 8. PERMANENT QUALITY ASSURANCE RULES

Every sprint must include:

1. Actual output files.
2. Working scripts where applicable.
3. Preview renders.
4. Automated tests where applicable.
5. Manual review checklist.
6. Error report.
7. Known limitations.
8. File inventory.
9. Clear approval status.

Do not report success merely because a script ran.

Verify the actual generated asset.

Use Blender headless mode for suitable automated tests, but do not replace visual review with automated tests.

Use separate source, working and approved folders.

Create backups before destructive operations.

Never silently skip a failed task.

---

# 9. SPRINT APPROVAL SYSTEM

Every sprint must stop with one of these statuses:

* READY_FOR_REVIEW
* BLOCKED
* NEEDS_REVISION

Only the user can approve the next sprint.

Approval must be explicit.

A successful sprint report must include:

* Sprint number.
* Completed tasks.
* Files created.
* Scripts executed.
* Test results.
* Preview images.
* Failed tests.
* Known issues.
* Required user actions.
* Final status.

Do not automatically execute the next sprint.

---

# 10. HISTORICAL RESEARCH SOURCES

Use these as research starting points. Verify the specific item's metadata and rights before production use.

1. Australian War Memorial:
   <https://www.awm.gov.au/collection/C259453>

2. Library of Congress, Egypt: A Country Study:
   <https://tile.loc.gov/storage-services/master/frd/frdcstdy/eg/egyptcountrystud00metz/egyptcountrystud00metz.pdf>

3. Al-Ahram October War historical photos:
   <https://english.ahram.org.eg/NewsContentMulti/245284/Multimedia.aspx>

4. Wikimedia Commons:
   <https://commons.wikimedia.org/wiki/File:Egyptian_soldier,_1973.jpg>

5. Egyptian Ministry of Defence:
   <https://www.mod.gov.eg/modwebsite/MuseumDetails.aspx?id=2>

Record individual source URLs, image ownership, licenses and historical relevance in HISTORICAL_RESEARCH.md.

---

# 11. FINAL PROJECT DEFINITION

The final deliverable is a modular, historically researched, realistic Egyptian 1973 infantry character asset.

It must include:

* Full-body character.
* Independent uniform pieces.
* Independent helmet.
* Independent boots.
* Modular equipment.
* PBR materials.
* UV layouts.
* High-detail source mesh.
* Game-ready mesh.
* LOD0, LOD1 and LOD2.
* Functional humanoid rig.
* Basic animation set.
* First-person arms variant.
* Blender, FBX and GLB exports.
* Re-import verification.
* Documentation.
* License records.
* QA reports.

**Production rule: One sprint at a time. One approval at a time. Never sacrifice quality or source integrity to rush the project.**

# 12. GAME RUNTIME INTEGRATION ADDENDUM

This addendum connects the character asset pipeline to the OCTOBER 73 game. It does not merge the two roadmaps, add a sprint, change sprint status, or approve any production deliverable.

## Shared runtime visual categories

- `soldier` uses `egyptian_soldier.glb`.
- `officer` uses `egyptian_officer.glb`.
- The model category is visual data only. Character identity, rank, dialogue, behavior, and scene role remain explicit game data and are not inferred from a GLB filename.
- The shared registry/model/animation system is implemented in `src/game/characters/` and is used by active Chapter 01 Scene 01, Scene 02, and the 42-entry Fayid NPC population.
- The game architecture and integration findings are maintained in [`../CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md`](../CHARACTER_SYSTEM_ARCHITECTURE_AND_PLAN.md); actual test and limitation details are in [`../CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md`](../CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md).

## Runtime and validation constraints

The integration preserves the game-owned scene/NPC behavior and extends its existing renderer through one shared registry/model/animation layer. Cached GLTF sources load once per URL, `SkeletonUtils.clone` creates independent rig instances, each animated clone owns a mixer, and cached geometry/materials/textures are not disposed by actor unmounts. The browser has verified the GLTFLoader path, rig counts, embedded clips and target resolution, materials/textures, wrapper scale/ground bounds, active Scene 01/02 rendering, and four simultaneous animated instances. Performance, detailed deformation quality, sustained root motion, and cleanup under long sessions still need review.

The supplied soldier has no named `Idle` or generic turn clip; idle uses its bind pose, and no animation is fabricated. The officer includes `Idle`, but its weapon-specific turn clip is not used as a generic turn. Both models have different skeleton joint counts and are treated as separate rigs; no cross-rig retargeting is performed. Scene-specific talk, work, sit, and look-up poses are not fully represented by available mappings.

The user's supplied originals were created with Meshy AI, but the applicable plan and commercial/redistribution terms are not yet documented. Production distribution remains blocked until licensing is verified. The current Chapter 01 story is set in 1967, while this character production plan targets 1973; per-scene costume and equipment suitability remains unverified. These restrictions do not alter this plan's established historical-accuracy or source-preservation requirements. This integration does not add a sprint or alter `docs/SPRINT_STATUS.md`.
