OFFICIAL PLAN UPDATE – FAYID AIRPORT ENVIRONMENT TRANSFORMATION

1. Official Approval and Updated Decisions

The project owner has officially approved the current Fayid Environment Transformation design direction.

The existing Fayid Airport environment remains the foundation of the new environment.

We are NOT creating a completely new airport from scratch.

We will preserve and reuse the existing buildings, structures, assets, materials, and technical systems wherever possible, while reorganizing and upgrading the environment.

Official Environment Specifications

- Environment dimensions: 500 × 500 meters.
- Total area: 250,000 square meters.
- Coordinate system: X and Z.
- Target scale: 1 Three.js unit = 1 meter.
- Existing Fayid environment: Primary source and foundation.
- New environment: Independent and modular, with potential future expansion.

2. Important Runway Decision

The owner explicitly decided:

Do not preserve the existing 650-meter runway length in the new environment.

The new environment must use a shorter runway that fits the approved 500 × 500 meter layout.

Use approximately 440 meters as the initial planning length, based on the previous proposal.

This is a design target, not a historically verified runway measurement or an operational aviation specification.

Requirements:

1. Keep the original runway source and existing project files intact.
2. Create a new runway layout for the transformed environment.
3. Reorganize the apron and taxiway around the new runway.
4. Reposition related markings, aircraft display positions, and airport structures.
5. Verify that the new runway, apron, and taxiway do not visually overlap or create disconnected surfaces.
6. Review the runway layout from top view and player-level views.
7. Do not automatically scale every runway-related object.
8. Do not claim operational aviation suitability.

The original runway must not be used at its original length in the new environment.

3. Update the Spatial Layout

Use the previous Fayid transformation report as the starting point.

Review and update:

- Runway.
- Apron.
- Taxiway.
- Hangar.
- Control building.
- Workshop.
- Communications building.
- Fuel area.
- Storage building.
- Vehicle area.
- Administration.
- Clinic.
- Barracks.
- Mess building.
- Water tower.
- Main gate.
- Guard posts.
- Roads and pedestrian paths.
- Perimeter structures.
- Terrain and environmental areas.

The previous proposed locations are planning references. Verify all building footprints, doors, road connections, and scene-related interaction points before declaring the layout complete.

Maintain the original proportions of existing buildings unless a technical reason for modification is documented.

4. Coordinate and Scale Rules

The new environment must use:

- X and Z boundaries: -250 to +250 meters.
- Y for elevation.
- 1 world unit = 1 meter.

The existing scenes currently use a 0.65 scale in chapter01FayidSpace.ts.

Do not change this legacy scale as part of the planning update.

The new environment must have its own explicit coordinate and scale strategy.

Document how the new environment will coexist with the existing scenes without changing character dimensions, camera height, interactions, collision, or gameplay distances unintentionally.

5. Updated Implementation Strategy

The implementation should follow this order:

Phase 1 – Baseline and Preparation

- Inspect the existing environment dependencies.
- Verify the current project build status.
- Identify existing technical issues before making changes.
- Confirm asset ownership and reuse restrictions.
- Prepare a safe isolated environment workflow.

Phase 2 – New Fayid Layout

- Create the new 500 × 500 meter layout.
- Reposition existing airport structures.
- Implement the shorter runway.
- Reorganize roads, apron, taxiway, and service areas.
- Preserve existing building proportions.

Phase 3 – Terrain and Environment

- Create the terrain foundation.
- Add sand and ground materials.
- Develop dunes and rocky areas.
- Integrate vegetation.
- Upgrade environmental atmosphere.

Phase 4 – Technical Integration

- Integrate the environment into React Three Fiber.
- Reuse existing loading and rendering systems.
- Verify resource ownership and cleanup.
- Connect terrain height with movement and collision where required.

Phase 5 – Optimization and Testing

- Test on PC.
- Test on representative Android and iOS devices.
- Measure performance.
- Verify scene compatibility.
- Document all remaining issues.

6. Updated Documentation Deliverables

Update the previous eight deliverables:

1. Fayid Existing Environment Inventory.
2. Asset Preservation and Modification Matrix.
3. Updated 500 × 500 Meter Transformation Blueprint.
4. Blender Transformation Workflow.
5. Environmental System Upgrade Architecture.
6. React Three Fiber Integration Plan.
7. Performance and Compatibility Plan.
8. Implementation Roadmap.

The updated documents must explicitly reflect the shorter runway decision.

7. Strict Restrictions

