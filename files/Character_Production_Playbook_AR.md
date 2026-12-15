
# دليل مشروع مصنع الشخصيات ثلاثية الأبعاد
## SALAH EL-DIN: THE UNTOLD GENERATION | Character Production Pipeline
**الإصدار:** 1.0 — **تاريخ الإعداد:** 14 ديسمبر 2026  
**النطاق:** شخصيات تاريخية من 1948 إلى 2011 — إنتاج Hybrid — Optimized Realism

---

# 1. ملخص المشروع

نحن نبني خط إنتاج قابلًا للتكرار لشخصيات لعبة تاريخية تعمل على الويب باستخدام Three.js / React Three Fiber. الهدف ليس إنتاج مجسمات جميلة للعرض فقط، بل إنتاج أصول ثلاثية الأبعاد قابلة للاستيراد والتشغيل والتحريك داخل اللعبة.

## الفئات المعتمدة
1. القوات المصرية: جنود، ضباط، قيادات، وأدوار متخصصة.
2. القوات الإسرائيلية: خصوم بحسب الحقبة والأحداث التاريخية الموثقة.
3. القوات البريطانية: عند ظهورها تاريخيًا في نطاق القصة.
4. المدنيون: رجال ونساء وأطفال وفئات اجتماعية ومهنية متنوعة.

لا نضيف قوات أو تشكيلات أخرى إلا عندما تتطلبها أحداث اللعبة وتوجد مراجع موثوقة لها.

## القرارات الفنية الثابتة
- الواقعية: **Optimized Realism**؛ تفاصيل مقنعة بصريًا مع ميزانية أداء مناسبة للعبة.
- الإنتاج: **Hybrid**؛ أجسام أساسية مشتركة عند صلاحيتها، مع ملابس ومعدات ورؤوس/ملامح مستقلة عند الحاجة.
- المحرك: Three.js / React Three Fiber؛ التسليم الأساسي GLB/glTF.
- Blender: محطة التنظيف والفحص والتجهيز والتصدير.
- Meshy AI: مولّد مساعد للمجسمات، وليس مصدرًا للحقيقة التاريخية أو ضمانًا لجاهزية اللعبة.
- GitHub Copilot: مساعد لكتابة سكربتات Blender Python، وتنظيم الملفات، والفحوصات الآلية. لا يُسمح له باعتماد جودة فنية أو تاريخية من تلقاء نفسه.
- الميزانية المستهدفة للأداة المدفوعة: 20–30 دولارًا شهريًا كحد أقصى، ولا نشتري اشتراكًا قبل اختبار سير العمل بالخطة المجانية.

## قاعدة تاريخية لا تقبل التفاوض
لا نغيّر لون زي حقبة واحدة لنمثّل به حقبًا أخرى. لكل فترة ملف مراجع ومواصفات منفصل. أي تفصيلة غير مؤكدة تُوسم بوضوح: **Verified / Probable / Unverified**، ولا تُعرض كحقيقة.

---

# 2. دور كل أداة

| الأداة | دورها | ما لا نعتمد عليها فيه |
|---|---|---|
| ChatGPT / البحث التاريخي | بناء ملف مواصفات موثق، تلخيص المراجع، صياغة البرومبتات، مراجعة القرارات | اختراع تفاصيل الزي أو الشارات |
| Meshy AI | تحويل صورة مرجعية إلى مجسم أولي، خامات، Remesh، ومحاولة Rig عند توفرها | الدقة التاريخية النهائية، topology مثالي، أو Rig مضمون |
| Blender | فحص Mesh/UV/Materials، تنظيف المجسم، ضبط المقاسات والمحاور، Rig/weights عند الحاجة، التصدير | لا يُفترض أن التنظيف آلي بالكامل |
| GitHub Copilot | كتابة سكربتات Python محددة داخل Blender، إنشاء تقارير QC، تنظيم الملفات | الحكم الفني، التوثيق التاريخي، أو حذف/تعديل أصول دون موافقة |
| Three.js / R3F | اختبار GLB في بيئة اللعبة، المواد، المقاس، الأداء، والتحريك | لا يُستخدم كبديل عن فحص Blender |

**مهم:** لا ترسلي إلى Copilot كلمات مرور أو مفاتيح API أو ملفات شخصية. ولا تسمحي له بتشغيل أوامر حذف شاملة أو استبدال ملفات نهائية دون موافقة صريحة.

---

# 3. هيكل المشروع

أنشئي مجلدًا رئيسيًا باسم `SalahEldin_CharacterFactory`، ثم استخدمي الهيكل التالي:

```text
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
```

