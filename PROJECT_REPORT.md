دليل مشروع مصنع الشخصيات ثلاثية الأبعاد
SALAH EL-DIN: THE UNTOLD GENERATION | Character Production Pipeline
الإصدار: 1.0 — تاريخ الإعداد: 14 ديسمبر 2026
النطاق: شخصيات تاريخية من 1948 إلى 2011 — إنتاج Hybrid — Optimized Realism
1. ملخص المشروع
نحن نبني خط إنتاج قابلًا للتكرار لشخصيات لعبة تاريخية تعمل على الويب باستخدام Three.js / React Three Fiber. الهدف ليس إنتاج مجسمات جميلة للعرض فقط، بل إنتاج أصول ثلاثية الأبعاد قابلة للاستيراد والتشغيل والتحريك داخل اللعبة.
الفئات المعتمدة
القوات المصرية: جنود، ضباط، قيادات، وأدوار متخصصة.
القوات الإسرائيلية: خصوم بحسب الحقبة والأحداث التاريخية الموثقة.
القوات البريطانية: عند ظهورها تاريخيًا في نطاق القصة.
المدنيون: رجال ونساء وأطفال وفئات اجتماعية ومهنية متنوعة.
لا نضيف قوات أو تشكيلات أخرى إلا عندما تتطلبها أحداث اللعبة وتوجد مراجع موثوقة لها.
القرارات الفنية الثابتة
الواقعية: Optimized Realism؛ تفاصيل مقنعة بصريًا مع ميزانية أداء مناسبة للعبة.
الإنتاج: Hybrid؛ أجسام أساسية مشتركة عند صلاحيتها، مع ملابس ومعدات ورؤوس/ملامح مستقلة عند الحاجة.
المحرك: Three.js / React Three Fiber؛ التسليم الأساسي GLB/glTF.
Blender: محطة التنظيف والفحص والتجهيز والتصدير.
Meshy AI: مولّد مساعد للمجسمات، وليس مصدرًا للحقيقة التاريخية أو ضمانًا لجاهزية اللعبة.
GitHub Copilot: مساعد لكتابة سكربتات Blender Python، وتنظيم الملفات، والفحوصات الآلية. لا يُسمح له باعتماد جودة فنية أو تاريخية من تلقاء نفسه.
الميزانية المستهدفة للأداة المدفوعة: 20–30 دولارًا شهريًا كحد أقصى، ولا نشتري اشتراكًا قبل اختبار سير العمل بالخطة المجانية.
قاعدة تاريخية لا تقبل التفاوض
لا نغيّر لون زي حقبة واحدة لنمثّل به حقبًا أخرى. لكل فترة ملف مراجع ومواصفات منفصل. أي تفصيلة غير مؤكدة تُوسم بوضوح: Verified / Probable / Unverified، ولا تُعرض كحقيقة.
2. دور كل أداة
الأداة
دورها
ما لا نعتمد عليها فيه
ChatGPT / البحث التاريخي
بناء ملف مواصفات موثق، تلخيص المراجع، صياغة البرومبتات، مراجعة القرارات
اختراع تفاصيل الزي أو الشارات
Meshy AI
تحويل صورة مرجعية إلى مجسم أولي، خامات، Remesh، ومحاولة Rig عند توفرها
الدقة التاريخية النهائية، topology مثالي، أو Rig مضمون
Blender
فحص Mesh/UV/Materials، تنظيف المجسم، ضبط المقاسات والمحاور، Rig/weights عند الحاجة، التصدير
لا يُفترض أن التنظيف آلي بالكامل
GitHub Copilot
كتابة سكربتات Python محددة داخل Blender، إنشاء تقارير QC، تنظيم الملفات
الحكم الفني، التوثيق التاريخي، أو حذف/تعديل أصول دون موافقة
Three.js / R3F
اختبار GLB في بيئة اللعبة، المواد، المقاس، الأداء، والتحريك
لا يُستخدم كبديل عن فحص Blender
مهم: لا ترسلي إلى Copilot كلمات مرور أو مفاتيح API أو ملفات شخصية. ولا تسمحي له بتشغيل أوامر حذف شاملة أو استبدال ملفات نهائية دون موافقة صريحة.
3. هيكل المشروع
أنشئي مجلدًا رئيسيًا باسم SalahEldin_CharacterFactory، ثم استخدمي الهيكل التالي:
SalahEldin_CharacterFactory/
├── PROJECT_BRIEF.md
├── PROMPT_LIBRARY_AR.md
├── README.md
├── project_config/
│   ├── project_settings.json
│   ├── character_schema.json
│   └── naming_rules.md
├── research/
│   ├── source_register.csv
│   ├── historical_periods/
│   │   ├── 1948/
│   │   ├── 1952_1956/
│   │   ├── 1956/
│   │   ├── 1967/
│   │   ├── 1973/
│   │   ├── 1979_1989/
│   │   └── 1990_2011/
│   └── approved_reference_sheets/
├── characters/
│   ├── base_bodies/
│   ├── egyptian/
│   ├── israeli/
│   ├── british/
│   └── civilians/
├── blender/
│   ├── scripts/
│   ├── templates/
│   ├── working/
│   └── reports/
├── meshy/
│   ├── input_images/
│   ├── generations/
│   ├── approved/
│   └── prompt_logs/
├── exports/
│   ├── glb/
│   ├── fbx/
│   └── textures/
├── game_tests/
│   ├── viewer/
│   ├── screenshots/
│   └── reports/
└── archive/
قواعد التسمية
استخدمي أسماء إنجليزية ثابتة لتفادي مشاكل المسارات: [NATION]_[PERIOD]_[ROLE]_[RANK]_[VARIANT]_[VERSION]
مثال توضيحي غير تاريخي:
EGY_1948_INFANTRY_PRIVATE_FIELD_A01_v001
لا تستخدمي اسم FINAL إلا بعد الاعتماد. احتفظي بالإصدارات السابقة بدل الكتابة فوقها.
4. بطاقة المواصفات التاريخية لكل شخصية
قبل توليد أي شخصية، يجب أن توجد بطاقة مواصفات. لا تبدأ Meshy من جملة عامة مثل "جندي مصري قديم".
asset_id: EGY_1948_INFANTRY_PRIVATE_FIELD_A01
period: 1948
nation_or_force: Egyptian
role: Infantry
rank: Private
uniform_reference_status: Verified / Probable / Unverified
headgear_status: Verified / Probable / Unverified
footwear_status: Verified / Probable / Unverified
webbing_and_equipment_status: Verified / Probable / Unverified
insignia_status: Verified / Probable / Unverified
body_type: Average adult male
pose: A-pose
visual_style: Optimized realistic historical game character
target_engine: Three.js / React Three Fiber
target_format: GLB
reference_ids: [REF-1948-001, REF-1948-002]
unknowns_and_assumptions: []
approval: Not approved
سجل المراجع
لكل صورة أو وثيقة:
Reference ID.
اسم الصورة/الوثيقة.
الجهة أو المصور/الأرشيف إن كان معروفًا.
الرابط أو بيانات الكتاب/الأرشيف.
التاريخ الذي يظهر في المصدر، وليس تاريخ رفع الصورة فقط.
ما الذي تثبته الصورة تحديدًا.
ما الذي لا يمكن استنتاجه منها.
مستوى الثقة: Verified / Probable / Unverified.
ملاحظات حقوق الاستخدام والترخيص.
لا يكفي أن تكون الصورة من نفس الدولة؛ يجب أن تتوافق مع السنة أو الحدث أو الوحدة قدر الإمكان. صورة إعادة تمثيل حديثة ليست مرجعًا تاريخيًا أوليًا.
5. مراحل المشروع وخطة التنفيذ
Phase 0 — تأسيس بيئة العمل
الهدف: تجهيز الأدوات والمجلدات قبل توليد أي شخصية.
أنشئي المجلد الرئيسي والهيكل السابق.
ثبتي Blender بإصدار مستقر، وVS Code، وGitHub Copilot.
افتحي مجلد المشروع في VS Code.
أنشئي ملف PROJECT_BRIEF.md من القسم 1 إلى 10 من هذا الدليل.
لا تثبتي إضافات Blender مجهولة المصدر.
شغّلي Blender مرة واحدة وتحققي من إصدار Python المدمج.
أنشئي نسخة احتياطية أو Git repository قبل أي أتمتة.
لا تشتركي في Meshy الآن؛ ابدئي بالخطة المجانية لاختبار جودة المدخلات والتصدير.
مخرج المرحلة: مجلد منظم، الأدوات تفتح، وملف المشروع ظاهر في VS Code.
بوابة الاعتماد: لا توجد أخطاء في المسارات أو فتح Blender، ويمكن حفظ ملف .blend.
برومبت Copilot — Phase 0
You are the technical pipeline assistant for a historical 3D game character factory.
Read PROJECT_BRIEF.md and PROMPT_LIBRARY_AR.md before doing anything.

