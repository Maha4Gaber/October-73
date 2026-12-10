دليل تنفيذ تطوير قاعدة فايد 1967 باستخدام GitHub Copilot

User Workflow and Copilot Prompts

المشروع: October 73
المشهد: Fayid Air Base
السنة التاريخية: 1967
بيئة العمل: Windows 11 + VS Code + GitHub Copilot
مسار المشروع: "D:\react three\october-73"

---

الجزء الأول — طريقة العمل

1. الهدف

هنطور قاعدة فايد الموجودة بالفعل، مش هنعمل مشروع جديد.

المطلوب إننا نوصل لبيئة واقعية جدًا، مع الحفاظ على الأنظمة والملفات والشغل السابق.

هنشتغل مع Copilot على مراحل منفصلة.

كل مرحلة لها:

1. Prompt محدد.
2. نطاق واضح.
3. ملفات مسموح بفحصها أو تعديلها.
4. ممنوعات واضحة.
5. تقرير مطلوب في النهاية.
6. مراجعة قبل الانتقال للمرحلة التالية.

مهم: Copilot مساعد تنفيذ داخل المشروع، لكنه مش صاحب القرار في التغييرات الهندسية أو التاريخية.

2. قواعد التعامل مع Copilot

التزمي بالقواعد دي في كل مرحلة:

- لا تسمحي له بإعادة بناء قاعدة فايد من الصفر.
- لا تسمحي له بحذف ملفات لمجرد أنها تبدو غير مستخدمة.
- لا تسمحي له بتغيير الإحداثيات أو مقياس العالم.
- لا تسمحي له بتغيير حوار Scene 01.
- لا تسمحي له بتغيير ترتيب أحداث Scene 01.
- لا تسمحي له بتنزيل أصول تلقائيًا.
- لا تسمحي له بتثبيت Packages تلقائيًا.
- لا تسمحي له بتغيير إعدادات Git.
- لا تسمحي له بتعديل ملفات التعليمات العامة دون موافقة.
- لا تسمحي له باختراع معلومات تاريخية.
- لا تسمحي له بتغيير GIS الأصلي لإخفاء خطأ في العرض.

كل تعديل يجب أن يكون مرتبطًا بمشكلة محددة وموثقًا.

3. قبل بداية أي مرحلة

افتحي VS Code على المشروع:

cd /d "D:\react three\october-73"
code .

شغلي المعاينة عند الحاجة:

npm run dev

المعاينات السابقة للمشروع:

http://localhost:5173/#fayid-greybox
http://localhost:5173/#scene-01
http://localhost:5173/#terrain

استخدمي CMD في Windows.

لا تشغلي "npm install" إذا ظهرت مشكلة اعتماديات. توقفي وراجعي المشكلة أولًا.

4. طريقة إرسال البرومبت

1. افتحي GitHub Copilot Chat.
2. اختاري Agent Mode عندما تكون المهمة تتطلب فحص عدة ملفات.
3. انسخي البرومبت الخاص بالمرحلة.
4. أرسليه كاملًا دون حذف تعليمات الحماية.
5. اتركي Copilot يفحص المشروع.
6. إذا طلب تنفيذ تعديل خارج النطاق، لا توافقي تلقائيًا.
7. اطلبي التقرير النهائي.
8. ابعتي التقرير هنا للمراجعة.

لا تنتقلي للمرحلة التالية إلا بعد مراجعة التقرير واعتماد النتيجة.

---

الجزء الثاني — مراحل التنفيذ

المرحلة 0 — فحص المستودع والحالة الحالية

الهدف: التأكد من أن Copilot يفهم المشروع والملفات الحالية قبل لمس أي شيء.

نوع المهمة: تقرير فقط.

ممنوع: تعديل أي ملف، تثبيت أي Package، تنزيل أي Asset.

Prompt 0 — Repository Verification

You are working on the existing October 73 project.

Repository:
D:\react three\october-73

Your current task is strictly REPORT ONLY.

Do not modify, create, delete, rename, move, or overwrite any file.
Do not install packages.
Do not download assets.
Do not modify Git configuration.
Do not stage, commit, reset, clean, or push anything.

The target environment is Fayid Air Base, historically framed as 1967.

