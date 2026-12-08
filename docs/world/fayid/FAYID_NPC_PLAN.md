# Fayid NPC Plan

## Status

Implemented as a first-pass, local React Three Fiber population. The preview has been run and the figures render. This is a production blockout, not a historically verified character-art pass or a target-hardware performance sign-off.

The target of 35–50 people is a visual production target, not a historical headcount.

## Population

The roster contains 42 uniquely identified characters, distributed as follows:

| Area | Count |
|---|---:|
| Administration | 6 |
| Communications | 4 |
| Maintenance (hangar/workshop) | 6 |
| Service | 5 |
| Personnel | 6 |
| Security | 4 |
| Distant background | 11 |
| **Total** | **42** |

Roles represented: 13 soldiers, 8 aircraft technicians, 6 drivers, 4 guards, 3 medical staff, 2 officers, 2 radio operators, 2 storekeepers, and 2 mess staff. Four roster entries are flagged interactive. Actions represented are idle, walk, turn, talk, work, sit, and radio; selected characters carry a radio, clipboard, toolbox, or crate. Patrol paths are authored, deterministic loops, not navigation or AI.

The roster and LOD thresholds are in [`FayidNpcRoster.ts`](../../../src/world/fayid/FayidNpcRoster.ts). Tests check roster size and unique IDs, role/action coverage, initial character spacing, and actor/path positions against bounds and collidable facilities. They do not prove that patrols avoid one another throughout their full motion.

## Rendering and behavior

- [`FayidNpcPopulation.tsx`](../../../src/world/fayid/FayidNpcPopulation.tsx) creates shared low-poly geometry and materials; nearby characters use those assets rather than separate imported models.
- L0 and L1 use the same articulated figure and procedural poses. L0 adds a small amount of face/belt detail; L1 omits that detail. Their animation is driven with R3F `useFrame`.
- L2 uses two `InstancedMesh` batches for distant body/head silhouettes. These instances are static; the L2 tier does not currently animate.
- Palette variation is selected from six uniform colors and four skin colors, with role offsets and stable ID-derived variation. There is no body-height, headwear, insignia, or detailed clothing variation.
- Roster LOD: an interactive character within 24 m is L0; any character within 110 m is L1 unless already L0; all others are L2.
- Distance selects model detail, but there is no NPC-specific collision, general-purpose dialogue/interact system, or occlusion culling. The `interactive` roster flag currently selects LOD; it does not itself create an interaction.
- [`FayidAirBase.tsx`](../../../src/world/fayid/FayidAirBase.tsx) mounts the population and forwards preview metrics. [`Scene01TheWait.tsx`](../../../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx) reuses the same character renderer for its two named characters and retains its existing dialogue triggers; this does not add interactions to the 42-person airbase roster.

The preview's visibility count is based on bounding spheres intersecting the camera frustum. It does not account for occlusion by buildings and is not a count of unobstructed pixels. Frustum intersection is used for reporting; the population is not explicitly hidden by that test.

## Appearance and historical status

Characters are provisional fictional, low-poly blockouts. They have muted palette variation but no researched national insignia or rank markings. Available search results included period-photo candidates, but direct image access returned 403 errors, so the images could not be visually reviewed. No particular uniform, headwear, or role-specific historical clothing detail is claimed as verified. Review suitable, accessible references before creating a more specific uniform pass. Do not assign these fictional characters historical identities.

## Preview measurements

Measured in the local preview at `http://127.0.0.1:4179/#fayid-greybox`, after a fresh reload. Values below are the rendered overlay values; frame interval is an average of R3F frame deltas over its most recent approximately one-second reporting bucket.

| Camera view | NPCs in frustum / roster | Session max | L0 / L1 / L2 in frustum | Frame interval | Scene draw calls | Scene triangles |
|---|---:|---:|---:|---:|---:|---:|
| Whole-base overview | 42 / 42 | 42 | 0 / 0 / 42 | 542.1 ms (~1.85 FPS) | 1,174 | 85,638 |
| ADMIN-01 front | 4 / 42 | 42 | 1 / 1 / 2 | 534.8 ms (~1.87 FPS) | 233 | 60,494 |

**Measured maximum:** 42 roster entries intersected the camera frustum in the whole-base preview; the session maximum shown by the overlay was 42. This is the measured frustum-based maximum for these preview views, not proof that all 42 were unobstructed or visually distinguishable at once.

Draw calls and triangles are renderer-wide scene statistics, not NPC-only costs. The frame interval is not a GPU timer or a controlled hardware benchmark. The preview reported roughly 1.8 FPS in both captures, which is a serious performance warning; no NPC-disabled baseline or target-device comparison was taken, so the population's individual contribution is unknown. Profile the scene on the intended hardware before accepting performance. Prioritize a controlled baseline comparison, draw-call reduction, and reviewing the broader scene before production approval.

## Validation and remaining work

- `npm test`: passed, 18 test files and 85 tests.
- `npx vite build`: passed; Vite reported the existing large-chunk warning (the main bundle is over 500 kB).
- Existing type-check and lint diagnostics remain outside this change: the type-check reports `tests/scene01Navigation.test.ts:70` (`null` assigned to `string`), and lint reports Scene 01 controller immutability diagnostics plus its refs warning.
- Browser preview reloaded without a runtime exception; it logged a Three.js `Clock` deprecation warning.

Before calling the system production-ready:

1. Profile whole-scene and NPC-disabled baselines on target hardware; investigate the measured frame interval and high whole-base draw-call count.
2. Decide whether L2 needs simple animation and implement it if required by the approved brief.
3. Add real interaction/collision only where gameplay requires it; do not treat the roster's `interactive` flag as a completed interaction system.
4. Review accessible period references before adding clothing-specific details.
