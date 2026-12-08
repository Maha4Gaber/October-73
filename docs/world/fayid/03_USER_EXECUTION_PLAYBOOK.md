03 — USER EXECUTION PLAYBOOK

FAYID AIR BASE — COPILOT WORKFLOW

SALAH EL-DIN: THE UNTOLD GENERATION

Document type: User Operating Guide & Copilot Prompt Library
Environment: Windows 11 + VS Code + GitHub Copilot
Shell: CMD
Purpose: تنفيذ المخطط الهندسي على مراحل مع مراجعة المستخدم واعتماد كل مرحلة.

---

1. طريقة استخدام الملفات الثلاثة

احفظي المستندات الثلاثة في مجلد التوثيق الخاص بالمشروع:

"docs/world/fayid/"

الأسماء:

- "01_COPILOT_INSTRUCTIONS.md"
- "02_FAYID_AIR_BASE_MASTERPLAN.md"
- "03_USER_EXECUTION_PLAYBOOK.md"

داخل VS Code افتحي المشروع الحالي، وتأكدي أن Copilot يستطيع قراءة هذه الملفات.

لا ترسلي أمر تنفيذ شاملًا من أول مرة.

سنستخدم نظام مراحل:

1. فحص المشروع.
2. مراجعة المراجع التاريخية.
3. اعتماد المخطط.
4. بناء Greybox.
5. مراجعة المقاسات والحركة.
6. بناء المباني.
7. بناء الداخل والخارج.
8. إضافة الشخصيات.
9. إضافة التفاصيل والمؤثرات.
10. اختبار التكامل والأداء.

كل مرحلة لها أمر مستقل، وتقرير تسليم مستقل.

---

2. مسؤولياتك أنتِ ومسؤوليات Copilot

مسؤولياتك

أنتِ صاحبة القرار الفني النهائي.

تقومين بـ:

- مراجعة نتائج Copilot.
- تشغيل المشروع محليًا.
- تجربة الخريطة من منظور اللاعب.
- مراجعة الصور واللقطات.
- اعتماد المقاسات والشكل العام.
- تحديد ما يحتاج تعديلًا.
- الموافقة على الانتقال للمرحلة التالية.
- الاحتفاظ بنسخة احتياطية عند نقاط التسليم المهمة.

لا تحتاجين إلى كتابة كود يدويًا إلا إذا أردتِ ذلك.

مسؤوليات Copilot

Copilot مسؤول عن:

- قراءة المشروع.
- تحليل البنية الحالية.
- اقتراح التعديلات.
- كتابة الكود.
- إنشاء المكونات.
- إعداد البيانات.
- بناء المباني والبيئة.
- دمج العناصر.
- إصلاح الأخطاء.
- تشغيل الاختبارات المتاحة.
- إعداد تقارير التنفيذ.

Copilot لا يملك صلاحية اتخاذ قرارات حذف أو إعادة بناء غير معتمدة.

---

3. تجهيز المشروع قبل البداية

الخطوة 1 — فتح المشروع

1. افتحي VS Code.
2. اختاري مجلد المشروع الحالي.
3. تأكدي أنك تفتحين المشروع الذي يحتوي على عالم سيناء الحالي.
4. لا تنشئي مشروعًا جديدًا.
5. لا تنقلي الملفات من مكانها.

الخطوة 2 — التأكد من Git

افتحي Terminal داخل VS Code، واختاري CMD وليس PowerShell أو Bash.

نفذي:

git status

ثم:

git branch --show-current

ثم:

git log -1 --oneline

احتفظي بالنتائج.

إذا كانت هناك تغييرات غير محفوظة أو ملفات غير متتبعة، لا تنفذي تنظيفًا أو حذفًا. راجعيها أولًا.

الخطوة 3 — إنشاء نقطة استعادة

بعد التأكد أن الحالة الحالية مفهومة ومحفوظة، أنشئي نقطة Git مناسبة وفق نظام المشروع.