IMPORTANT PRESERVATION RULE:
This is an existing environment redesign, not a new project.
The existing Sinai world, coordinate system, GIS pipeline, Fayid environment, facility records, Scene 01 route, and dialogue must be preserved.

Inspect the repository and report:

1. Current Git branch, HEAD commit, and working tree status.
2. Main application architecture.
3. Fayid environment entry points.
4. Fayid-specific documentation.
5. GIS and terrain implementation.
6. Existing world-to-local coordinate transformations.
7. Ground and airfield surface systems.
8. All 17 existing facility records.
9. Existing building and interior systems.
10. Road and navigation systems.
11. Scene 01 integration.
12. NPC and atmosphere systems.
13. Asset-loading infrastructure.
14. Existing GLTF/GLB assets and loaders.
15. Existing preview routes.
16. Existing tests and validation commands.

Instruction hierarchy:
- Read docs/world/fayid/01_COPILOT_INSTRUCTIONS.md.
- Inspect the actual implementation.
- Treat .github/copilot-instructions.md as potentially unrelated to Fayid because it describes a different project context.
- Do not modify .github/copilot-instructions.md.

Do not assume that a component is unused simply because you cannot find an obvious reference.

Do not infer historical facts from implementation names.

Output a detailed report with:

- Executive summary.
- Repository state.
- Architecture map.
- Important files.
- Existing systems.
- Existing risks.
- Missing information.
- Conflicting documentation.
- Recommended next steps.

Final status must be REPORT_ONLY.

Confirm explicitly that no files or settings were changed.

المطلوب بعد المرحلة

راجعي:

- هل فهم المشروع الحالي؟
- هل حدد ملفات Fayid الصحيحة؟
- هل حافظ على Git؟
- هل ذكر الأنظمة الموجودة بدل اقتراح استبدالها؟

ابعتي التقرير للمراجعة.

---

المرحلة 1 — التحليل الهندسي وخطة التنفيذ

الهدف: تحويل التقارير السابقة إلى خطة تنفيذ فعلية، مع تحديد كل ملف سيتغير ولماذا.

نوع المهمة: تقرير وخطة فقط.

Prompt 1 — Engineering Planning

Using the existing repository and all available Fayid documentation, prepare a complete engineering implementation plan for the 1967 Fayid Air Base redesign.

This is a planning-only task.

Do not modify files.
Do not create implementation files.
Do not install packages.
Do not download assets.
Do not change Git state.

The user has approved the existing GIS as the project's spatial and terrain reference.

Do not block the project waiting for a new GIS dataset or an exact historical airbase survey.

However:
- The current GIS is modern data.
- It does not prove the exact 1967 building layout.
- SCENE01_FAYID_ANCHOR is an approximate planning/locality anchor.
- Do not describe approximate placement as verified historical georeferencing.

Preserve:
- Existing Sinai world.
- Existing world scale and coordinate conventions.
- Existing Fayid local coordinate system.
- Existing GIS data and pipeline.
- All 17 facility records.
- Existing Scene 01 route and dialogue.
- Existing NPC and atmosphere systems.
- Existing asset-loading infrastructure.

The historical target is 1967.

Prepare a complete plan covering:

1. Terrain integration.
2. GIS elevation sampling and preview error investigation.
3. Ground surface ownership.
4. Runway, taxiway, and apron.
5. Road geometry and intersections.
6. All 17 facility records.
7. Building exterior improvements.
8. Approved interior access.
9. Player navigation and collision.
10. Vehicle navigation where applicable.
11. Scene 01 integration.
12. Materials and textures.
13. External asset requirements.
14. Lighting and atmosphere.
15. Audio integration.
16. Performance and LOD.
17. Automated and visual QA.

For every proposed change, provide:

- Exact file path.
- Current implementation.
- Proposed modification.
- Reason.
- Dependencies.
- Risk.
- Validation method.
- Whether the change is reversible.
- Whether user approval is required.

Create a separate historical uncertainty register.

Classify each historically meaningful decision as:
- Verified.
- Reconstructed.
- Fictional.
- Unverified.

Do not invent aircraft types, military vehicles, markings, dimensions, building functions, or exact historical coordinates.

Separate the work into small implementation phases.

Each phase must be independently testable and reviewable.

The plan must prioritize preserving and extending existing systems rather than replacing them.

