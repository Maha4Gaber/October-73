# Shared Systems — Production Contracts

جميع الأنظمة **جديدة ومقترحة وغير منفذة**. الجدول مواصفة هندسية لا وصف
قدرة تشغيلية. مدخل كل نظام يتضمن ID/version وبصمات ومقياسًا وحقوقًا؛ ويعلن
الناتج dependencies وإصدار العقد والأخطاء. تقاس الميزانيات على مشهد وجهاز
موثقين، لا تُعتبر الحدود المقترحة نتائج. أي فشل أو مدخل ناقص يمنع القبول.

في عمود الإنتاج/العرض، `B` يعني مهمة Blender أو بياناته، و`V` يعني فحص
Environment Lab المستقل. عمود الاختبار يحدد طريقة وشرط قبول أوليًا ومخاطر
الأداء/الفشل؛ الأرقام المشتركة في
[خطة القبول](TESTING_AND_ACCEPTANCE_CRITERIA.md).

| النظام والوظيفة؛ مدخل → ناتج | B الإنتاج / V العرض | الاختبار والقبول والأداء والفشل |
|---|---|---|
| 1 Terrain Geometry: ارتفاع ومقاسات → mesh/chunks | B sculpt وتقسيم؛ V full/wireframe | مقارنة heights وbounds وحواف؛ يجب احترام seam budget؛ راقب triangles؛ غياب مدخل خطأ. |
| 2 Heightfields: raster/NoData → samples ومثلثات صالحة | B import محفوظ؛ V elevation | عينات معلومة وNoData لا تنشئ أرضًا؛ تحقق byte size؛ راقب الذاكرة؛ CRS مجهول يُعلن. |
| 3 Mesh Landforms: sculpt/مرجع → جروف وكهوف | B meshes وUV؛ V cutaway/bounds | فحص normals وcollision وحدودها؛ راقب triangles؛ الأسطح المتدلية لا تُختزل إلى heightfield. |
| 4 Geology: أنواع/طبقات → strata ومقاطع | B layers/rock؛ V geology/section | مصدر الطبقة وحدودها واتصالها؛ راقب حجم meshes؛ بيانات مجهولة UNVERIFIED. |
| 5 Soil Composition: أصناف/عمق/moisture → طبقات وmasks | B paint/bake؛ V soil/cutaway | ثبات masks والانتقال وعدم z-fighting؛ راقب الذاكرة؛ تصنيف مفقود يمنع الاعتماد. |
| 6 PBR Materials: خرائط/معاملات → مادة | B nodes/bake؛ V material inspector | UV وsRGB/linear وصور مطابقة؛ راقب textures؛ ملف ناقص فشل. |
| 7 Material Blending: masks ومواد → مزيج سطح | B vertex paint/masks؛ V blend channels | أوزان متسقة وحواف ولقطات؛ راقب samplers؛ mask مفقودة لا تستبدل بصمت. |
| 8 Texture Tiling: UV/مقياس متر → نمط بلا تكرار مفاجئ | B UV؛ V tiling grid | فحص scale وحواف وشريط عينة؛ راقب aliasing/mips؛ UV غير صالحة فشل. |
| 9 Normal/Roughness: صور خطية → تفاصيل ضوء | B bake وconvention؛ V channels | ألوان خطية واتجاه normal وتباين roughness؛ راقب ذاكرة؛ انعكاس قناة غير موثق فشل. |
| 10 Displacement: height/mask → هندسة أو bake | B subdivide/bake؛ V displacement | bounds وcollision مطابقان عند التأثير الهندسي؛ راقب vertices؛ غير المدعوم يُعلن. |
| 11 Decals: material وموقع → أثر سطحي | B author/bake؛ V عزل الأثر | إسقاط وحدود وz-fighting من زوايا؛ راقب draw calls؛ مورد مفقود فشل. |
| 12 Surface Detail: paths/seed → cracks/tracks/ripples | B نحت/decals؛ V close-up | مواضع اتصال وحماية أسطح ولقطات؛ راقب كثافة؛ لا تُدعى آثار تفاعلية. |
| 13 Vegetation Placement: seed/masks/مناخ → transforms | B Geometry Nodes؛ V density | ثبات seed واستثناءات وميل؛ راقب instances؛ missing mask فشل. |
| 14 Grass: blades/clumps/density → غطاء | B أصل وLODs؛ V grass/wind | تنوع وموسم وLOD وظلال؛ راقب fill rate؛ كثافة زائدة تقلل بإعداد معلن. |
| 15 Trees: trunk/branches/leaves → instances/LODs | B نمو/pivot/LOD؛ V isolated | جذور واتصال وsilhouette؛ راقب triangles/shadows؛ فقد texture فشل. |
| 16 Rocks/Instancing: أصول/جيولوجيا → مجموعات صخور | B sculpt/LOD؛ V bounds | فحص ارتفاع/دفن وتوزيع؛ راقب instance batches؛ أرض ناقصة خطأ. |
| 17 Water: polygon/level/depth → surface/shore | B surface/bottom؛ V water/depth | اتصال shoreline/holes وprofiles؛ راقب transparency؛ لا تختلق depth. |
| 18 Underwater: surface/camera/depth → حالة وإضاءة | B قاع وassets؛ V دخول/خروج | hysteresis وظهور القاع/الضباب؛ راقب shaders؛ surface غير متاح خطأ. |
| 19 Roads: centerline/grade/class → mesh/collision | B corridor وتصريف؛ V slope/swept path | قياس عرض/ميل/انعطاف لكل فئة؛ راقب mesh؛ خلوص غير متحقق يمنع قيادة. |
| 20 Collision: visual/shape → سطح تصادم | B collision منفصل؛ V collision overlay | مقارنات ray/network و≤ 2 cm في fixture؛ راقب ذاكرة؛ نقص التصادم يمنع المشي. |
| 21 LOD: mesh/distance → مستويات | B نسخ منفصلة؛ V LOD colors | انتقال بلا cracks أو flicker وhysteresis؛ راقب triangles؛ مستوى مفقود يظهر. |
| 22 Chunking: bounds/samples → قطع وجيران | B تقسيم/export؛ V boundaries | تطابق حواف وmetadata؛ راقب أحجام القطع؛ chunk مفقود يعلن. |
| 23 Culling: camera/bounds → مجموعة مرئية | B bounds دقيقة؛ V bounds/debug | لا اختفاء أصل داخل frustum؛ قارن draw calls؛ bounds غير صالحة فشل. |
| 24 Streaming: manifest/focus → موارد محملة | B exports chunked؛ V loading | إلغاء وتبديل وفشل/ترتيب طلبات؛ راقب latency/ذاكرة؛ أخطاء الشبكة صريحة. |
| 25 Weather: preset/time → حالات بيئية | B عناصر مرجعية؛ V profiles | اختبار كل preset وحدود الأداء؛ لا تدعي بيانات رصد؛ ملف ناقص خطأ. |
| 26 Wind: اتجاه/شدة/seed → استجابة نبات/غبار | B wind-ready geometry؛ V control | seed ثابت وحدود الحركة؛ راقب CPU/GPU؛ مدخل غير صالح فشل. |
| 27 Dust: wind/density → جسيمات | B أصل أو texture مرخص؛ V toggle | حد جسيمات وظهور/إخفاء؛ راقب fill rate؛ غياب asset يظهر. |
| 28 Lighting: preset/time → إضاءة/ظلال | B reference lights؛ V day/night | صور بكاميرا/exposure ثابتين ومراجعة؛ راقب ظلال؛ لا تغير renderer اللعبة. |
| 29 Audio Hooks: أحداث بيئية → واجهة بيانات | B metadata فقط؛ V إشارة اختبار مستقبلية | عقد أحداث وحالة تعطيل؛ راقب عدد الأحداث؛ غياب صوت لا يزعم تشغيله. |
| 30 Asset Catalog: IDs/metadata → فهرس إصدارات | B تسجيل export؛ V قائمة/info | schema/حقوق/bounds/dependencies؛ راقب وقت الفهرسة؛ تكرار ID/version خطأ. |
| 31 Versioning: نسخة/بصمة → release مجمد | B export مرشح؛ V يعرض النسخة | لا تغيير محتوى النسخة ولا تحديث المستهلك آليًا؛ راقب حجم التخزين؛ mismatch فشل. |
| 32 Export Validation: source/GLB → تقرير | B reimport نظيف؛ V تحميل مستقل | تحقق bounds/UV/material/image/collision والحقوق؛ راقب زمن التحميل؛ timeout ليس نجاحًا. |

اعتماد نظام يحتاج حالات اختبار خاصة ومراجعة بصرية وحقوقًا وإثبات عزل؛
المصفوفة لا تمنح إذنًا ببدء التنفيذ أو تثبت جاهزية أي نظام.
