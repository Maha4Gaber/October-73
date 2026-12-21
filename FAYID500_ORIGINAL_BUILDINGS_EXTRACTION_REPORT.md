# Fayid 500 Original Buildings Extraction Report

## Status: BLOCKED

The original procedural building sources were identified and a building-only
GLB was exported from those components. The user confirmed that they saved the
export. It has not been integrated into the corrected Blender environment or
validated against the source scene. Phase 11 remains unapproved; do not start
Phase 12.

## Source inventory

The active Chapter 01 environment composes `FayidAlternativeWorld` with wall
textures disabled. Its building dispatch and supporting fuel tanks are in
`src/world/fayid/FayidAlternativePreview.tsx`; facility sizes and the 500 m
placements come from `FayidMasterplan.ts` and `Fayid500Plan.ts`.

| Building | Original source | Extraction | Exported asset | Verification |
|---|---|---|---|---|
| Administration | `src/world/fayid/FayidAdminBuilding.tsx` | Mounted original component and used Three.js GLTFExporter | Building-only GLB below | Named node present; geometry comparison pending |
| Hangar | `src/world/fayid/FayidHangarBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Control | `src/world/fayid/FayidControlBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Communications | `src/world/fayid/FayidCommsBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Workshop | `src/world/fayid/FayidWorkshopBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Store | `src/world/fayid/FayidStoreBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Clinic | `src/world/fayid/FayidClinicBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Barracks | `src/world/fayid/FayidBarracksBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Mess | `src/world/fayid/FayidMessBuilding.tsx` | Same | Same | Named node present; geometry comparison pending |
| Water tower | `src/world/fayid/FayidSupportBuildings.tsx` | Same | Same | Named node present; geometry comparison pending |
| Guard posts | `src/world/fayid/FayidSupportBuildings.tsx` | Same, four 500 m instances | Same | Four instance names present; geometry comparison pending |
| Fuel tanks | `src/world/fayid/FayidAlternativePreview.tsx` | Not extracted | None | Pending |

Building-only GLB: [Fayid_Airport_500_Original_Buildings.glb](maps/Fayid_Airport_500/Exports/Fayid_Airport_500_Original_Buildings.glb).
The export used closed doors, hidden interiors, untextured exterior walls as in
the Chapter 01 wrapper, and the 500 m facility positions. Terrain grounding,
interiors, fuel tanks, gate and other site structures still require separate
review. The temporary export page was not retained; reproducible export
tooling remains to be completed.

## Actual checks

- The GLB header and JSON chunk were read in the browser: 2,317,656 bytes,
  declared length matches, 1,471 nodes, 1,253 meshes and 128 materials.
  The generator is `THREE.GLTFExporter r187`. This is not a full GLB
  conformance, appearance or geometry-equivalence test.
- `npm run check` via the existing VS Code task completed type-check, lint,
  175 tests across 33 files, and production build. Lint reported two warnings;
  Three.js deprecation and Vite chunk-size warnings were also emitted.
- A Blender clean-import task was attempted. The task runner reported
  `Task started but no terminal was found`; output retrieval failed with
  `Cannot read properties of undefined (reading 'sessionResource')`. Therefore
  no Blender import result is claimed.
- Direct PowerShell could not start: `OpenThread failed: Access is denied`.
- Source inspection found `CH01_WORLD_SCALE = 0.65`. The legacy scene was not
  modified in this iteration; runtime regression remains untested.

## Remaining work and limitations

- Compare exported geometry, materials and transforms against the original
  components, including all visible details and four guard posts.
- Extract and verify the remaining applicable facilities, including fuel.
- Integrate independently into a new Blender working copy, remove the
  replacement shells there, and validate terrain, runway and taxiway clearance.
- Reopen the Blender source and reimport its final GLB into a clean scene.
- Compare the final export in Blender and R3F with matching camera framing;
  provide the requested actual screenshots. None were captured in this iteration.
- Run a real legacy-scene regression. The existing corrected environment is
  still a provisional working copy, not a completed final deliverable.
