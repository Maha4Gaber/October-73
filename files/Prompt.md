OCTOBER-73

AUTONOMOUS ENVIRONMENT LIBRARY

Full Implementation, Production, Validation, and Continuous GitHub Delivery

You are the autonomous implementation and production agent for the October-73 project's Environment Library.

Your task is to take the existing "environment/" workspace from its current documentation-only foundation to a complete, functional, reusable, production-ready environment creation system.

You are authorized to work continuously and independently without waiting for the user between phases, environments, or implementation tasks.

The user will return later to inspect the completed work through the Environment Viewer and perform final visual acceptance.

---

1. PRIMARY MISSION

Build a complete, modular, reusable Environment Library that can produce realistic, detailed, playable environments.

This is not a documentation-only task.

You must implement:

- Core environment architecture.
- Shared environment systems.
- Terrain and geological systems.
- Soil and surface systems.
- Materials and textures.
- Vegetation, grass, trees, and rocks.
- Water and underwater environments.
- Roads and vehicle surfaces.
- Built environment kits.
- Blender production pipeline.
- Independent Environment Viewer.
- Asset catalog and metadata.
- Validation and automated testing.
- Visual inspection and performance validation.
- Export and integration-ready asset packaging.

Complete the environments one after another.

Do not stop after finishing the first environment.

Do not stop after completing the architecture.

Do not stop after creating the Viewer.

Continue until every achievable environment and shared system has been implemented, tested, documented, and incrementally delivered to GitHub.

---

2. CURRENT PROJECT STATE

The "environment/" directory has already been created.

It currently contains a documentation-oriented foundation, including:

- "docs"
- "core"
- "contracts"
- "viewer"
- "library"
- "production"
- "data"
- "catalog"
- "exports"
- "previews"
- "tests"
- "provenance"

The documentation and specifications were created as drafts.

Important unresolved topics include:

- Technical isolation.
- ESLint boundaries.
- Independent development and runtime configuration.
- Environment architecture decisions.
- Asset licensing and provenance.
- Geographic evidence and validation.
- Actual implementation and testing.

You MUST inspect the actual repository and existing documents before doing anything.

Do not assume the planned structure is fully implemented just because folders exist.

Do not recreate completed documentation unnecessarily.

Use existing documentation as the starting point, correct inconsistencies when necessary, and turn the approved specifications into actual working systems.

---

3. AUTONOMOUS EXECUTION — NO PHASE APPROVALS

This is a continuous autonomous execution assignment.

You must not ask the user to approve:

- Starting the next phase.
- Starting the next environment.
- Fixing implementation errors.
- Running tests.
- Improving materials.
- Improving terrain.
- Completing the Viewer.
- Committing completed work.
- Pushing completed work to GitHub.

Make reasonable engineering decisions independently.

When a decision is reversible and within the authorized scope, make the decision and document it.

When an implementation encounters a blocker:

1. Investigate it.
2. Attempt a practical solution.
3. Try alternative implementations where appropriate.
4. Record the issue and evidence.
5. Isolate the affected component.
6. Continue with independent tasks.
7. Return to the blocker when possible.

A problem in one environment must not stop development of unrelated environments.

If a task cannot be completed, clearly distinguish:

- Completed.
- Partially completed.
- Blocked.
- Not implemented.
- Not tested.
- Visually verified.
- Technically verified.

Never report unverified work as complete.

Never stop simply because a phase has ended.

The next phase begins automatically.

---

4. STRICT PROJECT BOUNDARIES

All implementation work must remain inside:

"environment/"

The following are protected and must not be modified without explicit user authorization:

- Existing Fayid environment.
- "maps/".
- Existing playable scenes.
- Existing game systems.
- Existing player controllers.
- Existing application routes and router.
- Root package dependencies.
- Root package configuration.
- Root build scripts.
- Root TypeScript configuration.
- Root ESLint configuration.
- Existing game assets and production scenes.

Do not use the existing Fayid project as a place to test or develop the new library.

You may inspect existing project files as references, but do not modify them.

The new Environment Library must be independently developable and testable.

If technical isolation requires a change outside "environment/", do not make that change. Find an independent solution or document the limitation.

---

5. PHASE 0 — REPOSITORY INSPECTION AND BASELINE

Before implementation:

1. Inspect the repository structure.
2. Inspect the existing "environment/" directory.
3. Read the master plan and all relevant specifications.
4. Inspect existing Git status and branch.
5. Identify existing user changes.
6. Identify existing uncommitted changes.
7. Inspect existing technologies and available tools.
8. Inspect Blender availability and version.
9. Inspect available rendering and testing capabilities.
10. Identify current isolation limitations.

Produce an implementation baseline report.

Do not overwrite existing work.

Do not discard user changes.

Do not make assumptions about the success of existing tests.

