# Fayid Asset Pipeline Audit

**Scope:** Read-only inspection of current runtime asset loading, reusable models, texture/material handling, collision, animation, LOD, licensing records, and the Fayid player vehicle.
**Status:** Findings only. No packages or assets were installed or downloaded; no source files were changed for this audit.

## Confirmed findings

### APA-01 — Asset directory and source/runtime separation

- **Evidence:** Project architecture documents `public/assets/` for runtime assets and keeps research/source material separately. The Fayid technical audit inventories the current Scene 01 GLBs and notes there are no Fayid hangar, runway, taxiway, apron, aircraft, jeep, prop, or character models in `public/assets/`.
- **File path:** [`docs/ARCHITECTURE.md`](../../ARCHITECTURE.md), Pipeline/Current state; [`docs/world/fayid/FAYID_TECHNICAL_AUDIT.md`](./FAYID_TECHNICAL_AUDIT.md), assets section; `public/assets/models/scene01/`.
- **Current behavior:** Scene 01's building and ground-cover loaders refer to individual files in the Scene 01 asset directory; there is no Fayid-specific external-model collection.
- **Problem:** There is no established, Fayid-specific convention for approved source files, optimized exports, or versioned asset variants. The architecture's centralized manifest is documented as a design principle, not a confirmed runtime system.
- **Recommended correction:** Keep source/research files distinct from approved runtime exports under the existing `public/assets/` convention. Define only the smallest Fayid subdirectory/manifest required by an approved asset batch; do not assume a global asset registry exists.
- **Dependencies:** Approved asset scope, intended scene/date, origin/pivot/scale conventions, export format, and asset-register entry.
- **Risk:** Untracked source/export relationships can make updates, licensing review, and resource lifecycle unclear.
- **Required user approval:** Approve any new directory convention or shared asset-manifest/cache design before introducing it.

### APA-02 — Model and texture loading/caching

- **Evidence:** [`Scene01BuildingModels.tsx`](../../../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01BuildingModels.tsx) creates a `GLTFLoader`, configures `MeshoptDecoder` and `KTX2Loader`, and loads models directly. [`Scene01GroundCover.tsx`](../../../src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundCover.tsx) loads the grass GLB; the Scene 01 ground-map path uses `TextureLoader`. The Fayid technical audit confirms loaders are component-local and no central cache/manifest is implemented.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01BuildingModels.tsx:10-110`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundCover.tsx:14-67`; `docs/world/fayid/FAYID_TECHNICAL_AUDIT.md`, asset-loading section.
- **Current behavior:** Models and textures are fetched through Three.js loaders within their consuming scene/components. Some loading paths clone resources and dispose them on cleanup; there is no single owner for all cached models, textures, and materials.
- **Problem:** Adding reused assets independently can duplicate downloads/resources or introduce lifetime bugs if a shared geometry/material is disposed while another instance still uses it.
- **Recommended correction:** Preserve the existing loader approach for a first approved import. Before broad sharing, define whether resources are per-scene or cache-owned, how clones share materials/textures, and who disposes each resource. Keep explicit loading, abort/error, and cleanup behavior.
- **Dependencies:** Reuse count, loader ownership, clone strategy, cancellation behavior, and scene-unmount requirements.
- **Risk:** Duplicate GPU memory/draw work or premature disposal and rendering errors.
- **Required user approval:** Approval is required before adding a repository-wide asset cache/manifest or changing loader ownership.

### APA-03 — Existing reusable assets and material processing

- **Evidence:** The Fayid audit identifies two current Scene 01 GLBs: `control-building-base.glb.glb` and `lawn-tufts-v1-lod2.glb`. The building loader modifies/clones materials, hides selected submeshes, and scales one generic model for two exteriors; the grass loader prepares reusable meshes for instancing.
- **File path:** `public/assets/models/scene01/control-building-base.glb.glb`; `public/assets/models/scene01/lawn-tufts-v1-lod2.glb`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01BuildingModels.tsx:10-78,85-110`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GroundCover.tsx:14-67`; [`docs/ASSET_REGISTER.md`](../../ASSET_REGISTER.md).
- **Current behavior:** The generic building is adapted for Scene 01; the grass model is a 256-triangle LOD2 asset used as repeated ground cover. Fayid architecture/materials are otherwise primarily project-authored procedural geometry/materials.
- **Problem:** These models are not a high-realism Fayid asset library and do not establish period accuracy. The doubled `.glb.glb` filename is an existing naming oddity, not a convention to copy.
- **Recommended correction:** Reuse these only where their generic appearance and licenses suit an explicitly approved scene. For new assets, verify scale, axis/pivot, material channels, hidden submeshes, variants, and period fit before production use.
- **Dependencies:** Visual review and per-asset evidence/license approval.
- **Risk:** Reusing convenient modern or generic models as historically verified Fayid structures would overstate their provenance.
- **Required user approval:** Approve any asset selection and its historical-confidence label before integration.

### APA-04 — Collision, animation, and LOD are not general asset-prefab systems

