# دليل المستخدم

## SALAH EL-DIN: THE UNTOLD GENERATION

### Character Production User Guide

**الإصدار:** 1.0\
**الأدوات:** Meshy AI + Blender + GitHub Copilot + Three.js

هذا الدليل هو مرجع التشغيل العملي لإنتاج شخصية جديدة، من تجهيز المراجع
والصور إلى توليد المجسم وتنظيفه وفحصه وتصديره للعبة.

**الهدف:** توحيد خطوات الإنتاج بحيث يمكن تكرارها مع كل شخصية جديدة، مع
الحفاظ على المراجع التاريخية وسلامة ملفات المشروع.

------------------------------------------------------------------------

# 1. الأدوات وتوزيع العمل

  الأداة           الاستخدام
  ---------------- ----------------------------------------------------
  Meshy AI         توليد مجسم أولي من صورة أو وصف
  Blender          فحص المجسم، تنظيفه، الخامات، UV، والـ Rigging
  GitHub Copilot   كتابة سكربتات Python لمهام Blender وإعداد التقارير
  Three.js         اختبار ملف GLB داخل بيئة اللعبة

## تسلسل العمل

1.  البحث التاريخي.
2.  إعداد مواصفات الشخصية.
3.  تجهيز الصور المرجعية.
4.  التوليد باستخدام Meshy AI.
5.  الفحص والمعالجة في Blender.
6.  اختبار Rigging والـ Animation.
7.  تصدير GLB.
8.  اختبار الشخصية في Three.js.
9.  حفظ تقرير الجودة واعتماد الإصدار.

------------------------------------------------------------------------

# 2. قبل إنتاج أي شخصية

يجب تجهيز بطاقة شخصية قبل فتح Meshy.

مثال:

``` yaml
asset_id: EGY_1948_INFANTRY_PRIVATE_A01
period: 1948
nation: Egyptian
role: Infantry
rank: Private
body_type: Average adult male
pose: A-pose
visual_style: Optimized Realism
target_engine: Three.js
target_format: GLB
uniform_reference_status: Pending
equipment_reference_status: Pending
insignia_reference_status: Pending
approval_status: Not Approved
```

## ما الذي يجب تجهيزه؟

-   صورة أو أكثر موثوقة للزي.
-   صورة كاملة للجسم.
-   مراجع لأغطية الرأس والأحذية والمعدات إن أمكن.
-   وصف العناصر المؤكدة.
-   قائمة بالعناصر التي لم يتم التأكد منها.

**قاعدة:** إذا لم نعرف شكل شارة أو قطعة معدات، فلا نطلب من Meshy
اختراعها.

------------------------------------------------------------------------

# 3. تجهيز الصور المرجعية

## مواصفات الصورة المناسبة

1.  الشخصية كاملة من الرأس إلى القدمين.
2.  خلفية بسيطة.
3.  الجسم واضح وغير محجوب.
4.  الذراعان بعيدتان قليلًا عن الجسم.
5.  لا توجد أجزاء مقصوصة.
6.  الإضاءة متوازنة.
7.  الملابس والمعدات واضحة.

## صورة واحدة أم أكثر؟

-   صورة واحدة: مناسبة كبداية إذا كانت واضحة جدًا.
-   صورتان أو ثلاث: قد تكون أفضل إذا كانت ميزة Multi-view متاحة وكانت
    الصور متوافقة.
-   لا تخلطي صورة أمامية من فترة تاريخية مع صورة خلفية من فترة أخرى.
-   لا تخلطي صورًا من جنسيات أو وحدات مختلفة.

## برومبت إنشاء صورة مرجعية

يُستخدم لإنشاء Concept Art عند عدم توفر صورة مناسبة. الصورة المولدة ليست
دليلًا تاريخيًا.

``` text
Create a full-body historical game character reference image.

Character specification:
[PASTE THE APPROVED HISTORICAL DESCRIPTION]

Historical period: [YEAR]
Force: [NATION OR FORCE]
Role: [ROLE]
Rank: [RANK OR UNKNOWN]

Visual requirements:
- Full body visible from head to boots.
- Neutral A-pose.
- Front three-quarter view.
- Plain neutral background.
- Even studio lighting.
- Realistic human anatomy.
- Natural clothing fit.
- Clear separation between clothing and equipment.

Historical constraints:
- Do not invent insignia, badges, medals, flags, text, or equipment.
- Do not mix details from different decades.
- Do not modernize the uniform.
- Do not add fantasy or cinematic elements.

This image is a modeling concept reference only, not a historically verified document.
```

------------------------------------------------------------------------

