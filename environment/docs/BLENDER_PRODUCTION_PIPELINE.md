# Blender Production Pipeline

المسار الإنتاجي الكامل ما زال غير مكتمل. أضيف مولد Blender إجرائي محدود
لرمل وتربة المعاينة؛ يُسجل نجاحه ومخرجاته فقط بعد تشغيل Blender والتحقق
من الملفات. اكتشف إصدار Blender الفعلي قبل التشغيل؛ Python الخاص به
مستقل عن Python النظام. لا تستبدل الأصول المعتمدة.

تحديث 2026-12-23: نُفذت أداتان لعينة تضاريس اصطناعية فقط، لا لكل هذا
الخط. تفاصيل الأوامر والقيود في
[أدوات Blender](../production/blender/tools/README.md) ونتائج التشغيل في
[تقرير التحقق](ENVIRONMENT_VALIDATION_REPORT.md).

مولد [الخامات الإجرائية](../production/blender/tools/create_procedural_soils.py)
مخصص لمعاينة داخلية: ينشئ مادة رمل ومادة تربة مدكوكة وخرائط 1024² قابلة
للتكرار كل 256 مترًا، وملف `.blend` وملف manifest. لا ينتج هذه المخرجات
بمجرد وجود السكربت؛ يجب تشغيله بإصدار Blender المحدد ثم التحقق من الصور
والبصمات وإعادة فتح ملف المصدر.

## 1. التنظيم والحماية

مصادر خارجية مرخصة للقراءة فقط مع hash ونسخة رخصة؛ ملف مصدر Blender منفصل
عن `working` و`exports/candidates` و`releases`. لا يُكتب فوق الأصل أو إصدار
معتمد؛ أسماء ومخرجات جديدة، تحقق وجود المدخلات والأخطاء والمسارات والتسجيل.
Collections مقترحة: `TERRAIN`، `GEOLOGY`، `SOIL`، `SURFACE`، `ROCKS`،
`VEGETATION`، `WATER`، `ROADS`، `BUILT`، `COLLISION`، `LIGHT_REFERENCE`.
تسمية `ENV_<type>_<stable-id>_v<version>_LOD<n>`، دون افتراض أنها منفذة.

الوحدة متر؛ Blender Z أعلى، X شرق، Y شمال؛ glTF/Three Y أعلى وZ جنوب.
تُفحص الأبعاد وorigin وpivot والتحويل الفعلي عند الاستيراد، لا اعتماد
التسمية وحدها. حفظ CRS/datum والتحويل خارج GLB عند الحاجة.

## 2. التضاريس والتربة

استيراد heightfield مرخص أو sculpt، طبقات جيولوجية ومجسمات للجروف،
erosion وتشكيل الممرات ومنخفضات الماء؛ احتفظ بمصدر غير مدمر. تنظيف topology
وretopology عند الحاجة، UV وchunk boundaries وLODs وcollision مخصص.
رسم soil masks وvertex paint، وصنع cracks وtracks وfootprints وripples
والحصى والتربة المتراكمة بمقياس حقيقي؛ حماية الطرق والأسطح المتصلة.

## 3. النبات والصخور والماء

بلاد العشب الفردية وclumps، جذور وجذوع وفروع وأوراق، وwind-ready geometry
وLOD/billboard عند الملاءمة. Geometry Nodes وdensity masks تحددان التوزيع
ببذرة، مع instancing وتجميع حسب الأصل؛ bake/realize أو صيغة معلنة للتصدير
بعد تقييم الكلفة. صخور لها أصل ومواضع اتصال وcollision. الماء له ساحل
وقاع وسطح ومراجع waves/foam وunderwater assets؛ لا تفترض تصدير المحاكاة.

## 4. المواد والتصدير

UV، Base Color وNormal وRoughness وMetallic وAO عند الحاجة وmasks؛
خبز العقد الإجرائية وtexture atlases حيث ينفع، وضبط sRGB/linear وnormal
convention. تقييم الدقة والـmips والذاكرة، مع الحفاظ على خامات المصدر.
GLB/GLTF export بمقياس ومحاور وUV ومواد وصور متوافقة؛ تحديد LOD وcollision
عبر أسماء/manifest متفق عليه لا افتراض دعم تلقائي. يحفظ metadata الخاص
بالإصدار والبصمات وحقوق التوزيع.

## 5. التحقق

فتح source/working بأمان، export إلى مرشح جديد، ثم إعادة استيراد في
جلسة Blender نظيفة بدون حفظ فوق المصدر. مقارنة bounds/matrix/UVs/مواد وصور
وعدد أصول وcollision وLOD، وتسجيل الإصدار والخروج والأخطاء. بعد ذلك تحميل
الإصدار نفسه في Environment Lab ومقارنة صور كاميرات وإضاءة ثابتة، مع مراجعة
بشرية. أي نقص أو timeout يوقف الإصدار، ولا يحوَّل إلى نجاح.