Task:
1. Inspect the current workspace structure.
2. Propose the missing folders and documentation files required by the brief.
3. Do not delete, rename, overwrite, or move existing files.
4. Create only missing folders and starter text/config files.
5. Use relative paths and Windows-compatible paths.
6. Add comments explaining every generated configuration field.
7. Before executing any command, show me the exact command and explain its effect.
8. Return a report listing created items, skipped items, and unresolved questions.

Do not generate or modify any 3D asset in this phase.
Do not invent historical uniform facts.
Wait for my approval before continuing.
Phase 1 — أول شخصية اختبار: جندي مشاة مصري 1948
الهدف: إثبات أن خط الإنتاج يعمل من المرجع إلى GLB ثم إلى Three.js، وليس إنتاج مكتبة كاملة بعد.
الخطوات
اجمعي 3–6 مراجع بصرية موثوقة لنفس الشخصية/الفترة قدر الإمكان.
اختاري صورة رئيسية واضحة للجسم كاملًا، ويفضل خلفية بسيطة.
جهزي صورًا إضافية أمامية/جانبية/خلفية للشخص نفسه أو لنفس الزي فقط إذا كانت متوافقة.
أنشئي بطاقة المواصفات التاريخية.
اكتبي قائمة العناصر المؤكدة وغير المؤكدة.
جهزي Concept Sheet موحدًا قبل Meshy. لا تطلبي من مولد الصور إضافة شارات أو تفاصيل لا تدعمها المراجع.
استخدمي Image to 3D كبداية، وليس Text to 3D، عندما يكون التطابق مع الزي أهم من حرية التصميم.
اختاري وضع Smart Topology عند اختبار أصول اللعبة، واستخدمي High Detail فقط إذا احتجتِ مرجعًا بصريًا أعلى ثم أعيدي بناء/تبسيط الأصل.
اجعلي الوضعية A-pose أو T-pose حسب الخيارات المتاحة، مع تفضيل A-pose إذا كان ملائمًا للـ rig.
افحصي الموديل من الأمام والخلف والجانبين ومن أعلى وأسفل.
نزّلي GLB، واحتفظي بملفات الخامات/المصدر إذا كانت متاحة.
افتحي GLB في Blender. لا تفترضي وجود Armature حتى تريه في Outliner.
افحصي المقياس، الاتجاه، الأجزاء المنفصلة، الخامات، UV، والـ normals.
جرّبي Rigging. إذا لم يوجد Skeleton صالح، اعتبري الموديل غير مقبول للتحريك حتى يتم Rigging فعليًا.
اختبري حركة بسيطة: الوقوف، رفع الذراعين، ثني الركبة، والمشي إن توفر Rig.
صدّري GLB من Blender، ثم اختبريه في Three.js/R3F.
بوابة الاعتماد
الهيئة العامة مطابقة للمراجع.
لا توجد أجزاء مفقودة أو تشوهات كبيرة.
لا توجد خامة سوداء/مفقودة أو UV كارثي.
يوجد Skeleton حقيقي إذا كانت الشخصية مطلوبة للتحريك.
Skin weights لا تسبب انهيارًا واضحًا عند اختبار الحركة.
GLB يفتح في Blender وفي عارض Three.js.
لا توجد تفاصيل تاريخية مخترعة أو غير موسومة.
تقرير QC محفوظ.
برومبت Copilot — Phase 1 / تجهيز ملف الشخصية
Read PROJECT_BRIEF.md and the character specification file for this asset.