## قواعد التسمية
استخدمي أسماء إنجليزية ثابتة لتفادي مشاكل المسارات:
`[NATION]_[PERIOD]_[ROLE]_[RANK]_[VARIANT]_[VERSION]`

مثال توضيحي غير تاريخي:  
`EGY_1948_INFANTRY_PRIVATE_FIELD_A01_v001`

لا تستخدمي اسم `FINAL` إلا بعد الاعتماد. احتفظي بالإصدارات السابقة بدل الكتابة فوقها.

---

# 4. بطاقة المواصفات التاريخية لكل شخصية

قبل توليد أي شخصية، يجب أن توجد بطاقة مواصفات. لا تبدأ Meshy من جملة عامة مثل "جندي مصري قديم".

```yaml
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
```

## سجل المراجع
لكل صورة أو وثيقة:
- Reference ID.
- اسم الصورة/الوثيقة.
- الجهة أو المصور/الأرشيف إن كان معروفًا.
- الرابط أو بيانات الكتاب/الأرشيف.
- التاريخ الذي يظهر في المصدر، وليس تاريخ رفع الصورة فقط.
- ما الذي تثبته الصورة تحديدًا.
- ما الذي لا يمكن استنتاجه منها.
- مستوى الثقة: Verified / Probable / Unverified.
- ملاحظات حقوق الاستخدام والترخيص.

لا يكفي أن تكون الصورة من نفس الدولة؛ يجب أن تتوافق مع السنة أو الحدث أو الوحدة قدر الإمكان. صورة إعادة تمثيل حديثة ليست مرجعًا تاريخيًا أوليًا.

---

# 5. مراحل المشروع وخطة التنفيذ

## Phase 0 — تأسيس بيئة العمل
**الهدف:** تجهيز الأدوات والمجلدات قبل توليد أي شخصية.

1. أنشئي المجلد الرئيسي والهيكل السابق.
2. ثبتي Blender بإصدار مستقر، وVS Code، وGitHub Copilot.
3. افتحي مجلد المشروع في VS Code.
4. أنشئي ملف `PROJECT_BRIEF.md` من القسم 1 إلى 10 من هذا الدليل.
5. لا تثبتي إضافات Blender مجهولة المصدر.
6. شغّلي Blender مرة واحدة وتحققي من إصدار Python المدمج.
7. أنشئي نسخة احتياطية أو Git repository قبل أي أتمتة.
8. لا تشتركي في Meshy الآن؛ ابدئي بالخطة المجانية لاختبار جودة المدخلات والتصدير.

**مخرج المرحلة:** مجلد منظم، الأدوات تفتح، وملف المشروع ظاهر في VS Code.  
**بوابة الاعتماد:** لا توجد أخطاء في المسارات أو فتح Blender، ويمكن حفظ ملف `.blend`.

### برومبت Copilot — Phase 0
```text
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
```

## Phase 1 — أول شخصية اختبار: جندي مشاة مصري 1948
**الهدف:** إثبات أن خط الإنتاج يعمل من المرجع إلى GLB ثم إلى Three.js، وليس إنتاج مكتبة كاملة بعد.

### الخطوات
1. اجمعي 3–6 مراجع بصرية موثوقة لنفس الشخصية/الفترة قدر الإمكان.
2. اختاري صورة رئيسية واضحة للجسم كاملًا، ويفضل خلفية بسيطة.
3. جهزي صورًا إضافية أمامية/جانبية/خلفية للشخص نفسه أو لنفس الزي فقط إذا كانت متوافقة.
4. أنشئي بطاقة المواصفات التاريخية.
5. اكتبي قائمة العناصر المؤكدة وغير المؤكدة.
6. جهزي Concept Sheet موحدًا قبل Meshy. لا تطلبي من مولد الصور إضافة شارات أو تفاصيل لا تدعمها المراجع.
7. استخدمي Image to 3D كبداية، وليس Text to 3D، عندما يكون التطابق مع الزي أهم من حرية التصميم.
8. اختاري وضع Smart Topology عند اختبار أصول اللعبة، واستخدمي High Detail فقط إذا احتجتِ مرجعًا بصريًا أعلى ثم أعيدي بناء/تبسيط الأصل.
9. اجعلي الوضعية A-pose أو T-pose حسب الخيارات المتاحة، مع تفضيل A-pose إذا كان ملائمًا للـ rig.
10. افحصي الموديل من الأمام والخلف والجانبين ومن أعلى وأسفل.
11. نزّلي GLB، واحتفظي بملفات الخامات/المصدر إذا كانت متاحة.
12. افتحي GLB في Blender. لا تفترضي وجود Armature حتى تريه في Outliner.
13. افحصي المقياس، الاتجاه، الأجزاء المنفصلة، الخامات، UV، والـ normals.
14. جرّبي Rigging. إذا لم يوجد Skeleton صالح، اعتبري الموديل غير مقبول للتحريك حتى يتم Rigging فعليًا.
15. اختبري حركة بسيطة: الوقوف، رفع الذراعين، ثني الركبة، والمشي إن توفر Rig.
16. صدّري GLB من Blender، ثم اختبريه في Three.js/R3F.

