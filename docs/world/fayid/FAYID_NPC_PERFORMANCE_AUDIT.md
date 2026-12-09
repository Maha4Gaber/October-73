# Fayid NPC and Performance Audit

**Scope:** Current Fayid 42-character roster, renderer, animation/LOD, collision/interaction, and recorded performance evidence.
**Status:** Read-only findings. No source was changed and no benchmark/build/test was run for this audit.

## Evidence and findings

### NPA-01 — 42 procedural characters share primitive geometry and materials

- **Evidence:** `createNpcAssets()` builds 12 shared geometries (boxes, spheres, and cylinders) and shared material sets. The roster defines 42 uniquely identified fictional actors. Nearby character figures reuse these assets rather than loading 42 independent character models.
- **File path:** [`FayidNpcPopulation.tsx`](../../../src/world/fayid/FayidNpcPopulation.tsx:29), asset factory and actor rendering; [`FayidNpcRoster.ts`](../../../src/world/fayid/FayidNpcRoster.ts:1), roster; [`FAYID_NPC_PLAN.md`](./FAYID_NPC_PLAN.md), Population/Rendering sections.
- **Current behavior:** L0/L1 actors use articulated primitive geometry; L2 actors use body/head `InstancedMesh` batches. Carried props can add meshes for individual actors. Palette materials are reused across roles/variations.
- **Problem:** There is no recorded NPC-only mesh/draw-call count, and scene draw calls include the rest of the environment. The implementation is a stylized procedural blockout, not high-realism character assets.
- **Recommended correction:** Do not replace or optimize based on assumptions. First profile whole-scene and NPC-disabled baselines with fixed camera, resolution, load state, and target hardware. If an approved visual target requires higher character fidelity, compare a small reviewed asset/animation sample before changing all 42 actors.
- **Dependencies:** Target device/browser, repeatable measurement conditions, approved visual direction, and a representative scene state.
- **Risk:** Optimizing solely for an isolated character view may not address environment-wide costs; replacing the renderer may add substantial draw calls, memory, or animation cost.
- **Required user approval:** Approve any population appearance redesign, imported characters, or framework-level rendering/animation change.

### NPA-02 — Animation and LOD are approximations, not a complete NPC system

- **Evidence:** `poseNpc()` drives L0/L1 transforms with R3F `useFrame`; motion types include idle, walk, turn, talk, work, sit, and radio. The `path` motion is a deterministic back-and-forth loop, not navigation or AI. L2 instances are static. [`getFayidNpcTier()`](../../../src/world/fayid/FayidNpcRoster.ts:127) uses thresholds of 24 m for interactive L0 and 110 m for nearby L1; farther actors are L2.
- **File path:** `src/world/fayid/FayidNpcPopulation.tsx:134-201,254-284,355-404`; `src/world/fayid/FayidNpcRoster.ts:127-139`; `docs/world/fayid/FAYID_NPC_PLAN.md:24-38`.
- **Current behavior:** Distance changes the rendered detail tier. L0 adds small face/belt detail over L1. L2 uses two instanced batches and does not animate.
- **Problem:** The system has no navigation, behavior tree, occlusion handling, animation clips, or evidence that all requested movements are naturally represented. `interactive` affects LOD selection only.
- **Recommended correction:** Keep the existing authored roster and motion system for now. If redesign is approved, define scene-specific behavior and representation requirements first; add animation/detail only to measured, nearby actors. Avoid a new NPC framework absent a demonstrated need.
- **Dependencies:** Approved role/behavior list, animation references, scene-state ownership, and performance baseline.
- **Risk:** More animation or per-actor state may worsen frame time; aggressive batching/LOD may reduce close-up quality or variety.
- **Required user approval:** Approve character visual/behavior changes and any new NPC framework.

### NPA-03 — Frustum metric is not visibility culling or interaction

- **Evidence:** The population computes a bounding sphere per roster actor and checks camera-frustum intersection for reporting. The renderer still maps high-detail and distant actor lists from tiers; the plan explicitly states that this count ignores building occlusion and does not hide actors. There is no NPC-specific collision or general dialogue/interact system.
- **File path:** `src/world/fayid/FayidNpcPopulation.tsx:440-469,506-528`; `src/world/fayid/FayidNpcRoster.ts:73-110`; `docs/world/fayid/FAYID_NPC_PLAN.md:35-38,53`.
- **Current behavior:** The overlay reports actor counts by tier and camera-frustum bounds. Roster `interactive` flags do not create actual E-key interactions or colliders.
- **Problem:** “Visible NPC count” can overstate unobstructed visible characters; the metrics cannot prove 42 distinct figures are visually legible at once.
- **Recommended correction:** Label existing counts as frustum-intersection counts. If acceptance requires unobstructed visibility or actual interactions, add separate, tested criteria and a specific implementation only after approval.
- **Dependencies:** Definition of “visible,” approved gameplay interactions, building occlusion strategy, and measurement tooling.
- **Risk:** Treating the current overlay as true visibility/interaction can misstate acceptance or cause NPCs to clip through scene objects.
- **Required user approval:** Approve new occlusion, collision, or interaction behavior before implementing it.

