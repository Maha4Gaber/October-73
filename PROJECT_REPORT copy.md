# PROJECT_REPORT

## 1. Executive summary

**October 73** is a browser-based historical-education project about the October 1973 War from an Egyptian perspective. Its current playable slice, **SC01 — The Wait**, is a fictionalized first-person scene set on **5 June 1967**, near Fayid. The earlier date is specific to this scene, not a change to the overall project period.

The current entry point opens the approved **alternative fictional airbase layout** directly. The player begins inside a parked vehicle, visits administration, inspects a radio, reaches an observation point, and returns to the vehicle.

**Maturity:** playable prototype, not a historically verified reconstruction or release-ready game. Sprint 11 remains **BLOCKED** pending suitable historical sources and GIS comparison.

### Scope and confidence of this report

This report is based on the current entry point, scene and navigation code, selected asset pipelines, configuration, project documentation, file inventories, and tests run for this review. It is **not a complete inspection of every source line, PDF, binary asset, or scene mesh**. In particular, visual appearance and the full gameplay route were not independently reviewed in a browser during this analysis. Do not treat this document as a substitute for inspecting the remaining assets and code where production decisions require it.

No project files were intentionally modified. Git reported a clean tracked working tree; ignored local files are not included in that conclusion.

---

## 2. Source-of-truth and documentation discrepancies

The user approved using current code and newer dated decisions/reports while documenting discrepancies.

| Topic              | Discrepancy                                                                                                                                        | Current interpretation                                                      |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Sprint progress    | `README.md` says Sprint 02 is in progress. `Sprint 02 report` records approval to proceed with georeferencing deferred.                            | README status is stale.                                                     |
| Current scene      | `ARCHITECTURE.md` describes earlier entry screens. `App.tsx` directly mounts the alternative scene.                                                | Current code and the 2026-12-14 decision govern the active entry.           |
| Old routes         | Earlier sections of `Sprint 11 report` describe separate hash routes. Its later follow-up says they no longer route to review pages.               | Existing hash URLs now load the same active scene.                          |
| Character roadmap  | `SOLDIER_CHARACTER_MASTER_PLAN.md` defines a separate 14-sprint reusable character pipeline. `Game master plan` describes a separate game roadmap. | They are different workstreams; their sprint numbers must not be conflated. |
| Required brief     | `docs\PROJECT_BRIEF.md` is absent.                                                                                                                 | Its contents cannot be inferred.                                            |
| Asset descriptions | Some older asset-register descriptions describe prior scene versions.                                                                              | Verify actual use in code and newer decisions before acting.                |

---

## 3. Tech stack and environment

### Runtime

| Technology        | Pinned version | Purpose                                    |
| ----------------- | -------------: | ------------------------------------------ |
| React / React DOM |         19.3.1 | UI and application state                   |
| Three.js          |        0.187.0 | 3D rendering and geometry                  |
| React Three Fiber |          9.8.2 | React integration with Three.js            |
| Drei              |         10.7.9 | Three/R3F helpers                          |
| TypeScript        |          6.0.3 | Application language and static checking   |
| Vite              |          8.3.8 | Development server and production bundling |
| Node.js           |    `>=22.12.0` | Build/tooling runtime                      |

Exact direct dependencies are in `package.json`; resolved dependency metadata is in `package-lock.json`.

### Development dependencies

| Package                     | Version |
| --------------------------- | ------: |
| `@eslint/js`                |  10.0.1 |
| `@types/react`              |  19.3.0 |
| `@types/react-dom`          |  19.3.0 |
| `@types/three`              | 0.187.0 |
| `@vitejs/plugin-react`      |   6.3.0 |
| ESLint                      | 10.15.0 |
| `eslint-plugin-react-hooks` |   7.1.1 |
| `globals`                   | 17.14.0 |
| `typescript-eslint`         |  8.73.0 |
| Vitest                      |   5.1.1 |

### Other tools and services