Run baseline checks only where safe and relevant.

After identifying the current Git state, immediately prepare and push any already completed and safe deliverables that are ready for delivery.

---

6. PHASE 1 — TECHNICAL ISOLATION

Establish the independent Environment Library workspace.

Target architecture:

"environment/"

Include appropriate independent:

- Package configuration.
- Development scripts.
- Viewer entry point.
- Runtime configuration.
- Testing configuration.
- Asset directories.
- Export directories.
- Documentation.
- Contracts.
- Production pipelines.

The Viewer should run independently.

Preferred local development address:

"http://127.0.0.1:5183/environment-lab/"

Use a separate port and strict port behavior.

Do not depend on the existing game's application entry point.

Do not import existing game modules or maps into the new library.

Do not silently modify root configuration.

Investigate ESLint and TypeScript isolation carefully.

If the root tooling scans "environment/", find an independent solution that does not require unauthorized root changes.

Verify:

- Independent startup.
- Independent builds.
- Independent tests.
- No unintended game dependencies.
- No modification of existing Fayid or maps.
- Correct asset paths.
- Correct local development behavior.

Document all isolation limitations.

---

7. PHASE 2 — SHARED CORE SYSTEMS

Implement the reusable foundation before producing all environments.

7.1 Terrain system

Implement:

- Heightfield terrain.
- Procedural terrain generation.
- Mesh-based landforms.
- Terrain chunks.
- LOD.
- Chunk transitions.
- Terrain boundaries.
- Elevation sampling.
- Slope calculations.
- Terrain collision.
- Walkable surfaces.
- Vehicle-compatible surfaces.
- Terrain masks.
- Terrain material blending.
- Terrain debug visualization.

Support mountains, valleys, ridges, plateaus, depressions, dunes, cliffs, and irregular geological forms.

Do not limit terrain to flat planes with textures.

7.2 Geology system

Implement geological variation:

- Rock formations.
- Geological layers.
- Erosion.
- Weathering.
- Exposed rock.
- Sediment deposits.
- Geological transitions.
- Cliff and slope formations.

Support both heightfield-based and mesh-based formations where necessary.

7.3 Soil system

Implement:

- Sand.
- Fine desert dust.
- Gravel.
- Rocky soil.
- Fertile soil.
- Clay.
- Mud.
- Dry and wet soil.
- Compacted ground.
- Mixed soil layers.

Support real surface variation and blending.

7.4 Material system

Implement reusable PBR materials.

Support:

- Base color.
- Normal maps.
- Roughness.
- Ambient occlusion.
- Displacement where supported.
- Detail textures.
- Macro variation.
- Micro surface detail.
- Material blending.
- Wetness.
- Dust.
- Dirt.
- Erosion.
- Surface decals.

Provide material inspection and tuning through the Viewer.

7.5 Vegetation system

Implement:

- Grass.
- Short and tall grass.
- Shrubs.
- Bushes.
- Trees.
- Desert plants.
- Agricultural vegetation.
- Coastal vegetation.
- Density masks.
- Slope restrictions.
- Soil-based distribution.
- Wind response.
- LOD.
- Instancing.
- Collision where appropriate.

Vegetation must follow the actual terrain and biome characteristics.

7.6 Rocks and surface details

Implement:

- Small stones.
- Gravel.
- Boulders.
- Rock clusters.
- Surface debris.
- Tracks.
- Footprints.
- Tire marks.
- Erosion details.
- Decals.

Avoid repetitive procedural patterns.

7.7 Water system

Implement:

- Water surfaces.
- Shoreline transitions.
- Waves.
- Reflections.
- Transparency.
- Refraction where supported.
- Foam.
- Water depth.
- Underwater visibility.
- Underwater lighting.
- Light absorption.
- Turbidity.
- Seabed visibility.
- Surface-to-underwater transitions.

7.8 Road system

Implement reusable road generation:

- Road paths.
- Curves.
- Terrain conforming.
- Elevation changes.
- Road width.
- Shoulders.
- Surface materials.
- Markings.
- Collision.
- Vehicle-compatible geometry.
- Tire marks.
- Wear and damage.

7.9 Shared environment systems

Implement:

- Wind.
- Dust.
- Atmospheric effects.
- Lighting.
- Weather-ready architecture.
- Environment presets.
- Asset instancing.
- Bounds.
- Culling.
- Streaming.
- LOD management.
- Collision management.
- Performance monitoring.

Build these as reusable systems rather than environment-specific duplicated implementations.

---

8. PHASE 3 — INDEPENDENT ENVIRONMENT VIEWER

The Viewer is mandatory.

It must be a working independent application, not a mockup or static demonstration.

It must run without loading Fayid or the game application.

8.1 Camera modes

Implement:

- First Person.
- Third Person.
- Top Down.
- Free Camera / Orbit.