إذا كان العمل الحالي نظيفًا:

git add .
git commit -m "checkpoint before Fayid airbase masterplan"

إذا لم يكن العمل نظيفًا، لا تستخدمي الأمر السابق بشكل أعمى. احفظي تعديلاتك بالطريقة المناسبة أولًا.

الخطوة 4 — التأكد من وجود المستندات

تأكدي من وجود الملفات الثلاثة داخل:

"docs/world/fayid/"

لا تبدئي التنفيذ قبل أن يستطيع Copilot قراءتها.

---

4. PHASE 0 — فحص المشروع

الهدف: فهم المشروع الحالي قبل لمس الكود.

الأمر الأول الذي ترسلينه إلى Copilot

انسخي النص التالي:

We are starting the Fayid Air Base environment redesign.

Read these documents completely:

1. docs/world/fayid/01_COPILOT_INSTRUCTIONS.md
2. docs/world/fayid/02_FAYID_AIR_BASE_MASTERPLAN.md
3. docs/world/fayid/03_USER_EXECUTION_PLAYBOOK.md

Your first task is a read-only technical audit.

Do not modify any source code.
Do not create or delete project files.
Do not install packages.
Do not move existing world regions.
Do not replace the current map.
Do not rebuild the project.

Inspect the existing repository and report:

1. Project architecture.
2. Current world/map implementation.
3. Existing Sinai map and western extension.
4. Coordinate system and world scale.
5. Terrain implementation.
6. Camera and player movement.
7. Collision and interaction systems.
8. Scene loading architecture.
9. Existing 3D assets and materials.
10. Existing NPC and animation systems.
11. Existing asset loading strategy.
12. Existing performance optimization.
13. Current project commands and scripts.
14. Any conflict with the Fayid masterplan.
15. Recommended integration architecture.
16. Exact files that would need changes.
17. Risks of modifying existing systems.

Create:

docs/world/fayid/FAYID_TECHNICAL_AUDIT.md

The report must distinguish confirmed findings from assumptions.

Do not implement anything.

Stop after delivering the report and wait for approval.

ما الذي تفعلينه أنتِ؟

1. انتظري حتى ينتهي Copilot.
2. افتحي "FAYID_TECHNICAL_AUDIT.md".
3. راجعي هل فهم أن عالم سيناء الحالي يجب أن يظل موجودًا.
4. راجعي هل حدد نظام الإحداثيات الحقيقي.
5. راجعي هل حدد مكان إضافة فايد داخل المشروع.
6. تأكدي أنه لم يغير ملفات المشروع.

ما الذي ترسلينه لي للمراجعة؟

- تقرير "FAYID_TECHNICAL_AUDIT.md".
- أي صور أو مخطط أخرجه Copilot.
- أي تعارض قال إنه وجده.

لا تنتقلي إلى المرحلة التالية قبل اعتماد التقرير.

---

5. PHASE 1 — مراجعة التخطيط والتاريخ

الهدف: التأكد من أن تصميم القاعدة قابل للتنفيذ ولا يتعارض مع المرجع الجغرافي أو بنية اللعبة.

أمر Copilot

Review the technical audit and the Fayid Air Base masterplan.

Do not modify the game environment yet.

Prepare a spatial validation report.

Validate:

1. Whether the proposed 1200m x 900m planning envelope can fit into the existing world.
2. Whether the proposed coordinate convention can be integrated safely.
3. Whether the current project uses meters or another scale.
4. Whether the proposed building footprints are appropriate for the existing world scale.
5. Whether runway, taxiway, apron, roads, and service areas can be represented coherently.
6. Whether the proposed zones need to be repositioned.
7. Whether there are terrain conflicts.
8. Whether the map can support Scene 01 and Scene 02.
9. Whether the proposed layout creates performance risks.

Create:

docs/world/fayid/FAYID_SPATIAL_VALIDATION.md