- **QGIS/GDAL:** offline geographic data preparation. Historical documentation records QGIS 3.44.15 and GDAL 3.13.3; current installations were not independently checked.
- **Blender:** offline asset conversion and preview scripts. A report records Blender 5.3 for a tree re-import; current installation was not independently checked.
- **Python:** used by Blender and GIS scripts. No Python dependency manifest was identified in the inspected root configuration. Scripts use combinations of `bpy`, `bmesh`, GDAL/OGR, NumPy and Shapely; they require their respective tool environments, not necessarily system Python.
- **Browser APIs:** WebGL, Pointer Lock, Web Audio, `getDisplayMedia`, `MediaRecorder`, fetch and HTTP byte ranges.
- **Backend/database:** none identified. There is no account, multiplayer, backend or database implementation in the inspected application.
- **Containers:** no Docker/Compose configuration was identified in the inspected project inventory.
- External links in scene metadata are attribution/reference links, not observed runtime data APIs.

---

## 4. Architecture and repository layout

### Architectural style

A **client-side, component-based React application** with declarative Three.js rendering through React Three Fiber. The active scene combines:

1. Data-driven local facility, road and story-position definitions.
2. Procedurally generated and imported visual assets.
3. React state for narrative and interaction progress.
4. Per-frame camera, collision and visual updates.
5. Static local assets served by Vite or a compatible web server.

It is not an MVC application or microservice system. Some directories are placeholders for future separation; the active scene still contains substantial orchestration in one component.

### Top-level tree

```text
october-73/
├── src/                 Application and 3D source
├── public/              Runtime-served assets and source archives
├── research/            GIS, imagery, source assets and research
├── scripts/             Blender and geospatial export scripts
├── tests/               Vitest tests
├── docs/                Plans, decisions, reports and historical records
├── dist/                Existing generated build output; Git-ignored
├── node_modules/        Installed packages; Git-ignored
├── .github/             Repository Copilot instructions
├── .vscode/             Local VS Code configuration; mostly Git-ignored
├── package.json         Dependencies and commands
├── package-lock.json    Resolved npm dependency tree
├── index.html           HTML host and full-window root
├── vite.config.ts       React plugin and Vitest configuration
├── tsconfig.json        Strict TypeScript configuration
├── eslint.config.js     ESLint flat configuration
├── .gitignore           Exclusions for generated, raw and private data
├── .gitattributes       Binary handling and video Git LFS rules
├── README.md
├── SOLDIER_CHARACTER_MASTER_PLAN.md
├── Master_Plan.pdf
└── SC01_The_Wait_Copilot_Brief.pdf
```

### Source directories

- `src/app/` — application shell; `App.tsx` renders `Scene01TheWait` with `alternative` enabled.
- `src/game/` — chapter/scene orchestration, dialogue, player controller, terrain integration and recording.
- `src/world/` — geographic terrain, tiling, water, camera prototypes, Fayid structures, atmosphere and navigation.
- `src/maps/` — includes a fictional local-route JSON snapshot, not the live route source.
- `src/audio/`, `src/data/`, `src/interaction/`, `src/narrative/`, `src/player/`, `src/shared/` and `src/ui/` exist as structural areas; active functionality inspected here is primarily in `game` and `world`.

### Important scene modules

| Module                        | Responsibility                                                                                   |
| ----------------------------- | ------------------------------------------------------------------------------------------------ |
| `Scene01TheWait.tsx`          | Loads required resources, owns scene state, renders Canvas and overlays, sequences interactions. |
| `Scene01AlternativeConfig.ts` | Alternative story coordinates, obstacle checks and sequential route targets.                     |
| `Scene01PlayerController.tsx` | Camera, pointer lock, keyboard movement, vehicle transitions and collision.                      |
| `Scene01DialogueData.ts`      | Timed Egyptian Arabic dialogue and pauses.                                                       |
| `Scene01Terrain.ts`           | Loads and samples the local Fayid terrain patch.                                                 |
| `Scene01GroundField.ts`       | Terrain interpolation, deterministic desert relief and developed-area mask.                      |
| `Scene01GroundMaterial.tsx`   | Ground texture loading and material setup.                                                       |
| `Scene01HDRIEnvironment.tsx`  | HDR sky and environment lighting.                                                                |
| `Scene01VehicleModel.tsx`     | Vehicle GLB loading, placement and cleanup.                                                      |
| `Scene01ScreenRecorder.tsx`   | Browser screen capture and MP4 download.                                                         |
| `Scene01Navigation.ts`        | Original layout navigation and shared route-progress types.                                      |