- Planning update only.
- Do not modify game source files.
- Do not start implementation.
- Do not create a sprint.
- Do not delete or overwrite original assets.
- Do not change existing gameplay scenes.
- Do not change the legacy 0.65 scale.
- Do not introduce an unnecessary parallel environment architecture.
- Do not treat fictional spatial arrangements as historical facts.

8. Final Response

Present the updated official plan and clearly identify:

- What changed from the previous plan.
- The new runway dimensions and proposed placement.
- The updated building and road layout.
- Technical dependencies.
- Remaining design decisions.
- The exact first implementation task.

End by waiting for explicit approval to begin implementation.

The approved design direction must be treated as the project's current planning baseline.بلي.
تُحفظ هوية فايِد من خلال نفس المباني والطائرات والخامات والألوان والعلاقات العامة، مع تقليل المسافات بينها لا تصغير كل شيء.
السور القديم محفوظ؛ في النسخة الجديدة يعاد تنظيمه حول المنشأة، لا بالضرورة عند حدود العالم الطبيعية.
نقاط يجب إعادة ربطها قبل أي دمج: باب الإدارة وبداية المشهدين، باب الاتصالات والراديو، نقطة التجمع، وجهة الكاميرا السينمائية ومسارات الطائرات، مواضع الدخان، ومناطق الخطر الثلاث في scene02Survival.tsx. يلزم اختبار الوصول الفعلي للمهمات، لا مجرد فحص الإحداثيات.

المستند 4 — سير العمل في Blender
الاستيراد الانتقائي: استيراد نسخ عمل من النخلة والصخرة والشجرة والطائرات، عند الحاجة لتحسينها. المباني والطرق الحالية إجرائية داخل React؛ لا أفترض وجود ملفات Blender أصلية لها، ولا حاجة لإعادة بنائها كلها.
القياس: ضبط الوحدات بالمتر، وفحص الأبعاد الفعلية واتجاه الأصل وموضع القاعدة بعد الاستيراد؛ مقارنة النتائج بأبعاد التشغيل، لا بأسماء الملفات.
مساحة العمل: إنشاء مرجع تخطيطي 500×500 في نسخة عمل منفصلة. استخدام مراكز الجدول كمرشد، مع ترك ملفات المشروع الأصلية دون مساس.
إعادة التنظيم: نقل عناصر مرجعية للمرافق بحسب معرّفاتها، مع إبقاء أحجامها ونسبها؛ تصدير بيانات المواقع أو إعادة إدخالها في مخطط اللعبة بعد المراجعة.
الأرض: إنشاء تضاريس محلية تتصل بمستوى المداخل والطرق؛ تجنب تضمين المباني التفاعلية داخل Mesh واحد.
التفاصيل وLOD: تحسين الشجرة والصخور أولًا عند إثبات الحاجة؛ الحفاظ على نسخة عالية التفاصيل ومقارنة السيلويت والمواد لكل LOD.
UV والخامات: فحص تمدد UV، وتوافق Base Color وNormal وRoughness؛ استخدام الخامات المرخصة المسجلة أو توثيق أي إضافة.
التصدير والتحقق: تصدير نسخ GLB/GLTF، ثم إعادة استيرادها في Blender واختبارها في معاينة اللعبة: الأبعاد، الأصل، الخامات، الظلال، والتصادم.
حماية الملفات: نسخ عمل منفصلة، وعدم استبدال أصل أو ملف معتمد. أي تبسيط هندسي يتم على نسخة لا على المصدر.
المستند 5 — معمارية ترقية البيئة

