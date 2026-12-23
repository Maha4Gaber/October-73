# Environment Library — Master Production Plan

**الحالة:** الخطة مسودة غير معتمدة. يوجد أساس Viewer تجريبي غير مكتمل؛
نتائجه وحدوده في [تقريره](VIEWER_FOUNDATION_REPORT.md). لم يبدأ إنتاج
بيئة أو Sprint للعبة أو الشخصية. [الفهرس](../README.md).

## الهدف والملكية

إنتاج مكتبة بيئات مستقلة وقابلة لإعادة الاستخدام، ببيانات موثقة ونسخ محفوظة،
وعارض Environment Lab منفصل. المكتبة تملك الإنتاج والإصدار؛ يملك أي مستهلك
مستقبلي تركيب الخريطة وموقعها. لا تستورد المكتبة اللعبة أو Fayid أو Maps.
التكامل اختياري ويتطلب موافقة منفصلة.

## مكونات المنتج المخطط

1. **Foundation:** عقود بيانات وإحداثيات وأصول وحقوق وإصدارات وعزل.
2. **Environment Lab:** تحميل مستقل وأربع كاميرات وطبقات وفحص خامات وDebug.
3. **Natural foundations:** تضاريس وجيولوجيا وتربة وتفاصيل ونبات وصخور وماء
   وجو؛ وليست مجرد سطح مستوٍ مع texture.
4. **Built kits:** طرق ومدن وعمران تاريخي ومطارات وقواعد وموانئ وصناعة؛
   تختارها presets ولا تعتبر biomes طبيعية.
5. **Geographic variants:** خصائص منطقة وأدلتها فوق الأساس المشترك، لا نسخة
   مستقلة من كل نظام. الأسماء الجغرافية ليست دليلًا على الدقة.
6. **Production/release:** Blender وبيانات مصدر وGLB والتحقق والأداء والتوثيق.

## دورة إنتاج كل أصل أو بيئة مستقبلًا

مواصفة ومراجع مؤرخة → مراجعة الحقوق → حفظ المصدر → نسخة عمل → إنتاج هندسي
ومواد وLOD وcollision → تصدير مرشح غير مدمر → إعادة استيراد → معاينة مستقلة
بكاميرات ثابتة → اختبارات جودة وأداء → مراجعة بشرية → إصدار مجمد وmetadata.
الفشل يوقف ما يعتمد عليه؛ لا تُستبدل النسخ المعتمدة أو تُخفى أخطاء التحميل.

## أسس التصميم

- تضاريس ارتفاعية فعلية مع meshes إضافية للجروف والتكوينات المتدلية.
- جيولوجيا وتربة وماء وطرق لها تمثيل هندسي وبيانات واضحة، وليست ألوانًا فقط.
- طرق السيارات تتبع سطحًا وcollision حقيقيين، مع مقاطع وميل وخلوص وانعطاف
  قابلة للقياس؛ المؤشرات الأولية في [مواصفة الطرق](ROADS_AND_VEHICLE_SURFACES_SPEC.md).
- توزيع نباتي يعتمد البذرة والارتفاع والميل والتربة والرطوبة والاستثناءات.
- مياه تتضمن قاعًا وانتقال كاميرا وسطحًا؛ الفيزياء التفاعلية منفصلة ومؤجلة.
- التعديلات التفاعلية للأقدام والعجلات لا تُخلط مع التفاصيل الثابتة المخبوزة.
- مصادر تاريخية وحقوق وتصنيفات `VERIFIED` و`INTERPRETED` و`UNVERIFIED`
  إلزامية قبل الادعاءات أو النشر؛ انظر [السياسة](LICENSING_AND_PROVENANCE_POLICY.md).

## خريطة المواصفات

- [المعمارية](ENVIRONMENT_ARCHITECTURE.md)، [المجلدات](ENVIRONMENT_LIBRARY_STRUCTURE.md)،
  [العزل](ENVIRONMENT_ISOLATION_SPEC.md)، [الأنظمة المشتركة](SHARED_SYSTEMS_SPEC.md).
- [الكتالوج والأنواع](ENVIRONMENT_BIOMES_CATALOG.md):
  [الصحراء](DESERT_ENVIRONMENT_SPEC.md)، [الزراعة والطين](AGRICULTURAL_ENVIRONMENT_SPEC.md)،
  [الساحل والبحر](COASTAL_AND_MARINE_ENVIRONMENT_SPEC.md)،
  [المدينة الحديثة](MODERN_URBAN_ENVIRONMENT_SPEC.md)،
  [المدينة الساحلية التاريخية](HISTORIC_COASTAL_CITY_SPEC.md).
- [التضاريس](TERRAIN_AND_GEOLOGY_SPEC.md)، [التربة](SOIL_AND_SURFACE_SPEC.md)،
  [النبات](VEGETATION_AND_GRASS_SPEC.md)، [الماء](WATER_AND_UNDERWATER_SPEC.md)،
  [الخامات](MATERIALS_AND_TEXTURES_SPEC.md)، [الحزم المبنية](BUILT_KITS_SPEC.md).
- [Blender](BLENDER_PRODUCTION_PIPELINE.md)، [Viewer](ENVIRONMENT_VIEWER_SPEC.md)،
  [الأصول والإصدارات](ASSET_CATALOG_AND_VERSIONING.md)،
  [الأداء](PERFORMANCE_AND_LOD_SPEC.md)، [القبول](TESTING_AND_ACCEPTANCE_CRITERIA.md).

## الاعتماد والتقدم

[خارطة المراحل](ENVIRONMENT_ROADMAP.md) تصف مراحل مقترحة لا Sprints مصرحًا بها.
كل مرحلة تحتاج طلبًا صريحًا ومدخلات واختبارات ومراجعة واعتمادًا منفصلًا. لا
يبدأ مشروع الخرائط أو الشخصية أو أي مرحلة أخرى تلقائيًا. [القرارات المفتوحة](ENVIRONMENT_RISKS_AND_OPEN_DECISIONS.md).