The old aircraft, original airbase, greybox, terrain and review views remain in source, but are not normal application routes.

### World and geographic modules

- `FayidAlternativePlan.ts` — alternative facility locations, roads, taxiway, aircraft and parking positions.
- `FayidAlternativePreview.tsx` — contains both the active alternative-world composition and an unrouted orbit preview.
- `FayidAlternativeDressingPlan.ts` and `FayidAlternativeDressing.tsx` — vegetation, rocks and simple props.
- `FayidNavigation.ts` — building interiors, door proximity and collision.
- `FayidMasterplan.ts` — original facility properties, dimensions and routes reused by the alternative.
- `regionalTiles.ts`, `terrain.ts`, `terrainDetail.ts` and `worldGrid.ts` — terrain sampling, decoding, tiling, blending and coordinate conversion.
- `waterSurface.ts`, `waterGuides.ts`, `vegetation.ts` and `TerrainPrototype.tsx` — older geographic preview capabilities; not the active application entry.

---

## 5. Active scene, UI and visual layout

### 5.1 Scene hierarchy

The active composition is approximately:

```text
HTML root
└── App
    └── Scene01TheWait alternative=true
        ├── DOM overlays: recording, details, audio, objectives,
        │   subtitles, prompts, errors and ending fade
        └── React Three Fiber Canvas
            ├── DustyDaylight: fog, hemisphere light, directional sun
            ├── Additional ambient light
            ├── HDRI background and environment
            ├── Two procedural dust layers
            ├── Web Audio listener
            ├── Ground mesh and material
            ├── Alternative airbase world
            │   ├── Perimeter and towers
            │   ├── Runway, apron, taxiway and roads
            │   ├── Facilities and accessible interiors
            │   ├── Parked aircraft and simple vehicles
            │   └── Grass, palms, rocks, trees and props
            ├── Fictional radio, route arrows and player vehicle
            ├── Mahmoud and Fawzy placeholder characters
            ├── First-person player controller
            └── Interaction probe
```

The camera uses a **70° field of view**, near plane **0.1**, far plane **7000**, and the alternative scene uses exposure **1.25**. The first-person camera is moved directly; no separate player-body mesh is required.

### 5.2 Geographic framing

- Fayid locality anchor: **30.346944444444° N, 32.296388888889° E**.
- Projected CRS: **EPSG:32636**; easting **432374.7951672565**, northing **3357440.4193924554**.
- This is a locality reference, **not a verified military camp coordinate**.
- Local scene coordinates use metres: **X east, Z south, Y vertical**.
- The active alternative walk envelope is approximately X `−649..649`, Z `−449..449`, reduced at movement time by the player radius.

### 5.3 Facility inventory

Coordinates are fictional local `(X, Z)` metres. Footprints and heights are inherited from the original facility definitions except the alternative runway and apron. They are **not historical survey measurements**.