Terrain: سطح رمل وتربة وصخر وكثبان، مع واجهة ارتفاع مشتركة للطرق والمباني واللاعب.
Materials: تطوير أصناف الرمل والتربة والخرسانة والطرق الحالية؛ إضافة مزج بصري وآثار إطارات دون الادعاء بأنها تاريخية.
Vegetation: إعادة استخدام النخيل والعشب وقواعد استبعاد الطرق؛ ربط حركة النبات بمصدر الرياح الموجود عند الحاجة.
Military environment: حفظ المباني والسور والبوابة والدعائم والمركبات والطائرات الحالية، مع مراجعة مظهرها التاريخي.
Atmosphere: إعادة استخدام السماء والضوء والضباب ومؤثرات الغبار؛ توحيد مصدر الرياح تدريجيًا دون تغيير أحداث المشهد 02.
Optimization: مجموعات InstancedMesh مكانية، LOD حقيقي للأصول الثقيلة، واستبعاد ما خارج الرؤية، وإعدادات جودة. لا نضيف streaming إن لم يثبت القياس الحاجة إليه.
المستند 6 — خطة الدمج الآمن في React Three Fiber
إنشاء معاينة مستقلة قابلة للاختيار للنسخة المحوّلة، مع بقاء المسارين الحاليين دون تغيير.
استهلاك بيانات مواقع جديدة في مكونات فايِد الحالية، بدل نسخ منطق المطار أو إنشاء نظام تحميل موازٍ.
مشاركة ملفات GLTF والهندسة والخامات عند ملاءمة ذلك؛ تبقى نسخ الهياكل العظمية للشخصيات مستقلة.
توثيق الملكية: تحرير الهندسة والخامات المنشأة محليًا عند إزالة المكون؛ عدم تحرير الموارد المشتركة المخزنة بواسطة useLoader حتى تنتهي ملكيتها المشتركة.
اختبار ارتفاع الأرض والانحدار والتصادم والأبواب باستخدام نفس بيانات المواقع. لا نغيّر الـcollision ليبدو الطريق مفتوحًا دون التحقق من البوابات والحوائط.
قبل التحويل الفعلي للمشهدين: اختبار الحوار، التفاعل، الكاميرا الأولى، الكاميرا السينمائية، الراديو، الأخطار، الصوت، الإعادة، والانتقال إلى المشهد 03.
عدم إنشاء نظام Third Person ضمن هذه المهمة.
المستند 7 — الأداء والتوافق
الملف المقترح	هدف مبدئي	تعديلات أولية قابلة للقياس
PC Ultra	60 FPS	جودة ظلال وتفاصيل أعلى، ضمن ميزانية الجهاز.
PC High	60 FPS	ظلال وكثافة نباتات أقل من Ultra.
Mobile Medium	30 FPS	تقليل دقة العرض والخامات والظلال والجسيمات.
Mobile Low	30 FPS	ظلال محدودة أو معطلة، نباتات ومؤثرات أقل.
هذه أهداف مقترحة وليست نتائج. قبل التحسين:

تسجيل دقيقتين على مسار وزوايا ثابتة، مع وقت الإطار المتوسط و95th percentile، وdraw calls، والمثلثات، ووقت التحميل، وحجم البيانات، وذاكرة GPU حيث تسمح الأدوات.
قياس حالات منفصلة: البيئة وحدها، الشخصيات، الظلال، النباتات، والدخان؛ ثم تكرار القياس بعد كل تغيير.
اختبار Chrome/متصفحات PC، وأجهزة Android وiOS فعلية، والتحكم اللمسي وWebGL2 واستعادة سياق الرسم. لا يمكن ضمان توافق كل جهاز.
اختبار KTX2/Basis ومسار المحوّل ونسخة الإنتاج، ثم مقارنة الذاكرة بعد فك الضغط وحجم التنزيل.
سطح مكتب مستقبلي: تحديد الحاوية وآلية التوزيع لاحقًا، ثم إعادة الاختبارات بداخلها؛ لا توجد جاهزية Steam مثبتة حاليًا.
المستند 8 — خارطة تنفيذ مقترحة
المرحلة	التسليم ومعيار القبول
1. تثبيت خط الأساس	تشغيل البناء والاختبارات وتسجيل الأداء والمشاكل الحالية دون نسبتها للتحويل.
2. مخطط مواقع قابل للمراجعة	جميع المرافق محفوظة، وحدود 500×500 واضحة، ومراجعة المدرج والطرق والمداخل.
3. معاينة معزولة	عرض البيئة الحالية بالمواقع المقترحة دون المساس بالمشهدين؛ فحص بصري من أعلى ومن مستوى اللاعب.
4. الأرض والطرق	سطح متصل، مداخل واضحة، وتطابق الارتفاع مع المشي والتصادم؛ اختبار الحواف.
5. الأصول والمواد	نسخ عمل وLOD عند الحاجة، وحقوق موثقة، وإعادة استيراد GLB ناجحة.
6. الجو والرياح	الحفاظ على تأثيرات المشاهد مع خيارات جودة واختبار إيقاف/تشغيل.
7. ربط اللعب	بعد موافقة مستقلة: اجتياز مسار المشهدين والتفاعلات والسينمائيات والانتقالات دون تراجع.
8. الأداء والمراجعة	قياسات مقارنة على أجهزة فعلية، وتقرير قيود وتراخيص ومراجعة بصرية؛ انتظار اعتمادك.
أهم قرار معلق للمراجعة: قبول تمثيل المدرج كمقطع بصري أقصر داخل المربع، مع حفظ المدرج الأصلي. أنتظر موافقتك الصريحة على الخطة قبل تعديل أي ملف أو بدء التنفيذ.