### بوابة الاعتماد
- الهيئة العامة مطابقة للمراجع.
- لا توجد أجزاء مفقودة أو تشوهات كبيرة.
- لا توجد خامة سوداء/مفقودة أو UV كارثي.
- يوجد Skeleton حقيقي إذا كانت الشخصية مطلوبة للتحريك.
- Skin weights لا تسبب انهيارًا واضحًا عند اختبار الحركة.
- GLB يفتح في Blender وفي عارض Three.js.
- لا توجد تفاصيل تاريخية مخترعة أو غير موسومة.
- تقرير QC محفوظ.

### برومبت Copilot — Phase 1 / تجهيز ملف الشخصية
```text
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
```

## Phase 2 — إصلاح وتجهيز الشخصية داخل Blender
**الهدف:** تحويل الناتج إلى أصل نظيف وقابل للاستخدام.

ترتيب العمل:
1. حفظ نسخة واردة باسم `*_MESHY_SOURCE.blend`.
2. إنشاء نسخة عمل باسم `*_WORKING.blend`.
3. ضبط الوحدات والمقياس والاتجاه بعد التحقق.
4. فحص الأجزاء المتداخلة أو المنفصلة خطأ.
5. فحص normals والوجوه المقلوبة.
6. فحص UV وتوزيع الخامات.
7. تقليل التفاصيل غير المرئية أو غير المهمة للأداء، بعد الاحتفاظ بنسخة المصدر.
8. لا تدمجي الملابس والمعدات في جسم واحد إلا إذا كان ذلك يخدم الأداء ولا يمنع التبديل أو التحريك.
9. افحصي تقاطع الملابس مع الجسم، خصوصًا الإبطين والكتفين والخصر والركبتين.
10. افحصي تشوه القماش عند الحركة.
11. Rigging: استخدمي Rig Meshy كمسودة فقط. افحصي عدد العظام واتجاهها ومواضعها وارتباطها بالـ mesh.
12. إذا لم يوجد Rig سليم، استخدمي مسار Rigging مناسبًا في Blender أو أداة موثوقة، ثم اختبريه.
13. أنشئي تقرير QC قبل وبعد الإصلاح.

### برومبت Copilot — سكربت فحص غير تدميري
```text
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
```

## Phase 3 — تأسيس النظام الـ Hybrid
**الهدف:** عدم إعادة بناء كل شيء من الصفر، دون التضحية بالفروق التاريخية.

قسّمي الأصول إلى:
- Base body: جسم أساسي أو أكثر حسب اختلاف البنية والحقبة.
- Head/face variants: رؤوس وملامح متنوعة عند الحاجة.
- Uniform sets: مجموعات ملابس منفصلة لكل فترة وقوة.
- Equipment sets: أحزمة، حقائب، خوذ، أحذية، أدوات ومعدات موثقة.
- Insignia: شارات منفصلة فقط عندما تكون موثقة وقابلة للقراءة.
- Materials: خامات قابلة لإعادة الاستخدام مع اختلافات لونية موثقة.

لا تستخدمي جسمًا واحدًا لكل الأعمار والأجناس والبنيات. لا تستخدمي زيًا واحدًا لكل العقود. النظام المشترك هو نظام إنتاج ومكونات، وليس زيًا موحدًا زمنيًا.

### برومبت Copilot — بناء مكتبة الأصول
```text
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
```

## Phase 4 — الشخصيات المصرية حسب الفئات والرتب
**الهدف:** إنتاج مجموعة مصرية متماسكة زمنيًا.

ابدئي بهذا الترتيب:
1. جندي مشاة 1948 — نموذج الاختبار.
2. تنويعات الجندي من نفس الفترة فقط بعد اعتماد الأول.
3. ضابط من نفس الفترة بعد جمع مراجع منفصلة للرتبة والشارات.
4. تخصصات أخرى عند وجود حاجة في مشاهد اللعبة ومراجع كافية.
5. انتقلي للفترة التالية فقط بعد إنشاء بطاقة تاريخية مستقلة لها.

لا تستنتجي الرتبة من شكل الزي وحده. الرتبة والشارات تحتاج مرجعًا واضحًا. لا تضيفي شارات أو رتبًا لمجرد أنها تبدو عسكرية.

