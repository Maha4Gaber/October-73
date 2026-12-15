SCENE 01 — THE WAIT

SALAH EL-DIN: THE UNTOLD GENERATION

Chapter 01: FAYED — THE FIRST DAY

Copilot Implementation Brief — Version 1.0

\---

0\. تعليمات أساسية إلى GitHub Copilot

أنت تعمل على مشروع لعبة تاريخية FPS باسم:

"SALAH EL-DIN: THE UNTOLD GENERATION"

المطلوب تنفيذ المشهد الأول فقط من الفصل الأول، وليس بناء الفصل كاملًا.

القواعد الإلزامية

1\. اقرأ ملفات المشروع الحالية قبل إجراء أي تعديل.  
2\. اقرأ "MASTER\_PLAN", "STORY\_BIBLE", "PROJECT\_STATUS", "CHANGELOG" وملفات تعليمات Copilot الموجودة إن وجدت.  
3\. افحص بنية المشروع والـ "package.json" وجميع الأنظمة الموجودة.  
4\. لا تنشئ مشروعًا جديدًا.  
5\. لا تعِد بناء خريطة سيناء أو التضاريس الموجودة.  
6\. لا تحذف أو تستبدل أي Asset موجود دون موافقة.  
7\. أعد استخدام Player Controller وCollision وLighting وAudio وAsset Loading الموجودة إن كانت مناسبة.  
8\. لا تثبّت مكتبات موجودة بالفعل.  
9\. لا تستخدم Linux أو Ubuntu commands في تعليمات المستخدم. أوامر التطوير للمستخدم يجب أن تكون Windows CMD.  
10\. لا تنفذ تغييرات معمارية كبيرة دون موافقة.  
11\. نفذ العمل على مراحل صغيرة، واختبر كل مرحلة.  
12\. لا تدّعِ أن الاختبارات نجحت إذا لم تنفذها بالفعل.  
13\. لا تستخدم صورًا أو موديلات عسكرية حديثة باعتبارها أصولًا تاريخية لعام 1967\.  
14\. كل مبنى أو توزيع مكاني غير موثق يجب أن يحمل وصف "FICTIONAL RECONSTRUCTION".  
15\. لا تنشئ أي حوار على أنه اقتباس حقيقي من سعد الدين الشاذلي أو عثمان نصار.

إذا كان هناك نقص في المعلومات التقنية، توقف وحدد ما ينقصك بدلًا من اختراع بنية جديدة.

\---

1\. SCENE IDENTITY

Scene Name

"SC01\_THE\_WAIT"

Historical Setting

\- Date: 5 June 1967  
\- Location: Fayid Air Base, Egypt  
\- Time: Morning, before the attack  
\- Perspective: First Person  
\- Genre: Historical Narrative / Psychological FPS  
\- Target Duration: 6–8 minutes  
\- Combat: None  
\- Weapons: No usable weapons  
\- Player Character: Salah El-Din  
\- Age: 19  
\- Role: Driver assigned to Major General Osman Nassar in the fictional narrative.

Historical and fictional distinction

The following are historical foundations:

\- A commanders' meeting was scheduled at Fayid on 5 June 1967\.  
\- Field commanders were gathered at Fayid.  
\- Saad El-Din El-Shazly arrived there by helicopter according to his published account.  
\- Osman Nassar was the commander of the Second Division.  
\- Shazly later recalled that Osman Nassar provided transportation that took him to his command center.

The following are fictional dramatizations:

\- Salah El-Din as a character.  
\- Salah being assigned as Osman Nassar's driver.  
\- Salah waiting in a jeep.  
\- All conversations and personal interactions in this scene.  
\- The exact location of the jeep and temporary waiting area.  
\- The exact arrangement of the buildings and small objects.  
\- The fictional soldiers and staff members.

Do not represent fictional details as documented history.

\---

2\. DRAMATIC PURPOSE

The purpose of this scene is to make the player feel safe, confident, and familiar with the environment before the historical catastrophe.

The player must initially believe that:

\- The Egyptian army is strong.  
\- Victory is expected.  
\- The situation is under control.  
\- The soldiers are confident.  
\- The day will be another ordinary military day.

However, small details should suggest that the environment is not entirely calm.

The player must experience the scene through Salah's eyes.

There must be no external narrator explaining historical events.

Emotional progression

Stage\| Player emotion  
Beginning\| Calm  
First minute\| Confidence  
Second minute\| Curiosity  
Third minute\| Familiarity with the people  
Fourth minute\| Optimism  
Final minute\| Quiet anticipation

