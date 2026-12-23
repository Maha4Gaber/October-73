# Instructions for the receiving computer

This is a handover and verification task, **not permission to develop**.
The sending computer marked the handover BLOCKED. Preserve these files and
all existing destination work. Never use `git reset --hard`, `git clean`,
force-push, or a checkout that overwrites changes.

1. Read `HANDOVER_REPORT.md`, `CURRENT_PROJECT_STATE.json` and
   `LFS_MANIFEST.json` in this directory, then the older reports in the
   repository's `maps/Fayid_Airport_500/HANDOVER` if present. Confirm this
   whole directory, including `.gitignore`, `source-history.bundle` and
   `lfs/objects`, was copied; a bundle alone is not the package.
2. Before writing to the destination repository, inspect its branch, HEAD,
   staged, unstaged, deleted, untracked and relevant ignored files, local
   commits, remote and existing assets. Preserve unrelated work. If histories
   diverge or assets differ, stop and report both versions; do not overwrite
   either. A safety branch does not itself protect uncommitted files.
3. Check the bundle size and SHA-256 against the report; run
   `git bundle verify` from a suitable Git repository and inspect its refs.
   Verify each LFS object's size and SHA-256 against `LFS_MANIFEST.json`.
   The bundle has `main` at
   `fd5a9d9f2f09ec3510c927dc58fe4866ca01032e`; the separate checkpoint ref is
   not in the bundle, although its commit is in the bundled main history.
   Recreate a branch ref only after checking that no destination ref conflicts.
4. If restoration is needed, prefer a **new, previously nonexistent**
   destination directory rather than touching an existing checkout. Avoid
   network-dependent LFS smudge during clone; install only the verified
   packaged LFS objects into that new clone's LFS cache, then hydrate its
   clean pointer files. For an existing repository, copy only absent objects
   after verifying their hashes; never overwrite a different existing object
   or modified working file. Do not assume a Git bundle contains LFS data.
5. Verify the exact v7 baseline, v7 backups and experimental v4 Blender/GLB
   assets against the report and compare any differing destination copies.
   Open Blender files without saving or executing embedded scripts, and
   import GLBs into an unsaved scene if possible. Check packed textures.
   Readability is not visual approval. Preserve both versions if different.
6. The current source selects v4 at `?fayid-500-preview` for inspection only;
   v7 remains the approved baseline. The last recorded R3F check loaded v4
   and switched TOP -> PLAYER -> TOP, not a full acceptance review. Do not
   change the preview selection or mistake the experiment for approval.
7. Check the 23 missing VRT source TIFFs listed in the state JSON against
   both computers and any authorized existing backups. Determine whether
   the intended next task needs them. Verify provenance and hashes of any
   candidate copies before restoring; do not silently replace files or fetch
   unknown data. The previous computer's uncommitted inventory is also
   unknown and must be reconciled, not assumed absent.
8. Reproduce relevant checks only after protecting the destination work;
   record exact exit codes. The historical lowercase-drive Vitest failure is
   unresolved, and timeouts are not passes. Do not change code or dependencies
   solely to make verification pass. Distinguish setup failures, baseline
   failures and newly introduced regressions.
9. Report transfer, differences, missing data and actual validation honestly.
   Preserve the historical reports. Do not rerun the v4 builder, overwrite
   v4 or v7, create v5, start Phase 4, or begin another development phase.
   Wait for explicit approval after the handover is genuinely verified.
