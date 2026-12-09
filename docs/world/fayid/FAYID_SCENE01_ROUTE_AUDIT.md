# Scene 01 Route and Integration Audit

**Scope:** Current `#scene-01` player start, vehicle, route, interactions, building access, collision, dialogue triggers, and scene completion.
**Status:** Read-only audit. No route, story, dialogue, building, or source changes were made.

## Confirmed route and interaction map

| Step | Current target / behavior | Evidence |
|---|---|---|
| P0 — Vehicle start | Player starts seated in the procedural utility vehicle at the `VEHICLE-01` staging area. The vehicle uses the approved Fayid layout origin and a 90° scene transform; its position is derived from the masterplan, not an absolute historical coordinate. | `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config.ts:13-33,42-53`; `Scene01TheWait.tsx:525-530`; `src/world/fayid/FayidMasterplan.ts:154-163`. |
| P1 — Exit | After the opening sequence completes, `E` starts the exit-camera transition to the on-foot state. | `Scene01TheWait.tsx:658-679`; `Scene01PlayerController.tsx` (vehicle entry/exit handling). |
| P2 — Waiting area | A fixed scene-local waiting point leads toward the gathering area. The scene uses local points transformed into the approved staging position; the point is not a surveyed location. | `Scene01Config.ts:36-53,59-71`; `Scene01Navigation.ts:78-105`. |
| P3 — Conversation | Mahmoud/Fawzy and their conversation point are scene-specific transformed positions. Approach dialogue may start within 12.5 m; arrival at about 2.5 m starts the conversation. | `Scene01Config.ts:45-47,74-75`; `Scene01TheWait.tsx:142-184,189-223,544-560`. |
| P4 — Shelter and inspections | The scene includes the shelter target plus water-container and notice-board inspection targets. After the main conversation, E may start the remaining NPC conversations or inspect available objects at the scene interaction range. | `Scene01TheWait.tsx:189-223,705-743`; `Scene01Config.ts`. |
| P5 — Building viewpoint | A scene-local viewpoint trigger starts its existing dialogue sequence after route requirements are satisfied. It is not currently an ADMIN-01 entrance or interior traversal. | `Scene01Navigation.ts:82-105`; `Scene01TheWait.tsx:660-679`. |
| P6 — Return/ending | Returning to and entering the vehicle after the viewpoint sequence starts the ending dialogue. Completing it sets `sceneReady` and displays a readiness message; no automatic Scene 02 transition is established by this state. | `Scene01TheWait.tsx:672-679,768-785,992-1010`. |

This order summarizes current code gates; it does not certify the full route has been manually completed. The Scene 01 QA report records only partial route verification.

## Exact waypoint and interaction coordinates

The scene declares these coordinates in its local route frame. The route transform has `rotationY = π/2` and is anchored at the derived `VEHICLE-01` staging position `(7.5, 0, 126.5)` in Fayid-local coordinates. The transformed X/Z values below are calculated from the source formula; they are production placements, not global GIS or historical coordinates.

Transform: `x' = 7.5 + z`, `z' = 126.5 − x` for `rotationY = π/2`.

| Point | Local scene X/Z | Transformed Fayid-local X/Z |
|---|---:|---:|
| P0 vehicle/start | (0,0) | (7.5,126.5) |
| P1 exit waypoint | (2,1) | (8.5,124.5) |
| P2 waiting area | (7,4) | (11.5,119.5) |
| P3 conversation | (12,7) | (14.5,114.5) |
| P4 shelter | (16,10) | (17.5,110.5) |
| P5 operations/building viewpoint | (9,14) | (21.5,117.5) |
| P6 return-to-vehicle | (−1.95,0.05) | (7.55,128.45) |
| Player seated start | (−0.45,−0.15) | (7.35,126.95) |
| Player exit point | (−1.95,0.05) | (7.55,128.45) |
| Waiting-area interaction | (7,4) | (11.5,119.5) |
| Conversation interaction | (12,7) | (14.5,114.5) |
| Mahmoud | (11,7) | (14.5,115.5) |
| Fawzy | (13,7) | (14.5,113.5) |
| Water-container inspection | (17.5,10.8) | (18.3,109) |
| Notice-board inspection | (16,8.35) | (15.85,110.5) |
| Operations viewpoint trigger | (9,14) | (21.5,117.5) |

`adminBuilding` and `commsBuilding` positions are derived from the `ADMIN-01` and `COMMS-01` facility centers in `FayidMasterplan.ts`; `Scene01Config.ts` does not declare separate numeric building coordinates. The vehicle model’s own scene group is at the transformed vehicle staging origin with rotation `π/2`.

## Route finding SRA-01 — Scene-local points are rigidly mapped to the Fayid staging area