The attack does NOT happen in this scene.

The scene ends immediately before the next chapter event.

\---

3\. TECHNICAL APPROACH

Existing project stack

Use the project's existing versions of:

\- React  
\- TypeScript  
\- Vite  
\- Three.js  
\- React Three Fiber  
\- Drei

Blender is used for custom models and GLB export.

First task: inspect existing systems

Before coding, inspect:

\- Existing world scene.  
\- Terrain implementation.  
\- Scene routing or chapter selection.  
\- First-person player controller.  
\- Camera and pointer-lock handling.  
\- Collision system.  
\- Existing environment materials.  
\- Asset loader.  
\- Audio manager.  
\- Dialogue or UI components.  
\- Existing save/checkpoint implementation.

Produce a short technical audit before implementation.

Architecture

Prefer a self-contained scene:

"SC01\_THE\_WAIT"

Suggested organization, adapted to the existing repository:

src/  
  game/  
    chapters/  
      chapter01/  
        scenes/  
          scene01-the-wait/  
            Scene01TheWait.tsx  
            Scene01Environment.tsx  
            Scene01PlayerStart.ts  
            Scene01Waypoints.ts  
            Scene01Timeline.ts  
            Scene01Dialogue.ts  
            Scene01Audio.ts  
            Scene01Config.ts  
            components/  
              Jeep.tsx  
              MilitaryBuilding.tsx  
              WaitingArea.tsx  
              Soldiers.tsx  
              Props.tsx  
            data/  
              dialogue.ar.json  
              scene-events.json

Do not create duplicate implementations if equivalent systems already exist.

Separate:

\- Scene geometry.  
\- Scene data.  
\- Dialogue.  
\- Animation.  
\- Audio.  
\- Interaction logic.

All dialogue must be stored separately from presentation code.

\---

4\. ENVIRONMENT DESIGN

General visual direction

Create a convincing Egyptian military airbase environment in 1967\.

The scene must feel like a real military facility, not a modern airport and not a generic video-game military camp.

Visual characteristics:

\- Strong Egyptian morning sunlight.  
\- Dry, dusty atmosphere.  
\- Slight atmospheric haze.  
\- Concrete and weathered surfaces.  
\- Functional military buildings.  
\- Limited vegetation.  
\- Period-appropriate vehicles.  
\- Restrained military activity.  
\- No modern signs, antennas, cars, uniforms, equipment, or architecture.

Avoid excessive cinematic effects.

The realism must come from materials, scale, lighting, sound, and believable environmental details.

Geographic reference

Use the existing Fayid location as the geographic starting point.

Modern satellite imagery is only a geographic reference.

Do not copy modern airport buildings and claim that they existed in 1967\.

Use a local scene coordinate system for the first blockout. The positions below are production coordinates, not historically surveyed coordinates.

Coordinate convention:

\- X: East/West within the local scene.  
\- Y: Vertical.  
\- Z: North/South within the local scene.  
\- One Three.js world unit represents approximately one meter for this local blockout, subject to the existing project scale.

The entire scene must remain movable and adjustable.

Scene blockout dimensions

Create a provisional playable area:

\- Width: 120 meters.  
\- Length: 90 meters.  
\- Main waiting area: approximately 45 × 35 meters.  
\- Restricted background area: outside player access.  
\- Maximum free exploration distance from jeep: approximately 30 meters.

These dimensions are artistic production choices, not historical measurements.

\---

5\. BUILDINGS AND ENVIRONMENT OBJECTS

Every building must be modular and independently editable.

Use Blender for important reusable models and procedural Three.js geometry for temporary blockout where appropriate.

Building A — Operations / Administrative Building

ID: "FAYID\_OPS\_01"

Purpose:

A low-rise functional military administrative building.

Historical status:

The existence of operational facilities is supported generally. The exact building geometry and placement in this scene are unverified.

Mark as:

"FICTIONAL RECONSTRUCTION — GEOMETRY UNVERIFIED"

Visual description:

\- One-story rectangular building.  
\- Approximately 20m × 12m footprint for the blockout.  
\- Flat concrete roof.  
\- Off-white aged plaster exterior.  
\- Slightly yellowed paint.  
\- Weather stains near the lower walls.  
\- Small rectangular windows.  
\- Dark metal window frames.  
\- Simple entrance door.  
\- Exterior concrete steps.  
\- No glass curtain walls.  
\- No modern architecture.  
\- No decorative modern signage.