Create a non-destructive Blender Python inspection script for the currently open scene.
The script must:
- Print Blender version and scene name.
- List all objects, object types, mesh vertex/edge/polygon counts.
- List materials and whether each material has image textures.
- Detect UV layers on every mesh.
- Detect Armature objects and report bone counts and bone names.
- Report mesh objects with no armature modifier.
- Report object dimensions and bounding-box dimensions.
- Report missing image files where detectable.
- Never modify, apply, delete, join, rename, or save over scene objects.
- Write a timestamped UTF-8 report into blender/reports/.
- If the report folder does not exist, ask before creating it.

Show me the script first. Explain how to run it in Blender's Scripting workspace.
Do not claim that a model is rigged unless an Armature and valid deformation relationship are detected.
Phase 2 — إصلاح وتجهيز الشخصية داخل Blender
الهدف: تحويل الناتج إلى أصل نظيف وقابل للاستخدام.
ترتيب العمل:
حفظ نسخة واردة باسم *_MESHY_SOURCE.blend.
إنشاء نسخة عمل باسم *_WORKING.blend.
ضبط الوحدات والمقياس والاتجاه بعد التحقق.
فحص الأجزاء المتداخلة أو المنفصلة خطأ.
فحص normals والوجوه المقلوبة.
فحص UV وتوزيع الخامات.
تقليل التفاصيل غير المرئية أو غير المهمة للأداء، بعد الاحتفاظ بنسخة المصدر.
لا تدمجي الملابس والمعدات في جسم واحد إلا إذا كان ذلك يخدم الأداء ولا يمنع التبديل أو التحريك.
افحصي تقاطع الملابس مع الجسم، خصوصًا الإبطين والكتفين والخصر والركبتين.
افحصي تشوه القماش عند الحركة.
Rigging: استخدمي Rig Meshy كمسودة فقط. افحصي عدد العظام واتجاهها ومواضعها وارتباطها بالـ mesh.
إذا لم يوجد Rig سليم، استخدمي مسار Rigging مناسبًا في Blender أو أداة موثوقة، ثم اختبريه.
أنشئي تقرير QC قبل وبعد الإصلاح.
برومبت Copilot — سكربت فحص غير تدميري
Write a Blender Python quality-control script for the active character.
Inspection only. Do not change the scene.

Checks:
1. Mesh statistics per object and total.
2. Non-manifold edge count where the API allows a reliable check.
3. Loose geometry indicators.
4. UV layer presence.
5. Material slot assignments and missing image references.
6. Armature presence, bone count, deform-bone count, and mesh armature modifiers.
7. Objects with unapplied transforms: report only; do not apply them.
8. Approximate character height from world-space bounding box.
9. Objects outside the expected character bounds.
10. Produce PASS / WARNING / FAIL per check, with reasons and suggested manual action.

Important:
- A mesh with an Armature modifier is not automatically considered correctly rigged.
- Do not auto-fix topology, weights, UVs, materials, or transforms.
- Do not save the .blend file.
- Save only the report to blender/reports after asking me to approve the output path.
Show the complete script before execution.
Phase 3 — تأسيس النظام الـ Hybrid
الهدف: عدم إعادة بناء كل شيء من الصفر، دون التضحية بالفروق التاريخية.
قسّمي الأصول إلى:
Base body: جسم أساسي أو أكثر حسب اختلاف البنية والحقبة.
Head/face variants: رؤوس وملامح متنوعة عند الحاجة.
Uniform sets: مجموعات ملابس منفصلة لكل فترة وقوة.
Equipment sets: أحزمة، حقائب، خوذ، أحذية، أدوات ومعدات موثقة.
Insignia: شارات منفصلة فقط عندما تكون موثقة وقابلة للقراءة.
Materials: خامات قابلة لإعادة الاستخدام مع اختلافات لونية موثقة.
لا تستخدمي جسمًا واحدًا لكل الأعمار والأجناس والبنيات. لا تستخدمي زيًا واحدًا لكل العقود. النظام المشترك هو نظام إنتاج ومكونات، وليس زيًا موحدًا زمنيًا.
برومبت Copilot — بناء مكتبة الأصول
Design a modular character asset catalog for this project.
Do not create 3D geometry yet.

Create:
- A JSON schema for character metadata.
- A JSON schema for modular asset metadata.
- A naming convention validator.
- A report that detects missing required metadata.
- A validation rule that prevents a uniform asset from being assigned to a different historical period unless an explicit approved compatibility entry exists.

Required metadata includes:
asset_id, period_start, period_end, nation_or_force, role, rank,
uniform_reference_status, equipment_reference_status, source_ids,
license_notes, target_lod, rig_status, approval_status.