## Phase 5 — القوات الإسرائيلية والبريطانية
نفس خط الإنتاج، لكن بملفات مواصفات مستقلة لكل قوة ولكل فترة ظهور موثقة.
- لا تعيدي استخدام زي مصري مع تغيير اللون.
- لا تعيدي استخدام زي بريطاني أو إسرائيلي بين عقود مختلفة دون دليل.
- لا تخلطي المعدات بين القوات.
- لا تنشئي تشكيلًا أو رتبة أو شارة من الذاكرة أو التخمين.
- أضيفي القوة فقط في الحقبة التي تظهر فيها في القصة بناءً على توثيق تاريخي.

## Phase 6 — المدنيون
ابدئي بقاعدة مدنية منفصلة:
- رجال ونساء وأطفال حسب الحاجة السردية.
- ملابس يومية ومهنية مرتبطة بالمكان والفترة.
- تنوع في الأعمار والبنيات والوجوه.
- لا تستخدمي زيًا عسكريًا أو إكسسوارات عسكرية على المدنيين إلا إذا كانت الشخصية موثقة بذلك.
- الملابس المدنية تحتاج مراجع زمنية واجتماعية أيضًا.

## Phase 7 — تحسين الأداء والتصدير
لكل أصل:
1. حددي هل هو Hero / Gameplay / Background.
2. حددي ميزانية المضلعات بعد قياس المشهد الفعلي؛ لا تعتمدي رقمًا ثابتًا قبل اختبار الأداء.
3. افحصي عدد المواد وملفات الصور وأحجامها.
4. قللي عدد المواد عند الإمكان دون خسارة مرئية.
5. جهزي LODs إذا احتاجها المشهد.
6. اختبري GLB في Three.js / R3F.
7. افحصي التحميل، الاتجاه، المقياس، الظلال، PBR، الشفافية، والـ skinning.
8. احتفظي بملف مصدر Blender منفصل عن ملف اللعبة النهائي.

### برومبت Copilot — فحص GLB للمشروع
```text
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
```

## Phase 8 — الأتمتة والتوسع
بعد نجاح 3 شخصيات اختبار مختلفة (شخصية عسكرية مصرية، شخصية من قوة أخرى، وشخصية مدنية):
- ثبتي قوالب Blender.
- ثبتي سكربتات QC.
- أضيفي نظام إصدار للأصول.
- أضيفي سجلًا لنتائج Meshy prompts.
- أضيفي مقارنة بين إصدارات الموديل.
- لا تنفذي Batch Generation على نطاق واسع قبل معرفة نسبة نجاح النموذج الأول وتكلفته.

---

# 6. دليل التعامل مع Meshy AI

## قبل فتح Meshy
لازم يكون عندك:
- بطاقة مواصفات الشخصية.
- صورة مرجعية أساسية واضحة.
- مراجع إضافية إن كانت متاحة.
- قرار واضح بشأن A-pose/T-pose.
- قائمة بالتفاصيل المسموح بها والممنوع اختراعها.

## تجهيز الصورة المرجعية
أفضل مدخل هو صورة واحدة لشخصية كاملة وواضحة على خلفية بسيطة، بدقة مناسبة. يجب أن تكون الشخصية كاملة داخل الكادر، دون قص القدمين أو الرأس. تجنبي الظلال القوية والخلفيات المزدحمة.
إذا استخدمتِ عدة صور، تأكدي أنها لنفس الشخصية أو نفس التصميم، وبزوايا أمامية وجانبية وخلفية متناسقة. لا تخلطي صورًا من سنوات مختلفة أو وحدات مختلفة.

## طريقة العمل داخل Meshy
قد تتغير أسماء القوائم حسب تحديث الواجهة؛ اتبعي أسماء الوظائف لا مكان الزر:
1. افتحي Meshy وسجلي الدخول.
2. افتحي Model.
3. اختاري Image to 3D عند وجود مرجع بصري دقيق.
4. ارفعي الصورة الأساسية.
5. اختاري Smart Topology لتجربة أصول اللعبة، أو High Detail كمرجع تفصيلي ثم خططي لمعالجة إضافية.
6. إذا كان Multi-view متاحًا، أضيفي صورًا متوافقة من زوايا مختلفة.
7. اختاري A-pose أو T-pose إذا كانت الخيارات موجودة.
8. ابدئي بإعدادات افتراضية معقولة، وسجلي عدد الـ credits قبل التنفيذ.
9. بعد التوليد، افحصي النموذج من كل الجهات.
10. جرّبي Remesh أو Retexture فقط إذا كان هناك سبب واضح.
11. جرّبي Rig/Animate، لكن لا تعتبري نجاح الزر إثباتًا لسلامة الـ rig.
12. نزّلي GLB، واحتفظي بنسخة المصدر.
13. سجلي الإعدادات والنتيجة والتكلفة في `meshy/prompt_logs/`.