Output:
1. Complete architecture assessment.
2. File-by-file implementation plan.
3. Dependency sequence.
4. Historical uncertainty register.
5. Asset acquisition plan.
6. Risk register.
7. QA plan.
8. Recommended first implementation phase.

Final status: READY_FOR_APPROVAL.

Do not begin implementation.

المطلوب بعد المرحلة

لازم التقرير يحتوي على خطة واضحة لكل ملف، مش مجرد كلام عام عن تحسين الواقعية.

هنراجع ترتيب المراحل ونثبت أول مرحلة تنفيذية.

---

الجزء الثالث — التنفيذ الفعلي

قاعدة التنفيذ

بعد اعتماد الخطة، نبدأ مرحلة واحدة فقط في كل مرة.

كل Prompt تنفيذ يجب أن يطلب من Copilot:

- تنفيذ التغييرات المعتمدة فقط.
- الحفاظ على الملفات والأنظمة خارج النطاق.
- عدم تنزيل أصول أو تثبيت Packages.
- اختبار النتيجة.
- كتابة تقرير كامل.
- عدم الانتقال إلى المرحلة التالية تلقائيًا.

المرحلة 2 — فحص وإصلاح تكامل GIS والتضاريس

الهدف: التأكد أن الأرض والتضاريس تعملان معًا بشكل صحيح، مع عدم تغيير مصدر GIS.

Prompt 2 — GIS and Terrain Integration

Implement the approved GIS and terrain integration changes for Fayid Air Base.

Work only on the files explicitly approved in the engineering plan.

Before editing:
1. Record Git branch, HEAD, and working tree status.
2. Identify the exact files in scope.
3. Confirm that no unrelated user changes will be overwritten.

Preserve:
- Original GIS source data.
- Existing world coordinate conventions.
- Existing Fayid local coordinate system.
- Existing world scale.
- Existing Scene 01 behavior.

The existing GIS is the approved project spatial reference.

Investigate the previously reported invalid elevation-data length/dimension error.

Inspect:
- Grid width and height.
- Elevation array length.
- No-data values.
- Bounds.
- Data types.
- Coordinate transforms.
- Resampling.
- Runtime elevation sampling.

Do not alter the original GIS source to hide the error.

Do not invent replacement elevation values.

Use the existing terrain sampling architecture wherever possible.

Improve validation and error handling only when supported by the diagnosis.

Verify:
- Terrain mesh generation.
- Scene 01 terrain integration.
- Terrain continuity.
- No unexpected vertical offsets.
- No broken coordinate transformations.
- No invalid or missing elevation samples.

Do not introduce a second competing terrain system.

Run the approved checks and report the results.

Do not modify unrelated ground, buildings, roads, or narrative systems.

If the actual error requires a larger architectural change, stop and report the issue instead of making an unapproved redesign.

Provide:
- Modified files.
- Exact changes.
- Root cause.
- Tests.
- Visual evidence.
- Remaining limitations.

Final status: READY_FOR_REVIEW.

المرحلة 3 — الأرض والأسطح والطرق

الهدف: حل مشاكل تداخل الأرض، والتقاء الأسطح، وظهور الطرق بشكل غير متناسق.

Prompt 3 — Ground and Surface Integration

Implement the approved ground and airfield surface integration changes.

Preserve all existing world dimensions, coordinate conventions, and facility records.

Do not rescale or relocate the world.

Inspect the existing:
- Main ground mesh.
- GIS terrain.
- Sand surface.
- Perimeter.
- Runway.
- Taxiway.
- Apron.
- Roads.
- Building pads.
- Scene 01 ground.

Resolve surface ownership explicitly.

For each visible ground area, identify which mesh or system owns the surface.

Prevent:
- Z-fighting.
- Floating surfaces.
- Visible gaps.
- Unintended overlapping planes.
- Abrupt transitions.
- Incorrect road-to-building connections.

Review the previously identified approximate implementation dimensions:

- Ground box: approximately 1250 x 920 meters.
- Sand surface: approximately the same footprint.
- Perimeter: approximately 1250 x 900 meters.
- Planning bounds: approximately 1200 x 900 meters.

Treat these as existing technical dimensions, not historical measurements.

Do not force these dimensions to match by rescaling the environment.

Review the existing runway, taxiway, and apron geometry.

Check all relevant intersections and surface transitions.

