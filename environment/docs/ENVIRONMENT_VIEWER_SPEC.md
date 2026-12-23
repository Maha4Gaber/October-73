# Environment Lab — Viewer Specification

**منفذ جزئيًا وغير معتمد.** الرابط المحلي أثناء تشغيل الخادم:
`http://127.0.0.1:5183/environment-lab/`. لا يستخدم العارض route أو iframe
أو imports أو assets من اللعبة أو Fayid في التنفيذ الحالي. طلب المستخدم بدء
العارض رغم عدم اكتمال بوابة [العزل](ENVIRONMENT_ISOLATION_SPEC.md)؛ لا يعني
ذلك اجتيازها. الميزات الفعلية وحدودها في
[تقرير أساس العارض](VIEWER_FOUNDATION_REPORT.md)، وما يلي مواصفات مستهدفة.

## البيانات والتحميل

Catalog يختار biome ثم variant ثم preset أو test scene أو أصل منفرد؛
كل اختيار يشير إلى نسخ ثابتة ومسارات نسبية وبصمات وحقوق وعلاقات طبقات.
Loader يتحقق من schema ونسخة وعقد المسارات، ويظهر تقدمًا واسم أصل فاشلًا
وسبب الفشل. يمنع مسارات خارج الجذر؛ لا يستخدم أصول اللعبة كبديل.
تبديل البيئة يلغي الطلبات القديمة ويمنع استجابات متأخرة ويحرر geometry،
materials، textures، listeners وGPU بعد انتهاء المراجع المشتركة.

## الكاميرات والتحكم

| الكاميرا | السلوك والاختبار |
|---|---|
| First person | حركة ونظر مستقلان؛ أخذ ارتفاع الأرض وcollision؛ مؤشر خطأ عند غياب أرض؛ إلغاء pointer lock وclear inputs عند التبديل. |
| Third person | كاميرا تتبع هدفًا تجريديًا، تتحرك معه وتراعي obstacle camera؛ ليست متحكم اللعبة أو نموذج إنسان واقعي مصنوعًا من primitives. |
| Top-down | منظور رأسي مع pan/zoom وbounds وطبقات وchunks. |
| Free/orbit | دوران وpan وzoom حول هدف قابل للإعادة؛ لا تتطلب حركة اللاعب. |

تدعم الواجهة الفأرة ولوحة المفاتيح واللمس، وتحدد focus وpointer capture
ورسالة فشل التقاط الفأرة وبديل السحب. زر reset camera يعيد موضعًا معلومًا؛
التبديل يحتفظ بهدف مفهوم ويزيل أحداث النمط السابق. اختبار الماء يحول حالة
فوق/تحت ويتيح الصعود؛ انظر [الماء](WATER_AND_UNDERWATER_SPEC.md).

## الواجهة

- قوائم biome وvariant وasset وpreset وtest scene، ومعلومات الاسم والإصدار
  والمصدر والوحدة والبذرة وحقوق الاستخدام وحالة التحميل والأخطاء.
- طبقات مستقلة: terrain، geology، soil، surface، rocks، vegetation، trees،
  grass، water، underwater، roads، buildings، built kits، atmosphere.
- عروض full، terrain، soil، geology، vegetation، water، underwater،
  material samples، cutaway وasset inspection. يعرض cutaway هندسة مقطع
  حقيقية؛ إخفاء terrain وحده لا يكشف طبقة محجوبة تلقائيًا.
- Material inspector: اختيار وتبديل ومقارنة dry/wet، roughness وnormal
  intensity وtexture tiling وblend/mask وdisplacement visualization.
- Debug: wireframe، chunk boundaries، LOD، elevation، slope، collision،
  vegetation density، asset bounds، loading، draw calls وtriangles والذاكرة
  التقديرية وframe time. إظهار مصدر كل قيمة وقيود قياسها.
- reset environment settings يعيد القيم المعتمدة دون تغيير ملفات الأصل.

## القبول المستقبلي

اختبار كل نمط وقائمة وطبقة، تبديل سريع أثناء التحميل، أصل مفقود وschema
غير مدعومة، مسار غير مسموح، منفذ مشغول، WebGL غير متاح، لمس ولوحة مفاتيح،
دخول وخروج الماء، والتخلص من الموارد على تكرار التحميل. التحقق من requests
يثبت أن الأصول من المكتبة وحدها. لا يدعي توفر لعبة أو عرض عامل قبل القياس.
