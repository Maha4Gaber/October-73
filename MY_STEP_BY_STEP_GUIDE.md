# MY STEP-BY-STEP GUIDE

## دليل تنفيذ مشروع الجندي المصري — حرب أكتوبر 1973

هذا الملف مخصص لصاحبة المشروع.

الهدف هو توضيح كل خطوة بالترتيب، وكيفية التعامل مع GitHub Copilot Agent داخل VS Code.

لا تحتاجين إلى خبرة سابقة في Blender لاتباع هذا الدليل.

---

# PART 1 — BEFORE STARTING

## الخطوة 1: تجهيز البرامج

تأكدي من وجود:

1. Windows 11.
2. Blender.
3. Visual Studio Code.
4. Git.
5. GitHub Copilot.
6. GitHub Copilot Chat.
7. GitHub Copilot Agent Mode.

لا تثبتي إضافات عشوائية قبل معرفة احتياج المشروع.

## الخطوة 2: إنشاء مجلد المشروع

أنشئي مجلدًا باسم:

SoldierCharacter

يمكن وضعه مثلًا داخل:

Documents

أصبح المسار:

Documents/SoldierCharacter

## الخطوة 3: فتح المشروع في VS Code

1. افتحي VS Code.
2. اختاري File.
3. اختاري Open Folder.
4. حددي مجلد SoldierCharacter.
5. اضغطي Select Folder.

## الخطوة 4: إنشاء الملفات الثلاثة

أنشئي الملف الأول في جذر المشروع:

SOLDIER_CHARACTER_MASTER_PLAN.md

أنشئي مجلدًا اسمه:

.github

داخله أنشئي:

copilot-instructions.md

أنشئي الملف الثالث في جذر المشروع:

MY_STEP_BY_STEP_GUIDE.md

انسخي محتوى كل ملف في مكانه الصحيح.

## الخطوة 5: التأكد من الملفات

يجب أن يكون شكل المشروع الآن:

SoldierCharacter/

* SOLDIER_CHARACTER_MASTER_PLAN.md
* MY_STEP_BY_STEP_GUIDE.md
* .github/

  * copilot-instructions.md

لا تبدئي أي نمذجة بنفسك الآن.

---

# PART 2 — HOW TO USE COPILOT

## طريقة فتح Copilot

1. افتحي VS Code.
2. افتحي Copilot Chat.
3. اختاري Agent Mode.
4. تأكدي أن مجلد SoldierCharacter هو المشروع المفتوح.
5. أرسلي أمر الـSprint المطلوب.
6. راجعي الملفات التي يقترح Copilot تعديلها.
7. وافقي على العمليات المناسبة.
8. اقرئي تقرير التنفيذ.
9. افتحي صور المعاينة.
10. لا تنتقلي إلى المرحلة التالية قبل مراجعة النتيجة.

## قاعدة مهمة

لا ترسلي كل أوامر الـSprints مرة واحدة.

كل مرة نرسل أمرًا واحدًا فقط.

لو ظهرت مشكلة، نصلحها في نفس Sprint.

---

# PART 3 — THE FIRST COMMAND

## أول مرة فقط

بعد وضع الملفات الثلاثة في المشروع، افتحي Copilot Agent وأرسلي:

I have provided the complete production plan.

First, read:

* SOLDIER_CHARACTER_MASTER_PLAN.md
* .github/copilot-instructions.md
* MY_STEP_BY_STEP_GUIDE.md

Before executing:

1. Inspect the project directory.
2. Explain the project architecture in Arabic.
3. Check Blender installation.
4. Check Blender version.
5. Check VS Code and Git availability.
6. Check the available tools and dependencies.
7. Identify any missing requirements.

Do not start modeling.

Do not start Sprint 01.

Prepare to execute Sprint 00 only after explaining the environment and identifying any blockers.

Use Windows 11 commands only.

Explain every manual action in Arabic.

---

# PART 4 — THE 14 SPRINTS

# SPRINT 00

## Environment Audit & Project Bootstrap

### المطلوب منك