- **Evidence:** Existing Scene 01 collision uses scene-specific axis-aligned rectangles, as documented in the Fayid technical audit. The procedural player utility vehicle has an animated door and a scene-specific AABB; vehicle entry/exit emits sound events, but the Fayid asset register says the events are not yet played as audio. The project has no general building/NPC LOD system recorded in the audit.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01UtilityVehicle.tsx:1-15,51-70,98-100`; `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation.ts`; [`docs/world/fayid/FAYID_ASSET_REGISTER.md`](./FAYID_ASSET_REGISTER.md), vehicle entry; [`docs/world/fayid/FAYID_TECHNICAL_AUDIT.md`](./FAYID_TECHNICAL_AUDIT.md), collision/performance sections.
- **Current behavior:** Collision is authored separately from visible models; the vehicle is project-authored procedural geometry; the door animation and entry/exit events are scene-specific. No reusable prefab contract automatically supplies colliders, interaction points, animation clips, or distance variants.
- **Problem:** A GLB import does not automatically provide correct gameplay collision, door interactions, optimized LOD, or a supported animation controller.
- **Recommended correction:** For each approved prefab, author and validate pivot/scale, simplified collision, interaction sockets, animation ownership, and any distance variants explicitly. Reuse existing scene-specific patterns only where they fit; do not introduce a physics or animation framework implicitly.
- **Dependencies:** Object dimensions, player route, required interactions, target hardware, and reviewed asset contents.
- **Risk:** Visual/collision mismatch, invalid interior access, excessive mesh collision cost, or unmeasured animation/render overhead.
- **Required user approval:** Approve any new physics, animation, or generalized prefab framework separately.

### APA-05 — Licensing and historical-evidence tracking

- **Evidence:** The project asset register requires source/license information; project instructions require license and redistribution review, attribution, and blocking assets whose license is unclear. Current generic model/texture examples have registered sources and licenses, but that does not pre-approve new files.
- **File path:** [`docs/ASSET_REGISTER.md`](../../ASSET_REGISTER.md); `.github/copilot-instructions.md:133-147`; [`docs/world/fayid/FAYID_ASSET_REGISTER.md`](./FAYID_ASSET_REGISTER.md).
- **Current behavior:** Fayid's sky, dust, surfaces, and utility vehicle are documented as original project-authored code/geometry. Their descriptions distinguish artistic reconstruction from historical evidence.
- **Problem:** License clearance and historical/period fit are separate questions. A permissively licensed modern vehicle or aircraft would still be unsuitable if the approved scene/date requires a different object.
- **Recommended correction:** Before import, record creator/source URL, license and redistribution permissions, attribution, download date, format, intended scene/date, modifications, and historical-confidence status. Mark uncertain licensing blocked.
- **Dependencies:** Accessible source and license text; reference review; approved scene/date and use.
- **Risk:** Copyright/redistribution issue or an unverified asset presented as historical fact.
- **Required user approval:** Approve external asset source/license and historical classification before download or use.

### APA-06 — Existing player vehicle is a procedural placeholder, not a sourced model

- **Evidence:** The asset register describes an original, unmarked utility vehicle with an approximate 4.2 × 2.8 m envelope and no claimed manufacturer/model. Its vehicle interaction sound events are hooks only.
- **File path:** `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01UtilityVehicle.tsx`; [`docs/world/fayid/FAYID_ASSET_REGISTER.md`](./FAYID_ASSET_REGISTER.md), vehicle row and closing paragraphs.
- **Current behavior:** Scene 01 renders a project-authored low-poly vehicle with cockpit/components, a simple animated door, scene-local collision and enter/exit camera transitions.
- **Problem:** The silhouette/details are not verified for Fayid or a specific 1967 vehicle, and the sound hooks do not imply playback is implemented.
- **Recommended correction:** Retain it as the current fictional/unbranded placeholder unless a sourced replacement is approved. Review the real-world period reference and license first; then compare human scale, cockpit, collision, entry/exit, and audio integration.
- **Dependencies:** Approved candidate/reference, source/license record, target scene, collision and interaction design.
- **Risk:** Naming or marking the current model as a specific historical vehicle without evidence.
- **Required user approval:** Approve any model identity, replacement, markings, and recorded sound before implementation.

## Safe import workflow (proposal only)

1. Approve the target scene, era, asset role, and evidence class.
2. Verify source, license, attribution, commercial use, modification, and redistribution rights; record them before import.
3. Keep the approved source separate from optimized runtime exports under the existing `public/assets/` convention.
4. Validate dimensions, pivot/orientation, material channels, textures, visible submeshes, and file size in an isolated review scene.
5. Define simplified collision and interaction points separately from render meshes. For animated assets, confirm the required clips and who owns playback.
6. Add LOD/instancing only when it is supported by the asset and measured in the actual Fayid scene.
7. Test loading errors, scene unmount, shared-resource disposal, and visual fidelity before wider reuse.

| Asset category | Additional safe checks before reuse |
|---|---|
| Vehicle | Approve the period/reference and unbranded/identified status; validate human scale, wheelbase, pivot, cockpit visibility, entry/exit sockets, door/wheel animation needs, and a simple collision envelope. Do not equate the current procedural vehicle with a sourced historical model. |
| Aircraft | Complete and approve the aircraft research record (candidate/type, date/operator evidence, markings, source/license, confidence) before download or placement. Build/validate parking and apron clearance first; do not add aircraft merely to fill the base. |
| Building | Check floor/wall/door dimensions and intended interior access separately from the external render mesh. Define material variants, doorway openings, collision and any interior/exterior LOD; a generic architectural asset is not Fayid-specific evidence. |
| VFX | Record source/license and intended effect; validate alpha/blending, bounds, frame/update cost, camera visibility, cleanup, and scene-state trigger. Do not import effects that imply unsupported historical events or add attack-specific VFX without story/evidence approval. |

This workflow does not approve any download or new asset. All listed corrections are proposals requiring the approvals identified above.
