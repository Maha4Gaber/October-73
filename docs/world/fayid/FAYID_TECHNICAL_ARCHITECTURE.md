# Fayid Air Base — Technical Architecture

**Status:** Phase 2 layout preserved; ADMIN-01, COMMS-01, HANGAR-01, CONTROL-01, WORKSHOP-01, STORE-01, CLINIC-01, MESS-01, and BARRACK-01 exteriors implemented for review  
**Compatibility intent:** Preserve the existing world origin, terrain pipeline, regions, and Scene 01 behavior.

## Module boundaries

| File | Responsibility |
|---|---|
| `src/world/fayid/FayidMasterplan.ts` | Local coordinate convention, planning/perimeter bounds, 17 facility records, ten routes, taxiway centerline, zone data, and footprint helper |
| `src/world/fayid/FayidNavigation.ts` | Local walk bounds and footprint-based collision checks for the walk-test controller |
| `src/world/fayid/FayidAdminBuilding.tsx` | Modular ADMIN-01 exterior: thick walls with openings, doors/windows, flat roof and parapet, steps, and restrained surface weathering |
| `src/world/fayid/FayidBarracksBuilding.tsx` | Modular BARRACK-01 single-storey exterior with thick walls, framed personnel doors and windows, low gabled roof, concrete approach, and restrained weathering |
| `src/world/fayid/FayidCommsBuilding.tsx` | Modular COMMS-01 exterior with thick walls, small framed openings, louvered vents, metal door, roof/parapet, visible cable conduits, and restrained weathering |
| `src/world/fayid/FayidControlBuilding.tsx` | Modular CONTROL-01 low-rise exterior with airfield-facing windows, thick walls, doors, flat roof/parapet, and restrained weathering |
| `src/world/fayid/FayidHangarBuilding.tsx` | Modular HANGAR-01 industrial exterior with gabled metal roof, visible portal structure, large sliding doors, high windows, personnel entrance, and connecting apron |
| `src/world/fayid/FayidWorkshopBuilding.tsx` | Modular WORKSHOP-01 exterior with thick walls, framed service/personnel doors, windows, ventilation grilles, pitched roof, gables, service apron, and restrained weathering |
| `src/world/fayid/FayidStoreBuilding.tsx` | Modular STORE-01 warehouse exterior with thick walls, double metal service doors, personnel door, high windows, vents, gables, pitched roof, loading pad, and restrained weathering |
| `src/world/fayid/FayidClinicBuilding.tsx` | Modular CLINIC-01 exterior with thick walls, framed windows and personnel door, a shallow pitched roof and gables, supported entrance canopy, and concrete landing |
| `src/world/fayid/FayidMessBuilding.tsx` | Modular MESS-01 exterior with thick walls, a framed double-leaf entrance, divided windows, secondary door, shallow gabled roof, and covered entry |
| `src/world/fayid/FayidAirBase.tsx` | Procedural ground/surface strips, facility blocks, perimeter, and isolated first-person walk-test controller; delegates ADMIN-01, BARRACK-01, COMMS-01, HANGAR-01, CONTROL-01, WORKSHOP-01, STORE-01, CLINIC-01, and MESS-01 to their architecture components |
| `src/world/fayid/FayidGreyboxPreview.tsx` | Opt-in orbit/walk preview with a hideable building selector and per-building review camera presets |
| `src/app/App.tsx` | Adds the `#fayid-greybox` route and default-page link; existing terrain and Scene 01 routes are retained |
| `tests/fayidLayout.test.ts` | Focused checks for facility IDs/count, bounds, aviation connection, road graph anchors, and administration walk approach |

The region is modular in presentation: its layout data, geometry, movement collision, and preview are Fayid-specific. It currently uses code-defined, typed TypeScript configuration rather than a runtime editor or external layout file. Coordinates and dimensions can be adjusted centrally in `FayidMasterplan.ts`.

## Coordinate and world integration contract

Layout points are local X/Z metres with +X east, +Z south, and Y vertical. `FayidAirBase` accepts an optional world-space origin offset for its group. The walk controller accepts the same origin and converts candidate movement positions back into local coordinates before collision checks.

No UTM site anchor, terrain sample, elevation datum, shared-world transform, or terrain overlay is supplied by this phase. The default origin is local `[0, 0, 0]`. Do not infer a real airbase position from the local origin or the Scene 01 locality point. A later integration must validate the site and full terrain coverage, then use one explicit local-to-world adapter without changing `worldGrid.ts` or the existing region manifests.

## Rendering and geometry

