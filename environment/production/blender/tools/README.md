# Blender Tools

أداتا `create_terrain_fixture.py` و`verify_terrain_fixture.py` تنتجان
وتفحصان عينة تضاريس اصطناعية محلية، وليستا خط إنتاج بيئة مكتملًا.

تعملان في Blender منفصل بوضع background، وتكتبان داخل
`environment/exports/candidates/` فقط. استخدمي اسمًا جديدًا لكل محاولة؛
الأداة ترفض استبدال مجلد أو تقرير موجود. لا تنشر ملفات المرشح قبل تحديد
الحقوق؛ مجلد المرشحين مستبعد محليًا من Git.

على هذا الجهاز اكتُشف Blender 5.3.0 في المسار أدناه. الأمر الأول ينشئ
نسخة Blender وGLB وmetadata باسم جديد؛ الثاني يعيد استيراد GLB في جلسة
نظيفة ويفحص bounds والمحاور والمواد وUV وعدد المثلثات والبصمة:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --threads 1 --python-exit-code 1 --python "environment\production\blender\tools\create_terrain_fixture.py" -- --name "terrain-fixture-new"
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --factory-startup --threads 1 --python-exit-code 1 --python "environment\production\blender\tools\verify_terrain_fixture.py" -- --name "terrain-fixture-new"
```

استبدلي الاسم باسم غير مستخدم قبل تشغيل الأوامر يدويًا. النجاح التقني لا
يثبت الواقعية أو collision أو LOD أو المراجعة البصرية أو ترخيص التوزيع.
[خط الإنتاج](../../../docs/BLENDER_PRODUCTION_PIPELINE.md).
