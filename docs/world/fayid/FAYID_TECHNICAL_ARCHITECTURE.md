# Fayid Air Base — Technical Architecture

**Status:** Phase 2 layout preserved; ADMIN-01, COMMS-01, WORKSHOP-01, and HANGAR-01 interiors and the approved facility exteriors implemented for review  
**Compatibility intent:** Preserve the existing world origin, terrain pipeline, and regions while reusing the approved Fayid base in Scene 01 without changing its dialogue or waypoint order.

## Module boundaries

| File | Responsibility |
|---|---|
| `src/world/fayid/FayidMasterplan.ts` | Local coordinate convention, planning/perimeter bounds, 17 facility records, ten routes, taxiway centerline, zone data, and footprint helper |
| `src/world/fayid/FayidNavigation.ts` | Local walk bounds, facility collision, and ADMIN-01/COMMS-01/WORKSHOP-01/HANGAR-01 doorway, room, partition, structure, and furniture collision for the walk-test controller |
| `src/world/fayid/FayidAdminBuilding.tsx` | Modular ADMIN-01 exterior plus an optional roof-cutaway/open-door mode for room review |
| `src/world/fayid/FayidAdminInterior.tsx` | ADMIN-01 rooms, furniture, period-neutral office props, instanced repeats, and warm utility lights |
| `src/world/fayid/FayidAdminInteriorLayout.ts` | ADMIN-01 room dimensions, walkable regions, wall openings, doors, and furniture collision bounds |
| `src/world/fayid/FayidBarracksBuilding.tsx` | Modular BARRACK-01 single-storey exterior with thick walls, framed personnel doors and windows, low gabled roof, concrete approach, and restrained weathering |
| `src/world/fayid/FayidCommsBuilding.tsx` | Modular COMMS-01 exterior plus a cutaway/open-door mode for the interior review and walk-through |
| `src/world/fayid/FayidCommsInterior.tsx` | COMMS-01 rooms, furniture, analog radio/power props, instanced dials, and warm utility lights |
| `src/world/fayid/FayidCommsInteriorLayout.ts` | COMMS-01 room dimensions, doorway/partition configuration, and movement colliders |
| `src/world/fayid/FayidControlBuilding.tsx` | Modular CONTROL-01 low-rise exterior with airfield-facing windows, thick walls, doors, flat roof/parapet, and restrained weathering |
| `src/world/fayid/FayidHangarBuilding.tsx` | Modular HANGAR-01 industrial exterior with gabled metal roof, visible portal structure, large sliding doors, high windows, personnel entrance, and connecting apron |
| `src/world/fayid/FayidHangarInterior.tsx` | HANGAR-01 cutaway interior, structural frames, connected support rooms, functional props, and utility lighting |
| `src/world/fayid/FayidHangarInteriorLayout.ts` | HANGAR-01 room bounds, partition openings, walkable regions, equipment colliders, and structural-post collision bounds |
| `src/world/fayid/FayidWorkshopBuilding.tsx` | Modular WORKSHOP-01 exterior with thick walls, framed service/personnel doors, windows, ventilation grilles, pitched roof, gables, service apron, and restrained weathering |
| `src/world/fayid/FayidWorkshopInterior.tsx` | WORKSHOP-01 maintenance bay and tool/parts store, procedural workshop props, instanced parts boxes, and utility lights |
| `src/world/fayid/FayidWorkshopInteriorLayout.ts` | WORKSHOP-01 room bounds, entrance and partition openings, walkable regions, and furniture collision bounds |
| `src/world/fayid/FayidStoreBuilding.tsx` | Modular STORE-01 warehouse exterior with thick walls, double metal service doors, personnel door, high windows, vents, gables, pitched roof, loading pad, and restrained weathering |
| `src/world/fayid/FayidClinicBuilding.tsx` | Modular CLINIC-01 exterior with thick walls, framed windows and personnel door, a shallow pitched roof and gables, supported entrance canopy, and concrete landing |
| `src/world/fayid/FayidMessBuilding.tsx` | Modular MESS-01 exterior with thick walls, a framed double-leaf entrance, divided windows, secondary door, shallow gabled roof, and covered entry |
| `src/world/fayid/FayidAirBase.tsx` | Procedural ground/surface strips, facility blocks, perimeter, and isolated first-person walk-test controller; delegates ADMIN-01, BARRACK-01, COMMS-01, HANGAR-01, CONTROL-01, WORKSHOP-01, STORE-01, CLINIC-01, and MESS-01 to their architecture components |
| `src/world/fayid/FayidGreyboxPreview.tsx` | Opt-in orbit/walk preview with a hideable building selector and per-building review camera presets |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config.ts`, `Scene01Navigation.ts`, and `Scene01PlayerController.tsx` | Rigidly map the existing Scene 01 route to the approved vehicle staging area and apply both Scene 01 prop and Fayid facility collision |
| `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx` | Mount the reusable Fayid environment and atmosphere into Scene 01 while preserving the original interaction and dialogue state |
| `src/world/fayid/FayidAudioListener.tsx` | Share camera-relative ambient-audio listener updates between the Fayid preview and Scene 01 |
| `src/app/App.tsx` | Adds the `#fayid-greybox` route and default-page link; existing terrain and Scene 01 routes are retained |
| `tests/fayidLayout.test.ts` | Focused checks for facility IDs/count, bounds, aviation connection, road graph anchors, and ADMIN-01/COMMS-01/WORKSHOP-01/HANGAR-01 walk-through paths |