- A local flat plane gives the preview a neutral ground reference; it does not modify or replace shared terrain.
- Facility geometry is low-poly box geometry with flat temporary colors. Runway, apron, staging area, taxiway, roads, and paths are separate simple surfaces.
- ADMIN-01 keeps the registered center, `24 × 14 m` footprint, `3.8 m` height, and collision record. Its 0.32 m wall depth, openings, frames, roof/parapet, steps, and generic plaster/concrete/painted-wood/metal materials are procedural. The exterior does not claim Fayid-specific historical construction details.
- COMMS-01 keeps the registered center, `9 × 7 m` footprint, `3.4 m` height, and collision record. Its 0.28 m walls, small framed openings, metal door, louvered vents, low parapet, and surface cable conduits use generic plaster/concrete/metal materials. No antenna or aerial is assumed without period-reference review.
- HANGAR-01 keeps the registered center, `55 × 28 m` footprint, `11 m` height, and collision record. Its 0.38 m walls, metal-clad gable form, portal columns, ribbed sliding doors, high windows, personnel entrance, and apron/road connectors use generic painted-metal and concrete materials. No aircraft or Fayid-specific construction detail is assumed.
- CONTROL-01 keeps the registered center, `12 × 9 m` footprint, `5 m` height, and collision record. Its 0.30 m wall depth, segmented north-facing windows, lintel, doors, flat roof/parapet, and generic plaster/concrete/painted-wood/metal materials are procedural. No tower or elevated observation room is assumed.
- WORKSHOP-01 keeps the registered center, `22 × 12 m` footprint, `4 m` height, and collision record. Its 0.28 m wall depth, gables, shallow pitched roof with simple ribs, framed service/personnel doors, rear windows, side vents, and concrete service apron use generic plaster/concrete/painted-metal materials. No locally specific construction detail is claimed.
- STORE-01 keeps the registered center, `16 × 10 m` footprint, `4.5 m` height, and collision record. Its 0.24 m wall depth, low gabled roof, double metal service doors, personnel door, high rear windows, side vents, and concrete loading pad use generic plaster/concrete/painted-metal materials. The service facade and pad meet the existing logistics-road approach; no locally specific construction detail is claimed.
- CLINIC-01 keeps the registered center, `12 × 8 m` footprint, `3.5 m` height, and collision record. Its 0.28 m wall depth, shallow gabled roof, west-facing framed entrance, modest canopy, and divided windows use generic plaster/concrete/painted-wood/metal materials. The entry landing meets the existing clinic-access spur; no medical symbols or local construction details are claimed.
- MESS-01 keeps the registered center, `18 × 12 m` footprint, `3.5 m` height, and collision record. Its 0.30 m wall depth, broad shallow gabled roof, west-facing framed double door, divided windows, secondary exit, and covered entrance use generic plaster/concrete/painted-wood/metal materials. The entry apron meets the existing personnel path; no restaurant-style features or local construction details are claimed.
- BARRACK-01 keeps the registered center, `35 × 18 m` footprint, `3.5 m` height, and collision record. Its thick plaster walls, regular dormitory-scale window rhythm, two framed south-facing doors, shallow gabled roof, and concrete approach use generic plaster/concrete/painted-wood/metal materials. The main entrance connector meets the existing personnel path; no local construction details or interior fit-out are claimed.
- The preview exposes front, side, rear, three-quarter, and player-eye-level views for all implemented exteriors. Their registered building footprints and collision records remain unchanged; doors are visual closed panels until the interior phase.
- The compact review menu is hidden by default and toggled with a persistent button. Selecting one building reveals only its review presets; `Whole base` restores free orbit controls.
- Curved route strips are built from typed centerline points and per-point miter joins. Duplicate consecutive route points and invalid widths throw an explicit error.
- Zone outlines and a local orientation marker provide spatial reference; the scene does not create per-label DOM roots.
- Geometry is created within the Fayid module. No shared global material/asset registry or new asset-loading path is introduced.

## Walk test and collision

The preview can switch between orbit controls and a local first-person controller. WASD/arrows move at a capped step rate; pointer drag looks around. Movement is clamped by the Fayid perimeter bounds and tests collidable facility footprints in local coordinates. X and Z movement are resolved independently to permit sliding alongside blockers. The gate remains an open passage; its visual posts do not block movement.

The controller is for greybox inspection only. It does not provide physics, gravity, terrain following, interaction triggers, vehicle movement, building interiors, door collision, or multi-user state. The administration walk path is tested as a local route sample and should not be mistaken for a full navigation/mesh validation.

## Scene loading and existing systems

The preview is loaded only through `#fayid-greybox`. Existing `#terrain` and `#scene-01` branches are unchanged. The Fayid module does not import Scene 01 terrain, navigation, interaction, or assets, and it does not mutate terrain/global region data. Scene-state reuse and integration with future Scene 01/02 work remain out of scope until the location relationship and gameplay architecture are approved.

## Performance and known limitations

This is a low-detail spatial prototype, not a benchmarked production environment. ADMIN-01, BARRACK-01, COMMS-01, HANGAR-01, CONTROL-01, WORKSHOP-01, STORE-01, CLINIC-01, and MESS-01 use lightweight procedural geometry with component-owned materials; no NPCs, animations, interiors, repeated prop populations, or detailed shadows are introduced. Browser/GPU performance has not been measured. The preview has no distance-based LOD support, so separate distant representations were not introduced. Occlusion/streaming, terrain blend, and target hardware remain open validation work.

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