Details:

\- One exterior wall-mounted lamp.  
\- Two old metal ventilation units.  
\- One simple military notice board.  
\- A few electrical conduits.  
\- Slightly damaged paint.  
\- Dust accumulation around the base.

Interior:

Do not build the complete interior in this scene.

Create only enough geometry to suggest a dark interior through the doorway or windows.

Player access:

Restricted.

The player may see the building but cannot enter it.

Building B — Small Guard / Staff Shelter

ID: "FAYID\_SHELTER\_01"

Purpose:

A shaded place for personnel waiting outside.

Historical status:

Generic fictional reconstruction.

Visual description:

\- Small rectangular shelter.  
\- Approximately 6m × 4m.  
\- Flat roof.  
\- Simple concrete or plaster walls.  
\- Open front or shaded entrance.  
\- Rough painted surface.  
\- One bench.  
\- One metal water container.  
\- One small table.

Do not make it look like a modern prefabricated office.

Building C — Temporary Equipment Store

ID: "FAYID\_STORE\_01"

Purpose:

A small functional storage building in the background.

Historical status:

Unverified fictional reconstruction.

Visual description:

\- Approximately 8m × 5m.  
\- Simple single-story structure.  
\- Weathered concrete walls.  
\- Metal double door.  
\- Small ventilation opening.  
\- Dusty floor.  
\- A few wooden crates outside.

No modern industrial warehouse appearance.

Ground and surfaces

Main ground

Create several material zones:

1\. Weathered concrete near the vehicle.  
2\. Dusty compacted ground around the waiting area.  
3\. Rough concrete around buildings.  
4\. Dry sandy patches near the edges.  
5\. Small gravel areas.

Surface details:

\- Fine cracks.  
\- Dust.  
\- Tire marks.  
\- Slight discoloration.  
\- Small stones.  
\- Irregular surface roughness.

Avoid repeating obvious texture patterns.

Use tiling and decals where appropriate.

Do not generate excessive geometry for small surface details.

Perimeter

Create a simple visible perimeter:

\- Low boundary walls where appropriate.  
\- Basic fence sections.  
\- A controlled vehicle access point.  
\- A few utility poles.  
\- No elaborate modern security infrastructure.

The perimeter geometry is a fictional reconstruction and must remain editable.

Background

The player should see a larger military facility beyond the playable area.

Use:

\- Low-rise building silhouettes.  
\- Distant parked aircraft silhouettes only if approved by the historical reference review.  
\- Utility structures.  
\- Distant vehicles.  
\- Subtle atmospheric perspective.

Do not create a huge detailed airbase for this scene.

Use LOD or simplified meshes for distant objects.

\---

6\. VEHICLE — PLAYER'S JEEP

ID: "FAYID\_JEEP\_01"

The jeep is one of the most important objects in the scene.

The player begins inside it.

Historical status:

The specific vehicle assigned to Salah is fictional.

Vehicle type must be checked against period references before selecting a final model. Do not assume a modern Jeep Wrangler or modern military vehicle is appropriate.

Preferred approach:

Create a period-appropriate generic military utility vehicle in Blender if a suitable licensed historical model cannot be verified.

Visual requirements:

\- 1940s–1960s military utility vehicle silhouette.  
\- Olive drab paint.  
\- Slightly worn metal body.  
\- Canvas or simple open-top configuration if supported by references.  
\- Period-appropriate dashboard.  
\- Analog gauges.  
\- Mechanical steering wheel.  
\- Metal pedals.  
\- Simple gear lever.  
\- Basic seats.  
\- No modern screens.  
\- No modern dashboard electronics.  
\- No modern seat belts or plastic trims unless historically supported.

Model details:

\- Main body.  
\- Chassis.  
\- Four wheels.  
\- Tires with believable tread.  
\- Steering wheel.  
\- Dashboard.  
\- Front seats.  
\- Windshield frame.  
\- Headlights.  
\- Rear cargo section.  
\- Mirrors.  
\- Door details where applicable.

Interior must be modeled from the driver's first-person viewpoint.

Do not spend time modeling hidden underside details.

Player position

At scene start:

\- Player is seated in the driver's position.  
\- Camera is inside the jeep.  
\- Camera height and angle must match a seated driver's perspective.  
\- Steering wheel visible in the lower foreground.  
\- Dashboard visible without blocking the outside view.

The player cannot drive away during this scene.