For every proposed change, provide:
- Current proposal.
- Detected issue.
- Recommended adjustment.
- Reason.
- Impact on the existing world.

Do not change the source code.
Do not treat proposed coordinates as historical facts.

Stop and wait for approval.

ما الذي تراجعينه؟

- هل الخريطة تتناسب مع حجم العالم الحالي؟
- هل المدرج والممرات منطقيان؟
- هل المباني متباعدة بما يكفي؟
- هل يوجد مكان كافٍ للسيارات والشخصيات؟
- هل منطقة الإدارة مناسبة للمشهد الأول؟
- هل توجد طرق تربط كل المناطق؟

إذا وجدتِ أن Copilot يريد نقل أجزاء من سيناء أو تعديل مقياس العالم، أوقفيه واطلبي تفسيرًا قبل الموافقة.

---

6. PHASE 2 — إنشاء المخطط الرمادي Greybox

الهدف: بناء الهيكل المكاني الكامل قبل أي تفاصيل جمالية.

في هذه المرحلة نريد خريطة يمكن التجول فيها، وليست خريطة نهائية.

العناصر المطلوبة

- حدود القاعدة.
- المدرج.
- Taxiway.
- Aircraft apron.
- الطرق الداخلية.
- منطقة القيادة.
- الحظيرة.
- الورشة.
- الاتصالات.
- المخزن.
- الإقامة.
- الطعام.
- العيادة.
- التحكم الجوي.
- الوقود.
- البوابة.
- الحراسة.
- مواقف السيارات.

استخدمي أشكالًا مؤقتة واضحة لتمثيل المباني، لكن بأبعاد صحيحة.

أمر Copilot

Implement PHASE 2: Fayid Air Base Greybox.

Read the approved technical audit and spatial validation report.

Use the approved layout and coordinate mapping.

Create the complete compact airbase spatial layout.

Requirements:

1. Preserve the existing world.
2. Do not delete the Sinai environment.
3. Do not rebuild existing terrain systems.
4. Implement the airbase as a modular region.
5. Create the runway representation.
6. Create the taxiway and aircraft apron.
7. Create the internal vehicle roads.
8. Create all ten principal facility footprints.
9. Create the main entrance and guard post.
10. Create the perimeter representation.
11. Create vehicle parking.
12. Create the personnel area.
13. Use temporary greybox geometry only.
14. Add unique IDs to all facilities.
15. Use a data-driven layout if compatible with the existing architecture.
16. Keep coordinates configurable.
17. Add collision only where required for testing.
18. Ensure the player can walk through the main administration zone.
19. Ensure roads connect logically.
20. Do not add detailed textures, furniture, NPC populations, or final assets yet.

Create or update:

- FAYID_MASTERPLAN.md
- FAYID_BUILDING_REGISTER.md
- FAYID_TECHNICAL_ARCHITECTURE.md

Provide a complete list of changed files.

Run the existing project checks.

Do not claim that the map works unless it has been tested.

Stop after the greybox is ready.
Wait for user approval.

ما الذي تفعلينه؟

1. شغلي المشروع من VS Code.
2. استخدمي أمر التشغيل الموجود في "package.json".
3. لا تفترضي اسم الأمر قبل مراجعة Scripts.
4. افتحي المشهد داخل اللعبة.
5. تحركي حول القاعدة.
6. تأكدي من أن المباني ليست متلاصقة.
7. تأكدي من وجود طرق واضحة.
8. شاهدي الخريطة من أعلى إن كان المشروع يدعم ذلك.
9. التقطي صورًا من عدة اتجاهات.

لقطات الشاشة المطلوبة

- لقطة جوية كاملة.
- لقطة من منطقة المدرج.
- لقطة من منطقة الحظائر.
- لقطة من منطقة الإدارة.
- لقطة من منطقة الأفراد.
- لقطة من البوابة.
- لقطة من مستوى عين اللاعب.