Use only verified data supplied in project files.
Never infer a historical compatibility relationship.
Show proposed files and sample data before writing them.
Phase 4 — الشخصيات المصرية حسب الفئات والرتب
الهدف: إنتاج مجموعة مصرية متماسكة زمنيًا.
ابدئي بهذا الترتيب:
جندي مشاة 1948 — نموذج الاختبار.
تنويعات الجندي من نفس الفترة فقط بعد اعتماد الأول.
ضابط من نفس الفترة بعد جمع مراجع منفصلة للرتبة والشارات.
تخصصات أخرى عند وجود حاجة في مشاهد اللعبة ومراجع كافية.
انتقلي للفترة التالية فقط بعد إنشاء بطاقة تاريخية مستقلة لها.
لا تستنتجي الرتبة من شكل الزي وحده. الرتبة والشارات تحتاج مرجعًا واضحًا. لا تضيفي شارات أو رتبًا لمجرد أنها تبدو عسكرية.
Phase 5 — القوات الإسرائيلية والبريطانية
نفس خط الإنتاج، لكن بملفات مواصفات مستقلة لكل قوة ولكل فترة ظهور موثقة.
لا تعيدي استخدام زي مصري مع تغيير اللون.
لا تعيدي استخدام زي بريطاني أو إسرائيلي بين عقود مختلفة دون دليل.
لا تخلطي المعدات بين القوات.
لا تنشئي تشكيلًا أو رتبة أو شارة من الذاكرة أو التخمين.
أضيفي القوة فقط في الحقبة التي تظهر فيها في القصة بناءً على توثيق تاريخي.
Phase 6 — المدنيون
ابدئي بقاعدة مدنية منفصلة:
رجال ونساء وأطفال حسب الحاجة السردية.
ملابس يومية ومهنية مرتبطة بالمكان والفترة.
تنوع في الأعمار والبنيات والوجوه.
لا تستخدمي زيًا عسكريًا أو إكسسوارات عسكرية على المدنيين إلا إذا كانت الشخصية موثقة بذلك.
الملابس المدنية تحتاج مراجع زمنية واجتماعية أيضًا.
Phase 7 — تحسين الأداء والتصدير
لكل أصل:
حددي هل هو Hero / Gameplay / Background.
حددي ميزانية المضلعات بعد قياس المشهد الفعلي؛ لا تعتمدي رقمًا ثابتًا قبل اختبار الأداء.
افحصي عدد المواد وملفات الصور وأحجامها.
قللي عدد المواد عند الإمكان دون خسارة مرئية.
جهزي LODs إذا احتاجها المشهد.
اختبري GLB في Three.js / R3F.
افحصي التحميل، الاتجاه، المقياس، الظلال، PBR، الشفافية، والـ skinning.
احتفظي بملف مصدر Blender منفصل عن ملف اللعبة النهائي.
برومبت Copilot — فحص GLB للمشروع
Help me create a repeatable GLB validation checklist and, where practical,
a Blender-side export report for the active character.

Target runtime: Three.js / React Three Fiber.
Target delivery: GLB/glTF.

Report:
- Export file path and file size.
- Mesh/object count.
- Triangle count.
- Material count.
- Texture image names and dimensions when available.
- Armature and animation action presence.
- Character bounding dimensions.
- Missing external texture references.
- Warnings for unsupported or suspicious material setups.

Do not claim runtime compatibility based only on Blender export success.
Provide a separate manual test checklist for loading the GLB in Three.js.
Do not overwrite any existing export.
Show the script and report format first.
Phase 8 — الأتمتة والتوسع
بعد نجاح 3 شخصيات اختبار مختلفة (شخصية عسكرية مصرية، شخصية من قوة أخرى، وشخصية مدنية):
ثبتي قوالب Blender.
ثبتي سكربتات QC.
أضيفي نظام إصدار للأصول.
أضيفي سجلًا لنتائج Meshy prompts.
أضيفي مقارنة بين إصدارات الموديل.
لا تنفذي Batch Generation على نطاق واسع قبل معرفة نسبة نجاح النموذج الأول وتكلفته.
6. دليل التعامل مع Meshy AI
قبل فتح Meshy
لازم يكون عندك:
بطاقة مواصفات الشخصية.
صورة مرجعية أساسية واضحة.
مراجع إضافية إن كانت متاحة.
قرار واضح بشأن A-pose/T-pose.
قائمة بالتفاصيل المسموح بها والممنوع اختراعها.
تجهيز الصورة المرجعية
أفضل مدخل هو صورة واحدة لشخصية كاملة وواضحة على خلفية بسيطة، بدقة مناسبة. يجب أن تكون الشخصية كاملة داخل الكادر، دون قص القدمين أو الرأس. تجنبي الظلال القوية والخلفيات المزدحمة. إذا استخدمتِ عدة صور، تأكدي أنها لنفس الشخصية أو نفس التصميم، وبزوايا أمامية وجانبية وخلفية متناسقة. لا تخلطي صورًا من سنوات مختلفة أو وحدات مختلفة.
طريقة العمل داخل Meshy
قد تتغير أسماء القوائم حسب تحديث الواجهة؛ اتبعي أسماء الوظائف لا مكان الزر:
افتحي Meshy وسجلي الدخول.
افتحي Model.
اختاري Image to 3D عند وجود مرجع بصري دقيق.
ارفعي الصورة الأساسية.
اختاري Smart Topology لتجربة أصول اللعبة، أو High Detail كمرجع تفصيلي ثم خططي لمعالجة إضافية.
إذا كان Multi-view متاحًا، أضيفي صورًا متوافقة من زوايا مختلفة.
اختاري A-pose أو T-pose إذا كانت الخيارات موجودة.
ابدئي بإعدادات افتراضية معقولة، وسجلي عدد الـ credits قبل التنفيذ.
بعد التوليد، افحصي النموذج من كل الجهات.
جرّبي Remesh أو Retexture فقط إذا كان هناك سبب واضح.
جرّبي Rig/Animate، لكن لا تعتبري نجاح الزر إثباتًا لسلامة الـ rig.
نزّلي GLB، واحتفظي بنسخة المصدر.
سجلي الإعدادات والنتيجة والتكلفة في meshy/prompt_logs/.
ما الذي تختارينه؟
Image to 3D: الخيار الأساسي عندما تكون مطابقة الزي المرجعي مهمة.
Text to 3D: للتجارب الأولية أو الأصول التي لا تملك مرجعًا بصريًا محددًا.
Smart Topology: نقطة بداية لأصول real-time، مع ضرورة فحص النتيجة.
High Detail: للتفاصيل أو المقارنة، وليس بالضرورة أفضل ملف للعبة.
Multi-view: استخدميه فقط مع صور متناسقة لنفس التصميم.
Rigging: اعتبريه محاولة أولية تتطلب فحصًا داخل Blender.
سجل كل محاولة
سجلي:
Asset ID.
التاريخ.
نسخة Meshy/model type.
Image-to-3D أو Text-to-3D.
الإعدادات.
عدد الـ credits.
رابط/اسم صورة الإدخال.
البرومبت.
نتيجة المحاولة.
المشاكل.
قرار Keep / Retry / Reject.
7. مكتبة برومبتات Meshy AI
قاعدة: استخدمي الإنجليزية في برومبتات التوليد غالبًا لتحسين وضوح المصطلحات الفنية. استبدلي الحقول بين الأقواس ببيانات من بطاقة المواصفات فقط. لا تتركي Meshy يخترع تفاصيل تاريخية.
M1 — برومبت Image to 3D لشخصية تاريخية
Create a full-body, realistic 3D game character based strictly on the uploaded reference image.
Preserve the visible silhouette, clothing layers, headwear, footwear, equipment placement,
body proportions, and overall design shown in the reference.

