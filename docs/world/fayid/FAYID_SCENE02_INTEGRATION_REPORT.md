# Fayid Scene 02 Integration Report

**Scene:** Scene 02 — The First Shock  
**Status:** Integration assessment only; no Scene 02 implementation has been made.  
**Decision:** Scene 02 is technically feasible using the existing Fayid environment, but it needs its own scene-state orchestration and small, explicit controls for NPC, radio, and dust state. It should render one instance of the shared base, not a second airport.

## Scope and guardrails

This report follows Phase 11 of the execution playbook. It does not implement a scene, alter source code, change Scene 01, or add dialogue. It does not specify an attack sequence, combat mechanics, attack effects, or the fictional commander's identity or appearance.

The approved scene boundary is when Salah begins searching for his fictional commander. That state must not imply that the commander has appeared, been located, or had any particular outcome.

## Confirmed findings

| Area | Confirmed current implementation | Scene 02 implication |
|---|---|---|
| Scene routing | [`App.tsx`](../../../src/app/App.tsx) routes `#scene-01`, `#fayid-greybox`, and `#terrain`. There is no Scene 02 route or scene component in the current implementation. | A Scene 02 route/orchestrator would be new work; it should be added only after this report and story design are approved. |
| Shared environment | [`FayidAirBase.tsx`](../../../src/world/fayid/FayidAirBase.tsx) renders the registered base layout, surface treatments, facilities, NPC population, and dust. Scene 01’s technical architecture documents that the existing `#scene-01` scene mounts this same base with planning helpers hidden. | Reuse the same base component and layout data. Render it once in the active scene; do not copy the airport or its facilities. |
| Scene state | [`Scene01TheWait.tsx`](../../../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx) keeps its dialogue, interaction, route, and ending state local to that scene component. | Scene 02 needs separate state and must not repurpose Scene 01 dialogue or progression flags. |
| NPCs | [`FayidNpcRoster.ts`](../../../src/world/fayid/FayidNpcRoster.ts) defines 42 uniquely identified fictional characters, fixed positions, roles, motions, and optional patrol paths. [`FayidNpcPopulation.tsx`](../../../src/world/fayid/FayidNpcPopulation.tsx) selects L0/L1/L2 presentation by distance; it has no scene-state or position-override input. The `interactive` roster flag currently affects LOD selection; it does not provide an interaction system. | Scene-specific changes need stable-ID overrides or another non-duplicating way to control existing actors. Do not add a second copy of an actor whose roster entry remains visible. Only change positions/behavior that the approved story design specifies. |
| Audio | [`FayidAmbientAudio.ts`](../../../src/world/fayid/FayidAmbientAudio.ts) provides opt-in procedural ambience, pause/resume, listener updates, and footsteps. Radio static is scheduled at random intervals; there is no public radio-state control. Scene 01 exposes a user-activated audio toggle. | Reuse the existing Web Audio system and preserve user activation. A later implementation needs explicit, scene-controlled radio states; random bursts should not contradict a defined scene state. Do not add an audio package. |
| Atmosphere | [`FayidAtmosphere.tsx`](../../../src/world/fayid/FayidAtmosphere.tsx) provides daylight and 48 instanced, low-opacity motes in fixed clusters. Dust has no scene-state input or event-triggered effect. | If approved, expose restrained scene-controlled dust variation through the existing effect. Do not use smoke, blast dust, fire, debris, or other effects that would assert an unapproved event. |
| Loading and assets | The existing scene uses procedural Fayid content and its established terrain/material loading path. Scene 01 reuses the shared NPC renderer for its own story characters. | The report identifies no need for a second asset-loading architecture, duplicated environment, or new framework. |
| Story and historical evidence | The Fayid masterplan identifies the story period as 5 June 1967 and labels Scene 02 “The First Shock.” The playbook provides the scene boundary and restrictions, but the inspected repository contains no Scene 02 implementation or separate detailed Scene 02 script. Existing project documentation treats the compact base layout as a production proposal, not a verified historical survey. | Story design must approve the actual sequence, character directives, positions, interactions, and objective wording before they are authored. Do not infer attack details or exact historical positions from the title or base layout. |

## Recommended integration architecture

1. **Keep the base as shared static environment.** A separate Scene 02 orchestrator should mount the existing `FayidAirBase` once with planning helpers disabled and use the approved vehicle/admin staging area. Do not mount Scene 01 and Scene 02 together or create another airport scene graph.
2. **Keep Scene 02 state separate.** Use a typed, scene-local progression model to drive approved NPC directives, radio/ambience state, dust settings, interactions, route access, and objective state. Scene 01's state and dialogue remain unchanged.
3. **Control existing actors by identity.** Prefer a small stable-ID state/position override on the existing population, or another approach that suppresses the corresponding baseline actor. Keep the 42-person roster as the baseline; do not create visible duplicates. Supported motions already include idle, walk, turn, talk, work, sit, and radio.
4. **Use explicit audio state.** Extend the existing ambient system only as needed for deterministic scene radio/ambience controls. Keep the current user-gesture activation requirement. Define state transitions in story design before assigning timing or radio content.
5. **Treat dust as atmosphere, not evidence of an attack.** Any density or movement change should remain subtle and be driven by approved environmental state. Do not imply cause, direction, or specific attack events.
6. **Keep interaction and objective logic non-combat.** Use scene-specific triggers and prompts; do not add weapons, combat, targeting, or attack simulation. The final state is reached when Salah begins searching, after which the scene stops or hands off according to separately approved transition design.
7. **Preserve route and collision behavior.** Change access only through approved scene state. Do not move base facilities, widen the existing scene route by assumption, or weaken collision to make a route appear open.