لا تعتمدي هذه المرحلة بناءً على لقطة واحدة فقط.

---

7. PHASE 3 — مراجعة هندسة الخريطة

لا تطلبي تفاصيل المباني قبل اعتماد الـGreybox.

أمر المراجعة

Perform a geometry and navigation review of the current Fayid greybox.

Do not add visual detail.

Check:

1. Building spacing.
2. Road connectivity.
3. Runway/taxiway/apron relationships.
4. Vehicle turning areas.
5. Pedestrian access.
6. Player walking distances.
7. Building proportions.
8. Human-scale references.
9. Camera sightlines.
10. Map readability.
11. Collision problems.
12. Terrain intersections.

Generate a report with:
- Issue ID.
- Location.
- Screenshot or coordinates.
- Severity.
- Suggested fix.
- Whether the issue blocks approval.

Do not change the layout until the user approves the report.

ما الذي تفعلينه؟

اختبري بنفسك:

- هل تقدري تمشي من البوابة إلى الإدارة؟
- هل الطريق واضح؟
- هل المسافة بين الإدارة والحظيرة منطقية؟
- هل المطار يبدو واسعًا بما يكفي؟
- هل يمكن رؤية المدرج دون أن يصبح المشهد فارغًا؟
- هل المباني لها أحجام مختلفة؟
- هل تشعرين أن المكان مطار وليس معسكرًا عاديًا؟

بعد المراجعة، ارسلي الملاحظات إلى Copilot لتعديلها.

---

8. PHASE 4 — بناء المباني الخارجية

بعد اعتماد الـGreybox نبدأ بناء كل مبنى.

لا تطلبي بناء العشرة مرة واحدة.

الترتيب:

1. مبنى القيادة.
2. مبنى الاتصالات.
3. الحظيرة.
4. ورشة الصيانة.
5. المخزن.
6. التحكم الجوي.
7. الإقامة.
8. صالة الطعام.
9. العيادة.
10. منطقة الوقود.

أمر Copilot لكل مبنى

انسخي القالب وغيري اسم المبنى:

Implement the exterior architecture for [BUILDING_ID].

Read the building specification in:

docs/world/fayid/02_FAYID_AIR_BASE_MASTERPLAN.md

Requirements:

- Preserve the approved greybox position.
- Preserve the approved footprint unless a correction is approved.
- Create a distinct architectural silhouette.
- Add realistic wall thickness or visible wall depth.
- Create roof geometry.
- Create doors and windows.
- Add frames and structural details.
- Use period-appropriate materials.
- Add restrained weathering.
- Ensure correct human scale.
- Ensure collision is appropriate.
- Create a simplified distant representation if supported.
- Keep the building modular and reusable.
- Do not add modern architectural features.
- Do not invent historically specific details without evidence.

Update the building register.

Provide screenshots from:
1. Front.
2. Side.
3. Rear.
4. Three-quarter view.
5. Player eye level.

Run project checks.

Do not start the next building until this one is reviewed.

دورك

لكل مبنى:

- قارني الشكل بالمرجع البصري.
- راجعي ارتفاعه.
- راجعي حجمه مقارنة بالشخصيات.
- راجعي الأبواب والنوافذ.
- تأكدي من عدم وجود عناصر حديثة.
- اطلبي تعديل المبنى قبل الانتقال لغيره.

---

9. PHASE 5 — بناء الداخل والأثاث

ابدئي بالمباني التي يحتاج اللاعب دخولها.

الأولوية:

1. مبنى القيادة.
2. الاتصالات.
3. الحظيرة.
4. الورشة.
5. المباني الأخرى حسب الحاجة.

أمر Copilot

Implement the interior of [BUILDING_ID].

Use the approved exterior architecture.

Requirements:

1. Interior dimensions must fit inside the building footprint.
2. Room layout must be logically connected.
3. Doors must connect to actual rooms.
4. Interior walls must have appropriate thickness.
5. Add period-appropriate furniture and props.
6. Ensure the player can navigate without clipping.
7. Add collision.
8. Add appropriate lighting.
9. Avoid modern office equipment.
10. Avoid decorative clutter without functional purpose.
11. Reuse existing asset systems.
12. Optimize repeated props.

Provide:
- Interior layout.
- Room list.
- Prop list.
- Screenshot from each room.
- Collision test result.

Do not modify other buildings.

ما الذي تراجعينه؟

- هل الأبواب تؤدي إلى أماكن فعلية؟
- هل الأثاث بحجم صحيح؟
- هل يمكن التحرك داخل الغرف؟
- هل الإضاءة مناسبة؟
- هل المبنى يبدو مستخدمًا؟
- هل توجد تفاصيل كثيرة بلا وظيفة؟

---

10. PHASE 6 — الطرق والأرض والخامات

هذه المرحلة مهمة جدًا لأن مشكلة البيئة الحالية الأساسية كانت في الأرض المتكررة والفراغ البصري.

أمر Copilot

Implement the final ground and surface material system for Fayid Air Base.

Preserve approved geometry and building placement.

Create distinct surface treatments for:

1. Runway.
2. Taxiway.
3. Aircraft apron.
4. Vehicle roads.
5. Compacted earth.
6. Loose sand.
7. Gravel.
8. Building foundations.
9. Personnel courtyards.
10. Maintenance areas.

Requirements:

- Remove obvious repetitive ground patterns.
- Avoid regular repeated vegetation grids.
- Use controlled colour and roughness variation.
- Add subtle tire marks where appropriate.
- Add concrete joints where appropriate.
- Add restrained cracks and wear.
- Avoid making the base look abandoned.
- Avoid grass in inappropriate operational surfaces.
- Keep material performance reasonable.
- Reuse textures when licensing permits.

Update FAYID_ASSET_REGISTER.md.

Provide close-up and wide-angle screenshots.
Do not change building positions.

دورك

راجعي الأرض في:

- لقطة قريبة.
- لقطة من ارتفاع اللاعب.
- لقطة جوية.
- لقطة من مسافة بعيدة.

تأكدي أن الخامات لا تتكرر بشكل واضح، وأن كل منطقة لها أرضية مناسبة لوظيفتها.

---

11. PHASE 7 — الشخصيات والحركة

ابدئي بالشخصيات القريبة التي تخدم المشاهد.

الترتيب

1. صلاح.
2. محمود.
3. فوزي.
4. مشغل اللاسلكي.
5. الضباط والجنود القريبون.
6. الفنيون.
7. الشخصيات البعيدة.

أمر Copilot

Implement the Fayid NPC population system using the existing project architecture.

Do not introduce a new NPC framework without approval.

Target visual population: approximately 35–50 people across the compact base.

Create three detail tiers:

L0: interactive characters.
L1: nearby ambient characters.
L2: distant background characters.

Requirements:

- Role-based configuration.
- Reusable models.
- Controlled visual variation.
- Correct human scale.
- Period-appropriate clothing after reference review.
- Idle animations.
- Walking.
- Turning.
- Talking.
- Working.
- Sitting.
- Using radio equipment.
- Carrying objects where appropriate.
- Distance-based detail reduction where supported.

Do not duplicate identical characters visibly close together.

Do not assign historical identities to fictional NPCs.

Create FAYID_NPC_PLAN.md.

Report the actual maximum visible NPC count and performance measurements.

دورك

اختبري:

- هل الشخصيات تتحرك بطريقة طبيعية؟
- هل هناك شخصيات متطابقة بجانب بعضها؟
- هل الشخصيات تتحرك عبر المباني؟
- هل يوجد NPC يقف في طريق اللاعب؟
- هل حركات الانتظار متكررة بصورة ملحوظة؟
- هل الشخصيات البعيدة تؤثر على الأداء؟

---

12. PHASE 8 — المركبات والطائرات

أمر Copilot