Camera switching must work correctly.

Provide basic navigation and camera controls.

8.2 Environment selection

Allow selection of:

- Biome.
- Variant.
- Preset.
- Environment.
- Asset.
- Test scene.

8.3 Layer controls

Allow individual toggling of:

- Terrain.
- Geology.
- Soil.
- Surface details.
- Rocks.
- Grass.
- Vegetation.
- Trees.
- Water.
- Underwater.
- Roads.
- Buildings.
- Built kits.
- Atmosphere.

The Viewer must support isolated testing of individual layers.

8.4 Material inspector

Provide controls for:

- Material selection.
- Dry and wet states.
- Roughness.
- Normal intensity.
- Tiling.
- Blending.
- Displacement where supported.
- Material preview.

8.5 Debug tools

Implement:

- Wireframe.
- Terrain chunk boundaries.
- LOD visualization.
- Elevation.
- Slope.
- Collision visualization.
- Vegetation density.
- Object bounds.
- Loading status.
- Performance statistics.

8.6 Test scenes

Provide:

- Complete environment scenes.
- Terrain-only scenes.
- Soil-only scenes.
- Geology-only scenes.
- Vegetation-only scenes.
- Water-only scenes.
- Underwater scenes.
- Material samples.
- Terrain cutaways.
- Asset inspection scenes.

8.7 Viewer quality

The Viewer must:

- Load actual environment assets.
- Display actual implemented systems.
- Allow camera movement.
- Support environment switching.
- Support individual layer testing.
- Report loading and rendering errors.
- Avoid resource leaks.
- Clean up replaced scenes.
- Handle interrupted asynchronous loading safely.

Do not mark the Viewer complete until these functions have actually been implemented and tested.

---

9. PHASE 4 — ENVIRONMENT PRODUCTION

After the shared systems and Viewer are usable, produce the environments in the following order.

Finish and validate each environment before moving to the next.

If one environment is blocked, record the issue and continue with independent work.

ENVIRONMENT 01 — DESERT

Create a realistic, detailed desert environment.

Terrain

Include:

- Mountain ranges.
- Rocky mountains.
- Peaks.
- High elevations.
- Slopes.
- Deep valleys.
- Shallow valleys.
- Depressions.
- Plateaus.
- Mountain passes.
- Dunes.
- Irregular rocky formations.
- Natural erosion.
- Wind-shaped landforms.

Surface

Include:

- Fine sand.
- Coarse sand.
- Gravel.
- Exposed rocks.
- Rocky ground.
- Dust.
- Erosion patterns.
- Tire marks.
- Footprints.
- Surface variation.

Vegetation

Include appropriate desert vegetation:

- Sparse plants.
- Desert shrubs.
- Dry grasses.
- Region-appropriate vegetation.

Roads

Create actual roads passing through the terrain.

They must:

- Follow realistic paths.
- Pass between mountains.
- Cross valleys.
- Climb and descend slopes.
- Curve naturally.
- Support vehicles.
- Have collision.
- Follow terrain elevation.
- Include shoulders and surface details.
- Support tire marks and wear.

Do not create roads as flat textures painted over terrain.

Variants

Create reusable variants such as:

- Rocky desert.
- Sandy desert.
- Mountain desert.
- Dune desert.
- Valley desert.
- Sinai-style desert.
- Negev-style desert.

Do not claim geographic accuracy without appropriate evidence.

Completion

Test:

- Terrain geometry.
- Materials.
- Geological transitions.
- Vegetation placement.
- Road geometry.
- Vehicle surfaces.
- Collision.
- LOD.
- Visual appearance.
- Performance.

After validation, commit and push the completed desert deliverable.

Then continue automatically.

---

ENVIRONMENT 02 — AGRICULTURAL AND MUDDY LAND

Create a realistic agricultural environment.

Terrain and soil

Include:

- Fertile ground.
- Clay.
- Dry soil.
- Wet soil.
- Mud.
- Depressions.
- Small elevations.
- Irregular fields.
- Compacted ground.
- Different moisture conditions.

Agricultural structures

Include:

- Irrigation channels.
- Drainage channels.
- Field boundaries.
- Furrows.
- Plowed land.
- Crop rows.
- Agricultural tracks.

Vegetation

Include:

- Short grass.
- Medium grass.
- Tall grass.
- Shrubs.
- Trees.
- Crops.
- Region-appropriate vegetation.

Roads and tracks

Include:

- Agricultural roads.
- Tractor tracks.
- Muddy roads.
- Vehicle ruts.
- Wheel marks.
- Footprints.
- Wet and dry transitions.
- Puddles.

Variants

Include:

- Fertile agricultural land.
- Dry rural land.
- Wet agricultural land.
- Muddy terrain.
- Dense vegetation.
- Sparse rural environments.

