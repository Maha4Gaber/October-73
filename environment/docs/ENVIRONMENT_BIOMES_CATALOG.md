# Biomes, Geographic Variants and Presets

كل الإدخالات التالية **مواصفات غير منفذة وغير معتمدة**. Natural foundation
يصف الأرض والماء والنبات والجو؛ variant يضيف معايير المنطقة وأدلتها؛ built
kit مورد مستقل؛ preset يثبت نسخها وطريقة تركيبها. الأسماء ليست دليلًا على
المظهر التاريخي أو البيئي.

| Foundation | Variants المقترحة | معلمات الاختلاف |
|---|---|---|
| Desert | Sinai، Negev، rocky، mountain، dunes، valleys | الارتفاع والميل والصخر والرمل والرطوبة والنبات والطرق. |
| Agricultural / muddy | irrigated، wet/muddy rural، dry field، mixed sandy soil | التربة والمحاصيل والأخاديد ومصادر الري والرطوبة. |
| Coastal / marine | Mediterranean beach، Red Sea coast، rocky shore، sandy shore، harbor surroundings | عمق وقاع وشاطئ وتكوين صخري ومد وجزر ونبات. |
| Modern urban | modern Egyptian city، port city، dense urban | شبكة الشوارع وكثافة المباني والمواد والبنية. |
| Historic coastal city | طرز تاريخية وساحلية متعددة وفق مصادر | الحقبة والطراز والحجر والجص والميناء وتاريخ التغير. |

أسماء Port Said وSuez وIsmailia وCairo وAlexandria وJerusalem مسميات مرشحة
لـvariants بحثية فقط؛ لا يعني إدراجها اعتماد حدود أو طراز أو رواية تاريخية.
كل variant يملك مصدرًا وتاريخًا وحقوقًا وتصنيف
`VERIFIED`/`INTERPRETED`/`UNVERIFIED` وعدم يقين، ويمنع ادعاء التفاصيل بلا دليل.

## وصفة preset المستقبلية

معرف وإصدار، foundation وvariant وإصداراتهما، تضاريس ومعلمات ومحاور وأصل،
soil/moisture masks، نبات/bounds وبذرة، ماء ومستويات، built kits اختيارية،
إضاءة وجودة، مراجع تراخيص، collision وLOD، شروط تحميل ورفض البيانات الناقصة.
يتثبت المستهلك من كل dependency بدل سحب أحدث نسخة تلقائيًا.

انظر [الصحراء](DESERT_ENVIRONMENT_SPEC.md)،
[الزراعة](AGRICULTURAL_ENVIRONMENT_SPEC.md)،
[الساحل](COASTAL_AND_MARINE_ENVIRONMENT_SPEC.md)،
[العمران الحديث](MODERN_URBAN_ENVIRONMENT_SPEC.md)،
[المدينة التاريخية](HISTORIC_COASTAL_CITY_SPEC.md)،
[الحزم المبنية](BUILT_KITS_SPEC.md).