The region is modular in presentation: its layout data, geometry, movement collision, and preview are Fayid-specific. It currently uses code-defined, typed TypeScript configuration rather than a runtime editor or external layout file. Coordinates and dimensions can be adjusted centrally in `FayidMasterplan.ts`.

## Coordinate and world integration contract

Layout points are local X/Z metres with +X east, +Z south, and Y vertical. `FayidAirBase` accepts an optional world-space origin offset for its group. The walk controller accepts the same origin and converts candidate movement positions back into local coordinates before collision checks.

The base remains in local X/Z planning metres with the default origin `[0, 0, 0]`. Scene 01 treats its existing gazetteer locality point as an approximate gameplay anchor, samples the existing DEM at the vehicle staging location for the base's vertical offset, and maps the route with a rigid +90-degree rotation and translation to VEHICLE-01. This mapping does not claim a surveyed airfield coordinate or historical placement, rescale the approved route, or modify `worldGrid.ts` or the region manifests.

## Rendering and geometry

- A local flat plane gives the preview a neutral ground reference; it does not modify or replace shared terrain.
- Facility geometry is low-poly box geometry with flat temporary colors. Runway, apron, staging area, taxiway, roads, and paths are separate simple surfaces.
- ADMIN-01 keeps the registered center, `24 × 14 m` footprint, `3.8 m` height, and collision record. Its 0.32 m wall depth, openings, frames, roof/parapet, steps, and generic plaster/concrete/painted-wood/metal materials are procedural. The exterior does not claim Fayid-specific historical construction details.
- ADMIN-01's `23.36 × 13.36 m` clear interior has a north-south corridor, entrance/reception, administrative office, officer's office, meeting room, and records/storage room. The five spaces connect through six door openings, including two short connectors. Interior partitions are 0.16 m thick; desks, chairs, filing, registers, paper maps/notices, a mechanical typewriter, analog telephones, and a meeting table use low-poly procedural geometry. Local warm utility lights illuminate each room. Repeated typewriter keys, filing-cabinet pulls, and record folders are instanced. All details are generic period-neutral interpretations, not Fayid-specific historical claims.
- COMMS-01 keeps the registered center, `9 × 7 m` footprint, `3.4 m` height, and collision record. Its 0.28 m walls, small framed openings, metal door, louvered vents, low parapet, and surface cable conduits use generic plaster/concrete/metal materials. No antenna or aerial is assumed without period-reference review.
- COMMS-01's `8.44 × 6.44 m` clear interior has a radio operations room and a connected power/cable room, separated by a 0.14 m partition with a 1.2 m doorway. The main room has a desk, analog console/dials, chair, headset, paper logs, message shelves, and cable trunking; the service room has a fuse panel, transformer, battery bank, and cable shelf. Warm utility lights and instanced console dials limit repeated draw calls. Props are generic period-neutral analog interpretations, not exact historical models.
- HANGAR-01 keeps the registered center, `55 × 28 m` footprint, `11 m` height, and collision record. Its 0.38 m walls, metal-clad gable form, portal columns, ribbed sliding doors, high windows, personnel entrance, and apron/road connectors use generic painted-metal and concrete materials. No aircraft or Fayid-specific construction detail is assumed.
- HANGAR-01's `54.24 × 27.24 m` clear floor keeps the main aircraft space open and adds a maintenance bay and tool/parts store (`9.78 × 13.53 m` each) along the east end. A 0.18 m partition has two 1.5 m openings; a 1.2 m internal doorway connects the support rooms. Overhead portal frames, a maintenance workbench, tool cabinets, mechanical stand, service cart, metal shelving, stacked parts crates, and warm utility lights are procedural, period-neutral geometry. Repeated structural members are instanced; crate meshes share geometry and material. No aircraft has been added.
- CONTROL-01 keeps the registered center, `12 × 9 m` footprint, `5 m` height, and collision record. Its 0.30 m wall depth, segmented north-facing windows, lintel, doors, flat roof/parapet, and generic plaster/concrete/painted-wood/metal materials are procedural. No tower or elevated observation room is assumed.
- WORKSHOP-01 keeps the registered center, `22 × 12 m` footprint, `4 m` height, and collision record. Its 0.28 m wall depth, gables, shallow pitched roof with simple ribs, framed service/personnel doors, rear windows, side vents, and concrete service apron use generic plaster/concrete/painted-metal materials. No locally specific construction detail is claimed.
- WORKSHOP-01's `21.44 × 11.44 m` clear floor is divided into a maintenance bay and a tool/parts store by a 0.18 m partition with a 1.2 m internal doorway. The south-facing 5.6 m service opening leads into the bay; the personnel door leads into the store. Two workbenches, tool cabinets, metal shelving, stacked parts boxes, a simplified mechanical drill, a service trolley, and utility lights are procedural, period-neutral stand-ins rather than historical claims. Repeated parts boxes are instanced.
- STORE-01 keeps the registered center, `16 × 10 m` footprint, `4.5 m` height, and collision record. Its 0.24 m wall depth, low gabled roof, double metal service doors, personnel door, high rear windows, side vents, and concrete loading pad use generic plaster/concrete/painted-metal materials. The service facade and pad meet the existing logistics-road approach; no locally specific construction detail is claimed.
- CLINIC-01 keeps the registered center, `12 × 8 m` footprint, `3.5 m` height, and collision record. Its 0.28 m wall depth, shallow gabled roof, west-facing framed entrance, modest canopy, and divided windows use generic plaster/concrete/painted-wood/metal materials. The entry landing meets the existing clinic-access spur; no medical symbols or local construction details are claimed.
- MESS-01 keeps the registered center, `18 × 12 m` footprint, `3.5 m` height, and collision record. Its 0.30 m wall depth, broad shallow gabled roof, west-facing framed double door, divided windows, secondary exit, and covered entrance use generic plaster/concrete/painted-wood/metal materials. The entry apron meets the existing personnel path; no restaurant-style features or local construction details are claimed.
- BARRACK-01 keeps the registered center, `35 × 18 m` footprint, `3.5 m` height, and collision record. Its thick plaster walls, regular dormitory-scale window rhythm, two framed south-facing doors, shallow gabled roof, and concrete approach use generic plaster/concrete/painted-wood/metal materials. The main entrance connector meets the existing personnel path; no local construction details or interior fit-out are claimed.
- The preview exposes exterior review views and dedicated ADMIN-01, COMMS-01, WORKSHOP-01, and HANGAR-01 room cameras. Roofs are cut away and exterior doors hidden only for the selected building's interior review or walk mode; normal exterior presentations are unchanged.
- The compact review menu is hidden by default and toggled with a persistent button. Selecting one building reveals only its review presets; `Whole base` restores free orbit controls.
- Curved route strips are built from typed centerline points and per-point miter joins. Duplicate consecutive route points and invalid widths throw an explicit error.
- Zone outlines and a local orientation marker provide spatial reference; the scene does not create per-label DOM roots.
- Geometry is created within the Fayid module. No shared global material/asset registry or new asset-loading path is introduced.