The jeep is parked.

The player can look around and later exit.

Jeep interaction

Press "E" to exit the vehicle.

The exit animation must:

1\. Unlock player camera input.  
2\. Move camera through a controlled transition.  
3\. Place player beside the driver's door.  
4\. Restore normal standing height.  
5\. Enable walking.

Do not teleport the player in a visually noticeable way.

If the existing project has a vehicle exit system, reuse it.

\---

7\. OTHER VEHICLES AND PROPS

Use a small number of believable period props.

Required props:

\- One additional parked utility vehicle in the distance.  
\- Wooden crates.  
\- Metal barrels.  
\- Water containers.  
\- Military-style canvas bags.  
\- Wooden benches.  
\- Simple metal chairs.  
\- Old desk.  
\- Paper folders.  
\- Wall clock.  
\- Analog telephone visible through a window if appropriate.  
\- Period-compatible notice board.  
\- Dusty road signs with simple Arabic labels.  
\- Utility cables.

Do not add modern plastic bottles, modern phones, modern traffic signs, or modern commercial packaging.

All readable signage must use Arabic appropriate to the period.

Avoid invented official military insignia.

\---

8\. SOLDIERS AND CHARACTERS

Create three fictional background characters and one player character.

Character 1 — Salah El-Din

ID: "CHAR\_SALAH"

Age: 19\.

Personality:

\- Young.  
\- Disciplined.  
\- Enthusiastic.  
\- Trusts the military institution.  
\- Curious.  
\- Confident about victory.  
\- Not a superhero.  
\- Not an experienced commander.

Appearance:

\- Period-appropriate Egyptian military uniform.  
\- Correct historical silhouette and equipment must be researched.  
\- No modern tactical vest.  
\- No modern combat helmet.  
\- No modern accessories.  
\- Natural posture.  
\- Slightly tense but confident.

Voice:

Young Egyptian male.

Natural Egyptian Arabic.

Not theatrical.

Internal monologue must sound personal, not like a national speech.

Character 2 — Mahmoud

ID: "CHAR\_MAHMOUD"

Fictional soldier.

Age: Approximately 23\.

Personality:

\- Friendly.  
\- Confident.  
\- Slightly joking.  
\- Talks casually.

He is standing near the shelter.

Character 3 — Fawzy

ID: "CHAR\_FAWZY"

Fictional soldier.

Age: Approximately 27\.

Personality:

\- More serious.  
\- Calm.  
\- Practical.  
\- Does not talk excessively.

He is near the equipment store.

Character 4 — Radio Operator

ID: "CHAR\_RADIO\_OPERATOR"

Fictional supporting character.

Position:

Near the operations building.

Appearance:

\- Military uniform.  
\- Carries a clipboard.  
\- Occasionally checks an old radio.  
\- Performs routine duties.

No long exposition.

Character animation requirements

Each character needs:

\- Idle breathing.  
\- Small head movement.  
\- Natural blinking.  
\- Weight shifting.  
\- Occasional hand gestures.  
\- Walking cycle.  
\- Conversation gesture.  
\- Looking toward distant activity.

Do not make characters stand motionless like mannequins.

Avoid synchronized movement.

Character movement should be slightly varied and believable.

Use animation systems already present.

If no character animation system exists, create a minimal reusable system.

Do not add a large AI framework for this scene.

\---

9\. PLAYER MOVEMENT AND EXACT ROUTE

This section defines the intended gameplay.

All coordinates are local scene coordinates and must be adjusted if the existing world uses another scale.

Initial layout

Create the following provisional points:

Point\| Local position\| Description  
P0\| (0, 1.2, 0)\| Player seated in jeep  
P1\| (2, 0, 1)\| Exit position beside jeep  
P2\| (7, 0, 4)\| Main waiting area  
P3\| (12, 0, 7)\| Mahmoud and Fawzy  
P4\| (16, 0, 10)\| Shelter  
P5\| (9, 0, 14)\| View toward operations building  
P6\| (3, 0, 8)\| Return to jeep

These are production coordinates, not historical locations.

Stage 1 — Sitting in the jeep

Duration: 45–60 seconds.

Player starts seated.

Allowed actions:

\- Look left.  
\- Look right.  
\- Look forward.  
\- Look at dashboard.  
\- Look at the outside environment.  
\- Listen to background conversations.

No walking yet.

Show a small unobtrusive hint:

"Mouse — Look Around"

After the first internal monologue, show:

"E — Exit Vehicle"