1. افتحي VS Code.
2. افتحي Copilot Agent.
3. تأكدي من قراءة الخطة الرئيسية.
4. أرسلي الأمر التالي.

### الأمر الذي ترسلينه

Execute SPRINT 00 ONLY.

Read the complete project specification and permanent instructions.

Tasks:

* Audit Blender installation.
* Detect Blender version and executable.
* Verify Blender Python execution.
* Check VS Code and Git.
* Create the complete project structure.
* Create required documentation.
* Create a Blender Python smoke test.
* Run the test.
* Generate bootstrap_test.blend.
* Generate bootstrap_preview.png.
* Generate environment_info.txt.
* Generate SPRINT_00_REPORT.md.

Do not delete or overwrite existing files.

Do not create a human character.

Use Windows PowerShell or CMD only.

Explain all actions in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي:

* هل Blender تم اكتشافه؟
* هل تم إنشاء المجلدات؟
* هل ملف Blend التجريبي موجود؟
* هل صورة المعاينة موجودة؟
* هل التقرير موجود؟
* هل ظهرت أخطاء؟

لو كل شيء سليم، اكتبي:

I approve SPRINT 00. Mark it APPROVED and prepare SPRINT 01. Do not execute SPRINT 01 yet.

---

# SPRINT 01

## Historical Research & Design Lock

### المطلوب منك

مراجعة الشكل التاريخي للجندي قبل بناء أي موديل.

### الأمر الذي ترسلينه

Execute SPRINT 01 ONLY.

Research the historical appearance of Egyptian infantry soldiers during the October 1973 War.

Tasks:

* Organize historical references.
* Research uniform appearance.
* Research helmet design.
* Research boots and equipment.
* Record source URLs.
* Verify asset and image licenses.
* Separate verified facts from artistic interpretation.
* Identify uncertain details.
* Create the character design document.
* Create the initial color palette.
* Create material references.
* Generate a visual reference board if possible.

Create all required Sprint 01 deliverables.

Do not create any 3D character mesh.

Do not invent historical details.

Explain findings in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي الصور والمراجع.

تأكدي إن شكل الزي والخوذة مناسب للفترة التاريخية.

لو في تفاصيل مش مؤكدة، اطلبي من Copilot توضيحها قبل الاعتماد.

عند الموافقة:

I approve SPRINT 01. Mark it APPROVED and prepare SPRINT 02. Do not execute SPRINT 02 yet.

---

# SPRINT 02

## Human Base Acquisition

### المطلوب منك

الحصول على جسم بشري أساسي حقيقي.

### الأمر الذي ترسلينه

Execute SPRINT 02 ONLY.

Acquire a genuine reusable human base mesh.

Tasks:

* Evaluate suitable human base mesh sources.
* Evaluate MakeHuman Community where appropriate.
* Verify commercial-use rights.
* Verify modification and redistribution rights.
* Record source and license.
* Preserve the original source.
* Import a working copy into Blender.
* Validate proportions, scale and mesh integrity.
* Generate front, side and back previews.
* Save the original and working files separately.

Do not create a human from primitives.

Do not begin anatomy refinement.

Do not use assets with unclear licensing.

Explain any manual installation or download steps in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

افتحي ملف الجسم في Blender.

راجعي:

* الشكل من الأمام.
* الشكل من الجانب.
* الشكل من الخلف.
* تناسب الجسم.
* الوجه.
* اليدين والقدمين.

لا توافقي لو النموذج مجرد جسم بدائي أو فيه مشاكل تشريحية كبيرة.

---

# SPRINT 03

## Body Refinement & Topology

### الأمر الذي ترسلينه

Execute SPRINT 03 ONLY.

Refine the approved human base mesh.

Tasks:

* Improve anatomy and proportions.
* Review torso, shoulders and limbs.
* Refine facial structure.
* Inspect ears, eyes, nose and mouth.
* Improve hand anatomy.
* Verify five fingers on each hand.
* Improve topology around joints.
* Check edge flow.
* Preserve the original source.
* Create a high-detail version.
* Create a separate game mesh.
* Generate front, side and back renders.
* Generate face and hand close-ups.