## Walk test and collision

The preview can switch between orbit controls and a local first-person controller. WASD/arrows move at a capped step rate; pointer drag looks around. Movement is clamped by the Fayid perimeter bounds and tests collidable facility footprints in local coordinates. X and Z movement are resolved independently to permit sliding alongside blockers. The gate remains an open passage; its visual posts do not block movement.

The controller is for greybox inspection only. It does not provide physics, gravity, terrain following, interaction triggers, vehicle movement, or multi-user state. ADMIN-01, COMMS-01, WORKSHOP-01, and HANGAR-01 have tested entry paths, room connections, and wall/furniture collision; other buildings remain footprint blockers without interiors. This should not be mistaken for a full navigation/mesh validation.

## Scene loading and existing systems

The review preview remains available through `#fayid-greybox`; `#scene-01` now mounts the same Fayid base with planning overlays hidden, keeps its existing terrain and ground-material loading path, and reuses the approved atmosphere and ambient-audio systems. Scene 01 imports Fayid layout/collision/rendering code; the Fayid module does not depend on Scene 01. The existing interaction order, dialogue data, and player waypoint order are retained, and no Scene 02 events are introduced. The approximate locality anchor is a planning integration point, not a verified historical airbase location.

## Performance and known limitations

This is a low-detail spatial prototype, not a benchmarked production environment. The 42-person NPC roster uses the existing L0/L1/L2 distance tiers and shared procedural character assets; scene-specific story characters reuse the same character system. Exterior buildings remain lightweight procedural geometry, and atmosphere shadows and instanced surface details are reused in Scene 01. Browser/GPU performance depends on the active scene and target hardware; see `FAYID_SCENE01_INTEGRATION_QA.md` for the integration test measurements. Occlusion/streaming, terrain blend, and target-hardware budgets remain open validation work.

