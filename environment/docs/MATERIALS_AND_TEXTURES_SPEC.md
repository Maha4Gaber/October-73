# Materials and Textures Specification

مواد PBR لكل أصل لها معرف وإصدار ومصدر وحقوق ومقياس texture بالمتر وUV
وأقنعة ومتطلبات profile. Base Color في sRGB؛ Normal وRoughness وMetallic
وAO وmasks بيانات خطية. توثق normal convention، وUV channels والتكرار،
والمساحات الرطبة والجافة، ومصدر كل صورة ودقتها وحجمها.

## خامات الرمل ومساحات المعاينة

لا تستخدم معاينة البيئة خرائط رمل جاهزة أو مأخوذة من مشروع آخر. تُنشأ
خرائط الرمل والتربة من عقد Blender إجرائية قابلة للتحرير، مع حفظ ملف
`.blend` المصدر وخرائط PNG المخبوزة وseed ومقياس التكرار وبصمات الملفات.
ملفات خارجية مرخصة محفوظة للأرشفة لا تعد موادًا مستخدمة في Viewer.
معاينة الخامات تبدأ بأرض تشخيصية 2048×2048 متر مقسمة إلى قطع 1024 متر؛
هذا مقياس اختبار افتراضي وليس بيانات موقع حقيقية أو اعتمادًا إنتاجيًا.

Blender: عقد قابلة للتحرير في مصدر محفوظ، ثم bake للـprocedural noise،
vertex paint والـdisplacement الذي لا ينتقل كخامة GLB؛ تفاصيل silhouette
تُحوّل لهندسة. تستخدم atlases عند إثبات أنها تقلل التكلفة دون تلف UVs
أو خلط تراخيص. لا يفترض دعم shader أو texture format دون فحص glTF والعارض.

Viewer: عينة مادة مع tiling، تبديل الخرائط، normal intensity وroughness،
dry/wet وblend/mask وdisplacement visualization، مع إمكانية إعادة الضبط.
يفحص الاختبار color spaces وUV وtextures المفقودة ومقارنة الإضاءة بين
Blender وViewer؛ الاختلافات المرئية لا تختزل إلى تطابق رقمي دون سياق.
الذاكرة تعتمد صيغة GPU وmips لا حجم الملف المضغوط فقط؛ تسجل تقديراتها
وحدودها وفق [الأداء](PERFORMANCE_AND_LOD_SPEC.md).