- **Evidence:** Player, vehicle, NPC, inspection, and route points are declared in `Scene01Config.ts`. The transform maps the scene into the vehicle-staging area with translation/rotation; the reported integration retains route ordering and does not scale it.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config.ts:10-75`; `Scene01TheWait.tsx:491-518,525-560`; `docs/world/fayid/FAYID_SCENE01_INTEGRATION_QA.md:7-12`.
- **Current behavior:** Scene 01 composes the Fayid base and its local environment. The route coordinates are gameplay placements, not surveyed or historical positions.
- **Problem:** The controller’s bounds and scene-specific points do not constitute a validated route through the whole Fayid base.
- **Recommended correction:** Keep the existing transform and dialogue sequence as the baseline. Any route revision should be scene-local and approved, with explicit entry/exit points tied to facility openings.
- **Dependencies:** Approved route design, building doors/interior toggles, and matching collision/nav data.
- **Risk:** A route change can move existing interactions, affect pacing, or make scene-local targets unreachable.
- **Required user approval:** Approve any change to route order, length, building access, or player bounds; do not alter dialogue without approval.

## Route finding SRA-02 — NPC interactions remain in fixed scene-specific coordinates

- **Evidence:** Mahmoud and Fawzy are placed at transformed `SCENE01_POSITIONS` points; their dialogue state and interactions are held inside `Scene01TheWait`. The Fayid NPC population's `interactive` flag does not create general character interaction.
- **File path:** `Scene01Config.ts:45-47,74-75`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:142-223,544-560,705-743`; `src/world/fayid/FayidNpcRoster.ts:73-110,127-139`.
- **Current behavior:** Scene 01 explicitly wires its two named characters and a small set of inspections; it does not interact with the full roster.
- **Problem:** Repositioning the base roster or relying on its `interactive` flags will not automatically update Scene 01 dialogue triggers.
- **Recommended correction:** Preserve the named character targets and their trigger ranges unless an approved route revision requires a coordinated position update. Keep any new building interactions separate from the existing dialogue.
- **Dependencies:** Stable target IDs, scene-state ownership, and collision/access tests.
- **Risk:** NPC rendering and interaction locations can diverge, resulting in invisible or unreachable triggers.
- **Required user approval:** Approve any new NPC target or interaction, and preserve the existing narrative/dialogue unless explicitly approved otherwise.

## Route finding SRA-03 — Scene 01 does not currently enter Fayid building interiors

- **Evidence:** Current scene composition mounts `FayidAirBase`; interior flags default off and the route controller has no ADMIN-01 or COMMS-01 door trigger. Separate approved interior layouts exist for ADMIN-01 and COMMS-01, but the Scene 01 route does not reference their room graph.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:491-518`; `src/world/fayid/FayidAirBase.tsx:428-442`; `src/world/fayid/FayidAdminInteriorLayout.ts`; `src/world/fayid/FayidCommsInterior.tsx`; `src/world/fayid/FayidCommsInteriorLayout.ts`.
- **Current behavior:** Scene 01 traverses its outdoor blockout and has a generic “building viewpoint”; its existing route does not connect through a real building doorway or room.
- **Problem:** Approved building interiors are not currently used by Scene 01, so the intended route does not leverage the implemented ADMIN-01 interior. COMMS-01 is a communications presence but has no Scene 01 interior interaction. The Scene 01 controller also limits movement to 30 m from the vehicle-start transform origin. The closest point of the registered ADMIN-01 footprint is about 31.3 m from that origin; a centered south-side entrance would be about 37.1 m away. Thus the current radius prevents reaching the actual building footprint.
- **Recommended correction:** Candidate revised route, subject to approval: keep P0/P1 and the existing waiting-area, Mahmoud/Fawzy, inspection, viewpoint, return, and dialogue order; route the existing building-viewpoint visit through the actual ADMIN-01 entrance, reception/corridor, and meeting-room connection, then exit to the existing exterior path. First approve a scene-local movement-bound change sufficient to reach and traverse the building; do not change global movement or scale. Keep COMMS-01 visible from the exterior route; only enter its radio/power rooms if the scene design explicitly approves that access. Add door triggers and matching room collision only if required.
- **Dependencies:** ADMIN-01/COMMS-01 interior render-state selection, exact exterior entrance coordinates, open-door collision, room pathing, approved scene route, and a revised local movement limit.
- **Risk:** Activating interior cutaway/open-door modes without a valid player transition can expose geometry, create collision gaps, or trap the player. Expanding the current radius can change pacing and expose paths not intended by the existing scene.
- **Required user approval:** Approve the interior route and any COMMS-01 access before implementation; no dialogue/script change is implied by this proposal.

### Existing relevant entrances (outside Scene 01 route wiring)

The approved Fayid architecture documentation records a south-facing front and north-facing rear door for ADMIN-01, and a west-facing personnel entrance for COMMS-01. The current Scene 01 scene does not define door interaction points or connect those openings to its route. Other facility entrances in the building register are not Scene 01 route targets. Their presence in the model does not establish a Scene 01 entrance trigger.

**Evidence:** [`FAYID_BUILDING_REGISTER.md`](./FAYID_BUILDING_REGISTER.md), ADMIN-01 exterior and COMMS-01 exterior sections; `FayidAirBase.tsx` interior toggles default to `false`; `Scene01TheWait.tsx:491-518` scene composition and `Scene01Config.ts:35-54` derived facility positions.

**Required approval:** Confirm which doorway (if any) the scene should use and whether the approved ADMIN-01/COMMS-01 interiors should be entered. Keep exact door trigger/collider placement synchronized with the building model and interior layout.

## Route finding SRA-04 — Collision is a mix of scene AABBs and Fayid footprint checks

- **Evidence:** Scene-local obstacles include the vehicle (`x=-1.4…1.4`, `z=-2.1…2.1`) and three rectangular shelter/boundary segments. The controller expands obstacles by a 0.35 m player radius and resolves X/Z movement separately. Fayid facility blocking is checked in local coordinates by the Fayid navigation helper.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation.ts:18-68,143-147`; `src/world/fayid/FayidNavigation.ts` (`FAYID_WALK_BOUNDS` and facility blockers); `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController.tsx:21-23,236-263`.
- **Current behavior:** Scene 01 walk speed is 2.4 m/s, player radius is 0.35 m, and movement is additionally capped to 30 m from the route-transform origin. The controller clamps to the Fayid walk bounds (documented in `FAYID_GEOMETRY_NAVIGATION_REVIEW.md` as X −649…+599 m, Z −449…+449 m); the Scene 01 radius cap is much tighter from the staging point. Vehicle exit/entry is gated by scene flags, while return proximity uses the interaction range. Collision is static rectangle/footprint blocking, not physics or mesh collision.
- **Problem:** New route/interior access must coordinate scene-local collision and Fayid building/interior occupancy; changing visible doors alone will not make a traversable opening. The vehicle itself is blocked as an obstacle while on foot; no swept vehicle path is established.
- **Problem:** New route/interior access must coordinate scene-local collision and Fayid building/interior occupancy; changing visible doors alone will not make a traversable opening.
- **Recommended correction:** Keep visual openings, scene triggers, and collision gaps sourced from the same approved door/room points. Add a targeted route test for each approved entrance and connected room.
- **Dependencies:** Approved door positions, interior layout, local coordinate transform, and test coverage.
- **Risk:** Clipping, blocked doorways, unintended perimeter escape, or scene targets behind blockers.
- **Required user approval:** Approve route/collision boundary changes; no new physics engine is justified by the current evidence alone.