### NPA-04 — The reported ~1.8 FPS is a serious but uncontrolled whole-scene measurement

- **Evidence:** The NPC plan records a fresh local preview reload and a frame-delta average from roughly a one-second overlay bucket. Whole-base view reports 542.1 ms (~1.85 FPS), 1,174 scene draw calls, 85,638 triangles; ADMIN-01 view reports 534.8 ms (~1.87 FPS), 233 draw calls, 60,494 triangles. Those draw-call/triangle values are renderer-wide, not NPC-only. No NPC-disabled baseline or target-device comparison is recorded.
- **File path:** [`FAYID_NPC_PLAN.md`](./FAYID_NPC_PLAN.md:44); `src/world/fayid/FayidNpcPopulation.tsx:440-500` (measurement collection); [`FAYID_ATMOSPHERE_QA.md`](./FAYID_ATMOSPHERE_QA.md:22).
- **Current behavior:** The overlay tracks maximum frustum-intersecting count, tier counts, average frame delta, draw calls, and triangles. The measurement record does not state hardware, resolution, repeat count, warm-up, GPU timing, or controlled camera/load state.
- **Problem:** The result establishes a reported preview slowdown but does not establish that NPCs caused it or that 1.8 FPS is reproducible. Another QA record reports roughly 42 ms and 27 ms in wide/close views with similar draw-call counts, so the discrepancy is unresolved.
- **Recommended correction:** Before optimizing, measure a repeatable comparison on agreed target hardware: same view/resolution/settings/load state with NPCs on/off, multiple warm samples, frame-time distribution, draw calls, triangles, and GPU timing if available. Record other scene components and shadow settings in the same run.
- **Dependencies:** Target hardware, browser/runtime, stable camera positions, and controlled load/warm-up procedure.
- **Risk:** Changing or removing NPC content based only on the existing overlay may not fix the bottleneck and may unnecessarily reduce the intended population.
- **Required user approval:** Agree on target hardware and performance acceptance criteria before using measurements to gate production quality.

### NPA-05 — Other plausible scene-wide contributors remain unisolated

- **Evidence:** The environment has numerous procedural facilities/props and the atmosphere uses a 2048 × 2048 shadow map plus per-frame dust-mote updates. Existing measurements are renderer-wide. The separate terrain-prototype benchmark is not an airbase baseline.
- **File path:** `src/world/fayid/FayidAirBase.tsx`; `src/world/fayid/FayidAtmosphere.tsx:94-162`; `docs/world/fayid/FAYID_ATMOSPHERE_QA.md:5-6,22-24`; `docs/world/fayid/FAYID_TECHNICAL_AUDIT.md`, performance section.
- **Current behavior:** No subsystem-attributed GPU/CPU profile is recorded for the airbase.
- **Problem:** FPS cannot be assigned to NPCs, shadows, surface draw calls, browser automation, CPU/GPU throttling, or another cause from existing data.
- **Recommended correction:** Profile the integrated scene by toggling or isolating subsystems in controlled test builds; do not make a production optimization claim until before/after measurements are comparable.
- **Dependencies:** Instrumentation and an approved diagnostic test setup.
- **Risk:** Optimizing an unproven contributor can cause visual regression while leaving the actual bottleneck untouched.
- **Required user approval:** Approve any diagnostic toggles that change scene composition; approve visual trade-offs after profiling.

## Prioritized next steps (proposal only)

1. Establish repeatable whole-scene and NPC-disabled measurements on target hardware.
2. Identify whether the bottleneck is CPU, GPU, draw-call, shadow, or other scene work before choosing an optimization.
3. If justified, compare one measured change at a time (instancing/batching, animation update scope, shadow participation, or distance behavior) and visually review it.
4. Treat the current 42 count as roster/frustum data, not a historical headcount or unobstructed-visibility claim.

These are diagnostic recommendations, not authorization to alter the NPC system.
