# Maps Phase 3 — Desert Ground Materials

Status: **IN_PROGRESS**. The ground draft is not accepted as final.

## Baseline and scope

The owner approved Maps Phases 1 and 2 and confirmed Phase 3 may proceed
despite the Phase 2 report's open checks. The v7 Blender and GLB files were
copied to `Backup/` with separate Phase 3 names; both backup hashes matched
their sources. The approved assets and preview selection were not changed.
No new third-party assets were used.

## Work performed

- `Blender/build_maps_phase3_ground_draft.py` generated a separate Blender
  draft and GLB using a copy of the terrain material. The draft adjusts the
  packed base-color image with broad fine-sand and darker-soil color masks.
  It preserves the existing tiled normal map and roughness.
- An independent Blender comparison found the same 1,721 object names, types,
  world transforms, mesh vertex coordinates and mesh element counts in both
  Blender files. The digest does not verify connectivity, UVs, shading,
  surface intersections or ground contact.
- The draft GLB was imported in a clean Blender scene. The draft material was
  present with a 1024 x 1024 sRGB base-color image and a 512 x 512 Non-Color
  normal image. This is not an R3F or complete UV/material audit.
- Blender EEVEE rendered `Preview/maps_phase3_draft_blender_overview.png` and
  `Preview/maps_phase3_draft_blender_sand_eye.png`. Inspection shows broad
  blotches and repetitive fine texture. These do not satisfy the requested
  natural variation and require revision. A rock appears elevated in the
  eye-level image; its actual ground contact still needs geometric inspection.
- `Tests/maps_phase3_ground_draft_validation.json` records the draft and
  completed checks. No report claims Phase 3 acceptance.

## Outstanding

Distinct fine-sand and compacted-soil materials, plausible embedded tracks,
erosion and additional variable ripples are not implemented. Surface
protection, foundations, UVs, ground contact, performance, R3F appearance,
the interactive camera and matching-camera comparisons remain unvalidated.
Required final screenshots and six requested validation files are outstanding.
Do not switch the preview to this draft.

The attempted project TypeScript, ESLint and Vitest checks returned a tool
timeout without individual results. They cannot be treated as passed or failed;
the subsequent attempt to inspect processes via PowerShell also failed with
`OpenThread failed: Access is denied`. A separate direct TypeScript retry
timed out after 50 seconds. The production build was not run.

## Review

The draft previews are evidence of work in progress, not an approval request.
The user can inspect them but no manual action is required yet. Complete and
validate Phase 3 before requesting approval; do not begin Phase 4.