## Route finding SRA-05 — Legacy building claim cannot be confirmed

- **Evidence:** `Scene01BuildingModels.tsx:223-273` defines two instances of a generic model (operations and store) but repository source search found no mount for `Scene01BuildingModels`. Current `#scene-01` routes through `App.tsx:18` to `Scene01TheWait.tsx:511-517`, which mounts `FayidAirBase`. No third legacy building was evidenced.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01BuildingModels.tsx:85-120,223-273`; `src/app/App.tsx:18`; `Scene01TheWait.tsx:511-517`; [`FAYID_BUILDING_INVENTORY.md`](./FAYID_BUILDING_INVENTORY.md).
- **Current behavior:** Current source composes the Fayid facilities in Scene 01. The two old generic instances are defined but not mounted in the searched source; a third legacy building is unidentified.
- **Problem:** The stated “three legacy buildings currently visible” cannot be validated from current source. Source definitions do not prove runtime visibility.
- **Recommended correction:** Preserve all legacy definitions and any separately identified objects. Request the expected third identity or exact view/source reference before reconciling the old scene.
- **Dependencies:** Scene-owner confirmation or a specific screenshot/runtime state.
- **Risk:** Deleting/moving content based on assumed identity would violate the preservation requirement.
- **Required user approval:** Confirm each legacy object before any modification.

## Scene completion and QA

- **Current transition:** `sceneReady` is a local completed-state indicator. No route to Scene 02 is found in the current `App.tsx` hash routing.
- **QA limit:** [`FAYID_SCENE01_INTEGRATION_QA.md`](./FAYID_SCENE01_INTEGRATION_QA.md) reports scene load, vehicle exit, movement, and first conversation as tested/partial; water/notice inspections, viewpoint, return, and ending were not manually verified. Browser automation reported roughly 1 FPS in that session and was not a target-hardware benchmark.
- **Approval needed:** Re-run the complete route after any approved route/interior change, on agreed target hardware. Do not claim full Scene 01 verification from current partial QA.

## Candidate route (proposal only)

1. Keep the existing parked-jeep start and exit at `VEHICLE-01`.
2. Keep the existing waiting-area, Mahmoud/Fawzy conversation, shelter, water/notice inspections, viewpoint, and return sequence in the same order.
3. If approved, make the ADMIN-01 viewpoint visit an actual door-to-room path through reception/corridor toward the meeting room, then back outside; preserve dialogue text and trigger ordering.
4. Keep COMMS-01 as an exterior communications presence. Add a COMMS-01 interior visit only if story/design explicitly requires it.
5. Return to the same vehicle and existing readiness ending; do not add a Scene 02 event or automatic transition.

This is a route-design proposal, not an implementation instruction. It needs scene-owner approval and targeted access/collision QA before code changes.
