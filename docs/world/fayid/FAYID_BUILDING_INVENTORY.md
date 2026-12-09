# Fayid Building and Facility Inventory

**Scope:** Current Fayid facility records and rendering in the Scene 01 composition.
**Status:** Read-only inventory. Positions and dimensions are current local greybox data, not historical survey facts. No facility was moved or deleted.

## Inventory evidence and conventions

- **Authoritative layout data:** `src/world/fayid/FayidMasterplan.ts:64-251`.
- **Rendering/composition:** `src/world/fayid/FayidAirBase.tsx:177-223,428-581`.
- **Current Scene 01 mount:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:491-518`.
- **Other preview:** `src/world/fayid/FayidGreyboxPreview.tsx:452-459`, reached through `#fayid-greybox`.
- Centers and footprints below are local X/Z metres. Every registered facility currently has rotation `0`.
- “Scene 01: yes” means it is in the mounted `FayidAirBase` composition; it does not mean each facility is narratively visited or visible from every camera.
- Collision refers only to the base's simple local walk-test/footprint blocking. It is not a physics collider or evidence of complete door/vehicle navigation.
- All 17 registered facilities are part of the new Fayid module; none of these records is identified as a legacy Scene 01 building.

## Current inventory

| ID | Source / kind | Position (X,Z) | Rotation | Footprint; height | Exterior / interior status | Walk-test collision | Scene 01 / other scene |
|---|---|---:|---:|---|---|---|---|
| `RUNWAY-01` | `FayidMasterplan.ts`; surface in `FayidAirBase.tsx` | (−250,−100) | 0 | 750×55 m; 0.08 m | Surface present; no interior | No | Mounted / `#fayid-greybox` preview; no other gameplay scene found |
| `TAXI-01` | Masterplan centerline; route surface in `FayidAirBase.tsx` | (+45,−51) | 0 | 220×18 m metadata; 0.10 m | Curved strip present; no interior | No | Mounted / preview; no other gameplay scene found |
| `APRON-01` | `FayidMasterplan.ts`; surface in `FayidAirBase.tsx` | (+225,−90) | 0 | 170×115 m; 0.12 m | Surface present; no interior | No | Mounted / preview; no other gameplay scene found |
| `HANGAR-01` | `FayidHangarBuilding.tsx` | (+360,−80) | 0 | 55×28 m; 11 m | Exterior and interior review implemented | Yes, local walk-test | Mounted / preview; no other gameplay scene found |
| `WORKSHOP-01` | `FayidWorkshopBuilding.tsx` | (+420,−35) | 0 | 22×12 m; 4 m | Exterior and interior review implemented | Yes, local walk-test | Mounted / preview; no other gameplay scene found |
| `CONTROL-01` | `FayidControlBuilding.tsx` | (+250,−5) | 0 | 12×9 m; 5 m | Exterior implemented; interior deferred | Yes, footprint walk-test | Mounted / preview; no other gameplay scene found |
| `ADMIN-01` | `FayidAdminBuilding.tsx` | (+30,+90) | 0 | 24×14 m; 3.8 m | Exterior and interior review implemented | Yes, local walk-test | Mounted / preview; no other gameplay scene found |
| `COMMS-01` | `FayidCommsBuilding.tsx` | (+80,+125) | 0 | 9×7 m; 3.4 m | Exterior and interior review implemented | Yes, local walk-test | Mounted / preview; no other gameplay scene found |
| `VEHICLE-01` | Masterplan staging record; surface in `FayidAirBase.tsx` | (−5,+135) | 0 | 30×22 m; 0.12 m | Staging surface present; no interior | No | Mounted / preview; no other gameplay scene found |
| `STORE-01` | `FayidStoreBuilding.tsx` | (+200,+110) | 0 | 16×10 m; 4.5 m | Exterior implemented; interior deferred | Yes, footprint walk-test | Mounted / preview; no other gameplay scene found |
| `FUEL-01` | Masterplan service-zone record; geometry in `FayidAirBase.tsx` | (+300,+160) | 0 | 45×35 m; 1.2 m | Service area present; no interior specified | Yes, local footprint blocking | Mounted / preview; no other gameplay scene found |
| `CLINIC-01` | `FayidClinicBuilding.tsx` | (−100,+180) | 0 | 12×8 m; 3.5 m | Exterior implemented; interior deferred | Yes, footprint walk-test | Mounted / preview; no other gameplay scene found |
| `BARRACK-01` | `FayidBarracksBuilding.tsx` | (−280,+200) | 0 | 35×18 m; 3.5 m | Exterior implemented; interior deferred | Yes, footprint walk-test | Mounted / preview; no other gameplay scene found |
| `MESS-01` | `FayidMessBuilding.tsx` | (−220,+270) | 0 | 18×12 m; 3.5 m | Exterior implemented; interior deferred | Yes, footprint walk-test | Mounted / preview; no other gameplay scene found |
| `WATER-01` | Masterplan service-zone record; geometry in `FayidAirBase.tsx` | (−330,+150) | 0 | 10×10 m; 7 m | Service feature present; no interior specified | Yes, local footprint blocking | Mounted / preview; no other gameplay scene found |
| `GATE-01` | Masterplan gate record; geometry in `FayidAirBase.tsx` | (−400,+400) | 0 | 25×12 m; 3 m | Exterior gate geometry; no interior | No; gate posts are visual/open | Mounted / preview; no other gameplay scene found |
| `GUARD-01` | Masterplan guard-post record; geometry in `FayidAirBase.tsx` | (−385,+375) | 0 | 5×4 m; 2.8 m | Exterior geometry; no interior specified | Yes, local footprint blocking | Mounted / preview; no other gameplay scene found |