## ما الذي تختارينه؟
- **Image to 3D:** الخيار الأساسي عندما تكون مطابقة الزي المرجعي مهمة.
- **Text to 3D:** للتجارب الأولية أو الأصول التي لا تملك مرجعًا بصريًا محددًا.
- **Smart Topology:** نقطة بداية لأصول real-time، مع ضرورة فحص النتيجة.
- **High Detail:** للتفاصيل أو المقارنة، وليس بالضرورة أفضل ملف للعبة.
- **Multi-view:** استخدميه فقط مع صور متناسقة لنفس التصميم.
- **Rigging:** اعتبريه محاولة أولية تتطلب فحصًا داخل Blender.

## سجل كل محاولة
سجلي:
- Asset ID.
- التاريخ.
- نسخة Meshy/model type.
- Image-to-3D أو Text-to-3D.
- الإعدادات.
- عدد الـ credits.
- رابط/اسم صورة الإدخال.
- البرومبت.
- نتيجة المحاولة.
- المشاكل.
- قرار Keep / Retry / Reject.

---

# 7. مكتبة برومبتات Meshy AI

**قاعدة:** استخدمي الإنجليزية في برومبتات التوليد غالبًا لتحسين وضوح المصطلحات الفنية. استبدلي الحقول بين الأقواس ببيانات من بطاقة المواصفات فقط. لا تتركي Meshy يخترع تفاصيل تاريخية.

## M1 — برومبت Image to 3D لشخصية تاريخية
```text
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
```

## M2 — Text to 3D عندما لا يوجد مرجع كافٍ
```text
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
```

## M3 — إعادة معالجة الملابس المنتفخة
```text
Refine the clothing fit while preserving the approved historical design.
Reduce unnatural balloon-like volume and excessive gaps between fabric and body.
Keep realistic fabric thickness and natural folds around shoulders, elbows, waist, knees, and ankles.
Do not change the garment type, period, colors, seams, closures, or equipment.
Do not add new straps, pockets, insignia, or accessories.
Preserve the original character silhouette as much as possible.
```

## M4 — إصلاح الأجزاء المندمجة أو غير الواضحة
```text
Improve the separation and readability of the visible character parts.
Keep the approved uniform and equipment design unchanged.
Clarify the boundaries between [SPECIFIC PARTS].
Avoid fused fingers, merged straps, floating objects, intersecting geometry,
and accidental holes.
Do not add details that are not in the reference.
```

## M5 — Retexture مع الحفاظ على التصميم
```text
Retexture the existing 3D character to match the approved reference palette and material appearance.
Preserve the exact geometry, garment shapes, seams, equipment layout, and insignia placement.
Use physically plausible fabric, leather, and metal response where supported by the reference.
Do not add text, symbols, badges, flags, medals, or new accessories.
Avoid excessive gloss, plastic-looking fabric, and exaggerated dirt.
```

## M6 — مراجعة الخامات
```text
Create restrained, realistic PBR materials for a historical real-time game character.
Use the approved reference for color and material identity.
Fabric should read as fabric, leather as leather, and metal as metal.
Avoid strong gloss, metallic fabric, oversaturated colors, fake printed details,
and excessive dirt or damage.
Do not change the model geometry or invent historical markings.
```

## M7 — محاولة Rig-friendly
```text
Prepare this humanoid character for standard biped rigging.
Use a neutral A-pose with clear separation between arms and torso.
Keep the shoulders, elbows, wrists, hips, knees, and ankles anatomically readable.
Avoid accessories that fuse across joints.
Do not alter the approved uniform design.
A successful generation is not proof of valid skin weights; the result will be tested in Blender.
```

## M8 — طلب نسخة بديلة دون تغيير الهوية
```text
Generate a controlled variation of the same approved character.
Preserve the same historical period, force, uniform design, equipment layout, pose,
and visual identity.
Only vary: [ONE APPROVED VARIABLE, e.g. body build or face].
Do not change rank, insignia, garment type, colors, or equipment.
```

## M9 — قائمة منع الأخطاء
```text
Negative constraints:
No modern tactical gear.
No modern camouflage unless explicitly supported by the period reference.
No fantasy armor.
No ceremonial decoration unless documented.
No invented badges, medals, flags, text, logos, or rank symbols.
No exaggerated muscles.
No oversized hands or boots.
No balloon clothing.
No floating pouches or straps.
No fused fingers.
No asymmetrical accidental geometry.
No mixed-era equipment.
No mixed-nationality uniform elements.
```