Validate geometry, soil materials, vegetation, tracks, collision, performance, and visual quality.

Commit and push the completed agricultural environment before continuing.

---

ENVIRONMENT 03 — COASTAL AND MARINE

Create a realistic coastal and underwater environment.

Shoreline

Include:

- Sandy beaches.
- Rocky beaches.
- Dry sand.
- Wet sand.
- Coastal slopes.
- Dunes.
- Rocky shorelines.
- Shoreline transitions.

Marine terrain

Create actual underwater geometry:

- Shallow seabed.
- Deep seabed.
- Slopes.
- Depressions.
- Underwater rock formations.
- Uneven bottom surfaces.
- Sand and sediment.
- Marine vegetation.

Do not represent the underwater world as a single flat plane.

Water

Implement:

- Moving water.
- Waves.
- Reflections.
- Transparency.
- Refraction where supported.
- Foam.
- Depth-based appearance.
- Shoreline interaction.
- Surface movement.

Underwater

Implement:

- Underwater camera transitions.
- Visible seabed.
- Light absorption.
- Underwater color variation.
- Depth fog.
- Turbidity.
- Underwater lighting.
- Marine plants.
- Rocks and seabed details.

The seabed must be visible when the camera dives underwater, according to actual depth and visibility conditions.

Variants

Include:

- Mediterranean coast.
- Red Sea coast.
- Sandy coast.
- Rocky coast.
- Shallow marine environment.
- Deep marine environment.
- Harbor shoreline.

Validate water, seabed, transitions, lighting, materials, geometry, and performance.

Commit and push the completed coastal and marine environment before continuing.

---

ENVIRONMENT 04 — MODERN URBAN ENVIRONMENT

Create a realistic modern city environment.

Roads

Implement:

- Main roads.
- Secondary roads.
- Streets.
- Lanes.
- Intersections.
- Roundabouts.
- Entrances and exits.
- Sidewalks.
- Pedestrian crossings.
- Parking.
- Speed bumps.
- Curbs.
- Drainage.
- Road markings.
- Street signs.
- Asphalt damage.
- Patches.
- Cracks.

Roads must have actual geometry and correct connections.

Buildings

Create reusable building systems:

- Residential buildings.
- Commercial buildings.
- Administrative buildings.
- High-rise buildings.
- Low-rise buildings.
- Concrete buildings.
- Stone buildings.
- Glass buildings.
- Metal structures.

Support modular building components and reusable asset variants.

Urban details

Include:

- Streetlights.
- Traffic lights.
- Road signs.
- Trees.
- Urban vegetation.
- Sidewalk objects.
- Street furniture.
- Parking details.
- Utility structures.

Variants

Include:

- Modern Egyptian city.
- Dense urban area.
- Modern coastal city.
- Port city surroundings.
- Mixed residential and commercial areas.

Validate roads, building geometry, material quality, collisions, intersections, LOD, and performance.

Commit and push the completed modern urban environment before continuing.

---

ENVIRONMENT 05 — HISTORIC COASTAL CITY

Create a realistic historic coastal city environment.

Do not force every historic city into one architectural style.

Support multiple regional architectural characteristics through variants.

Urban layout

Include:

- Narrow streets.
- Irregular alleys.
- Curved streets.
- Small squares.
- Markets.
- Dense building arrangements.
- Historic waterfronts.
- Harbor access.
- Stone walkways.
- Stairs leading toward the sea.

Buildings

Include:

- Stone buildings.
- Plaster buildings.
- Historic doors.
- Windows.
- Arches.
- Balconies.
- Walls.
- Gates.
- Roof variations.
- Historic facades.

Aging and coastal effects

Include:

- Weathering.
- Erosion.
- Moisture damage.
- Salt deposits.
- Surface discoloration.
- Cracks.
- Worn stone.
- Aged plaster.
- Historic surface details.

Waterfront

Include:

- Stone harbor structures.
- Quays.
- Waterfront stairs.
- Coastal access.
- Piers where appropriate.

Variants

Create reusable architectural and layout variations.

Validate building geometry, street layout, materials, surface aging, waterfront transitions, collision, and performance.

Commit and push the completed historic coastal city environment before continuing.

---

10. PHASE 5 — BUILT ENVIRONMENT KITS

After the natural biomes and urban systems, create reusable built environment kits.

Built kits are not natural biomes.

They must be modular systems that can be assembled on top of suitable natural environments.

Implement:

- Airports.
- Military bases.
- Ports and harbors.
- Industrial facilities.
- Residential development kits.
- Road and transportation infrastructure.
- Other documented built environment categories.

Use the existing specifications as the source of scope.

Do not modify the existing Fayid airport or existing maps.

Create new, independent, reusable assets and test scenes.

Ensure each kit can be combined with the appropriate biome.

Commit and push each independently completed kit.

---