Do not start clothing production.

Do not replace the human model with primitive geometry.

Use Blender Python where practical and report any operation requiring manual artistic work.

Explain in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي:

* الوجه.
* الأذن.
* الأنف.
* الفم.
* اليدين.
* الأصابع.
* شكل الجسم.
* الـTopology.

لو الشكل غير مقنع، اطلبي تعديلات داخل Sprint 03.

---

# SPRINT 04

## Uniform Blockout & Fit

### الأمر الذي ترسلينه

Execute SPRINT 04 ONLY.

Create the initial historical uniform blockout.

Tasks:

* Create the field shirt.
* Create the trousers.
* Create the boots.
* Fit clothing to the approved body.
* Maintain realistic thickness.
* Separate each clothing component.
* Check mesh intersections.
* Check silhouette.
* Generate front, side and back previews.

Use only the approved design references.

Do not add unsupported modern clothing features.

Do not begin detailed stitching.

Explain in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

افتحي الشخصية وراجعي الملابس من كل الزوايا.

تأكدي أن:

* القميص منفصل.
* البنطلون منفصل.
* الحذاء مستقل.
* الملابس مناسبة للجسم.
* مفيش اختراقات كبيرة بين الجسم والملابس.

---

# SPRINT 05

## Uniform Detail & Stitching

### الأمر الذي ترسلينه

Execute SPRINT 05 ONLY.

Upgrade the approved uniform blockout.

Tasks:

* Refine collar.
* Refine cuffs.
* Add historically supported closures.
* Add documented pockets.
* Create realistic stitching.
* Create seams.
* Add natural fabric folds.
* Add fabric thickness details.
* Add subtle wear.
* Improve close-up appearance.
* Generate detailed previews.

Avoid plastic-looking fabric.

Do not add undocumented pockets.

Preserve the approved blockout.

Explain in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي صور التفاصيل القريبة.

اهتمي بالخياطات والثنيات والياقة والأكمام.

---

# SPRINT 06

## Helmet, Boots & Equipment

### الأمر الذي ترسلينه

Execute SPRINT 06 ONLY.

Create the historical helmet, refined boots and modular equipment.

Tasks:

* Build the helmet based on approved references.
* Add appropriate shell thickness and rim.
* Create olive drab painted material.
* Add subtle surface wear.
* Refine boots.
* Create modular belt and documented equipment.
* Separate equipment into reusable objects.
* Validate assembly and removal.
* Generate close-up renders.

Do not add modern MOLLE systems or unsupported equipment.

Explain in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي الخوذة والحذاء وكل قطعة معدات بشكل منفصل.

تأكدي إن القطع قابلة للفصل والتبديل.

---

# SPRINT 07

## UV & PBR Materials

### الأمر الذي ترسلينه

Execute SPRINT 07 ONLY.

Create and validate the PBR material pipeline.

Tasks:

* UV unwrap all required assets.
* Check UV distortion.
* Check unintended overlaps.
* Create Base Color maps.
* Create Roughness maps.
* Create Normal maps where appropriate.
* Create AO maps where appropriate.
* Develop realistic skin material.
* Develop cotton fabric material.
* Develop painted steel material.
* Develop leather material.
* Develop aged metal material.
* Test materials under multiple lighting conditions.
* Generate texture previews.

Keep all textures organized.

Explain how to inspect materials in Blender in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي:

* خامة البشرة.
* القماش.
* الخوذة.
* الجلد.
* الحذاء.

افتحي الشخصية في Material Preview أو Rendered View.

لو القماش لامع أو بلاستيكي اطلبي تعديل الخامة.

---

# SPRINT 08

## Rigging & Skinning

### الأمر الذي ترسلينه

Execute SPRINT 08 ONLY.

Build a professional reusable humanoid rig.

Tasks:

* Create root and pelvis.
* Create spine and chest hierarchy.
* Create neck and head bones.
* Create clavicle and arm bones.
* Create finger bones.
* Create leg and foot bones.
* Bind the body.
* Configure weight painting.
* Attach clothing.
* Attach helmet and equipment.
* Test shoulder, elbow, wrist and knee deformation.
* Test hand and finger movement.
* Generate test poses.
* Generate rig QA report.

Preserve the approved character.

Do not begin animation production.

Explain rigging and manual checks in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

افتحي الـRig في Blender.

راجعي وضعيات الاختبار.

تأكدي أن:

* الكتف لا ينهار.
* الكوع يتحرك طبيعيًا.
* الركبة تتحرك طبيعيًا.
* الملابس لا تنفصل.
* الخوذة ثابتة.
* اليدين تتحركان.

---

# SPRINT 09

## Animation & Deformation QA

### الأمر الذي ترسلينه

Execute SPRINT 09 ONLY.

Create and validate the basic animation set.

Required:

* Idle.
* Walk.
* Run.
* Crouch.
* Stand.
* Turn.
* Look Around.
* Hand Open.
* Hand Close.

Tasks:

* Integrate compatible animations.
* Validate rig compatibility.
* Check foot sliding.
* Check clipping.
* Check joint deformation.
* Check equipment stability.
* Generate animation previews.
* Generate QA report.

Verify external animation licenses.

Do not start optimization.

Explain results in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي الحركات واحدة واحدة.

لا توافقي لو فيه:

* تشوه شديد في الجسم.
* انزلاق واضح للقدم.
* اختراق الملابس.
* حركة غير طبيعية للمعدات.

---

# SPRINT 10

## Game-Ready Optimization

### الأمر الذي ترسلينه

Execute SPRINT 10 ONLY.

Optimize the approved character for real-time game engines.

Tasks:

* Preserve high-detail source.
* Create optimized game mesh.
* Optimize geometry.
* Optimize material slots.
* Optimize textures.
* Create LOD0.
* Create LOD1.
* Create LOD2.
* Check normals.
* Compare silhouette.
* Generate optimization report.

Do not destroy original assets.

Do not use destructive decimation without validation.

Explain the trade-offs in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

قارني بين النسخة الأصلية والنسخ المحسنة.

تأكدي أن تفاصيل الوجه والملابس والخوذة المهمة ما اختفتش.

---

# SPRINT 11

## Export & Reuse Package

### الأمر الذي ترسلينه

Execute SPRINT 11 ONLY.

Prepare the character for reuse in multiple game projects.

Tasks:

* Export Blender source.
* Export FBX.
* Export GLB.
* Export textures.
* Export game-ready versions.
* Export LODs.
* Validate scale and axes.
* Validate armature.
* Validate materials.
* Validate animations.
* Re-import all applicable exports into a clean Blender scene.
* Compare the imported assets with the source.
* Generate reuse guide.
* Generate export QA report.

Do not claim export compatibility without re-import testing.

Explain all export settings in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي الملفات المصدرة.

تأكدي إن إعادة الاستيراد ناجحة وإن الشخصية محتفظة بالخامات والـRig.

---

# SPRINT 12

## First-Person Arms Variant

### الأمر الذي ترسلينه

Execute SPRINT 12 ONLY.

Create a first-person arms variant from the approved character.

Tasks:

* Prepare both arms.
* Prepare hands.
* Prepare matching sleeves.
* Improve close-up hand details.
* Create a compatible rig.
* Validate sleeve and wrist transitions.
* Test close-up deformation.
* Test first-person camera.
* Export the arms asset.
* Generate previews and QA report.

Maintain visual consistency with the full-body character.

Explain in Arabic.

Stop at READY_FOR_REVIEW.

### بعد التنفيذ

راجعي الذراعين واليدين من منظور قريب.

تأكدي من عدم وجود فجوات عند الرسغ والأكمام.

---

# SPRINT 13

## Final Art Review & Release

### الأمر الذي ترسلينه

Execute SPRINT 13 ONLY.

Perform the final art and technical review.

Review:

* Anatomy.
* Face.
* Hands.
* Uniform.
* Helmet.
* Boots.
* Equipment.
* PBR materials.
* UVs.
* Rigging.
* Animations.
* LODs.
* FBX exports.
* GLB exports.
* Re-import tests.
* Licenses.
* Documentation.

Create:

* FINAL_ART_REVIEW.md
* RELEASE_NOTES.md
* RELEASE_v1.0 package.
* Final QA reports.

Classify all issues by severity.

Do not hide defects.

Do not mark release approved until all critical requirements pass and the user has reviewed the package.

Explain the final results in Arabic.

Stop at READY_FOR_FINAL_APPROVAL.

---

# PART 5 — WHAT TO DO WHEN COPILOT MAKES A MISTAKE

لا تعيدي تنفيذ الـSprint بالكامل لمجرد وجود مشكلة صغيرة.

استخدمي الأمر التالي:

We need to fix issues in the CURRENT sprint only.

Read the latest sprint report and inspect the actual files.

Identify the failed requirements.

Preserve all approved assets.

Fix only the affected components.

Re-run the relevant tests.

Generate updated preview images.

Update the sprint report.

Do not start another sprint.

Explain the changes in Arabic.

Stop at READY_FOR_REVIEW.

---

# PART 6 — HOW TO REQUEST A REVISION

لو الشكل مش عاجبك، اكتبي وصفًا واضحًا للمشكلة.

مثال:

The shirt does not look natural.

Please inspect the current shirt mesh and improve:

* Shoulder fit.
* Sleeve folds.
* Collar shape.
* Fabric thickness.
* Natural fit around the torso.

Preserve the approved body and all unrelated assets.

Show new preview renders from front, side and back.

Do not start another sprint.

Explain the changes in Arabic.

---

# PART 7 — HOW TO APPROVE A SPRINT

بعد ما تراجعي النتيجة وتكوني راضية، ابعتي:

I approve SPRINT XX.

Update docs/SPRINT_STATUS.md.

Mark the current sprint as APPROVED.

Preserve all approved assets.

Prepare the next sprint requirements.

Do not execute the next sprint until I explicitly request it.

استبدلي XX برقم المرحلة.

---

# PART 8 — HOW TO RESUME AFTER CLOSING VS CODE

لو قفلتي البرنامج ورجعتي بعد يوم أو أسبوع:

افتحي نفس مجلد المشروع.

افتحي Copilot Agent.

ابعتي:

Resume the EGY_Infantry_1973_Base project.

Read:

* SOLDIER_CHARACTER_MASTER_PLAN.md
* .github/copilot-instructions.md
* docs/SPRINT_STATUS.md
* docs/DECISIONS.md
* Latest sprint reports.

Inspect the actual project files.

Tell me in Arabic:

* Which sprint was last approved?
* Which sprint is currently active?
* What files already exist?
* Are there unresolved issues?
* What is the next required action?

Do not execute anything until I approve the next action.

---

# PART 9 — IMPORTANT RULES FOR ME

1. Never send multiple sprint commands together.
2. Never approve without reviewing previews.
3. Never delete original models.
4. Never ignore licensing.
5. Always keep backups.
6. Always check the sprint report.
7. Always ask for an explanation when something is unclear.
8. Never let Copilot skip failed tests.
9. Never rush from modeling to export.
10. Keep approved assets separate from working files.

---

# PART 10 — FINAL COMPLETION

At the end of the project, I should have:

* A realistic Egyptian 1973 infantry soldier.
* Full-body character.
* First-person arms.
* Modular clothing.
* Modular equipment.
* Historical helmet.
* Detailed materials.
* UV maps.
* Humanoid rig.
* Animation set.
* High-detail source.
* Game-ready mesh.
* LOD0, LOD1 and LOD2.
* Blender source.
* FBX.
* GLB.
* Reuse documentation.
* License records.
* QA reports.

**My workflow: Open VS Code → Open Copilot Agent → Send one sprint command → Review results → Request corrections if needed → Approve → Move to the next sprint.**

Quality is more important than speed.