| ID            | Alternative center | Footprint / height         | Current role                                                 |
| ------------- | -----------------: | -------------------------- | ------------------------------------------------------------ |
| `RUNWAY-01`   |      `(-300,-275)` | 650 × 45 m / 0.08 m        | Runway surface and 19 center markings                        |
| `TAXI-01`     |      `(-210,-220)` | Route width 18 m           | Taxiway from `(-210,-260)` to `(-210,-190)`                  |
| `APRON-01`    |      `(-155,-140)` | 285 × 110 m / 0.12 m       | Aircraft apron                                               |
| `HANGAR-01`   |        `(15,-145)` | 55 × 28 m / 11 m           | Hangar with accessible interior                              |
| `CONTROL-01`  |         `(90,-90)` | 12 × 9 m / 5 m             | Control-building exterior                                    |
| `WORKSHOP-01` |       `(200,-105)` | 22 × 12 m / 4 m            | Workshop with accessible interior                            |
| `STORE-01`    |        `(320,-30)` | 16 × 10 m / 4.5 m          | Warehouse exterior                                           |
| `COMMS-01`    |       `(440,-290)` | 9 × 7 m / 3.4 m            | Communications building with accessible interior             |
| `FUEL-01`     |       `(500,-120)` | 45 × 35 m / 1.2 m metadata | Three cylindrical tanks and illustrative open-sided boundary |
| `VEHICLE-01`  |         `(220,75)` | 30 × 22 m                  | Staging surface and four simple parked vehicles              |
| `ADMIN-01`    |         `(10,240)` | 24 × 14 m / 3.8 m          | Main story building, two NPCs and separate story radio       |
| `CLINIC-01`   |         `(90,340)` | 12 × 8 m / 3.5 m           | Clinic exterior                                              |
| `BARRACK-01`  |        `(380,275)` | 35 × 18 m / 3.5 m          | Accommodation exterior                                       |
| `MESS-01`     |        `(510,200)` | 18 × 12 m / 3.5 m          | Mess exterior                                                |
| `WATER-01`    |       `(-360,160)` | 10 × 10 m / 7 m            | Water tower and two additional illustrative tanks            |
| `GATE-01`     |       `(-420,450)` | 25 × 12 m                  | Main entrance                                                |
| `GUARD-01`    |       `(-400,425)` | 5 × 4 m / 2.8 m            | Guard post; additional copies at three perimeter corners     |

The alternative contains 19 named road/path definitions plus the taxiway. Main access is 10 m wide; service roads are generally 6 m; pedestrian links are 2 m. The network is an authored illustration, not a surveyed airfield or engineering safety design.

Three MiG-21 models are positioned at `(-270,-165)`, `(-245,-115)` and `(-165,-110)`. Four simple parked vehicles use X offsets `−10`, `−4`, `4`, `10` around the vehicle staging area. The player’s separate Humvee starts near `(40,253)`.

### 5.4 Interiors and doors

Four buildings have modeled interior navigation:

- **Administration:** central corridor, reception, administrative office, officer’s office, meeting room and records/storage. Furniture includes desks, chairs, cabinets, shelving, maps and a typewriter. Two external doors.
- **Communications:** radio operations room and power/cable room; desks, chair, shelving, battery/transformer and panel colliders. One west door.
- **Hangar:** main floor, maintenance bay and tool/parts store; structural posts and furniture colliders. Loading and personnel doors.
- **Workshop:** maintenance bay and parts store; benches, machine, trolley and shelves. Service and personnel doors.

There are **seven configured external door IDs**. Door state is held in an in-memory set; closed configured doors block passage. Roofs remain visible. Other building exteriors should not be assumed to have fully modeled accessible interiors.

### 5.5 Lighting, atmosphere and materials

- Sky/background: Qwantani Sunset Pure Sky HDRI; background intensity **0.8**, environment intensity **0.3**.
- Fog: exponential fog density **0.00045**, warm haze `#d7c8ac`.
- Sun: elevation **17°**, azimuth **200°**, directional intensity **2.5**, 2048 × 2048 shadow map following the camera.
- Hemisphere light intensity **1.15**; additional alternative ambient light **0.65**.
- Two dust layers: **90** large distant particles and **240** smaller near-ground particles.
- Ground: Dirt Aerial 03 diffuse mapped across the ground, Sand 01 normal and roughness repeated at the **1.5 m** detail scale. The Sand diffuse image is loaded but is not the active diffuse map.
- Active alternative buildings use plain wall materials: the plaster wall maps are disabled for this scene. The preserved alternative orbit preview can use them.
- There is no claim that the sky, weather, materials or vegetation represent verified 1967 conditions.

### 5.6 Characters and audio

The active scene mounts two story characters, **Mahmoud** and **Fawzy**, as procedural primitive-based placeholders. They have simple idle/talk movement, not realistic human meshes or a production rig. This does **not** satisfy the separate AAA character-production target.

A larger legacy NPC roster and distance-tier system exist in `FayidNpcRoster.ts` and `FayidNpcPopulation.tsx`, but that roster is mounted by the old airbase, not by the active alternative world.