Other limitations: no global site coordinate or elevation; no surveyed/historical layout claims; no terrain-grade/foundation treatment; no vehicle/aircraft swept paths; no full perimeter gate security; and no runtime-configurable layout editor. The browser preview has received a visual and input smoke test; the greybox is ready for user review, not production acceptance.

## HANGAR-01 verification run

- `npm test`: passed, 69 tests across 16 files, including 13 Fayid layout/navigation tests.
- `npm run lint`: the Fayid files report no lint errors; the full run still reports three existing `react-hooks/immutability` errors and one warning in the unchanged `Scene01PlayerController.tsx`.
- `npx vite build`: passed; Vite reports a 1.49 MB minified JavaScript chunk over its 500 kB advisory threshold.
- Browser smoke test at `#fayid-greybox`: HANGAR-01 rendered in the front, side, rear, three-quarter, and player-eye-level review views; all five captures were provided for review. The existing Three.Clock deprecation warning remains.
- `npm run check`: stops at type-check because of the existing `tests/scene01Navigation.test.ts:70` assignment of `null` to a `string`. Tests and the Vite bundle were run separately and passed.

## BARRACK-01 verification run

- `npm test`: passed, 70 tests across 16 files, including the BARRACK-01 anchor, collision, and personnel-path regression.
- `npm run lint`: the new BARRACK-01 component and other Fayid files report no lint errors; the full run still reports three existing errors and one warning in the unchanged `Scene01PlayerController.tsx`.
- `npx vite build`: passed; 617 modules transformed. Vite reports a 1.50 MB minified JavaScript chunk over its 500 kB advisory threshold.
- Browser smoke test at `#fayid-greybox`: BARRACK-01 rendered in the front, side, rear, three-quarter, and player-eye-level review views. The existing Three.Clock deprecation warning remains.
- `npm run check`: stops at type-check because of the existing `tests/scene01Navigation.test.ts:70` assignment of `null` to a `string`; the test suite and Vite bundle were run independently and passed.