Stage 2 — Exit jeep

Duration: 20 seconds.

Player presses "E".

The camera moves to P1.

Player can now walk.

Controls:

\- W: Forward.  
\- S: Backward.  
\- A: Left.  
\- D: Right.  
\- Mouse: Look.  
\- E: Interact.  
\- Esc: Pause.

Walking speed:

Approximately 2.2–2.6 meters per second.

No sprint in this scene.

No jump.

No weapon controls.

Stage 3 — Walk to waiting area

Player follows a natural path from P1 to P2.

Distance:

Approximately 7–10 meters.

Player sees:

\- Parked jeep.  
\- Shelter.  
\- Two soldiers.  
\- Distant building.  
\- Utility objects.

A subtle ambient conversation should become clearer as the player approaches.

No forced camera movement.

Stage 4 — Conversation with Mahmoud and Fawzy

Player reaches P3.

Interaction range:

2.5 meters.

Show:

"E — Talk"

The conversation starts when the player interacts.

The player may leave at any point.

If the player leaves early, the conversation ends naturally.

Stage 5 — Walk to shelter

After conversation, the player can walk toward P4.

Optional interaction:

\- Inspect the water container.  
\- Look at a notice board.  
\- Observe a distant aircraft silhouette if approved.  
\- Listen to background radio noise.

No collectible items are required.

Stage 6 — Look toward operations building

Player reaches P5.

Trigger a short internal thought.

The building must remain inaccessible.

The player should see personnel moving in the distance.

Stage 7 — Return to jeep

Player walks back to P6.

When the player approaches the jeep, the camera can turn naturally toward it.

Do not force the player to return unless the scene's final trigger requires it.

Scene completion

The scene ends when:

\- Minimum dialogue has completed.  
\- The player has had an opportunity to explore.  
\- The final internal monologue has played.  
\- The next scene transition is ready.

If the player has not explored, allow a reasonable amount of time before offering a gentle objective hint.

Objective:

"ارجع للعربية واستنى التعليمات."

The player does not drive away in this scene.

\---

10\. COMPLETE DIALOGUE SCRIPT

Dialogue policy

All dialogue below is fictional dramatization.

No line is a historical quotation.

No dialogue should be attributed as a documented statement by Osman Nassar or Saad El-Din El-Shazly.

Language:

Natural Egyptian Arabic.

Tone:

Understated, conversational, period-appropriate.

Do not use exaggerated patriotic speeches.

Do not make characters explain the entire war.

Scene opening — Internal monologue

Trigger: Scene begins.

Camera: Inside jeep.

Salah:

"يوم عادي... أو على الأقل المفروض يكون يوم عادي."

Pause.

"من الصبح والناس كلها بتتكلم عن الحرب."

Pause.

"كل واحد عنده حكاية... وكل واحد عارف إحنا هنعمل إيه."

Pause.

"فيه اللي بيقول هنعدّي ونوصل لحد تل أبيب."

Small breath.

"مش عارف مين أول واحد قالها... بس واضح إن الكل صدّقها."

Pause.

"وأنا كمان..."

Pause.

"هو إحنا اتدرّبنا كل ده ليه؟"

Pause.

"أكيد مش علشان نقف نتفرج."

End monologue.

Ambient conversation — Mahmoud and Fawzy

Trigger: Player approaches P3.

Mahmoud:

"يا فوزي، إنت سمعت آخر كلام؟"

Fawzy:

"آخر كلام إيه؟"

Mahmoud:

"بيقولوا إن الموضوع قرب يخلص."

Fawzy:

"كل يوم حد يقول كده."

Mahmoud:

"بس المرة دي شكلها مختلفة."

Fawzy:

"ربنا يستر... إحنا علينا نعمل اللي علينا."

Mahmoud:

"يا عم متبقاش متشائم كده."

Fawzy:

"مش تشاؤم... أنا بس مش بحب أصدق أي كلام أسمعه."

Mahmoud:

"طب اسمع مني... السنة دي هنرجع وكل حاجة اتغيرت."

Fawzy:

"إن شاء الله."

Conversation ends naturally.

Optional player interaction — Mahmoud

Trigger: Player presses E near Mahmoud after the conversation.

Mahmoud:

"إيه يا صلاح؟ لسه قاعد في العربية؟"

Salah:

"مستني التعليمات."

Mahmoud:

"كلنا مستنيين... ربنا يكتب اللي فيه الخير."

Salah:

"إنت شك