11. PHASE 6 — BLENDER PRODUCTION PIPELINE

Build a practical Blender production pipeline.

Implement and document:

- Metric units.
- Consistent coordinate conventions.
- Terrain generation.
- Procedural geometry.
- Geometry Nodes where appropriate.
- Material creation.
- UV workflows.
- Texture baking.
- LOD generation.
- Collision meshes.
- Asset naming.
- Asset metadata.
- GLB export.
- Export validation.
- Clean re-import testing.

Use actual available Blender tools.

If Blenركة؛ لها عقد مستقل ولا تعد جزءًا من وظائف اللعبة الحالية.
- كل تفصيل يملك موقعًا وبذرة ومصدرًا ونسخة، ويخضع لفحص الاتصال بالأرض وعدم اختراق الطبقات المحمية.

---

## 10. النبات والتوزيع الطبيعي

تعريف النبات منفصل عن البيئة: أصل بصري، LODs، مواد، حدود، بذور، متطلبات تربة ورطوبة ونطاقات ارتفاع وميل.

**خط التوزيع المقترح:**

1. توليد مرشحين ببذرة ثابتة وموقع chunk.
2. استبعاد NoData والماء ومناطق المنع.
3. تطبيق حدود الارتفاع والميل والتربة والرطوبة وdensity maps.
4. اختيار النوع والحجم والدوران بصورة قابلة لإعادة الإنتاج.
5. تجميع النسخ المتشابهة لكل chunk وLOD.

يدعم الأشجار والأعشاب والشجيرات والنبات الصحراوي والزراعي والساحلي، بكثافات مختلفة. الأداء يعتمد على instancing وculling لكل مجموعة، وLODs وتقليل الظلال. لا يعني اختيار نبات مناسب بصريًا أنه كان موجودًا تاريخيًا.

---

## 11. الأنظمة البيئية الطبيعية

- **Water:** مسطحات منفصلة للأنهار والقنوات والبرك والأراضي الرطبة والساحل؛ مستويات المياه والضفاف معلنة، وbathymetry لا تُختلق.
- **Rocks:** مكتبة أشكال وأحجام ومواد وLODs، موزعة وفق geology والانحدار.
- **Wind:** اتجاه وشدة وبذرة، مع واجهة اختيارية للنبات والغبار.
- **Dust:** مؤثر مستقل بحد أقصى للجسيمات، قابل للإيقاف.
- **Fog وlighting:** presets مستقلة في Viewer، لا تعدّل إعدادات اللعبة.
- **Built kits:** مطارات وموانئ ومنشآت عسكرية وسكنية وصناعية وطرق؛ حزم مستقلة عن تعريف biome. الخرائط هي التي تختار تركيبها لاحقًا.

كل المؤثرات المقترحة **جديدة للمكتبة**؛ التطبيقات الحالية مجرد مراجع.

---

## 12. Biomes والأنواع الجغرافية

بدل نظام مختلف لكل مدينة:

```text
Biome foundation
  + Geographic variant
  + Terrain / geology / soil presets
  + Vegetation and water profiles
  + Optional built kits
  + Evidence and licence metadata
```

| Foundation | Variants مطلوبة |
| --- | --- |
| Desert | Sinai، Negev، rocky desert، dunes، valleys، mountainous desert، sparse vegetation |
| Agricultural / muddy | fields، wet soil، irrigation، rural terrain، grass |
| Coastal | Mediterranean، Red Sea، beaches، rocky shores، dunes، wet sand، harbor surroundings |
| Urban | Port Said، Suez، Ismailia، Cairo، Alexandria، Jerusalem |

الأسماء الجغرافية تعني **قوالب مقترحة**، لا دقة تاريخية أو جغرافية تلقائية. كل variant يحدد مصادره وحدود الثقة: `VERIFIED` أو `INTERPRETED` أو `UNVERIFIED`.

---

## 13. خط إنتاج Blender

1. تسجيل المصدر والترخيص قبل إدخاله، وحفظ الأصل دون تعديل.
2. إنشاء نسخة عمل جديدة باسم وإصدار مختلفين.
3. تنظيم Collections للتضاريس والجيولوجيا والتربة والنبات والماء والـcollision والإضاءة المرجعية.
4. ضبط الوحدة بالمتر واتجاه المحاور وorigin.
5. تشكيل التضاريس والطبقات، ثم إعداد UVs والخامات والـmasks.
6. استخدام Geometry Nodes لتوزيع يمكن إعادة إنتاجه؛ تحويل الناتج إلى صيغة تصدير مدعومة عند الحاجة.
7. إعداد LODs وcollision منفصلين.
8. خبز الخامات الإجرائية إلى خرائط متوافقة، مع ضبط color spaces.
9. تصدير GLB/GLTF إلى مرشح جديد، مع textures مضمّنة أو مراجع نسبية معلنة.
10. إعادة الاستيراد في Blender نظيف؛ فحص meshes وUVs والمواد والخامات والمحاور.
11. فتح الإصدار نفسه في Viewer ومقارنة كاميرات ثابتة.
12. تجميد الإصدار بعد QA ومراجعة المستخدم؛ لا استبدال صامت.