For `TAXI-01`, 220×18 m is reference metadata: the rendered route comes from centerline points and is not an axis-aligned rectangular collider. `GATE-01`'s opening is kept passable in the local preview. The register also includes the two zone ground surfaces, access routes, and perimeter, which are not buildings and are not listed as facilities above.

## Inventory finding FI-01 — current Facility records

- **Evidence:** Masterplan facility records list stable IDs, centers, dimensions, heights, and collision flags; the building register documents which exterior/interior modules are implemented.
- **File path:** `src/world/fayid/FayidMasterplan.ts:64-251`; [`FAYID_BUILDING_REGISTER.md`](./FAYID_BUILDING_REGISTER.md:1); `src/world/fayid/FayidAirBase.tsx:177-223,553-581`.
- **Current behavior:** The 17 local records are rendered by the Fayid base; dedicated building modules render the nine named architectural facilities, while surfaces/service/security items use the base renderer.
- **Problem:** Layout records and generic procedural buildings are production geometry, not a historically verified survey or complete physics/navigation model.
- **Recommended correction:** Retain the current records as the inventory baseline. For future realism changes, review each asset and its source/period evidence independently; do not infer historical position or identity from ID/coordinates.
- **Dependencies:** Approved site coordinates, reference review, and scene-specific access requirements.
- **Risk:** Changing centers, dimensions, rotation, or collision can affect road clearance and Scene 01 transforms.
- **Required user approval:** Approve any facility relocation, footprint change, building replacement, or historical-identity claim.

## Inventory finding FI-02 — Three “legacy buildings” are not substantiated

- **Evidence:** `Scene01BuildingModels.tsx:223-273` defines two instances of one generic model: `operationsPosition` with dimensions `[20,3.5,12]` and rotation `Math.PI`, and `storePosition` with dimensions `[8,3,5]` and default rotation. The loader asset is `assets/models/scene01/control-building-base.glb.glb` at line 92. A repository source search found no mount of `Scene01BuildingModels`.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01BuildingModels.tsx:85-120,223-273`; `src/app/App.tsx:18`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx:511-517`.
- **Current behavior:** Current `#scene-01` source mounts `FayidAirBase`; the two legacy model instances are definitions in an unmounted component. The current source does not identify or mount a third legacy building.
- **Problem:** The request's premise that three legacy buildings are currently visible cannot be confirmed from the inspected source. Assigning a third identity or saying the two model instances are visible would be speculation.
- **Recommended correction:** Preserve the two legacy definitions and any separately identified third structure. Ask the scene owner to identify the expected third building or provide the reference/runtime view needed to reconcile it; do not delete anything as part of this audit.
- **Dependencies:** Scene-owner confirmation and, if necessary, an exact current screenshot/camera state or source reference.
- **Risk:** Deleting or moving a legacy object based on an unverified identity can damage a scene or erase content the project intends to keep.
- **Required user approval:** Explicitly confirm each legacy building's identity and ownership before any cleanup or relocation.

## Disposition

The current inventory is suitable as a source-of-truth index for the implemented Fayid proposal. It is not a historical building survey, and collision status must be read as a walk-test flag only. The reported “three legacy buildings currently visible” remains unverified; this audit identifies two legacy definitions but no active mount and no evidenced third.
