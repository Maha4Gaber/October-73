# Environment Library Structure

**الحالة:** مجلدات تنظيمية ووثائق فقط. المجلدات الخالية لا تنقلها Git وحدها؛
أي ملفات README داخلها مؤشرات تنظيمية وليست أصولًا.

```text
environment\
  README.md
  docs\
  core\                    عقود ومسؤوليات Core مستقبلية
  contracts\               schemas وعقود مستقبلية، لا تنفيذ الآن
  viewer\                  تطبيق المعاينة المستقل مستقبلًا
  library\
    biomes\
    variants\
    presets\
    components\
  production\
    blender\
      sources\
      working\
      tools\
    terrain\ geology\ soil\ surface\ materials\ textures\
    vegetation\ rocks\ water\ atmosphere\ roads\
    built-kits\
      urban\ historic\ airport\ military\ harbor\ industrial\
  data\
    raw\
    processed\
  catalog\
  exports\
    candidates\
    releases\
  previews\
  tests\
    fixtures\
    visual\
    performance\
  provenance\
    licenses\
```

`library` يصف التركيبات القابلة لإعادة الاستخدام. `production` يحتفظ
بمصادرها ونسخ عملها؛ `data` للبيانات الخام والمشتقات؛ `catalog` لفهارس
الإصدارات؛ `exports` لمرشح وإصدار منفصلين؛ `previews` للأدلة البصرية؛
`tests` لبيانات ونتائج التحقق المستقبلية؛ `provenance` للحقوق والأصل.

الطرق وbuilt kits أنظمة قابلة للتركيب وليست biomes. ملفات `package.json`
والـlockfile وVite وTypeScript وخادم Viewer المحتملة موصوفة فقط؛ لم تُنشأ.
يُحدد موضع النسخة النهائية للموارد العامة بعد نجاح بوابة العزل.

قواعد Git الحالية تستبعد بعض أنواع الملفات الخام، بينما `.blend` و`.glb`
ليسا LFS تلقائيًا. لا تعتمد على Git وحده لنقل الملفات الكبيرة أو المستبعدة؛
وثّق قائمة النقل والبصمات والحقوق، واحصل على موافقة قبل تغيير أي إعداد.