Optional Web Audio synthesizes wind, distant vehicle ambience, building tone, intermittent radio noise and footsteps. It starts only after user interaction. Dialogue is displayed as timed subtitles; recorded voice acting was not identified. Vehicle transition events are emitted, but the asset register says corresponding vehicle interaction sounds are not yet connected.

### 5.7 UI

The active screen contains:

- Top-left scene details button with historical caveats and attribution.
- MP4 recording button and status/error messages.
- Top-right ambient sound toggle.
- Arabic objective text after the opening.
- Bottom-left movement/camera guidance.
- Bottom-right interaction prompt and feedback.
- Bottom-center RTL Arabic timed subtitles.
- Loading and asset-error messages.
- Final dark fade and “المشهد جاهز للانتقال” status.

Some labels remain English. There is no separate active menu, map screen, or review route in the inspected entry point.

---

## 6. Core logic and data flow

### Startup

1. `index.html` creates the root container.
2. `main.tsx` mounts React under `StrictMode`.
3. `App.tsx` mounts the alternative scene directly.
4. The scene asynchronously loads terrain, ground maps and the vehicle model. Alternative-world models are loaded through Three/R3F loaders.
5. Canvas and interaction systems render after required initial assets are available. Loading and asset failures are displayed.

### Terrain pipeline

- Offline QGIS/GDAL processing produces a modern Copernicus-derived regional archive.
- Runtime selects the tile containing the Fayid locality and requests its exact byte range.
- Archive layout: **37 × 32 tiles**, each **161 × 241** little-endian Float32 samples, including shared edges; NoData is `−9999`.
- The server must return **HTTP 206** and the exact expected `Content-Range`. A normal full-file `200` response is rejected.
- The scene extracts a **79 × 79** sample patch at roughly **56.8 × 56.7 m** source spacing, subtracting anchor elevation.
- Ground interpolation and deterministic wind-aligned relief are added. A mask suppresses extra relief near authored buildings and routes.
- This modern surface model is a geographic approximation, not historical ground truth or bathymetry.

### Story state machine

State is React component state and is not persisted across reloads.

1. **Opening:** player seated; timed internal monologue begins when the world is ready.
2. **Exit:** after opening, `E` starts a smooth approximately **0.8-second** transition to walking.
3. **Approach:** proximity to administration starts approach dialogue.
4. **Conversation:** reaching the conversation area inside administration starts Fawzy’s exchange; leaving early can end it. Mahmoud’s optional exchange can be triggered separately.
5. **Radio:** after conversation, inspect the separate administration radio with `E`.
6. **Viewpoint:** after radio inspection, approach the observation point to start the monologue.
7. **Return:** go back to the vehicle and press `E`; entering after the viewpoint starts the final monologue.
8. **Ending:** scene fades to a ready-for-transition message and movement is disabled. A subsequent scene transition was not established by this review.

Dialogue is fictional dramatization, not historical quotation.

### Player and navigation

- `W/A/S/D` or arrows move; `Shift` runs.
- Walking speed: **2.8 m/s**; running: **5.2 m/s**.
- Camera height on foot: **1.65 m** above sampled ground/interior floor.
- Click the canvas for Pointer Lock; `Escape` releases it. Browser denial is surfaced.
- Movement is bounded and collision is checked separately along X and Z, allowing sliding along obstacles. The player collision radius is approximately **0.35 m**.
- Configured buildings, doors, aircraft, selected props and selected nature items participate in collision; not every decorative object is covered.
- Route guidance uses sequential waypoints and up to **24** arrow shapes. In the alternative scene, the path between the player and current waypoint is a straight segment; it is not a general obstacle-aware pathfinder.

### Data storage

- No observed database, account storage, `localStorage`, or save-game persistence.
- State, open doors, audio and narrative progress reset when the page is reloaded.
- Assets are local HTTP resources. Source links are displayed for attribution rather than fetched as application APIs.

---

## 7. Assets, research and licensing

### Runtime assets

`public/assets/` includes:

- `terrain`: `.f32` terrain grids, water JSON, masks and hillshade reference images.
- `hdri`: the scene HDR file.
- `textures`: Sand 01, Dirt Aerial 03 and Plaster Brick 01 images, EXR maps, Blender files and some duplicated source folders.
- `models`: aircraft, Humvee, grass, palm, rocks, reduced tree, archived building/character/weapon/pickup models and a Sprint 10 prop.
- `audio` and `reference`: placeholder entries in the inventory.

Presence in `public` does **not** mean every asset is loaded by the current scene or licensed for release. In particular, old weapon, character and urban models were found in inventory but were not established as active scene content.

### Notable asset provenance

| Asset                                  | Documented status                                                                                                                                                  |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Humvee by madtrollstudio               | CC BY 3.0 according to project records; attribution is shown in scene details. Not period-verified; limited cabin detail and no animated door.                     |
| MiG-21 by DaSergant                    | Project register records CC0; exact variant, markings, location and historical presence remain unverified.                                                         |
| MiG-15                                 | Preserved for the older scene. The register records a discrepancy between the source ZIP’s CC BY 3.0 and current listing’s CC BY 4.0; resolve before distribution. |
| Sand 01, Dirt Aerial 03, Qwantani HDRI | Project records list Poly Haven CC0. Artistic references, not historical evidence.                                                                                 |
| Lawn tufts                             | Project records list CC0; short lawn grass is a provisional visual substitute.                                                                                     |
| Date palm, Rock 07, Island Tree 02     | Project register records CC0 and retained user-provided originals. Reduced tree has 128,665 triangles; close visual/performance review remains open.               |
| Sprint 10 earth-bank GLB               | Project-authored illustrative prop; **redistribution blocked** until an explicit rights decision. Not placed in the active historical scene.                       |
| Copernicus-derived data                | Modern source with specific attribution/licence requirements; verify before redistribution.                                                                        |

See `ASSET_REGISTER.md` and `FAYID_ASSET_REGISTER.md` for recorded sources and limitations. This review did not independently revalidate every external licence.

### Research and offline scripts

`research/` separates raw/user-provided assets, Blender blockouts, historical maps/photos, QGIS projects, satellite data and source metadata.

The five scripts in `scripts/` cover regional terrain export, water surfaces, shoreline blending, a Sprint 10 Blender asset and reduced-tree export. They require appropriate QGIS/GDAL or Blender Python environments. Several explicitly refuse to overwrite existing outputs. They were inspected selectively and **not executed** for this report.

The required runtime archive `regional_detail.f32` exists in this workspace but is **Git-ignored**. A clean clone therefore needs a separately supplied or properly regenerated copy. The recorded archive is approximately **183.8 MB**; see `Copernicus metadata` for provenance and reproduction details.

---

## 8. Configuration and local setup

### Environment configuration

- No required project-specific `.env` variables were identified in the inspected source.
- `import.meta.env.BASE_URL` is used for runtime asset URLs.
- `tsconfig.json` enables strict TypeScript, ES2022, bundler module resolution and `noEmit`.
- `vite.config.ts` configures the React plugin and Node-environment Vitest discovery.
- `eslint.config.js` excludes generated output, dependencies, research and public assets.

### تشغيل المشروع محليًا

1. تأكدي من وجود Node.js بالإصدار المطلوب، ومن وجود ملف التضاريس المحلي المذكور أعلاه.
2. افتحي Windows PowerShell داخل المشروع. الأمر التالي يثبت حزم npm ثم يبدأ خادم التطوير:

   ```powershell
   Set-Location 'D:\react three\october-73'
   npm install
   npm run dev
   ```

3. افتحي العنوان الذي يعرضه Vite في الطرفية. يجب أن يدعم الخادم طلبات **HTTP byte ranges**؛ وإلا سيظهر خطأ تحميل التضاريس.
4. داخل اللعبة، اضغطي مرة على المشهد لتفعيل الماوس، وانتظري انتهاء المقدمة، ثم استخدمي `E` للخروج. استخدمي `W/A/S/D` للحركة و`Shift` للجري و`Esc` لإظهار المؤشر.
5. لتسجيل الفيديو، اختاري زر التسجيل ثم نافذة أو تبويب اللعبة. تسجيل الصوت يحتاج تفعيله في نافذة مشاركة المتصفح إن كان متاحًا.