Character specification:
- Asset ID: [ASSET_ID]
- Historical period: [EXACT YEAR OR PERIOD]
- Force/nation: [FORCE]
- Role: [ROLE]
- Rank: [RANK OR UNKNOWN]
- Pose: A-pose, neutral and symmetrical
- Style: optimized realistic historical game character
- Target use: real-time game character for Three.js
- Required output: complete full-body character, clean readable forms

Historical accuracy constraints:
- Do not add medals, badges, rank insignia, flags, weapons, pouches, straps,
  or accessories that are not visible in the reference or explicitly listed.
- Do not modernize the clothing or equipment.
- Do not mix details from other decades or other military forces.
- Do not invent text, logos, or symbols.
- Keep clothing fitted naturally to the body; avoid inflated or balloon-like fabric.
- Keep hands, fingers, boots, headwear, and clothing boundaries clearly formed.

Technical goals:
- Prefer clean, coherent geometry suitable for later rigging.
- Keep separate parts where it helps material editing or animation.
- Avoid floating pieces, fused fingers, intersecting accessories, and hidden geometry.
- Maintain a neutral pose with arms slightly away from the torso.
This is a first-pass game asset and must be inspected and cleaned in Blender.
M2 — Text to 3D عندما لا يوجد مرجع كافٍ
Create a historically cautious, full-body 3D character concept for a real-time historical game.
Use only the following approved visual description:
[PASTE VERIFIED DESCRIPTION FROM THE CHARACTER SPECIFICATION]

Period: [PERIOD]
Force: [FORCE]
Role/rank: [ROLE/RANK]
Pose: A-pose
Style: optimized realism, grounded proportions, natural cloth fit.

Do not invent insignia, medals, weapons, badges, flags, text, or equipment.
If a detail is not specified, keep it plain and visually understated rather than guessing.
Do not borrow clothing or equipment from another period.
Clean silhouette, readable clothing layers, separated major accessories where practical.
This is a prototype mesh, not a historically certified final asset.
M3 — إعادة معالجة الملابس المنتفخة
Refine the clothing fit while preserving the approved historical design.
Reduce unnatural balloon-like volume and excessive gaps between fabric and body.
Keep realistic fabric thickness and natural folds around shoulders, elbows, waist, knees, and ankles.
Do not change the garment type, period, colors, seams, cl                                                   |
| `Scene01HDRIEnvironment.tsx`  | HDR sky and environment lighting.                                                                |
| `Scene01VehicleModel.tsx`     | Vehicle GLB loading, placement and cleanup.                                                      |
| `Scene01ScreenRecorder.tsx`   | Browser screen capture and MP4 download.                                                         |
| `Scene01Navigation.ts`        | Original layout navigation and shared route-progress types.                                      |

The old aircraft, original airbase, greybox, terrain and review views remain in source, but are not normal application routes.

### World and geographic modules

- `FayidAlternativePlan.ts` — alternative facility locations, roads, taxiway, aircraft and parking positions.
- `FayidAlternativePreview.tsx` — contains both the active alternative-world composition and an unrouted orbit preview.
- `FayidAlternativeDressingPlan.ts` and `FayidAlternativeDressing.tsx` — vegetation, rocks and simple props.
- `FayidNavigation.ts` — building interiors, door proximity and collision.
- `FayidMasterplan.ts` — original facility properties, dimensions and routes reused by the alternative.
- `regionalTiles.ts`, `terrain.ts`, `terrainDetail.ts` and `worldGrid.ts` — terrain sampling, decoding, tiling, blending and coordinate conversion.
- `waterSurface.ts`, `waterGuides.ts`, `vegetation.ts` and `TerrainPrototype.tsx` — older geographic preview capabilities; not the active application entry.

---

## 5. Active scene, UI and visual layout

### 5.1 Scene hierarchy

The active composition is approximately:

```text
HTML root
└── App
    └── Scene01TheWait alternative=true
        ├── DOM overlays: recording, details, audio, objectives,
        │   subtitles, prompts, errors and ending fade
        └── React Three Fiber Canvas
            ├── DustyDaylight: fog, hemisphere light, directional sun
            ├── Additional ambient light
            ├── HDRI background and environment
            ├── Two procedural dust layers
            ├── Web Audio listener
            ├── Ground mesh and material
            ├── Alternative airbase world
            │   ├── Perimeter and towers
            │   ├── Runway, apron, taxiway and roads
            │   ├── Facilities and accessible interiors
            │   ├── Parked aircraft and simple vehicles
            │   └── Grass, palms, rocks, trees and props
            ├── Fictional radio, route arrows and player vehicle
            ├── Mahmoud and Fawzy placeholder characters
            ├── First-person player controller
            └── Interaction probe
```

The camera uses a **70° field of view**, near plane **0.1**, far plane **7000**, and the alternative scene uses exposure **1.25**. The first-person camera is moved directly; no separate player-body mesh is required.