## M10 — برومبت مراجعة 3D Agent
```text
I am building a historically documented real-time game character.
Before generating anything, ask me for the approved character specification and reference images.
Summarize the known facts, uncertain details, and forbidden assumptions.
Do not fill historical gaps with guesses.
Propose a generation plan and wait for my approval.
After generation, list likely geometry, texture, and rigging risks for Blender inspection.
```

---

# 8. برومبتات الصور المرجعية (قبل Meshy)

استخدمي مولد صور فقط إذا لم تتوفر صورة مرجعية مناسبة، واعتبري الناتج **Concept Art غير موثق** وليس دليلًا تاريخيًا. يجب أن يراجع التصميم تاريخيًا قبل تحويله إلى 3D.

## C1 — Concept Sheet أمامي/جانبي/خلفي
```text
Create a neutral orthographic character reference sheet for a historical game character.
Show the same full-body person in front, side, and back views, aligned to the same scale.
Plain light-gray background, even studio lighting, neutral A-pose, feet fully visible.
Character description must follow only this approved specification:
[PASTE APPROVED DESCRIPTION]
Do not invent insignia, medals, text, weapons, equipment, or garment details.
No cinematic lighting, no perspective distortion, no dramatic pose, no environment.
Label the image as CONCEPT REFERENCE — NOT HISTORICALLY VERIFIED.
```

## C2 — صورة واحدة واضحة لـ Image to 3D
```text
Create one full-body character reference image, centered, front three-quarter view,
neutral A-pose, plain neutral background, even lighting, complete head-to-toe framing.
Follow only this approved description:
[PASTE APPROVED DESCRIPTION]
Preserve all specified clothing and equipment exactly.
Do not invent historical symbols or accessories.
No props unless explicitly listed.
The result is a modeling reference, not proof of historical accuracy.
```

## تنبيه حول صور المراجع
- لا تستخدمي صورًا مولدة بالذكاء الاصطناعي كدليل على شكل الزي الحقيقي.
- لا تدمجي صورًا من فترات مختلفة لتكوين شخصية واحدة.
- لا تستخدمي شعارًا أو شارة أو علمًا إلا إذا تأكدتِ من شكله وموضعه.
- إذا لم نعرف التفصيلة، نتركها بسيطة ونضعها في قائمة الأسئلة بدل اختراعها.

---

# 9. برومبتات Copilot العامة لكل Sprint

## CP-00 — فهم المشروع قبل التنفيذ
```text
Read PROJECT_BRIEF.md, PROMPT_LIBRARY_AR.md, and all relevant asset specification files.
First respond with:
1. Your understanding of the task.
2. Files you intend to inspect.
3. Files you intend to create or modify.
4. Risks and assumptions.
5. Exact steps and commands.
Do not execute or modify anything until I approve the plan.
Never invent historical facts.
Never overwrite approved assets.
```

## CP-01 — كتابة سكربت Blender
```text
Write a Blender Python script for the specific task below:
[TASK]

Constraints:
- Target the Blender version documented in project_config.
- Use bpy APIs supported by that version.
- Include clear comments and error handling.
- Prefer inspection-only behavior unless I explicitly request a modification.
- Never delete objects or files.
- Never overwrite an existing file.
- Save reports to a new timestamped filename only after approval.
- Print a summary of affected objects.
- Include a dry-run mode where practical.

Before giving me the script, explain:
1. What it reads.
2. What it changes.
3. What it does not change.
4. How I can undo the operation.
5. How I can test it on a duplicate file.
```

## CP-02 — مراجعة تقرير QC
```text
Review the attached Blender QC report.
Do not assume that a PASS means the asset is artistically or historically correct.
Classify each finding as:
- Technical blocker
- Visual issue
- Historical verification issue
- Performance concern
- Informational only

For every issue, explain the evidence, impact, and safest next action.
Do not modify the model.
Give me a prioritized repair list and wait for approval.
```

## CP-03 — تنفيذ إصلاح واحد محدد
```text
Implement only this approved repair:
[ONE SPECIFIC REPAIR]

Work on a duplicate or a new version of the file.
Do not perform unrelated cleanup.
Do not change the historical design.
Add a before/after report.
If the repair cannot be done safely by script, stop and explain the manual Blender steps.
Do not overwrite the source asset.
```

## CP-04 — تقرير تسليم
```text
Prepare a final asset handoff report for:
[ASSET_ID]

Include:
- Source files and versions.
- Historical reference IDs and confidence status.
- Blender file path.
- GLB export path.
- Mesh and triangle statistics.
- Material and texture summary.
- UV status.
- Armature and animation status.
- Known defects and limitations.
- Three.js test result (if actually tested).
- Approval status: Draft / Review / Approved / Rejected.

Never mark an item tested unless a test was actually performed.
Never mark the character Approved automatically.
```

