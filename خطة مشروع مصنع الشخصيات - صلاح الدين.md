# خطة المشروع: SALAH EL-DIN: THE UNTOLD GENERATION
## Character Production Factory — Project Plan

الخطة دي هي الوثيقة الرئيسية اللي هتبعتيها إلى **GitHub Copilot** علشان يفهم المشروع بالكامل، ويعرف دوره، والأدوات المستخدمة، وهيكل الملفات، ومراحل التنفيذ، وقواعد الجودة والاعتماد.

---

## 1. تعريف المشروع

إنشاء مصنع إنتاج شخصيات ثلاثية الأبعاد (**3D Character Production Pipeline**) لإنتاج شخصيات لعبة تاريخية تمتد أحداثها من **1948 إلى 2011**.

الهدف هو إنتاج شخصيات واقعية تاريخيًا، قابلة للتحريك والاستخدام داخل اللعبة، مع تقليل وقت الإنتاج اليدوي والاستفادة من أدوات الذكاء الاصطناعي.

> **ملاحظة جوهرية:** المشروع ليس مجرد توليد مجسمات 3D. نحن نبني نظامًا متكاملًا يستطيع إنتاج شخصيات متعددة مع الحفاظ على:
* الدقة التاريخية.
* جودة النماذج ثلاثية الأبعاد.
* قابلية التحريك.
* الأداء داخل اللعبة.
* إمكانية إعادة استخدام المكونات.
* سهولة إضافة شخصيات وفترات جديدة مستقبلًا.

---

## 2. الرؤية الفنية

### 2.1 مستوى الواقعية: `Optimized Realism`
المطلوب:
* ملامح بشرية واقعية.
* نسب جسم طبيعية.
* ملابس بتفاصيل وخامات مقنعة.
* معدات عسكرية واقعية.
* وجوه متنوعة وغير متكررة.
* تفاصيل مناسبة للألعاب، وليست تفاصيل سينمائية تستهلك موارد ضخمة دون فائدة.

### 2.2 نظام الإنتاج: `Hybrid Production`
هنستخدم نظامًا يجمع بين:
* أجسام أساسية قابلة لإعادة الاستخدام.
* رؤوس وملامح متنوعة.
* ملابس مستقلة حسب الحقبة والقوة العسكرية.
* معدات وإكسسوارات قابلة للتبديل.
* شارات ورتب منفصلة عندما تسمح المراجع بذلك.
* شخصيات مستقلة بالكامل عندما تكون الاختلافات كبيرة.

> **مهم:** إعادة استخدام الجسم الأساسي لا تعني إعادة استخدام الزي بين الفترات التاريخية.

---

## 3. نطاق الشخصيات

هنقسم الشخصيات إلى أربع مجموعات رئيسية:

### 3.1 القوات المصرية
![طباعة - هزيمة حرب فلسطين 1948.. أبعد من أسلحة فاسدة](https://images.openai.com/static-rsc-4/MuyKmBzfM8cWD1ZlfXp-HNoeczdRSECy-nePLp7TAWgxRjEwwgWrGTD0c8iszLoUEqwRvETxdHsmsEtTPlAVfZJK-fUe9fjAUq2mDwNMwflhTEU-EFktryZ6w-8ic33r-0_RawPn2eEczuqiFZ70g_tYG1-P80kFI9jGK6gCSKhif9Z7jDxJzKCSKuaRPkjk?purpose=fullsize)
![EGYPT-COUP-OFFICERS](https://images.openai.com/static-rsc-4/1fPdtRjESPmlEZY98ZnNprzpNWZtDw5aewixUDQLKBA4J8LWAjdwQJt8wXv2wj0BsWpNH42aA4quKLAZtsy3lUcF2OuVnkDQTvnq6DTT2CQjAOpf1Oi11eNEnKSlA1o3y5rQtXYJGGcF10qV_1ld5RqFm-AfQI_10uue2bapx6rAP2st8ylpeQbaZ1PDPGgs?purpose=fullsize)
![How Saudi Aramco became the world's biggest oil company | Al Majalla](https://images.openai.com/static-rsc-4/E6YBfZgGcJH_6NCs_v0ValCAEdBv2MisD1N4IagGbwqlOai3vwuVhdnVaZ6ueIdsZLQyZItfl3ictUOpWxv5ftI15CKzniKaSN0NA7wp-xU-pJogwXPqJInT0nu8tK1037NqaJqI-wHU582hZQIDgP66AZcUnrHBUiRuRMUBtZVTXGaXJUW2hlTgCjucnfGy?purpose=fullsize)

تشمل:
* جنود المشاة.
* ضباط الصف.
* الضباط.
* القيادات العسكرية.
* أطقم المركبات.
* أطقم الطيران عند الحاجة.
* المسعفين.
* الاتصالات.
* التخصصات العسكرية الأخرى التي تتطلبها اللعبة.

*يجب أن يكون لكل رتبة وزي ومعدات مراجع مناسبة للفترة التي تظهر فيها.*

### 3.2 القوات الإسرائيلية
![לכבוד יום הולדתו ה-75 של הצבא: בחזרה לסיפור מאחורי הפקודה להקמת צה"ל | את"צ](https://images.openai.com/static-rsc-4/ho8ljRHNnncfT_YDwqtaIfSYIwUImYI4hp1Qxvfmnkb7hM3expioIaSOs0kGI4G3vQc6oJT5eX39jJrbSn6AOiVv7Ns6GmL0fOzySIJzh-kbeQ-Zpp4yixR2pY2bSgTj5odzBQRI3Ynh67oKbVuLUgwEaOUTnILbLcx72-ZOpxl7Kq-I-ix0XI80Jk-w9FTx?purpose=fullsize)
![IDF Reservist](https://images.openai.com/static-rsc-4/QLIJXiLMDOKTE8oMKAsVo882wlqnzuAWFv-ov3dLwR1nzKF92Qd85kiIoUxMOxidpkj8hnpX_oXKyQdHfjjkOcV7B2zCPC6YW7hGozQHvnwOj7BWfgdcgH0EJ-D3QPY-aeGePRZLMEznI3AmktO3086yit5zZk3VcoHgiwYDzlomyUf0MIDnTsOK1XPj0OSx?purpose=fullsize)
![Fearing shortages, Dayan mulled drafting young, old in 1973 war, papers show | The Times of Israel](https://images.openai.com/static-rsc-4/yKcigJwgB9d-m4sk4CH8TrT7JNz36K_DFNFKXKsTpo5l5VpVfZoRDH_5VBw8GAzvEzxcULfdL02ep6swHGe-KoUwTXyyhrVhMGJLuLFXsO8T4AgaEpOptn4Hie6VoZiVtczClzwJiTHVARuqUvSXugvuZuRJzilXyzTEBc5f1NToLhAp5p-TDvxj8mzgBtZ9?purpose=fullsize)

تشمل الشخصيات المطلوبة بحسب الأحداث التاريخية والفترات التي تظهر فيها داخل اللعبة.

### 3.3 القوات البريطانية
![Suez Patrol](https://images.openai.com/static-rsc-4/9xtEysq8sVFPe8FAzLy9zvOHaC0RFF7Dfw1X3_N0JNMMCqoBhIA1sBbTqcsKfEb_4Ppmpxt3buj_PJ_LkSgh1md_H4K2WzGVk8ozxoxxZOu2NXbZuGd0Ry5jG-PsWUT7iBkf_Y3AkemgtDA2AW10UEzfCtSXx_qZeYq5wY_LUvymal2ujpGnkuxHOUY-uBWt?purpose=fullsize)
![THE SUEZ CRISIS (OPERATION MUSKETEER) 1956 | Imperial War Museums](https://images.openai.com/static-rsc-4/K_dIQZtgI9X6xf6cIELDnV0udo_SD6umQUBNKK0aB8cGohKRDUPvmuxNEOhmp_newGGXXVkytBPQ3mzKzphVLn-czW3WdmmacU299iPElMoqRgM6GsV_m_FMFVbEy_kl7MlFkfg9KTsp0-JsPb-n7lR_FvkmKbPZU4IK7ppRJYO0mELQCGStUifym9l-XCaw?purpose=fullsize)
![Troop Inspection](https://images.openai.com/static-rsc-4/3eEQEGQkQ6o_Isobrk_rongbNc56uaPHQfbKC-49kK4M-cpZz3FUrghNsX_bW_f5Xm37Rcvhn2_N7lpL38V7GBxslOCl96HCfDyLsdYSHFttqpHBMRSNn2O8lNed2t_z_ImZI12oB3ZXiAZ9m8bhU94UVwsCH_kedst2v_ganwgZoapmq9211uuMsPaLx9SI?purpose=fullsize)

تُضاف فقط في الفترات والأحداث التي تستدعي ظهورها تاريخيًا.

### 3.4 المدنيون
![Коллекции ранее неизданных фотографий Второй мировой войны](https://images.openai.com/static-rsc-4/8RUieGjAi8ak7df2fJkKS3ozIn_7BAunrx8jW3L7RWRivmolHw44hKyCypOe9GF4I1bvIZiQhZN2rGZWqvJU_2eQlUTmfum7PkbeiMc9KbT1B7TtZd76ZS1rkD_O937UQfok2O8Ub9Hevd-GPoG_nBTbDwrip4OvN7ZrvIt9iPV1nDPHblBYUPyHLALRhZ81?purpose=fullsize)
![11 Vintage Images That Will Make You Wish You Lived in Cairo in the 1960s | Vintage images, Arabian women, Egypt](https://images.openai.com/static-rsc-4/INc3Bi1r8AfQigvjOV-u_q-bRMvS8p13jr5ij4ViR6AQE4KlTbaqfsPy_IyMkPTVsCn1UZf_fCpFfIFpbvlD8WBq-EAMJhGaQ00_rTo8s8RYyIGbYNVVBgNd8IUFQG34VA_GY6rB5t4i7AiPH1EP6RUD4249ZGmtZEPgbrXkqNj-Jk6aFgiXm-XEsb-oFFRF?purpose=fullsize)
![مصر بعيون فرنسية.. 29 صورة تلخص حياة المصريين في فترة السبعينات | صوت الأمة](https://images.openai.com/static-rsc-4/sV9hqQhl3d2p0YAmGxV1p3aBVAprwTeN3yuppRakFgC-OAmQiLPc8cwJFOhhSPFuBRrWxJICWjqGKFCs_EhkpIC758HTUp6WWNe2KZr89YemYfASWwhQY8y7gly6NcyhfCnpUDJY9bZpVV7eJTzXjsCfl_BDCNRW5P0kgB0tmVJf4RDM0GoC5nUQEYZ6dTa2?purpose=fullsize)

تشمل:
* الرجال.
* النساء.
* الأطفال.
* كبار السن.
* أصحاب المهن المختلفة.
* الشخصيات ذات الأدوار الاجتماعية والسردية.

*يجب مراعاة اختلاف الملابس والملامح والبيئة الاجتماعية من فترة لأخرى.*

---

## 4. التقسيم الزمني

سنستخدم الفترات التالية لتنظيم مكتبة الأصول:

| الفترة | نطاق العمل |
| :--- | :--- |
| **1948–1952** | المرحلة الأولى |
| **1952–1956** | التغيرات التالية |
| **1956** | أحداث العدوان الثلاثي |
| **1957–1967** | الفترة السابقة لحرب 1967 |
| **1967–1973** | مرحلة ما قبل حرب أكتوبر |
| **1973** | حرب أكتوبر |
| **1974–1979** | ما بعد الحرب |
| **1980–1989** | الثمانينيات |
| **1990–1999** | التسعينيات |
| **2000–2011** | الفترة الحديثة نسبيًا |

> **قاعدة أساسية:** لا يتم اعتماد زي عسكري أو مدني لفترة كاملة اعتمادًا على صورة واحدة غير موثقة. كل فترة تحتاج إلى مراجعها الخاصة.

---

## 5. الأدوات والتقنيات

* **Meshy AI:**
  ![Turn Photos to 3D Models with Meshy: Image to 3D - Blog - Meshy](https://images.openai.com/static-rsc-4/xUzetCJDPwznYnSLP4bwGCa4HnpXpXJSgeA5JP3h2XUumko2cxZy0Lj-N_qMClI75hRhd3TPppszPGBR6zPUz9FpLvp8Z5vfDUB7wBR5DDHwfJPfblAeyd1br62LOoreVeEm1v0IHj1LXKZ09P3jaGVDqL1aK7TCcSjMYS-6rifufmwrApPbvdi4neqS7FTp?purpose=fullsize)
  * **الدور:** توليد الشخصيات من الصور، وتجربة إنشاء المجسمات، والخامات، ومحاولات تجهيز الـ Rigging (الأداة الأساسية للتوليد الأولي).
* **Blender:**
  ![Do character modeling and rigging for reallusion cc4, cc5 and iclone 8, maya by Sandrabullock09 | Fiverr](https://images.openai.com/static-rsc-4/CyuFClIaohJ7YZkUoUN8CTfmyPMynWjBqbUY-_CqQKML7Dbb8lACIVvaE0Vtlzj7P8DB9G0n5eRY_LvSi3nJXRB8acy7IjfgLtOiyeP2dKv4l-4SS0cMyYWOTguqbXV1jMfPmNdduTm3CLWSrHV3fEHT4y0Mv4hx4t3Ic8m3aB2jGfxqLzu_9Ujt1BRNYEpO?purpose=fullsize)
  * **الدور:** تنظيف المجسمات، فحص الخامات، UV، Rigging، الاختبارات، والتصدير (المحطة الفنية الرئيسية).
* **VS Code + GitHub Copilot:**
  ![Effortlessly Create Mermaid Diagrams with GitHub Copilot | Insight](https://images.openai.com/static-rsc-4/shGXFKlkZ9oH1xfVypJL2KZrDNmv60Ty-xK5CFPVVK1wC-yrVHG90Q6AoocFoq4cpnN2vn1f5vSSAk6chZp98w5MORn9rmSgfU8HXnbMA75rq467sSEo_L-4gpaWQE4005UfhLg0FwznZDox3GKwqlSA99ku41llQGlASMKGG9-ChDAhntJH8Sg8iB0P7uAL?purpose=fullsize)
  * **الدور:** كتابة سكربتات Blender Python، تنظيم الملفات، إنشاء تقارير الفحص، وأتمتة المهام المتكررة (المساعد التقني للتنفيذ).
* **Three.js / React Three Fiber:**
  ![Online Create a 3D RPG Game With THREE.js Course - Nicholas Lever | Reed.co.uk](https://images.openai.com/static-rsc-4/yQ2su_KCFSgHBnU3PkxI5HBKcLgDStlJ2zWJyI9qPbpzBDqPqBnv4QY_JBkfNY8tDtlPHb-LJ6QcvTH2JbFK1olFdlPdufM25I_EKiL-vEOEVXXkD-5bnVQ7nGYSOpAPuBFts_ulGbcdTG4U3Wz666k0UOAFFsSGCKtptXdu-YPxTkrydLT8YXlmkBtA4FXu?purpose=fullsize)
  * **الدور:** اختبار الشخصيات داخل بيئة اللعبة الفعلية (بيئة التسليم والاختبار النهائي).

### 5.1 حدود مسؤولية الأدوات
* **Meshy** ليس مرجعًا تاريخيًا.
* **Blender** مسؤول عن التجهيز والفحص.
* **Copilot** يكتب وينفذ السكربتات المحددة، لكنه لا يستبدل المراجعة الفنية.
* **Three.js** يختبر توافق الأصل مع بيئة اللعبة.

> **تحذير:** لا يجوز اعتبار الشخصية `Game Ready` لمجرد نجاح التوليد أو التصدير.

---

## 6. الميزانية

**20–30 دولارًا شهريًا** (الميزانية المخصصة للأداة المدفوعة المتخصصة).

| الأداة | التكلفة المستهدفة |
| :--- | :--- |
| **Blender** | مجاني |
| **VS Code** | مجاني |
| **GitHub Copilot** | حسب الاشتراك المتاح |
| **Meshy AI** | 20–30 دولارًا كحد أقصى |
| **أدوات إضافية** | لا تُشترى حاليًا |

* لا نشتري اشتراكين متخصصين في نفس الوقت.
* نبدأ بتجربة Meshy المجانية، ونختبر الجودة والتصدير والترخيص قبل الدفع.

---

## 7. هيكل ملفات المشروع

يجب إنشاء المجلد الرئيسي باسم: `SalahEldin_CharacterFactory`

```text
SalahEldin_CharacterFactory/
│
├── PROJECT_BRIEF.md
├── PROJECT_PLAN.md
├── USER_GUIDE.md
├── PROMPT_LIBRARY.md
│
├── project_config/
│   ├── project_settings.json
│   ├── character_schema.json
│   └── naming_rules.md
│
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
│   │
│   └── approved_reference_sheets/
│
├── characters/
│   ├── base_bodies/
│   ├── egyptian/
│   ├── israeli/
│   ├── british/
│   └── civilians/
│
├── blender/
│   ├── scripts/
│   ├── templates/
│   ├── working/
│   └── reports/
│
├── meshy/
│   ├── input_images/
│   ├── generations/
│   ├── approved/
│   └── prompt_logs/
│
├── exports/
│   ├── glb/
│   ├── fbx/
│   └── textures/
│
├── game_tests/
│   ├── viewer/
│   ├── screenshots/
│   └── reports/
│
└── archive/
```

---

## 8. نظام تسمية الشخصيات

كل شخصية لازم يكون لها `Asset ID` ثابت.

* **الصيغة:** `NATION_PERIOD_ROLE_RANK_VARIANT_VERSION`
* **مثال:** `EGY_1948_INFANTRY_PRIVATE_FIELD_A01_v001`

**أمثلة أخرى توضيحية:**
```text
EGY_1948_INFANTRY_PRIVATE_A01_v001
EGY_1948_INFANTRY_OFFICER_A01_v001
ISR_1948_INFANTRY_SOLDIER_A01_v001
GBR_1956_INFANTRY_SOLDIER_A01_v001
CIV_1948_MALE_WORKER_A01_v001
```

> **قواعد صارمة:** 
> * لا يتم تسمية أي شخصية باسم `FINAL` قبل اعتمادها.
> * يجب الاحتفاظ بالإصدارات السابقة وعدم استبدال ملفات المصدر.

---

## 9. نظام التوثيق التاريخي

كل شخصية يجب أن تمتلك بطاقة مواصفات تاريخية:

```yaml
asset_id: EGY_1948_INFANTRY_PRIVATE_A01
period: 1948
nation_or_force: Egyptian
role: Infantry
rank: Private
uniform_reference_status: Verified
headgear_status: Probable
footwear_status: Verified
equipment_status: Probable
insignia_status: Unverified
visual_style: Optimized Realism
pose: A-pose
target_engine: Three.js
target_format: GLB
reference_ids:
  - REF-1948-001
  - REF-1948-002
approval_status: Not Approved
```

### درجات الثقة
| الحالة | المعنى |
| :--- | :--- |
| **Verified** | مدعوم بمرجع موثوق |
| **Probable** | مرجح لكن يحتاج تأكيدًا |
| **Unverified** | غير مؤكد ولا يجوز تقديمه كحقيقة |

*أي تفصيلة غير مؤكدة لا يتم تحويلها إلى حقيقة تاريخية لمجرد أن مولد الذكاء الاصطناعي أنتجها.*

---

## 10. مراحل تنفيذ المشروع

* **Phase 0 — Project Setup:** إنشاء بيئة العمل، المجلدات، ملفات الإعداد، وربط VS Code وBlender *(أول مرحلة نبدأ بها)*.
* **Phase 1 — Historical Research:** جمع المراجع وبناء أول بطاقة مواصفات لجندي مصري من 1948.
* **Phase 2 — First 3D Prototype:** توليد أول شخصية باستخدام Meshy، وتنزيل GLB، وفحصه في Blender.
* **Phase 3 — Blender Processing:** تنظيف المجسم، ضبط الخامات، UV، Rigging، والاختبارات.
* **Phase 4 — Modular System:** بناء نظام الأجسام والملابس والمعدات القابلة لإعادة الاستخدام.
* **Phase 5 — Egyptian Character Library:** إنتاج الجنود والضباط والقيادات والتخصصات المصرية.
* **Phase 6 — Enemy Character Library:** إنتاج الشخصيات الإسرائيلية والبريطانية وفق الفترات التاريخية المناسبة.
* **Phase 7 — Civilian Character Library:** بناء الشخصيات المدنية بمختلف الأعمار والأدوار والفترات.
* **Phase 8 — Optimization & Automation:** تقليل استهلاك الموارد، بناء LOD عند الحاجة، أتمتة الفحوصات، وتجهيز المكتبة للتوسع.
* **Phase 9 — Game Integration:** اختبار الشخصيات داخل Three.js / React Three Fiber واعتماد ملفات التسليم.

---

## 11. أول نموذج تجريبي

![طباعة - هزيمة حرب فلسطين 1948.. أبعد من أسلحة فاسدة](https://images.openai.com/static-rsc-4/MuyKmBzfM8cWD1ZlfXp-HNoeczdRSECy-nePLp7TAWgxRjEwwgWrGTD0c8iszLoUEqwRvETxdHsmsEtTPlAVfZJK-fUe9fjAUq2mDwNMwflhTEU-EFktryZ6w-8ic33r-0_RawPn2eEczuqiFZ70g_tYG1-P80kFI9jGK6gCSKhif9Z7jDxJzKCSKuaRPkjk?purpose=fullsize)

**أول شخصية سننفذها:** جندي مشاة مصري — 1948

**سبب الاختيار:**
* يمثل نقطة البداية الزمنية للمشروع.
* يختبر دقة البحث التاريخي.
* يختبر Image to 3D.
* يختبر معالجة الملابس.
* يختبر الـ Rigging.
* يختبر التصدير إلى GLB.
* يختبر الاستيراد إلى Three.js.

*لن نبدأ بإنتاج عشرات الشخصيات قبل نجاح هذا النموذج.*

---

## 12. معايير الجودة والاعتماد

كل شخصية تمر بالاختبارات التالية:

| الاختبار | شرط الاعتماد |
| :--- | :--- |
| **Historical Accuracy** | التفاصيل موثقة أو موسومة |
| **Geometry** | لا توجد تشوهات مدمرة |
| **Clothing** | الملابس متناسبة مع الجسم |
| **UV** | وجود UV صالح |
| **Materials** | الخامات تعمل دون فقد |
| **Skeleton** | وجود هيكل عظمي حقيقي عند الحاجة للتحريك |
| **Skin Weights** | اختبار التشوهات عند المفاصل |
| **Animation** | اختبار حركة فعلية |
| **GLB Export** | التصدير سليم |
| **Three.js** | الاستيراد والتشغيل سليم |
| **Performance** | مناسب لميزانية اللعبة |
| **Documentation** | بطاقة ومراجع وتقارير موجودة |

> **شرط حاسم:** وجود Armature وحده لا يعني أن الشخصية جاهزة للتحريك. يجب اختبار حركة الذراعين والركبتين والكتفين والجسم والتأكد من عدم انهيار المجسم.

---

## 13. نظام إدارة الإصدارات

كل شخصية تمر بالحالات التالية:
`Draft` ➔ `Under Review` ➔ `Needs Fixes` ➔ `Approved` / `Rejected`

* **Draft:** نموذج أولي.
* **Under Review:** تحت المراجعة.
* **Needs Fixes:** يحتاج إصلاحات.
* **Approved:** معتمد.
* **Rejected:** مرفوض.

*لا يحق لـ Copilot تغيير الحالة إلى `Approved` تلقائيًا.*

---

## 14. قواعد Copilot

Copilot هو مساعد تقني داخل المشروع:

### مسموح له:
* إنشاء سكربتات Blender Python.
* فحص الملفات والمجسمات.
* إنشاء تقارير QC.
* التحقق من البيانات الوصفية.
* تنظيم الملفات والمجلدات.
* اقتراح إصلاحات تقنية.
* إنشاء أدوات متكررة لتوفير الوقت.

### غير مسموح له:
* اختراع تفاصيل تاريخية.
* اعتماد موديل دون فحص.
* حذف الملفات أو استبدالها دون موافقة.
* تعديل تصميم تاريخي معتمد من تلقاء نفسه.
* الادعاء بنجاح Rigging دون اختبار.
* تشغيل أوامر تدميرية دون شرح وموافقة.

*كل مهمة يجب أن تكون محددة، وكل سكربت يجب مراجعته قبل تشغيله.*

---

## 15. خطة أول أسبوع

| اليوم | المهمة | النتيجة |
| :--- | :--- | :--- |
| **1** | إنشاء المجلدات وفتح المشروع في VS Code | بيئة جاهزة |
| **2** | إعداد بطاقة الشخصية | مواصفات أول جندي |
| **3** | جمع المراجع التاريخية | سجل مراجع |
| **4** | اعتماد الصورة المرجعية | صورة إدخال جاهزة |
| **5** | تجربة Meshy | أول مجسم |
| **6** | فحص Blender | تقرير QC |
| **7** | Rigging وتصدير GLB واختبار Three.js | قرار قبول أو إعادة المحاولة |

---

## 16. شروط نجاح المشروع

يُعتبر مصنع الشخصيات ناجحًا عندما نمتلك:
* مكتبة شخصيات منظمة حسب الفترة والقوة والدور والرتبة.
* مراجع تاريخية لكل شخصية.
* نظام Hybrid قابل للتوسع.
* قوالب Blender قابلة لإعادة الاستخدام.
* سكربتات QC موثوقة.
* ملفات GLB مختبرة داخل اللعبة.
* شخصيات قابلة للتحريك عند الحاجة.
* سجلًا لكل إصدار ومحاولة وتكلفة.
* إمكانية إضافة شخصيات جديدة دون إعادة بناء خط الإنتاج من الصفر.

---

## 17. التعليمات الرئيسية الموجهة إلى GitHub Copilot

الجزء التالي هو عقد العمل الخاص بـ Copilot. انسخيه إلى ملف باسم `PROJECT_BRIEF.md` داخل مجلد المشروع:

```markdown
# PROJECT BRIEF — SALAH EL-DIN CHARACTER FACTORY

You are the technical pipeline assistant for the historical 3D game character production project: SALAH EL-DIN: THE UNTOLD GENERATION.

## PROJECT SCOPE

Build a repeatable 3D character production pipeline for a historical game spanning 1948–2011.

Character categories:
- Egyptian military personnel: soldiers, NCOs, officers, commanders, and specialized roles.
- Israeli military personnel, only when historically relevant.
- British military personnel, only when historically relevant.
- Civilians of different ages, genders, professions, and historical periods.

## APPROVED PRODUCTION DECISIONS

- Visual target: Optimized Realism.
- Production method: Hybrid modular character production.
- Main DCC software: Blender.
- AI 3D generation: Meshy AI, subject to quality validation.
- Coding assistant: GitHub Copilot in VS Code.
- Runtime: Three.js / React Three Fiber.
- Primary delivery format: GLB/glTF.
- Historical timeline: 1948–2011.
- Monthly budget target for specialized paid AI tools: 20–30 USD maximum.

## HISTORICAL ACCURACY RULES

1. Never invent uniforms, insignia, ranks, equipment, badges, medals, or historical details.
2. Every character must have a period-specific specification and reference records.
3. Label historical details as Verified, Probable, or Unverified.
4. Never reuse a uniform across different periods without explicit historical evidence.
5. AI-generated images and meshes are not historical evidence.
6. If a detail is uncertain, flag it and wait for approval.

## TECHNICAL RULES

1. Never assume an AI-generated model is game-ready.
2. Inspect mesh geometry, UVs, materials, textures, transforms, and dimensions.
3. Detect real Armature objects and deformation relationships.
4. Never claim a model is rigged merely because an Armature modifier exists.
5. Test skin deformation at shoulders, elbows, hips, knees, and other relevant joints.
6. Export GLB and test it in Blender and Three.js.
7. Keep source, working, and exported files separate.
8. Never overwrite approved assets.
9. Never delete or mass-modify files without explicit approval.
10. Use Windows-compatible instructions and paths.

## COPILOT RESPONSIBILITIES

You may:
- Write Blender Python scripts.
- Inspect scenes and assets.
- Generate QC reports.
- Validate asset metadata.
- Create folder structures and documentation.
- Automate repeatable non-destructive tasks.
- Propose technical repairs.

You must not:
- Invent historical facts.
- Make final artistic or historical approval decisions.
- Delete or overwrite project assets without approval.
- Claim that tests passed unless they were actually performed.
- Run destructive operations without explaining them first.

## PROJECT WORKFLOW

Phase 0: Project setup.
Phase 1: Historical research and character specification.
Phase 2: First 3D prototype.
Phase 3: Blender processing and rigging validation.
Phase 4: Modular character system.
Phase 5: Egyptian character library.
Phase 6: Israeli and British character libraries.
Phase 7: Civilian character library.
Phase 8: Optimization and automation.
Phase 9: Three.js game integration.

## FIRST TASK

Start with Phase 0 only.

Inspect the workspace and report the current state before creating files or running scripts.
```