# 4. التعامل مع Meshy AI

## 4.1 تجهيز المشروع

قبل فتح Meshy:

-   جهزي صورة الإدخال.
-   جهزي بطاقة الشخصية.
-   اكتبي Asset ID.
-   تأكدي من وجود مساحة تخزين كافية.
-   حددي عدد المحاولات المسموح بها وفق ميزانية credits.

## 4.2 خطوات التوليد

1.  افتحي [Meshy AI](https://www.meshy.ai/).
2.  سجلي الدخول.
3.  افتحي أداة Image to 3D.
4.  ارفعي الصورة المرجعية المعتمدة.
5.  اختاري وضع التوليد المناسب.
6.  اختاري Smart Topology عند اختبار أصول اللعبة إذا كان متاحًا.
7.  اختاري A-pose إذا كانت الأداة توفر هذا الاختيار.
8.  إذا كانت ميزة Multi-view متاحة، أضيفي صورًا متناسقة.
9.  راجعي عدد credits قبل Generate.
10. ابدئي التوليد.

## 4.3 إعدادات التجربة الأولى المقترحة

  الإعداد      الاختيار
  ------------ ------------------------
  Generation   Image to 3D
  Topology     Smart Topology
  Pose         A-pose إن توفر
  Input        صورة كاملة واضحة
  Output       GLB
  Rigging      تجربة منفصلة وفحص لاحق

قد تتغير أسماء الإعدادات ومكانها مع تحديثات Meshy.

## 4.4 كيف تختاري النتيجة؟

افحصي الموديل من:

-   الأمام.
-   الخلف.
-   اليمين واليسار.
-   أعلى الرأس.
-   الأحذية.
-   اليدين.
-   منطقة الكتف والإبط.
-   الخصر والركبتين.

ارفُضي النتيجة إذا:

-   الملابس منتفخة بشكل غير طبيعي.
-   المعدات ملتصقة بالجسم بشكل مشوه.
-   الأصابع مدمجة.
-   الأحذية أو الرأس مشوهة.
-   توجد أجزاء طائرة أو مفقودة.
-   التصميم ابتعد عن المرجع.

## 4.5 تنزيل الموديل

اختاري GLB عندما يكون متاحًا، واحتفظي بـ:

-   ملف GLB الأصلي.
-   الصور المرجعية.
-   إعدادات التوليد.
-   البرومبت المستخدم.
-   تقرير المحاولة.

اسم الملف:

`EGY_1948_INFANTRY_PRIVATE_A01_MESHY_v001.glb`

------------------------------------------------------------------------

# 5. مكتبة برومبتات Meshy AI

كل برومبت له وظيفة مختلفة. لا تستخدميها كلها في محاولة واحدة.

## M1 --- توليد شخصية من صورة

``` text
Create a full-body realistic 3D game character based strictly on the uploaded reference image.

Character:
- Asset ID: [ASSET_ID]
- Historical period: [YEAR]
- Force: [FORCE]
- Role: [ROLE]
- Rank: [RANK]
- Pose: A-pose
- Style: Optimized realistic historical game character
- Target: Real-time game asset for Three.js
- Output: Complete full-body humanoid character

Preserve the visible silhouette, clothing layers, headwear, footwear, equipment placement, body proportions, and overall design.

Historical constraints:
- Do not add medals, badges, rank insignia, weapons, pouches, straps, or accessories that are not shown or approved.
- Do not modernize the clothing.
- Do not mix different decades or military forces.
- Do not invent symbols, text, or logos.

Technical goals:
- Clean, coherent geometry suitable for later rigging.
- Natural clothing fit.
- Avoid floating objects and fused fingers.
- Keep arms slightly away from the torso.
- Maintain a neutral A-pose.

This is a first-pass model and must be inspected and cleaned in Blender.
```

## M2 --- توليد من وصف نصي

``` text
Create a full-body 3D character concept for a real-time historical game.

Approved description:
[PASTE VERIFIED CHARACTER DESCRIPTION]

Period: [PERIOD]
Force: [FORCE]
Role and rank: [ROLE / RANK]
Pose: A-pose
Style: Optimized realism.

Use only the supplied description.

Do not invent insignia, medals, weapons, badges, flags, text, or equipment.

If a detail is unknown, keep it plain rather than guessing.

Do not borrow clothing or equipment from another period.

Create a clean and readable humanoid model with natural proportions.

This is a prototype mesh, not a historically certified final asset.
```

## M3 --- إصلاح الملابس المنتفخة

``` text
Refine the clothing fit while preserving the approved historical design.

Reduce unnatural balloon-like volume and excessive gaps between fabric and body.

Keep realistic fabric thickness and natural folds around:
- Shoulders
- Elbows
- Waist
- Knees
- Ankles

Do not change:
- Garment type
- Historical period
- Approved colors
- Seams
- Closures
- Equipment
- Insignia

Do not add any new accessories.

Preserve the original character silhouette as much as possible.
```

## M4 --- إصلاح الأجزاء المندمجة

``` text
Improve the separation and readability of the character's visible parts.

Keep the approved uniform and equipment design unchanged.

Clarify the boundaries between:
[LIST THE SPECIFIC PARTS]

Avoid:
- Fused fingers
- Merged straps
- Floating objects
- Intersecting geometry
- Accidental holes
- Missing clothing sections

Do not add details that are not in the reference.
```

## M5 --- تحسين الخامات

``` text
Create realistic PBR materials for a historical real-time game character.

Use the approved reference for color and material identity.

Material requirements:
- Fabric should look like fabric.
- Leather should look like leather.
- Metal should look like metal.
- Avoid plastic-looking clothing.
- Avoid excessive gloss.
- Avoid oversaturated colors.
- Avoid exaggerated dirt and damage.

Preserve the exact geometry, garment shapes, seams, equipment layout, and insignia placement.

Do not invent historical markings or accessories.
```

## M6 --- تجهيز الشخصية للـ Rigging

``` text
Prepare this humanoid character for standard biped rigging.

Use a neutral A-pose.

Keep clear anatomical separation around:
- Shoulders
- Elbows
- Wrists
- Hips
- Knees
- Ankles

Avoid accessories that fuse across joints.

Do not change the approved uniform design.

The result must be inspected in Blender. Do not assume that a generated rig has valid skin weights.
```

## M7 --- نسخة بديلة من الشخصية

``` text
Generate a controlled variation of the same approved character.

Preserve:
- Historical period
- Force
- Uniform design
- Equipment layout
- Pose
- General visual identity

Only vary:
[ONE APPROVED VARIABLE]

Do not change rank, insignia, garment type, colors, or equipment.
```

## M8 --- Negative Constraints

``` text
Avoid:
- Modern tactical gear.
- Modern camouflage unless explicitly supported by the historical reference.
- Fantasy armor.
- Invented medals or insignia.
- Exaggerated muscles.
- Oversized hands or boots.
- Balloon-like clothing.
- Floating pouches or straps.
- Fused fingers.
- Accidental asymmetry.
- Mixed-era equipment.
- Mixed-nationality uniform elements.
- Unapproved flags, symbols, or text.
```

------------------------------------------------------------------------

# 6. التعامل مع Blender

## 6.1 استيراد الموديل

1.  افتحي Blender.
2.  افتحي ملف مشروع جديد.
3.  من File اختاري Import.
4.  اختاري glTF 2.0.
5.  اختاري ملف GLB.
6.  راجعي ظهور الشخصية في المشهد.
7.  احفظي نسخة مصدر منفصلة.

اسم الملف:

`EGY_1948_INFANTRY_PRIVATE_A01_SOURCE.blend`

ثم نسخة عمل:

`EGY_1948_INFANTRY_PRIVATE_A01_WORKING.blend`

## 6.2 فحص الـ Mesh

افحصي:

-   عدد الأجسام.
-   عدد الـ Vertices.
-   عدد الـ Faces.
-   وجود ثقوب.
-   وجود أجزاء منفصلة.
-   وجود أجزاء غير مرتبطة.
-   وجود Normals معكوسة.
-   التداخل بين الملابس والجسم.

لا تبدئي بتعديل يدوي قبل حفظ نسخة عمل.

## 6.3 فحص الخامات والـ UV

تأكدي من:

-   وجود Materials.
-   عدم فقد صور الخامات.
-   وجود UV Maps.
-   عدم وجود تمدد شديد للخامة.
-   ظهور ألوان الزي بالشكل الصحيح.

## 6.4 فحص الـ Skeleton

افتحي Outliner وابحثي عن Armature.

إذا لم يكن موجودًا:

-   الشخصية غير مجهزة بعظام.
-   لا تعتبريها قابلة للتحريك.
-   يجب تنفيذ Rigging مناسب.

إذا كان موجودًا:

-   افحصي أسماء العظام.
-   افحصي أماكنها.
-   افحصي ارتباط الـ Mesh بالـ Armature.
-   اختبري حركة المفاصل.

**وجود Armature لا يساوي Rigging سليم.**

------------------------------------------------------------------------

# 7. استخدام Copilot داخل Blender

Copilot يكتب سكربتات Python لتقليل العمل المتكرر.

## طريقة تشغيل السكربت

1.  افتحي VS Code.
2.  افتحي مجلد المشروع.
3.  افتحي Copilot Chat.
4.  اطلبي منه كتابة سكربت المهمة المطلوبة.
5.  راجعي السكربت قبل تشغيله.
6.  افتحي Blender.
7.  انتقلي إلى Workspace باسم Scripting.
8.  افتحي ملف السكربت.
9.  اضغطي Run Script.
10. راجعي النتيجة والتقرير.

## CP-01 --- فحص المشهد

``` text
Write a Blender Python inspection script for the currently open scene.

The script must:
- Print Blender version.
- List all objects and object types.
- Report mesh vertex, edge, and polygon counts.
- List materials.
- Detect UV layers.
- Detect Armature objects.
- Report bone counts and names.
- Report mesh objects with no armature modifier.
- Report object dimensions.
- Report missing image texture references where detectable.

Safety:
- Inspection only.
- Do not delete or modify objects.
- Do not join meshes.
- Do not apply transforms.
- Do not save over the current project.

Create a timestamped UTF-8 report in blender/reports only after asking me to approve the path.

Show me the complete script before execution.
```

## CP-02 --- تقرير جودة الشخصية

``` text
Create a non-destructive Blender Python quality-control script.

Check:
1. Mesh statistics.
2. Non-manifold edge indicators.
3. Loose geometry indicators.
4. UV layer presence.
5. Material assignments.
6. Missing image references.
7. Armature presence.
8. Bone count.
9. Deform bone count.
10. Mesh armature modifiers.
11. Unapplied transforms.
12. Approximate character height.
13. Character bounding dimensions.

Output:
- PASS
- WARNING
- FAIL

Explain every warning and provide a suggested manual action.

Do not auto-fix anything.
Do not save over the original Blender file.
Show the script before execution.
```

## CP-03 --- إصلاح محدد

``` text
Implement only this approved repair:

[DESCRIBE ONE SPECIFIC REPAIR]

Requirements:
- Work on a duplicate or a new version.
- Do not change unrelated objects.
- Do not alter the approved historical design.
- Do not overwrite the source asset.
- Explain the exact changes before execution.
- Provide a before-and-after report.
- If a safe automated repair is not possible, stop and explain the manual Blender steps.

Wait for my approval before running the script.
```

## CP-04 --- تقرير التسليم

``` text
Prepare a final asset handoff report for:

Asset ID: [ASSET_ID]

Include:
- Source files.
- Blender project path.
- GLB export path.
- Mesh statistics.
- Triangle count.
- Material count.
- Texture summary.
- UV status.
- Armature status.
- Animation status.
- Known defects.
- Historical reference IDs.
- Historical confidence status.
- Three.js test result, if actually tested.
- Approval status.

Never mark an item tested unless a test was actually performed.

Never automatically mark the asset Approved.
```

------------------------------------------------------------------------

# 8. اختبار Rigging والحركة

يجب اختبار:

1.  رفع الذراعين.
2.  ثني الكوع.
3.  تحريك الكتف.
4.  ثني الركبة.
5.  تحريك القدم.
6.  دوران الجسم.
7.  اختبار المشي إن وُجدت Animation.

راقبي:

-   اختراق الملابس للجسم.
-   انهيار الكتف.
-   تمدد غير طبيعي للذراع.
-   انفصال الأحذية.
-   تشوه المعدات.
-   التفاف الجلد أو القماش بشكل خاطئ.

إذا ظهر تشوه كبير، نرجع للإصلاح أو إعادة الوزن (Weight Painting).

------------------------------------------------------------------------

# 9. تصدير GLB

بعد اعتماد ملف العمل:

1.  احفظي نسخة Blender جديدة.
2.  اختاري File.
3.  اختاري Export.
4.  اختاري glTF 2.0.
5.  حددي GLB.
6.  راجعي إعدادات Mesh وMaterials وArmature وAnimation حسب احتياج
    الشخصية.
7.  صدّري إلى مجلد `exports/glb/`.
8.  لا تكتبي فوق إصدار سابق.

اسم الملف:

`EGY_1948_INFANTRY_PRIVATE_A01_v001.glb`

------------------------------------------------------------------------

# 10. اختبار الشخصية في Three.js

يجب اختبار الملف داخل مشروع اللعبة نفسه.

راجعي:

-   تحميل GLB دون أخطاء.
-   اتجاه الشخصية.
-   الحجم بالنسبة للبيئة.
-   ظهور الخامات.
-   عمل الإضاءة.
-   الظلال.
-   شفافية المواد إن وجدت.
-   عمل Skeleton.
-   تشغيل Animation عند وجودها.
-   الأداء عند عرض أكثر من شخصية.

نجاح التصدير في Blender لا يثبت وحده نجاح الاستيراد في اللعبة.

------------------------------------------------------------------------

# 11. إدارة المحاولات والإصدارات

كل محاولة Meshy أو تعديل Blender لها سجل مستقل.

``` text
Asset ID:

Date:

Tool:

Tool Version:

Input Image:

Prompt ID:

Generation Settings:

Credits Used:

Output File:

Observed Problems:

QC Report:

Decision:
KEEP / RETRY / REJECT

Next Action:
```

## حالات الشخصية

-   `Draft`
-   `Under Review`
-   `Needs Fixes`
-   `Approved`
-   `Rejected`

لا تنتقلي من مرحلة إلى أخرى دون اعتماد المرحلة السابقة.

------------------------------------------------------------------------

# 12. التعامل مع أخطاء Copilot

  المشكلة                          الإجراء
  -------------------------------- ------------------------------------------
  السكربت لا يعمل                  أرسلي رسالة الخطأ كاملة وإصدار Blender
  السكربت حذف شيئًا                 أوقفي التنفيذ وارجعي لنسخة المصدر
  Copilot يدعي أن الموديل Rigged   اطلبي تقرير Armature واختبار الحركة
  Copilot غيّر التصميم              ارفضي التعديل واطلبي الالتزام بالمواصفات
  التقرير ناقص                     اطلبي إعادة توليده مع المسارات والبيانات
  طلب تشغيل أمر غير مفهوم          لا تشغليه قبل شرح تأثيره

**قاعدة مهمة:** Copilot لا يقرر وحده أن العمل انتهى. اعتماد النتيجة يكون
بعد مراجعتها.

------------------------------------------------------------------------

# 13. تنظيم الملفات لكل شخصية

``` text
characters/
└── egyptian/
    └── 1948/
        └── infantry_private_A01/
            ├── references/
            ├── specification/
            ├── meshy/
            ├── blender/
            ├── textures/
            ├── exports/
            └── reports/
```

لا تضعي كل الشخصيات في مجلد واحد دون تنظيم.

------------------------------------------------------------------------

# 14. قائمة الفحص قبل اعتماد الشخصية

-   [ ] البطاقة التاريخية مكتملة.
-   [ ] المراجع محفوظة ومُسجلة.
-   [ ] الزي متوافق مع الفترة.
-   [ ] لا توجد شارات أو معدات مخترعة.
-   [ ] الشكل العام سليم.
-   [ ] الملابس لا تنتفخ بشكل غير طبيعي.
-   [ ] لا توجد أجزاء مفقودة أو طافية.
-   [ ] UV والخامات سليمة.
-   [ ] Skeleton موجود إذا كانت الشخصية ستتحرك.
-   [ ] اختبار Skin Weights ناجح.
-   [ ] اختبار الحركة ناجح عند الحاجة.
-   [ ] GLB يفتح في Blender.
-   [ ] GLB يعمل داخل Three.js.
-   [ ] تقرير QC محفوظ.
-   [ ] الإصدار محفوظ دون استبدال المصدر.

------------------------------------------------------------------------

# 15. مراجع الاستخدام

-   [Meshy AI](https://www.meshy.ai/)
-   [Meshy Documentation](https://docs.meshy.ai/en)
-   [Blender](https://www.blender.org/)
-   [Blender Manual](https://docs.blender.org/)
-   [Visual Studio Code](https://code.visualstudio.com/)
-   [GitHub Copilot
    Documentation](https://code.visualstudio.com/docs/copilot/overview)
-   [Three.js Documentation](https://threejs.org/docs/)
-   [React Three Fiber](https://r3f.docs.pmnd.rs/)

------------------------------------------------------------------------

# 16. أول مهمة عملية

هنبدأ بشخصية جندي مشاة مصري من 1948.

الترتيب:

1.  إنشاء مجلد المشروع.
2.  وضع خطة المشروع ودليل المستخدم داخله.
3.  فتح المجلد في VS Code.
4.  إرسال برومبت فحص Phase 0 إلى Copilot.
5.  مراجعة تقرير Copilot.
6.  اعتماد بيئة العمل.
7.  بعدها نبدأ البحث التاريخي وتجهيز أول صورة مرجعية.

**ممنوع نبدأ التوليد قبل اعتماد Phase 0.**

------------------------------------------------------------------------

**نهاية دليل المستخدم --- User Guide v1.0**