## COMMS-01 interior verification run

- `npm test`: passed, 71 tests across 16 files. The Fayid tests verify the two rooms fit the approved footprint, the exterior approach and inter-room route remain unblocked, and walls, the desk, and transformer block movement.
- `npx vite build`: passed; 619 modules transformed. Vite reports a minified JavaScript chunk above its 500 kB advisory threshold.
- Browser review at `#fayid-greybox`: both the radio operations room and power/cable room views rendered; screenshots were captured with the review menu hidden. The existing Three.Clock deprecation warning remains.
- `npm run lint`: still fails only on three existing `react-hooks/immutability` errors and one warning in the unchanged `Scene01PlayerController.tsx`; no COMMS/Fayid diagnostics were reported.
- `npm run check`: stops at the existing `tests/scene01Navigation.test.ts:70` type error (`null` assigned to `string`), before lint, tests, or build. Those checks were run independently as listed above.

## ADMIN-01 interior verification run

- `npm test`: passed, 73 tests across 16 files. ADMIN-01 coverage verifies the room bounds and door-to-wall openings, clear routes through the entrance, reception, meeting connector, and records passage, and collision at partitions, desks, filing, and shelves.
- `npx vite build`: passed; 621 modules transformed. Vite reports a minified JavaScript chunk above its 500 kB advisory threshold.
- Browser review at `#fayid-greybox`: all five room views rendered and screenshots were captured with the review menu hidden. The cutaway and open exterior doors are limited to ADMIN-01 interior views or walk mode; the default exterior remains unchanged. The existing Three.Clock deprecation warning remains.
- `npm run lint`: reports three existing `react-hooks/immutability` errors and one warning in the unchanged `Scene01PlayerController.tsx`; no ADMIN/Fayid diagnostics were reported.
- `npm run check`: stops at the existing `tests/scene01Navigation.test.ts:70` type error (`null` assigned to `string`), before its remaining checks. Tests and build were run independently as listed above.

## WORKSHOP-01 interior verification run

- `npm run test`: passed, 75 tests across 16 files. WORKSHOP-01 checks cover both room bounds, the service and personnel entrance routes, the partition doorway, and collision at the partition, workbench, and trolley.
- `npx vite build`: passed; 623 modules transformed. Vite reports a minified JavaScript chunk above its 500 kB advisory threshold.
- Browser review at `#fayid-greybox`: both the maintenance bay and tool/parts store room views rendered and screenshots were captured with the review menu collapsed. The cutaway is limited to WORKSHOP-01 interior review or walk mode; the standard exterior remains intact. No current page error appeared after a reload; the existing Three.Clock deprecation warning remains.
- `npm run lint`: reports three existing `react-hooks/immutability` errors and one warning in the unchanged `Scene01PlayerController.tsx`; no WORKSHOP/Fayid diagnostics were reported.
- `npm run check`: stops at the existing `tests/scene01Navigation.test.ts:70` type error (`null` assigned to `string`) before lint, tests, and build. The test suite and Vite bundle were run independently and passed.

## HANGAR-01 interior verification run

- `npm run test`: passed, 77 tests across 16 files. Hangar coverage checks room fit, doorway widths, walkable routes from both entrances through both support rooms, and blocking at the partitions, structural posts, workbench, cart, and parts crates.
- `npx vite build`: passed; 625 modules transformed. Vite reports a 1.54 MB minified JavaScript chunk over its 500 kB advisory threshold.
- Browser review at `#fayid-greybox`: the main hangar floor, maintenance bay, and tool/parts store rendered; screenshots were captured from all three views with the review menu hidden. The known Three.Clock deprecation warning remains.
- `npm run lint`: still reports three existing `react-hooks/immutability` errors and one warning in the unchanged `Scene01PlayerController.tsx`; no Fayid diagnostics were reported.
- `npm run check`: stops in type-check at the existing `tests/scene01Navigation.test.ts:70` error (`null` assigned to `string`), before its remaining checks. Tests and build were run separately and passed.
- Collision verification is through the existing greybox controller's occupancy tests and sampled route traces; a manual physics walk-through was not performed.