### 5.2 Geographic framing

- Fayid locality anchor: **30.346944444444° N, 32.296388888889° E**.
- Projected CRS: **EPSG:32636**; easting **432374.7951672565**, northing **3357440.4193924554**.
- This is a locality reference, **not a verified military camp coordinate**.
- Local scene coordinates use metres: **X east, Z south, Y vertical**.
- The active alternative walk envelope is approximately X `−649..649`, Z `−449..449`, reduced at movement time by the player radius.

### 5.3 Facility inventory

Coordinates are fictional local `(X, Z)` metres. Footprints and heights are inherited from the original facility definitions except the alternative runway and apron. They are **not historical survey measurements**.

| ID            | Alternative center | Footprint / height         | Current role                                                 |
| ------------- | -----------------: | -------------------------- | ------------------------------------------------------------ |
| `RUNWAY-01`   |      `(-300,-275)` | 650 × 45 m / 0.08 m        | Runway surface and 19 center markings                        |
| `TAXI-01`     |      `(-210,-220)` | Route width 18 m           | Taxiway from `(-210,-260)` to `(-210,-190)`                  |
| `APRON-01`    |      `(-155,-140)` | 285 × 110 m / 0.12 m       | Aircraft apron                                               |
| `HANGAR-01`   |        `(15,-145)` | 55 × 28 m / 11 m           | Hangar with accessible interior                              |
| `CONTROL-01`  |         `(90,-90)` | 12 × 9 m / 5 m             | Control-building exterior                                    |
| `WORKSHOP-01` |       `(200,-105)` | 22 × 12 m / 4 m            | Workshop with accessible interior                            |
| `STORE-01`    |        `(320,-30)` | 16 × 10 m / 4.5 m          | Warehouse exterior                                           |
| `COMMS-01`    |       `(440,-290)` | 9 × 7 m / 3.4 m            | Communications building with accessible interior             |
| `FUEL-01`     |       `(500,-120)` | 45 × 35 m / 1.2 m metadata | Three cylindrical tanks and illustrative open-sided boundary |
| `VEHICLE-01`  |         `(220,75)` | 30 × 22 m                  | Staging surface and four simple parked vehicles              |
| `ADMIN-01`    |         `(10,240)` | 24 × 14 m / 3.8 m          | Main story building, two NPCs and separate story radio       |
| `CLINIC-01`   |         `(90,340)` | 12 × 8 m / 3.5 m           | Clinic exterior                                              |
| `BARRACK-01`  |        `(380,275)` | 35 × 18 m / 3.5 m          | Accommodation exterior                                       |
| `MESS-01`     |        `(510,200)` | 18 × 12 m / 3.5 m          | Mess exterior                                                |
| `WATER-01`    |       `(-360,160)` | 10 × 10 m / 7 m            | Water tower and two additional illustrative tanks            |
| `GATE-01`     |       `(-420,450)` | 25 × 12 m                  | Main entrance                                                |
| `GUARD-01`    |       `(-400,425)` | 5 × 4 m / 2.8 m            | Guard post; additional copies at three perimeter corners     |

The alternative contains 19 named road/path definitions plus the taxiway. Main access is 10 m wide; service roads are generally 6 m; pedestrian links are 2 m. The network is an authored illustration, not a surveyed airfield or engineering safety design.

Three MiG-21 models are positioned at `(-270,-165)`, `(-245,-115)` and `(-165,-110)`. Four simple parked vehicles use X offsets `−10`, `−4`, `4`, `10` around the vehicle staging area. The player’s separate Humvee starts near `(40,253)`.

### 5.4 Interiors and doors

Four buildings have modeled interior navigation:

- **Administration:** central corridor, reception, administrative office, officer’s office, meeting room and records/storage. Furniture includes desks, chairs, cabinets, shelving, maps and a typewriter. Two external doors.
- **Communications:** radio operations room and power/cable room; desks, chair, shelving, battery/transformer and panel colliders. One west door.
- **Hangar:** main floor, maintenance bay and tool/parts store; structural posts and furniture colliders. Loading and personnel doors.
- **Workshop:** maintenance bay and parts store; benches, machine, trolley and shelves. Service and personnel doors.

There are **seven configured external door IDs**. Door state is held in an in-memory set; closed configured doors block passage. Roofs remain visible. Other building exteriors should not be assumed to have fully modeled accessible interiors.

### 5.5 Lighting, atmosphere and materials

- Sky/background: Qwantani Sunset Pure Sky HDRI; background intensity **0.8**, environment intensity **0.3**.
- Fog: exponential fog density **0.00045**, warm haze `#d7c8ac`.
- Sun: elevation **17°**, azimuth **200°**, directional intensity **2.5**, 2048 × 2048 shadow map following the camera.
- Hemisphere light intensity **1.15**; additional alternative ambient light **0.65**.
- Two dust layers: **90** large distant particles and **240** smaller near-ground particles.
- Ground: Dirt Aerial 03 diffuse mapped across the ground, Sand 01 normal and roughness repeated at the **1.5 m** detail scale. The Sand diffuse image is loaded but is not the active diffuse map.
- Active alternative buildings use plain wall materials: the plaster wall maps are disabled for this scene. The preserved alternative orbit preview can use them.
- There is no claim that the sky, weather, materials or vegetation represent verified 1967 conditions.

### 5.6 Characters and audio

The active scene mounts two story characters, **Mahmoud** and **Fawzy**, as procedural primitive-based placeholders. They have simple idle/talk movement, not realistic human meshes or a production rig. This does **not** satisfy the separate AAA character-production target.

A larger legacy NPC roster and distance-tier system exist in `FayidNpcRoster.ts` and `FayidNpcPopulation.tsx`, but that roster is mounted by the old airbase, not by the active alternative world.

