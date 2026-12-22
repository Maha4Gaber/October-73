# Next session instructions

**Transfer is BLOCKED.** Do not assume this file is already on the other
computer or that Git has the latest working tree. First resolve the transfer
on the original computer and verify it before continuing on another machine.

1. Inspect this directory, the Phase 3 report, complete Git status including
   staged, unstaged, untracked and deleted files, the latest commits, and
   remote/LFS availability. Compare the observed local and remote refs and
   investigate any unrelated changes before staging anything.
2. Latest known work is Phase 3 v4:
   `../Blender/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.blend`,
   `../Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb`,
   `../Preview/phase7_preview.tsx`, and
   `../MAPS_PHASE3_DESERT_GROUND_MATERIALS_REPORT.md`. The first two were
   saved/exported; v4 was shown in R3F but is not approved.
3. Keep the Phase 2 v7 Blender and GLB, `../Backup/` baselines, all v2/v3/v4
   experiments and original textures intact. Do not overwrite assets, reset,
   clean, discard changes, or start Phase 4.
4. Immediately before handover the owner requested that the main inspection
   link show v4. The preview code did that and the browser loaded the GLB.
   The requested V5 revision was not implemented.
5. On the original computer, after reviewing exact files and tracking/LFS,
   safely commit and push a handover branch if possible and verify the
   remote commit and all required assets. If no remote is usable, create a
   verified bundle plus tracked-change patch and copies of required
   untracked/ignored assets; a bundle alone is insufficient.
6. On the other computer, use the actual repository location. Inspect its
   existing changes before fetching or copying anything; do not overwrite
   local work. Verify the transferred commit, v4 and baseline asset hashes,
   scripts and previews. Then, only upon the owner's instruction, continue
   V5 from a separate working copy of v4.
7. Before declaring Phase 3 ready, validate actual materials, tracks,
   erosion, all object ground contacts, protected airport surfaces, GLB
   reimport and embedded textures, matching-camera Blender/R3F views,
   desktop and touch controls, quality profiles, and all requested tests.
   Timeouts are not passes. Preserve the existing preview selection unless
   the owner asks otherwise; v4 remains unapproved.

Detailed evidence and known failures are in [HANDOVER_REPORT.md](./HANDOVER_REPORT.md)
and [CURRENT_PROJECT_STATE.json](./CURRENT_PROJECT_STATE.json).