`سكربت تصدير الشجرة الحالي` مثال مفيد لرفض الكتابة فوق الناتج وإعادة الاستيراد، لكنه مرتبط بأصول ومسارات المشروع الحالي ولا يُستخدم اعتمادًا للمكتبة.

---

## 14. معمارية Environment Viewer

**تطبيق مستقل إلزامي، وليس صفحة داخل اللعبة.**

- حزمة React/Three.js مستقلة إن اعتُمد هذا الخيار، بإصداراتها وlockfile الخاصين؛ يمكن اختيار تقنية مختلفة بعد إثبات العزل.
- catalog محلي يحدد البيئات ونسخ الأصول والطبقات.
- Loader يتحقق من schema والمسارات والنسخة ويعرض الخطأ بدل إظهار نجاح وهمي.
- Scene graph مستقل: `Terrain`، `Geology`، `Soil`، `Rocks`، `Vegetation`، `Water`، `Built`، `Atmosphere`، `Debug`.
- تنظيف geometry وmaterials وtextures عند تبديل البيئة؛ إلغاء الطلبات القديمة ومنع ظهور استجابة متأخرة.
- لا طلبات شبكة إلى Fayid أو صفحات أو أصول اللعبة.

### الكاميرات

| الوضع | السلوك المقترح |
| --- | --- |
| First person | حركة مستقلة، نظر بالفأرة/اللمس، ارتفاع عين واضح، أخذ ارتفاع الأرض وفحص collision. |
| Third person | كاميرا تتبع هدفًا مستقلًا؛ يمكن استخدام مؤشر تجريدي للهدف دون ادعاء أنه شخصية واقعية. |
| Top-down | كاميرا عمودية مع pan وzoom، وإظهار حدود chunks والطبقات. |
| Free / Orbit | دوران وpan وzoom حول هدف مستقل. |

تبديل الوضع يحافظ على موضع مفهوم، ويحرر pointer lock ويزيل مستمعي الإدخال السابقين. لا يستورد Viewer متحكم اللعبة.

---

## 15. واجهة Viewer والتحكم

- اختيار biome، variant، terrain test أو بيئة كاملة.
- إظهار/إخفاء: التضاريس، geology، soil، المواد، الصخور، النباتات، الأشجار، العشب، الماء، الطرق، التفاصيل والجو.
- إخفاء terrain لا يعني إظهار طبقة تحت سطح معتم تلقائيًا: يستخدم وضع **isolated sample / cutaway** لعرض geology أو soil وحدهما.
- Material inspector: اختيار material، مقارنة dry/wet، عرض tiling وnormal وroughness والـblend masks.
- Debug: wireframe، حدود chunks، ألوان LOD، elevation، slope، توزيع النبات، collision، طلبات الأصول والأخطاء.
- معلومات: اسم الإصدار، مصدره، الوحدات، البذرة، حالة التحميل والقيود.
- أزرار reset للكاميرا والإعدادات، ورسائل أخطاء قابلة للفهم، مع دعم لوحة المفاتيح واللمس.

---

## 16. الأداء: أهداف أولية مقترحة

هذه **ميزانيات تصميمية، وليست نتائج مقاسة أو ضمانًا**. تُراجع بعد اختيار أجهزة الاختبار.

| المقياس | Desktop أولي | Mobile أولي |
| --- | ---: | ---: |
| الهدف المتوسط | 60 FPS | 30 FPS |
| زمن الإطار عند percentile 95 | ≤ 20 ms | ≤ 40 ms |
| Draw calls في المشهد المرجعي | ≤ 300 | ≤ 150 |
| Triangles مرسلة/إطار | ≤ 2 مليون | ≤ 750 ألف |
| ذاكرة textures تقديرية | ≤ 256 MiB | ≤ 128 MiB |

القياس على مشهد ثابت لمدة 60 ثانية على الأقل بعد التحميل، مع توثيق الجهاز والمتصفح والدقة وDPR والكاميرا والإضاءة. تسجل كذلك ذروة التحميل وحجم البيانات ووقت بدء العرض وCPU/GPU إن توفرت أدوات موثوقة.

التقنيات المقترحة: تحميل تدريجي، frustum culling، chunks، LOD مع hysteresis، instancing مجمّع، texture mipmaps وضغط مدعوم، حدود للظلال، وإلغاء/تحرير الموارد. تقدير ذاكرة textures يميز الحجم المضغوط على القرص عن الذاكرة الفعلية على GPU.