Review the existing named roads and TAXI-01.

Do not invent additional historical routes.

Preserve route identifiers.

Do not modify Scene 01 dialogue or event order.

Do not download materials or install packages.

Implement only approved changes.

Run relevant tests and inspect the visual preview.

Report each changed file and the reason for the change.

Final status: READY_FOR_REVIEW.

المرحلة 4 — تطوير المباني الخارجية

الهدف: تطوير شكل المباني الموجودة، وليس استبدال سجلاتها.

Prompt 4 — Building Exterior Improvement

Implement the approved Fayid building exterior improvements.

The existing facility inventory contains 17 records.

Preserve every existing facility ID:

RUNWAY-01
TAXI-01
APRON-01
HANGAR-01
WORKSHOP-01
CONTROL-01
ADMIN-01
COMMS-01
VEHICLE-01
STORE-01
FUEL-01
CLINIC-01
BARRACK-01
MESS-01
WATER-01
GATE-01
GUARD-01

Do not delete, rename, or replace these records.

Preserve existing coordinates and footprints unless a specific correction was approved.

Improve the existing architecture through controlled changes to:

- Wall geometry.
- Roof geometry.
- Doors.
- Windows.
- Building proportions.
- Material assignments.
- Surface details.
- Ground contact.
- Exterior structural components.

Do not make every building identical.

Do not invent historically specific architectural features.

Classify unsupported details as reconstructed or fictional.

Do not download external models or install packages.

Prefer reusable components that fit the existing architecture.

Check:
- Visual scale.
- Ground intersection.
- Collision compatibility.
- Door clearance.
- Material consistency.
- Rendering cost.

Do not redesign interiors in this phase unless explicitly included in the approved scope.

Provide before/after evidence where possible.

Final status: READY_FOR_REVIEW.

المرحلة 5 — المباني الداخلية والدخول

الهدف: تفعيل الدخول للمباني المعتمدة بشكل صحيح.

Prompt 5 — Interior Access and Building Navigation

Implement the approved interior access and navigation changes.

Only work on the approved buildings.

The currently reviewable interiors are:

- ADMIN-01
- COMMS-01
- HANGAR-01
- WORKSHOP-01

Do not automatically enable interiors for all facilities.

Inspect the current interior flag architecture.

Preserve the existing facility data model.

For each approved accessible building, verify:

1. Exterior entrance.
2. Doorway dimensions.
3. Interior floor.
4. Interior wall geometry.
5. Collision boundaries.
6. Player movement.
7. Interior lighting.
8. Exterior-to-interior transition.
9. Interior-to-exterior return.
10. Navigation around furniture and props.

The player must not:
- Walk through walls.
- Fall through the floor.
- Become trapped.
- Pass through closed solid doors.
- Be blocked by invisible collision.
- Enter through an unintended wall opening.

Do not confuse a building viewpoint with a building entrance.

Preserve the original Scene 01 route and dialogue.

Do not extend the player movement boundary without explicit approval.

Do not add external assets or install packages.

If the current movement system cannot support a requested feature safely, report the limitation and recommend the smallest possible extension.

Provide a separate result for each building.

Final status: READY_FOR_REVIEW.

المرحلة 6 — المواد والخامات والأصول

الهدف: إدخال المواد والأصول المعتمدة بعد اختيارها، وليس البحث والتنزيل تلقائيًا.

Prompt 6 — Approved Asset Integration

Integrate only the external assets and materials explicitly approved by the user.

Do not search for, download, or install additional assets during this task.

Do not install packages.

For every approved asset:

1. Verify the file exists.
2. Verify the expected format.
3. Inspect its dimensions.
4. Inspect its polygon count if available.
5. Inspect texture resolution.
6. Inspect material assignments.
7. Inspect license documentation provided for the asset.
8. Identify its intended facility or environment location.
9. Check for existing duplicates.
10. Check its performance impact.

Use the existing asset-loading architecture whenever possible.

Do not introduce a new asset manager without approval.

Do not replace procedural buildings with external models unless specifically approved.

Maintain consistent real-world texture scale.

Avoid:
- Excessive normal-map intensity.
- Incorrect material roughness.
- Repeating textures.
- Floating assets.
- Incorrect object scale.
- Unnecessary draw calls.

Keep original asset files and preserve source attribution information.