Implement the approved period-compatible vehicle assets.

Start with the player jeep.

Requirements:

- Correct human scale.
- Exterior model.
- Interior cockpit.
- Seats.
- Steering wheel.
- Dashboard.
- Doors.
- Wheels.
- Collision.
- Enter and exit interaction.
- First-person camera integration.
- Appropriate sound hooks.

Do not select a modern SUV.

Do not invent a historical vehicle identity.

For aircraft, do not implement any model until the aircraft research record has been reviewed and approved.

Update the asset register with source and license information.

دورك

- راجعي شكل العربية من الخارج.
- راجعي المقصورة.
- اختبري الدخول والخروج.
- اختبري الكاميرا.
- اختبري التصادم.
- تأكدي من أن العربية لا تطفو أو تدخل في الأرض.

---

13. PHASE 9 — الإضاءة والأصوات والبيئة

أمر Copilot

Implement the final Fayid Air Base visual and audio atmosphere.

Requirements:

- Natural daylight.
- Appropriate sky.
- Subtle atmospheric haze.
- Realistic shadows.
- Controlled dust.
- Period-compatible ambient audio.
- Wind.
- Distant vehicle ambience.
- Footsteps.
- Building ambience.
- Radio ambience where relevant.
- No heroic music by default.
- No exaggerated cinematic effects.

Use the existing audio and lighting architecture.

Do not introduce new audio packages without approval.

Keep all audio assets licensed or original.

Provide screenshots and a short QA report.

دورك

اختبري الإضاءة في ظروف المشهد المعتمدة.

راجعي:

- وضوح المباني.
- شكل السماء.
- كثافة الضباب.
- لون الأرض.
- الظلال.
- مستوى الصوت.
- توازن الأصوات.

---

14. PHASE 10 — ربط المطار بالمشهد الأول

بعد اعتماد البيئة:

Integrate the approved Fayid Air Base environment with Scene 01 — The Wait.

Preserve the existing Scene 01 narrative and approved player route.

Place the player jeep in the approved vehicle staging area.

Integrate:
- Administration building.
- Nearby soldiers.
- Communications presence.
- Waiting area.
- Approved player waypoints.
- Scene-specific interactions.

Do not introduce Scene 02 attack events.

Do not modify the story dialogue without approval.

Test the full Scene 01 player experience.

Provide a report with screenshots and issues.

اختبارك

- ابدئي المشهد من البداية.
- راجعي مكان العربية.
- اخرجي منها.
- تحركي إلى الجنود.
- تحدثي معهم.
- زوري المنطقة المحددة.
- عودي إلى العربية.
- تأكدي أن كل شيء متصل ومفهوم.

---

15. PHASE 11 — الاستعداد للمشهد الثاني

لا ننشئ نسخة جديدة من المطار.

نستخدم نفس البيئة ونضيف حالات مختلفة.

Prepare the approved Fayid Air Base environment for Scene 02 — The First Shock.

Do not create a duplicate airport.

Use scene state changes for:

- NPC behavior.
- Character positions where approved.
- Ambient audio.
- Radio state.
- Dust and environmental effects.
- Scene interactions.
- Mission objective state.

Do not create unsupported historical attack details.

Do not add combat mechanics.

Do not introduce the fictional commander before the story design is approved.

The scene ends when Salah begins searching for his fictional commander.

Prepare an integration report only.
Do not implement the full scene until separately approved.

---

16. طريقة إرسال الملاحظات إلى Copilot

لا ترسلي ملاحظات عامة مثل:

"المبنى مش حلو."

استخدمي قالبًا محددًا:

Review correction request:

Asset ID:
[BUILDING OR OBJECT ID]

Problem:
[Describe the exact visual or functional issue]

Current behavior:
[What currently happens]

Expected result:
[What should happen]

Constraints:
- Preserve approved position.
- Preserve approved scale unless specified.
- Preserve other approved assets.
- Do not modify unr