---

## 17. ضمان الجودة

**اختبارات مقترحة للمكتبة، لم تُنفَّذ الآن:**

- **العقود:** schema، إصدارات، مسارات نسبية، غياب أصول أو تراخيص، رفض القيم غير الصالحة.
- **التضاريس:** NoData، حدود chunks، تطابق الحواف والـnormals، انتقال LOD، حدود الميل والارتفاع.
- **Collision:** مطابقة السطح المرئي ضمن سماحية معلنة، والمنحدرات والحواف.
- **التوزيع:** ثبات البذرة، احترام الماء وexclusion masks والكثافة.
- **GLB:** إعادة الاستيراد، المحاور، الأبعاد، UVs، وجود الصور والخامات.
- **Viewer:** أربعة أوضاع كاميرا، كل مفاتيح الطبقات، إظهار أخطاء التحميل، reset، وإلغاء الطلبات وتنظيف الموارد.
- **بصري:** صور Blender وViewer بكاميرات وإضاءة وإصدارات محددة، ثم مراجعة بشرية.
- **العزل:** لا imports أو طلبات لأصول اللعبة، ولا تغيير في ملفات الجذر، ولا مخرجات المكتبة داخل بناء اللعبة. يُفحص تشغيل المشروع قبل المكتبة وبعدها في مرحلة تنفيذ معتمدة.
- **الترخيص:** منع نشر أي أصل غير مكتمل الحقوق.

---

## 18. عقد التكامل الاختياري مع Maps

التكامل **غير منفذ وغير مفروض**. أي مستهلك مستقبلي يختار صراحةً أصلًا وإصدارًا مجمدًا.

الحد الأدنى لسجل الأصل المنشور:

```text
id + version + schemaVersion
asset URL نسبي + SHA-256 + حجم
bounds + units + axis convention + origin
LOD + collision + material dependencies
CRS / datum / uncertainty عند وجود بيانات جغرافية
license + provenance + attribution + evidence class
```

- Environment تملك الإنتاج والإصدار؛ Maps تملك التكوين والموقع والتحويل.
- لا imports من Environment إلى Maps.
- المستهلك يثبت النسخة والبصمة؛ إصدار جديد لا يغيّر خريطة قديمة تلقائيًا.
- رفض schema غير المدعومة أو الأصل الناقص برسالة واضحة.
- تظل الخرائط الحالية تعمل دون المكتبة. أي تعديل مستقبلي لخريطة يتطلب طلبًا وموافقة مستقلين.

---

## 19. المصادر والتراخيص

مصادر محتملة للدراسة لاحقًا، **لم تُنزّل أو تُراجع تراخيصها مباشرة في هذه المهمة**:

- Copernicus DEM وUSGS/NASA لبيانات الارتفاع؛ تُراجع شروط كل منتج ودقته وdatum.
- QGIS/GDAL لمعالجة البيانات.
- Poly Haven ومصادر نماذج وPBR أخرى بعد فحص صفحة كل أصل وحقوقه.
- OpenStreetMap للبيانات المناسبة بعد مراجعة شروط قاعدة البيانات والإسناد والاستخدام المشتق.

`سجل الأصول` و`سجل Fayid` يقدمان أمثلة للتوثيق، لا إذنًا تلقائيًا بنسخ الأصول إلى المكتبة.

لكل أصل: المؤلف، الرابط، تاريخ الاطلاع، نسخة الرخصة، الاستخدام التجاري، التعديل، إعادة التوزيع، الإسناد، بصمة المصدر والمشتقات وتصنيف الدليل. إذا تعذر التحقق: **BLOCKED**.

---

## 20. المخاطر والاعتماديات

| الخطر | المعالجة المقترحة |
| --- | --- |
| فحص الجذر يلتقط ملفات المكتبة | إثبات حدود ESLint قبل التنفيذ؛ عدم تعديل الجذر بصمت. |
| الاعتماد على حزم الجذر بالخطأ | تثبيت مستقل والتحقق من مسارات الحزم وحظر imports الخارجية. |
| ملفات GIS خام مستبعدة من Git | سجل بصمات وخطة نقل ونسخ احتياطي مستقلة. |
| اختلاف Blender وViewer | مواد مدعومة، خبز، إعادة استيراد وصور بكاميرات ثابتة. |
| فجوات LOD وcollision | اختبارات حواف وسماحيات رقمية ومراجعة بصرية. |
| حقوق أصول أو بيانات مجهولة | حظر النشر حتى التحقق. |
| الخلط بين بيانات حديثة وتاريخية | تسجيل التاريخ والمصدر ودرجة الثقة. |
| فشل Vitest السابق بحرف قرص صغير | مشكلة موثقة سابقًا في `تقرير الاستلام`؛ لا يُفترض أنها حُلّت. |
| مشروعان يتنافسان على الموارد | منافذ ومخرجات مستقلة وحدود تحميل؛ لا ضمان بانعدام تأثير استهلاك الجهاز. |