Optional Web Audio synthesizes wind, distant vehicle ambience, building tone, intermittent radio noise and footsteps. It starts only after user interaction. Dialogue is displayed as timed subtitles; recorded voice acting was not identified. Vehicle transition events are emitted, but the asset register says corresponding vehicle interaction sounds are not yet connected.

### 5.7 UI

The active screen contains:

- Top-left scene details button with historical caveats and attribution.
- MP4 recording button and status/error messages.
- Top-right ambient sound toggle.
- Arabic objective text after the opening.
- Bottom-left movement/camera guidance.
- Bottom-right interaction prompt and feedback.
- Bottom-center RTL Arabic timed subtitles.
- Loading and asset-error messages.
- Final dark fade and “المشهد جاهز للانتقال” status.

Some labels remain English. There is no separate active menu, map screen, or review route in the inspected entry point.

---

## 6. Core logic and data flow

### Startup

1. `index.html` creates the root container.
2. `main.tsx` mounts React under `StrictMode`.
3. `App.tsx` mounts the alternative scene directly.
4. The scene asynchronously loads terrain, ground maps and the vehicle model. Alternative-world models are loaded through Three/R3F loaders.
5. Canvas and interaction systems render after required initial assets are available. Loading and asset failures are displayed.

### Terrain pipeline

- Offline QGIS/GDAL processing produces a modern Copernicus-derived regional archive.
- Runtime selects the tile containing the Fayid locality and requests its exact byte range.
- Archive layout: **37 × 32 tiles**, each **161 × 241** little-endian Float32 samples, including shared edges; NoData is `−9999`.
- The server must return **HTTP 206** and the exact expected `Content-Range`. A normal full-file `200` response is rejected.
- The scene extracts a **79 × 79** sample patch at roughly **56.8 × 56.7 m** source spacing, subtracting anchor elevation.
- Ground interpolation and deterministic wind-aligned relief are added. A mask suppresses extra relief near authored buildings and routes.
- This modern surface model is a geographic approximation, not historical ground truth or bathymetry.

### Story state machine

State is React component state and is not persisted across reloads.

1. **Opening:** player seated; timed internal monologue begins when the world is ready.
2. **Exit:** after opening, `E` starts a smooth approximately **0.8-second** transition to walking.
3. **Approach:** proximity to administration starts approach dialogue.
4. **Conversation:** reaching the conversation area inside administration starts Fawzy’s exchange; leaving early can end it. Mahmoud’s optional exchange can be triggered separately.
5. **Radio:** after conversation, inspect the separate administration radio with `E`.
6. **Viewpoint:** after radio inspection, approach the observation point to start the monologue.
7. **Return:** go back to the vehicle and press `E`; entering after the viewpoint starts the final monologue.
8. **Ending:** scene fades to a ready-for-transition message and movement is disabled. A subsequent scene transition was not established by this review.

Dialogue is fictional dramatization, not historical quotation.

### Player and navigation

- `W/A/S/D` or arrows move; `Shift` runs.
- Walking speed: **2.8 m/s**; running: **5.2 m/s**.
- Camera height on foot: **1.65 m** above sampled ground/interior floor.
- Click the canvas for Pointer Lock; `Escape` releases it. Browser denial is surfaced.
- Movement is bounded and collision is checked separately along X and Z, allowing sliding along obstacles. The player collision radius is approximately **0.35 m**.
- Configured buildings, doors, aircraft, selected props and selected nature items participate in collision; not every decorative object is covered.
- Route guidance uses sequential waypoints and up to **24** arrow shapes. In the alternative scene, the path between the player and current waypoint is a straight segment; it is not a general obstacle-aware pathfinder.

### Data storage

- No observed database, account storage, `localStorage`, or save-game persistence.
- State, open doors, audio and narrative progress reset when the page is reloaded.
- Assets are local HTTP resources. Source links are displayed for attribution rather than fetched as application APIs.

---

## 7. Assets, research and licensing

### Runtime assets

`public/assets/` includes:

- `terrain`: `.f32` terrain grids, water JSON, masks and hillshade reference images.
- `hdri`: the scene HDR file.
- `textures`: Sand 01, Dirt Aerial 03 and Plaster Brick 01 images, EXR maps, Blender files and some duplicated source folders.
- `models`: aircraft, Humvee, grass, palm, rocks, reduced tree, archived building/character/weapon/pickup models and a Sprint 10 prop.
- `audio` and `reference`: placeholder entries in the inventory.

Presence in `public` does **not** mean every asset is loaded by the current scene or licensed for release. In particular, old weapon, character and urban models were found in inventory but were not established as active scene content.

### Notable asset provenance

| Asset                                  | Documented status                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Humvee by madtrollstudio               | CC BY 3.0 according to project records; attribution is shown in scene details. Not period-verified; limited cabin detail and no animated door.                     |
| MiG-21 by DaSergant                    | Project register records CC0; exact variant, markings, location and historical presence remain unverified.                                                         |
| MiG-15                                 | Preserved for the older scene. The register records a discrepancy between the source ZIP’s CC BY 3.0 and current listing’s CC BY 4.0; resolve before distribution. |
| Sand 01, Dirt Aerial 03, Qwantani HDRI | Project records list Poly Haven CC0. Artistic references, not historical evidence.                                                                                 |
| Lawn tufts                             | Project records list CC0; short lawn grass is a provisional visual substitute.                                                                                     |
| Date palm, Rock 07, Island Tree 02     | Project register records CC0 and retained user-provided originals. Reduced tree has 128,665 triangles; close visual/performance review remains open.               |
| Sprint 10 earth-bank GLB               | Project-authored illustrative prop; **redistribution blocked** until an explicit rights decision. Not placed in the active historical scene.                       |
| Copernicus-derived data                | Modern source with specific attribution/licence requirements; verify before redistribution.                                                                        |

See `ASSET_REGISTER.md` and `FAYID_ASSET_REGISTER.md` for recorded sources and limitations. This review did not independently revalidate every external licence.

### Research and offline scripts