---

# 10. معايير قبول الشخصية (Quality Gate)

| المجال | PASS | FAIL / يحتاج إصلاح |
|---|---|---|
| التاريخ | كل تفصيلة ظاهرة موثقة أو موسومة | شارات/معدات/ألوان مخترعة |
| الشكل | silhouette واضح ومقنع | تشوهات كبيرة أو أجزاء ناقصة |
| الملابس | fit طبيعي ولا تخترق الجسم بشكل واضح | انتفاخ مبالغ أو تقاطع شديد |
| Mesh | لا توجد أخطاء مدمرة | ثقوب/أجزاء طافية/تشوهات حرجة |
| UV/Textures | الخامات ظاهرة ومربوطة | خامات مفقودة أو تمدد شديد |
| Rig | Armature فعلي واختبارات حركة ناجحة | لا Skeleton أو انهيار في المفاصل |
| التصدير | GLB يفتح في Blender وThree.js | فشل تحميل أو خامات مفقودة |
| الأداء | ضمن ميزانية المشهد المقاسة | حجم/مثلثات/مواد تؤثر على الأداء |
| التوثيق | بطاقة ومراجع وتقرير QC موجودة | لا يوجد مصدر أو سجل |

**شرط حاسم:** وجود Armature لا يعني أن الشخصية جاهزة للتحريك. يجب اختبار Skin Weights بحركات مفاصل فعلية. وإذا لم يكن هناك Skeleton، فلا نصنف الشخصية على أنها Rigged.

---

# 11. خطة أول أسبوع عمل

| اليوم | المهمة | المخرج |
|---|---|---|
| 1 | إنشاء مجلد المشروع، VS Code، Blender، Copilot | بيئة عمل جاهزة |
| 2 | إنشاء بطاقة الشخصية وسجل المراجع | مواصفات أول شخصية |
| 3 | جمع ومراجعة مراجع 1948 | Reference Sheet مع درجات ثقة |
| 4 | تجهيز صورة Concept عند الحاجة | صورة إدخال واحدة معتمدة |
| 5 | تجربة Meshy مجانية واحدة أو اثنتين | مجسم أولي وسجل credits |
| 6 | فحص GLB داخل Blender وكتابة تقرير | QC أولي |
| 7 | تجربة Rig وتصدير واختبار Three.js | قرار Keep / Retry / Reject |

لا ننتج أكثر من شخصية في الأسبوع الأول. هدف الأسبوع هو إثبات أن الخط يعمل، لا جمع أكبر عدد من الموديلات.

---

# 12. ميزانية Meshy وقرار الاشتراك

ابدئي بالخطة المجانية لاختبار جودة Image to 3D، التصدير، وفحص الـ rig. وفق صفحة Meshy الرسمية التي تمت مراجعتها في 14 ديسمبر 2026، الخطة المجانية تعرض 100 credit شهريًا وتصل إلى 10 أصول، بينما Pro معروض بسعر أساسي 20 دولارًا شهريًا عند الفوترة السنوية، مع عرض ترويجي ظاهر وقت المراجعة. الأسعار والعروض والـ credits قد تتغير، لذلك راجعي صفحة الأسعار قبل الدفع.

**نقطة ترخيص مهمة:** صفحة الأسعار تذكر أن الخطة المجانية تستخدم CC BY 4.0 وتتطلب الإسناد، بينما الخطط المدفوعة Pro وما فوق تعرض ترخيصًا خاصًا/ملكية للعميل. بما أن المشروع لعبة قد تُنشر تجاريًا، لا تعتمدي أصلًا من الخطة المجانية في الإصدار التجاري قبل مراجعة الترخيص الحالي وشروط الاستخدام.

**قرارنا:** لا تشتري اشتراكًا سنويًا الآن. نفّذي اختبار الشخصية الأولى بالخطة المجانية. إذا أثبتت النتائج أن Meshy يوفر وقتًا حقيقيًا، قارني تكلفة الاشتراك الشهري الفعلية وشروط الإلغاء والترخيص قبل الدفع. لا تجمعي اشتراكين مدفوعين في نفس الوقت ضمن ميزانيتك.

---

# 13. طريقة إرسال العمل إلى Copilot

في VS Code:
1. افتحي مجلد `SalahEldin_CharacterFactory` كاملًا، وليس ملفًا منفردًا.
2. ضعي `PROJECT_BRIEF.md` و`PROMPT_LIBRARY_AR.md` في الجذر.
3. افتحي Copilot Chat.
4. ابدئي دائمًا ببرومبت CP-00.
5. أرسلي له مهمة واحدة محددة في كل مرة.
6. اطلبي منه عرض الملفات التي سيغيرها قبل التنفيذ.
7. لا تقبلي تغييرات متعددة غير مترابطة في دفعة واحدة.
8. شغّلي السكربت على نسخة Duplicate من ملف Blender.
9. راجعي التقرير والنتيجة داخل Blender بنفسك.
10. بعد الاعتماد، احفظي نسخة جديدة وسجلي رقم الإصدار.