### Commands

| Command              | Purpose                              |
| -------------------- | ------------------------------------ |
| `npm run dev`        | Development server                   |
| `npm run type-check` | TypeScript check                     |
| `npm run lint`       | ESLint                               |
| `npm run test`       | Vitest                               |
| `npm run build`      | Type-check and production build      |
| `npm run preview`    | Preview an existing production build |
| `npm run check`      | Type-check, lint, test and build     |

A production host must include the ignored terrain archive and correctly support range requests. Successful `vite build` alone does not establish that a deployment has the necessary archive or HTTP behavior.

---

## 9. Current status, verification and outstanding work

### Results from this review

| Check                                                         | Result                                                                                                        |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `npm run test`                                                | **28 test files, 140 tests passed**. Three.js emitted CommonJS deprecation warnings.                          |
| `npm run lint`                                                | **0 errors, 2 warnings**: React Hooks warnings in `TerrainPrototype.tsx` and `FayidAirBase.tsx`.              |
| Git status                                                    | Tracked working tree clean on `main`; ignored files are outside that result.                                  |
| Build/type-check                                              | Not independently run during this review.                                                                     |
| Browser walkthrough, visual review, recording and performance | Not independently run during this review.                                                                     |
| `TODO`/`FIXME`/`HACK`/`XXX` search                            | No matches in the searched source, scripts and tests. This does not imply the project has no unfinished work. |

The latest dated Sprint 11 follow-up documents a previous successful build and partial browser check, as well as two earlier runs with one route-width test timeout. Those are historical results, distinct from the test run above.

### Implemented but needing further validation

- Active alternative playable route and basic door interactions.
- Terrain loading, local sampling and scene alignment.
- Procedural audio and optional recording UI.
- Selected obstacle collision and arrow guidance.
- Asset loading and visible error reporting.

Automated tests do not establish visual quality, historical accuracy, full collision coverage, browser MP4 encoding, real saved downloads, or performance across devices.

### Known gaps and risks

1. **Sprint 11 remains BLOCKED:** no sufficiently detailed, dated, rights-cleared historical road source and no completed historical QGIS digitization/source comparison.
2. **Historical accuracy:** scene layout, story, characters, roads, many objects and vegetation are fictional or interpreted. Do not present them as verified Fayid positions or 1967/1973 evidence.
3. **Character production:** active NPCs are primitive placeholders; the separate realistic modular character pipeline is not delivered by their presence.
4. **Vehicle:** current Humvee is not period-verified, has limited cabin detail and no animated door.
5. **Collision:** not all decorative objects have collision; no general-purpose physics system was established.
6. **Visual QA:** inspect terrain/building alignment, road seams, foliage, all interiors and remote scene areas.
7. **Performance:** no current sustained target-device benchmark; tree geometry and large bundles need review.
8. **Audio:** spatial sound sources include positions inherited from the earlier layout; their placement in the alternative scene needs listening review. Vehicle transition events are not yet connected to playback.
9. **Recording:** MP4 support varies by browser; denial and unsupported types are handled, but this review did not verify an actual saved recording.
10. **Deployment/reproducibility:** the essential regional archive and raw GIS sources are ignored by Git. Preserve originals and verify permissions before sharing.
11. **Documentation drift:** older reports, asset descriptions, routes and version notes must be read as dated snapshots.
12. **No confirmed next scene, persistent save, backend or multiplayer.**

### Manual review

افتحي اللعبة وراجعي المسار كاملًا: الخروج من السيارة، دخول الإدارة، الحوار، جهاز الاتصالات، نقطة المراقبة، والعودة للسيارة. افحصي التصادم والتقاء الأرض بالمباني والطرق، ثم جرّبي الصوت وتسجيل MP4 في المتصفح المستهدف. لا تعني الموافقة على شكل المشهد اعتماد Sprint 11 التاريخي.

---