`research/` separates raw/user-provided assets, Blender blockouts, historical maps/photos, QGIS projects, satellite data and source metadata.

The five scripts in `scripts/` cover regional terrain export, water surfaces, shoreline blending, a Sprint 10 Blender asset and reduced-tree export. They require appropriate QGIS/GDAL or Blender Python environments. Several explicitly refuse to overwrite existing outputs. They were inspected selectively and **not executed** for this report.

The required runtime archive `regional_detail.f32` exists in this workspace but is **Git-ignored**. A clean clone therefore needs a separately supplied or properly regenerated copy. The recorded archive is approximately **183.8 MB**; see `Copernicus metadata` for provenance and reproduction details.

---

## 8. Configuration and local setup

### Environment configuration

- No required project-specific `.env` variables were identified in the inspected source.
- `import.meta.env.BASE_URL` is used for runtime asset URLs.
- `tsconfig.json` enables strict TypeScript, ES2022, bundler module resolution and `noEmit`.
- `vite.config.ts` configures the React plugin and Node-environment Vitest discovery.
- `eslint.config.js` excludes generated output, dependencies, research and public assets.

### تشغيل المشروع محليًا

1. تأكدي من وجود Node.js بالإصدار المطلوب، ومن وجود ملف التضاريس المحلي المذكور أعلاه.
2. افتحي Windows PowerShell داخل المشروع. الأمر التالي يثبت حزم npm ثم يبدأ خادم التطوير:

   ```powershell
   Set-Location 'D:\react three\october-73'
   npm install
   npm run dev
   ```

3. افتحي العنوان الذي يعرضه Vite في الطرفية. يجب أن يدعم الخادم طلبات **HTTP byte ranges**؛ وإلا سيظهر خطأ تحميل التضاريس.
4. داخل اللعبة، اضغطي مرة على المشهد لتفعيل الماوس، وانتظري انتهاء المقدمة، ثم استخدمي `E` للخروج. استخدمي `W/A/S/D` للحركة و`Shift` للجري و`Esc` لإظهار المؤشر.
5. لتسجيل الفيديو، اختاري زر التسجيل ثم نافذة أو تبويب اللعبة. تسجيل الصوت يحتاج تفعيله في نافذة مشاركة المتصفح إن كان متاحًا.

### Commands

| Command              | Purpose                              |
| -------------------- | ------------------------------------ |
| `npm run dev`        | Development server                   |
| `npm run type-check` | TypeScript check                     |
| `npm run lint`       | ESLint                               |
| `npm run test`       | Vitest                               |
| `npm run build`      | Type-check and production build      |
| `npm run preview`    | Preview an existing production build |
| `npm run check`      | Type-check, lint, test and build     |

A production host must include the ignored terrain archive and correctly support range requests. Successful `vite build` alone does not establish that a deployment has the necessary archive or HTTP behavior.

---

## 9. Current status, verification and outstanding work

### Results from this review

| Check                                                         | Result                                                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npm run test`                                                | **28 test files, 140 tests passed**. Three.js emitted CommonJS deprecation warnings.                          |
| `npm run lint`                                                | **0 errors, 2 warnings**: React Hooks warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`.              |
| Git status                                                    | Tracked working tree clean on `main`; ignored files are outside that result.                                  |
| Build/type-check                                              | Not independently run during this review.                                                                     |
| Browser walkthrough, visual review, recording and performance | Not independently run during this review.                                                                     |
| `TODO`/`FIXME`/`HACK`/`XXX` search                            | No matches in the searched source, scripts and tests. This does not imply the project has no unfinished work. |

The latest dated Sprint 11 follow-up documents a previous successful build and partial browser check, as well as two earlier runs with one route-width test timeout. Those are historical results, distinct from the test run above.

### Implemented but needing further validation

- Active alternative playable route and basic door interactions.
- Terrain loading, local sampling and scene alignment.
- Procedural audio and optional recording UI.
- Selected obstacle collision and arrow guidance.
- Asset loading and visible error reporting.

Automated tests do not establish visual quality, historical accuracy, full collision coverage, browser MP4 encoding, real saved downloads, or performance across devices.

### Known gaps and risks

1. **Sprint 11 remains BLOCKED:** no sufficiently detailed, dated, rights-cleared historical road source and no completed historical QGIS digitization/source comparison.
2. **Historical accuracy:** scene layout, story, characters, roads, many objects and vegetation are fictional or interpreted. Do not present them as verified Fayid positions or 1967/1973 evidence.
3. **Character production:** active NPCs are primitive placeholders; the separate realistic modular character pipeline is not delivered by their presence.
4. **Vehicle:** current Humvee is not period-verified, has limited cabin detail and no animated door.
5. **Collision:** not all decorative objects have collision; no general-purpose physics system was established.
6. **Visual QA:** inspect terrain/building alignment, road seams, foliage, all interiors and remote scene areas.
7. **Performance:** no current sustained target-device benchmark; tree geometry and large bundles need review.
8. **Audio:** spatial sound sources include positions inherited from the earlier layout; their placement in the alternative scene needs listening review. Vehicle transition events are not yet connected to playback.
9. **Recording:** MP4 support varies by browser; denial and unsupported types are handled, but this review did not verify an actual saved recording.
10. **Deployment/reproducibility:** the essential regional archive and raw GIS sources are ignored by Git. Preserve originals and verify permissions before sharing.
11. **Documentation drift:** older reports, asset descriptions, routes and version notes must be read as dated snapshots.
12. **No confirmed next scene, persistent save, backend or multiplayer.**

### Manual review

افتحي اللعبة وراجعي المسار كاملًا: الخروج من السيارة، دخول الإدارة، الحوار، جهاز الاتصالات، نقطة المراقبة، والعودة للسيارة. افحصي التصادم والتقاء الأرض بالمباني والطرق، ثم جرّبي الصوت وتسجيل MP4 في المتصفح المستهدف. لا تعني الموافقة على شكل المشهد اعتماد Sprint 11 التاريخي.

---