## Proposed files if implementation is later approved

These are impact estimates, not approved edits. No files in this table were changed for this report.

| File | Likely purpose |
|---|---|
| `src/game/chapters/chapter01/scenes/scene02-the-first-shock/Scene02TheFirstShock.tsx` | New Scene 02 orchestrator, local state, interactions, and composition around the shared environment. |
| `src/game/chapters/chapter01/scenes/scene02-the-first-shock/Scene02Config.ts` | Optional scene-specific, data-driven directives after story approval; avoid adding a config layer if the approved sequence does not need one. |
| `src/app/App.tsx` | Add a Scene 02 route/entry after approval. |
| `src/world/fayid/FayidNpcPopulation.tsx` | Add the smallest stable-ID override mechanism needed to change existing roster actors without duplication. Could remain untouched if the approved scene can use existing supported behavior without overrides. |
| `src/world/fayid/FayidAmbientAudio.ts` | Add explicit radio/ambience state controls only if the authored scene requires them. |
| `src/world/fayid/FayidAtmosphere.tsx` | Add controlled dust variation only if approved; preserve the current low-cost instanced effect. |
| `tests/scene02*.test.ts` and/or focused existing Fayid tests | Verify state transitions, actor uniqueness/overrides, route/access rules, and the exact terminal objective boundary. Use the repository’s established test organization. |

The shared base in `FayidAirBase.tsx` should not need a second copy or a new layout. Changes there should be avoided unless later implementation shows a concrete integration need.

## Main risks and mitigations

| Risk | Assessment | Mitigation |
|---|---|---|
| Duplicate base or NPCs | High if a separate copy of the environment or actors is composed. | Mount one shared base; control roster actors by stable IDs and suppress baseline instances when overridden. |
| Story details invented from the title | High: current Scene 02 documentation supplies a title and constraints, not a detailed event script. | Obtain story approval for beats, positions, radio state, interaction order, objective text, and transition before implementation. |
| Uncontrolled radio state | Current radio bursts are random and cannot be explicitly controlled by a scene. | Add a small deterministic control surface only after radio states are authored; test pause/resume and scene cleanup. |
| Visual effects interpreted as historical attack evidence | Current dust is ambient; a new burst or smoke effect could imply an unsupported event. | Limit changes to approved, subtle environment-state variation; no attack-specific visual effects without evidence and approval. |
| Scene 01 regression | Scene 01 has its own route, controller, dialogue, and local state. | Keep Scene 02 orchestration separate; add regression tests for existing Scene 01 behavior if shared interfaces change. |
| Performance | There is no controlled Scene 02 benchmark. Existing reports vary by view: the NPC preview recorded about 1.85 FPS and 1,174 draw calls in its whole-base view; the Scene 01 browser automation reported about 1 FPS. These are not target-hardware benchmarks. | Before acceptance, measure the integrated scene on target hardware and report frame time/FPS, draw calls, triangles, visible NPC count, and memory/load behavior. Do not claim performance based on preview-only counts. |
| Documentation drift | `FAYID_SPATIAL_VALIDATION.md` SV-08 describes Scene 01 as a separate blockout and says no Scene 02 architecture reuses a base. The newer technical architecture and Scene 01 QA describe Scene 01 as integrated with the shared Fayid base. | Treat the newer integration report/architecture as current for Scene 01; reconcile SV-08 in a separate documentation task rather than changing it as part of this report. |

## Approval gates before implementation

- Approve the Scene 02 story design and the exact scene beats; the current title alone is insufficient to author events.
- Approve which existing NPCs change behavior or position, with stable IDs and intended positions.
- Approve the scene's ambient/radio states and any environmental dust variation.
- Approve interactions, route-access changes, and objective wording.
- Confirm how the scene hands off or stops immediately when Salah begins searching; do not show or introduce the fictional commander.
- Confirm the target hardware/performance budget and obtain an integrated baseline.

## Validation status

This deliverable is a read-only technical assessment. No Scene 02 code, source files, route, tests, or game environment were modified, and no project checks were run. The report makes no claim that Scene 02 has been implemented or tested.

### Project references

- [Execution playbook, Phase 11](./03_USER_EXECUTION_PLAYBOOK.md)
- [Fayid Air Base masterplan, Scene 02](./02_FAYID_AIR_BASE_MASTERPLAN.md)
- [Technical architecture](./FAYID_TECHNICAL_ARCHITECTURE.md)
- [Scene 01 integration QA](./FAYID_SCENE01_INTEGRATION_QA.md)
- [Spatial validation, SV-08](./FAYID_SPATIAL_VALIDATION.md)
- [NPC plan and preview measurements](./FAYID_NPC_PLAN.md)
- [Atmosphere QA](./FAYID_ATMOSPHERE_QA.md)
