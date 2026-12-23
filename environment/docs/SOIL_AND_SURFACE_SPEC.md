# Soil and Surface Detail Specification

## طبقات وخامات

لكل تربة تصنيف ومصدر وعمق تقديري ورطوبة ونطاقات قابلية توزيع ومواد وmask.
كل طبقة تحمل evidence status: `VERIFIED` أو `INTERPRETED` أو `UNVERIFIED`،
ومصدرًا وملاحظة؛ يلزم تاريخ ومرجع لكل بيانات موثقة أو تفسيرية. البيانات
الاصطناعية توسم `UNVERIFIED` ولا تمثل موقعًا جغرافيًا.
الأنواع: fine/coarse sand، clay/wet clay، mud dry/wet، gravel، rocky/dry/
wet/mixed soil، coastal sand وagricultural/fertile/sandy soil، وcompacted
vehicle paths. الطبقات الأرضية بيانات وحجوم/مقاطع حيث يلزم، لا سطوح متراكبة
متطابقة.

حجم التضاريس بالصخور والكثبان والأخاديد geometry؛ displacement مخبوز أو
mesh حيث يؤثر على silhouette وcollision؛ cracks/footprints/tracks/ripples
الثابتة decals أو geometry حسب المسافة، والحبيبات الصغيرة normal/roughness.
المزج يستخدم vertex paint أو masks موثقة، وUV أو إسقاطًا عالميًا يحترم
حواف chunks. [خامات وtextures](MATERIALS_AND_TEXTURES_SPEC.md).

## تفاعلية ومخاطر

رطوبة ثابتة وماء راكد حالتان بصريتان منفصلتان؛ آثار جديدة وتشوه الطين
والعجلات مؤجلة لعقد مستقل. اختبار collision يجب أن يعكس التشوه إذا أصبح
تفاعليًا. لا تُخفي masks متداخلة أو أصولًا ناقصة؛ بيانات مفقودة تعلن.
الانزلاق واحتكاك السيارات يحتاجان نموذجًا واختبارات خاصة مستقبلًا، وليس
تقديرًا من لون السطح.

## Blender وViewer والقبول

تشكيل طبقات على نسخ عمل، رسم masks، baking للخامات الإجرائية، LOD وUV
وحفظ إعدادات tile بالمتر. Viewer يعرض soil فقط وcutaway وdry/wet وblend
وnormal/roughness/tiling. القبول: مصفوفة عينات كل نوع، صحة color space،
اتصال الطريق والتربة، غياب z-fighting بصري عند كاميرات محددة، صور قريبة/
بعيدة، وفحص مواضع cracks/tracks والحقوق وميزانية textures.