Create or update the asset register only within the approved file scope.

If an asset is incompatible, do not silently replace it.

Report the problem and propose alternatives.

Final status: READY_FOR_REVIEW.

المرحلة 7 — الإضاءة والجو والمؤثرات

الهدف: رفع جودة البيئة بصريًا مع الحفاظ على النظام الحالي.

Prompt 7 — Atmosphere and Lighting

Improve the existing Fayid atmosphere and lighting systems using the approved engineering plan.

Preserve the existing atmosphere architecture.

Inspect:
- Daylight configuration.
- Directional lighting.
- Shadow settings.
- Fog.
- Dust clusters.
- Particle systems.
- Environmental ambience.
- Existing Web Audio implementation.

The target is a believable 1967 environment.

Do not invent specific historical weather conditions.

Do not add excessive cinematic effects.

Improve:
- Lighting consistency.
- Shadow grounding.
- Atmospheric depth.
- Material response.
- Environmental integration.
- Dust distribution.
- Visual clarity.

Preserve performance-conscious rendering techniques.

Do not replace existing NPC or atmosphere systems.

Do not add new audio files or external assets without approval.

Check that the atmosphere does not hide important navigation landmarks or building entrances.

Record actual performance observations rather than claiming unmeasured improvements.

Final status: READY_FOR_REVIEW.

المرحلة 8 — دمج Scene 01

الهدف: التأكد أن المشهد الأول يعمل داخل البيئة المطورة من غير تغيير القصة.

Prompt 8 — Scene 01 Integration

Integrate the approved Fayid environment improvements with the existing Scene 01.

This is an integration and compatibility task.

Preserve the original Scene 01 narrative, dialogue, event sequence, and character interactions.

Existing route sequence:

P0: Vehicle.
P1: Player exits vehicle.
P2: Waiting point.
P3: Dialogue.
P4: Shelter.
P5: Building viewpoint.
P6: Return.

Do not rewrite dialogue.

Do not change the event order.

Do not replace the existing route with a new one.

Verify:

- Vehicle placement.
- Player exit.
- Ground contact.
- Player movement.
- Waiting point.
- Dialogue position.
- Shelter access.
- Building viewpoint.
- Return path.
- Terrain alignment.
- Building collision.
- Road and ground transitions.

The previous movement boundary was approximately 30 meters from the vehicle.

Do not expand this boundary without explicit approval.

If a new entrance route is required, propose it as a separate controlled extension.

Do not assume that P5 is an actual building entrance.

Verify the scene in the existing preview route.

Report all differences from the previous behavior.

Final status: READY_FOR_REVIEW.

المرحلة 9 — الاختبارات النهائية

الهدف: التأكد من سلامة المشروع وعدم وجود مشاكل جديدة.

Prompt 9 — Final QA and Regression Testing

Perform a complete QA and regression review of the approved Fayid Air Base redesign.

Do not introduce new features during this task.

Do not perform unrelated refactoring.

Do not install packages.

Do not download assets.

Inspect the current Git state first.

Verify:

1. Application startup.
2. Build.
3. Type checking.
4. Existing automated tests.
5. GIS terrain rendering.
6. Ground surface ownership.
7. Runway continuity.
8. Taxiway continuity.
9. Apron transitions.
10. Road intersections.
11. Building ground contact.
12. Facility inventory integrity.
13. Approved interior access.
14. Collision.
15. Player navigation.
16. Scene 01 route.
17. Scene 01 dialogue.
18. NPC rendering.
19. Atmosphere.
20. Asset loading.
21. Performance observations.

Compare current behavior against the documented baseline.

Report:
- Tests passed.
- Tests failed.
- Tests not available.
- Visual defects.
- Performance issues.
- Regression risks.
- Missing historical evidence.
- Remaining technical debt.

Do not claim that a visual feature works unless it has been inspected.

Do not claim a performance improvement without measurements.

Do not commit or push changes.

Final status: READY_FOR_FINAL_REVIEW.

---

الجزء الرابع — برومبتات مساعدة عند ظهور مشكلة

A. لو Copilot اقترح إعادة بناء نظام موجود
                          
Stop the proposed replacement.

The project already contains an existing implementation.

Inspect the current implementation and explain whether the requested improvement can be achieved by extending it.

Do not create a para
                                          