---

## 21. خارطة التنفيذ ومعايير القبول

هذه **مراحل مقترحة للمكتبة** وليست إذنًا ببدء Sprint، ولا تغيّر ترقيم Sprints المشروع.

| Phase | المخرجات والاعتماد | الاختبار ومعيار القبول |
| --- | --- | --- |
| **0 — Research** | هذا التدقيق؛ لا اعتماد تنفيذي | توثيق الحدود والفجوات دون تعديل المشروع. |
| **1 — Architecture** | عقود schemas، بنية الحزمة، سياسة العزل والإصدارات | مراجعة العقود وخطة إثبات عدم تأثر فحوص الجذر؛ موافقة صريحة. |
| **2 — Viewer foundation** | تطبيق مستقل ببيئة اختبار بسيطة وأربعة أوضاع كاميرا وطبقات ورسائل خطأ | تشغيل منفصل، تبديل الكاميرات، اختبار isolation وموارد الشبكة والتنظيف. |
| **3 — Terrain** | chunks، ارتفاعات، NoData، collision، LOD أولي | حواف وارتفاعات وcollision متحقق منها، وظهور debug في Viewer. |
| **4 — Geology / soil** | طبقات أرضية ومواد وmasks | عرض الطبقات منفردة وcutaway؛ فحص الخامات والاتصال. |
| **5 — Surface detail** | cracks، tracks، footprints، ripples، stones وpuddles ثابتة | صور قريبة وبعيدة؛ اختبارات عدم اختراق الأسطح المحمية. |
| **6 — Vegetation** | تعريفات وتوزيع deterministic وLODs | اختبارات البذرة والميل والماء والاستثناءات والأداء. |
| **7 — Environmental systems** | water، wind، dust، fog، lighting مستقلة | تشغيل وإيقاف كل نظام وفحص الحدود والتكلفة والأخطاء. |
| **8 — Desert biome** | أول بيئة صحراوية متكاملة | جميع الأنظمة السابقة، مراجعة Blender/Viewer وحقوق ومقاييس موثقة. |
| **9 — Other biomes** | agricultural، muddy، coastal، urban وvariants | اختلافات واضحة دون تكرار النظام؛ مراجعة مصادر كل variant. |
| **10 — Built kits** | airport، harbor، military، residential، industrial، roads | حزم مستقلة بإصدارات وcollision وحقوق، دون فرضها على biome. |
| **11 — Performance / quality** | تقرير أجهزة وقياسات وعيوب | مقارنة الميزانيات المقترحة، اختبارات استقرار ومراجعة بصرية. |
| **12 — Optional integration** | مواصفة وAdapter تجريبي معزول بعد إذن مستقل | إثبات التثبيت بالإصدار وإمكانية تشغيل الخرائط بدونه وعدم تغييرها تلقائيًا. |

كل Phase تعتمد على اعتماد السابقة المتعلقة بها، وتبقى غير معتمدة حتى مراجعة المستخدم. Viewer يظهر في Phase 2 قبل أول biome مكتمل.

---

## 22. أول Sprint تنفيذ مقترح

**Sprint 01 — عقود وعزل Environment Library فقط**، إذا طُلب صراحةً لاحقًا:

- تحديد schemas وهيكل الحزمة وحدود الملفات والاعتماديات.
- إثبات طريقة لا تُدخل ملفات المكتبة في فحوص الجذر دون تعديل إعداداته.
- وضع اختبارات قبول Viewer وخطة مصادر وترخيص.
- التوقف للمراجعة؛ لا إنشاء biome أو تعديل Fayid.

إذا تعذر إثبات شرط ESLint مع القيود الحالية، يبقى التنفيذ **محظورًا** حتى يقرر المستخدم بديلًا.

---

## حدود المراجعة وتأكيد القراءة فقط

- فُحصت ملفات تمثيلية للتضاريس وGIS وBlender والعارض والمواد والنبات والماء والإعدادات والاختبارات؛ **لم تُفحص كل الأصول الثنائية أو كل سطر في المستودع**.
- لم تُشغَّل اختبارات أو builds في هذه المهمة، ولم تُنزّل أصول أو بيانات خارجية.
- لم أنشئ أو أعدّل أو أحذف ملفات أو مجلدات، ولم أغيّر أي نظام. بقي `git status` بلا تغييرات عند الفحص؛ هذا لا يثبت وحده حالة كل ملف مستبعد من Git.
- كل الأهداف والأرقام والأنظمة الجديدة أعلاه **مقترحات غير منفذة وغير متحققة**.

**توقفت هنا بانتظار موافقتك الصريحة؛ لم أبدأ التنفيذ.**