## كيف تتعاملي مع رد Copilot؟
- إذا قال "تم" من غير تقرير أو مسار ملف: اطلبي دليلًا قابلًا للفحص.
- إذا اقترح تعديلًا تاريخيًا: أوقفيه واطلبي مصدرًا.
- إذا كتب سكربتًا طويلًا: اطلبي شرحًا لكل عملية قبل التشغيل.
- إذا ظهر Error: انسخي رسالة الخطأ كاملة وأرسليها له مع اسم إصدار Blender.
- إذا أراد حذف أو استبدال ملفات: ارفضي، واطلبي نسخة جديدة.
- إذا ادعى أن الشخصية Rigged: افحصي Armature وModifiers ووزن العظام واختبار الحركة.

---

# 14. أول رسالة ترسل إلى Copilot

انسخي الرسالة التالية بعد وضع هذا الدليل داخل مجلد المشروع:

```text
You are the technical pipeline assistant for the
"SalahEldin_CharacterFactory" historical game character production project.

Read these files completely:
- PROJECT_BRIEF.md
- PROMPT_LIBRARY_AR.md

Project facts:
- Historical timeline: 1948–2011.
- Approved forces: Egyptian, Israeli, and British, only when historically relevant.
- Civilian characters are also required.
- Visual target: optimized realism.
- Production method: hybrid modular character production.
- Runtime: Three.js / React Three Fiber.
- Primary delivery: GLB/glTF.
- Main DCC: Blender.
- AI 3D generation: Meshy AI, subject to validation.
- Your role: assist with planning, Blender Python scripts, asset metadata,
  repeatable QC reports, and safe file organization.

Non-negotiable rules:
1. Never invent historical uniform details, ranks, insignia, or equipment.
2. Every character must have a period-specific reference specification.
3. Mark facts as Verified, Probable, or Unverified.
4. Never treat an AI-generated mesh as game-ready without inspection.
5. Never claim rigging is valid without detecting a real armature and testing deformation.
6. Never delete, overwrite, or mass-modify files without my explicit approval.
7. Use Windows-compatible instructions.
8. Explain every script before I run it.
9. Prefer non-destructive inspection scripts first.
10. Do not proceed to a new phase until I approve the current phase.

Your first task:
Inspect the workspace and propose the Phase 0 setup plan.
Do not create or modify any files yet.
Return:
- Workspace status
- Missing folders/files
- Required software checks
- Risks
- Exact proposed next actions
Wait for my approval.
```

---

# 15. تعريف النجاح النهائي

يُعتبر المشروع ناجحًا عندما نمتلك:
- مكتبة شخصيات منظمة حسب القوة والفترة والدور والرتبة.
- مراجع تاريخية قابلة للتتبع لكل تصميم.
- نظام Hybrid يمنع التكرار غير الضروري دون خلط الأزياء التاريخية.
- قوالب Blender وسكربتات QC قابلة لإعادة الاستخدام.
- GLB files مختبرة في Three.js / React Three Fiber.
- Rigging وحركات تم اختبارها فعليًا عند الحاجة.
- سجل إصدارات وقرارات Keep / Retry / Reject.
- تكلفة إنتاج يمكن قياسها لكل شخصية.

**أول أصل نبدأ به:** جندي مشاة مصري من 1948، بوصفه Prototype لا نموذجًا نهائيًا. لا ننتقل لإنتاج بقية الشخصيات قبل اجتياز هذا النموذج لكل بوابات الاعتماد.

---

# 16. مراجع Meshy الرسمية التي يجب مراجعتها قبل كل شراء أو تحديث

- الأسعار والخطط: https://www.meshy.ai/pricing
- التوثيق الرئيسي: https://docs.meshy.ai/en
- Image to 3D: https://docs.meshy.ai/en/webapp/image-to-3d
- دليل البدء: https://docs.meshy.ai/en/webapp/getting-started
- مفاهيم Mesh / UV / Rigging: https://docs.meshy.ai/en/webapp/concepts

قد تتغير أسماء النماذج، الإعدادات، التكلفة بالـ credits، والحدود حسب تحديثات Meshy. اعتمدي دائمًا ما يظهر في حسابك وصفحة التوثيق الحالية، وسجلي الإعدادات المستخدمة في كل تجربة.
