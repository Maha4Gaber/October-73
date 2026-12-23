# Two-PC handover snapshot

- Snapshot: 2026-12-23, approximately 07:48 +02:00, according to this
  computer's clock; computer `MAHA-97`; project `E:\Games\October-73`.
- **Status: BLOCKED.** The offline package is prepared locally, but it has not
  been transferred or verified on the other computer. Twenty-three GIS
  sources are missing, and the previous computer's uncommitted inventory was
  never established. Their effect on future map work is not yet determined.
- This is a new snapshot. The older handover and takeover reports in the parent
  directory remain unchanged; their earlier observations are historical.

## Git and transfer

- Before creating this package: branch `main`, commit
  `fd5a9d9f2f09ec3510c927dc58fe4866ca01032e`; the index and worktree were
  clean, with no reported untracked or deleted files. The new package documents
  are untracked; its local `.gitignore` excludes the large payload only.
- Anonymous read-only remote inspection returned exit 0. `origin/main` had the
  same commit. Remote branch `checkpoint/phase11-fayid500-before` pointed to
  `37e6283d96c619e40c61f69c95e604814c3ebd7d`; it is an ancestor of `main`
  (`git merge-base --is-ancestor`, exit 0).
- No handover commit or push was made. The remote already had the recorded
  `main` commit; it does **not** contain this new, uncommitted package. Remote
  equality is not proof of transfer to the other computer.
- `source-history.bundle`: 351,139,594 bytes; SHA-256
  `4fd790b1593c3cdae1dd3afbd177f24657c406c2de7baab71b7cfaad278648c5`.
  `git bundle verify` exited 0; it contains the complete history reachable
  from `refs/heads/main` at the recorded commit. It contains the checkpoint
  commit as an ancestor, **not** its separate branch ref. It does not contain
  other refs, the new handover documents, uncommitted files or LFS payloads.
- Five verified LFS objects are separately included under `lfs/objects`;
  see [LFS_MANIFEST.json](LFS_MANIFEST.json). Four are videos totaling
  489,742,184 bytes; the fifth is empty. The empty object was absent from the
  local LFS cache, so its identical zero-byte content was copied from an
  existing worktree file and its SHA-256 verified. The package contains source
  and video content and should be handled as private project material.
- A tracked-changes patch was unnecessary: there were no pre-existing
  uncommitted tracked changes. Copy **this entire package directory**, not
  just the bundle. No destination files should be overwritten.

## Map stopping point and assets

Maps Phases 1 and 2 are approved; the approved baseline is **Phase 2 v7**.
Phase 3 is **IN_PROGRESS, not approved**. Phase 3 v4 is the latest identified
working experiment, not an approved replacement. Draft, v2 and v3 are also
experiments. V5 was not found at the checked paths and was not claimed built.
Phase 4 has not been started.

Paths are relative to the repository root. Sizes and hashes were verified on
this computer during handover. Modification times are local filesystem times,
not proof of authoring time; the prior takeover report records them.

| Asset | Bytes | SHA-256 |
|---|---:|---|
| `maps/Fayid_Airport_500/Blender/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.blend` | 29,994,465 | `3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f` |
| `maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.glb` | 12,827,316 | `1922c8b9bf0609279ba58065762d15d9626fb236fa71c456825958edeeacc690` |
| `maps/Fayid_Airport_500/Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.blend` | 29,994,465 | Same as v7 blend |
| `maps/Fayid_Airport_500/Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.glb` | 12,827,316 | Same as v7 GLB |
| `maps/Fayid_Airport_500/Blender/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.blend` | 48,036,328 | `24a953079087a8043e4918a4bbf0a0c6357cc437aae817ea8103d592cb273825` |
| `maps/Fayid_Airport_500/Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb` | 29,125,644 | `2f8d100d88203e0ebbf766e0b5618e13ef1a3b7656added26f563fdf2e96ba2d` |

During this handover, Blender 5.3.1 opened the existing v4 blend without
saving or running embedded scripts (exit 0; 1,721 objects; all 18 file-image
datablocks packed). Import of v4 GLB into an unsaved Blender scene exited 0
(1,702 objects including three default objects; 16 packed images). This proves
readability and the inspected image availability, not visual acceptance.
The prior takeover also verified v7; see the parent `TAKEOVER_REPORT.md`.

The last map operation recorded before the earlier handover was loading v4 in
R3F and switching TOP -> PLAYER -> TOP. The last map file then recorded as
edited was `maps/Fayid_Airport_500/MAPS_PHASE3_DESERT_GROUND_MATERIALS_REPORT.md`.
The last recorded map check was focused ESLint, timed out after 50 seconds
with no exit code. This does not establish the last file or script used by
every user on the computer. Blender had saved v4 and the GLB was exported
before this handover; neither was regenerated here.

The existing source selects v4 for inspection at
`http://localhost:5173/?fayid-500-preview`, and labels it unapproved.
The prior takeover observed it load in the browser; this handover did not
repeat that visual inspection. The comparison page is
`http://localhost:5173/maps/Fayid_Airport_500/Preview/phase3_comparison.html?view=overview`.
The older Phase 3 instruction against switching to v4 was superseded by the
later owner-requested preview selection, not by approval of v4.

Unfinished: resolve ground material variation, tracks and erosion, remaining
object contacts and protected-surface intersections; validate any later
export and obtain visual/interactive acceptance. Do **not** rerun the v4
builder, overwrite v4 or v7, assume v5 exists, or start Phase 4.

## Other current work

`environment/docs/VIEWER_FOUNDATION_REPORT.md` describes the latest separate
Environment Lab work. Its diagnostic viewer is `NEEDS_REVISION`; complete
production biomes and proven full isolation do not exist. This work is in the
recorded `main` commit. It must not be confused with approval of Map Phase 3.

## Missing data, checks and warnings

- `research/qgis/expanded_world_dem_modern.vrt` references 23 DEM TIFFs under
  `research/qgis/expanded_dem_tiles` that are absent at the expected paths.
  Their exact names are in [CURRENT_PROJECT_STATE.json](CURRENT_PROJECT_STATE.json).
  They are not in this package. This observation does not establish whether
  the existing v4 preview needs them. Locate and compare legitimate copies
  before any GIS-dependent work; do not silently substitute or download data.
- Earlier takeover: uppercase-drive Vitest exit 0, 33 files/175 tests;
  lowercase-drive invocation exit 1 due to duplicated Vite ESM runner state.
  The workaround is not a permanent fix. Earlier focused ESLint timed out;
  a timeout is not a pass. The prior takeover also recorded TypeScript and
  focused ESLint exit 0. No full game test or build was rerun for this
  handover, so these results are historical, not a new all-clear.
- The previous Environment Lab report records four viewer tests, lint and
  build passing, plus a 568.44 kB chunk warning. It also documents limited
  browser checks and unverified full isolation. Those checks were not rerun
  during this handover.
- Environment observed: Node `v26.15.0`, `npm.cmd` `10.8.2`, Blender
  `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe` 5.3.1 and
  Git LFS 3.0.1. No dependency upgrade was performed. PowerShell's `npm`
  script is blocked by execution policy; use `npm.cmd` if a future check is
  needed. The earlier takeover recorded approximately 56.1 GB free on E: and
  9.1 GB on C: at that earlier inspection, not a current guarantee.
- Git reported a temporary pack file as garbage during object inspection; it
  was left untouched. Do not run automatic cleanup or garbage collection as
  part of recovery. The earlier computer's worktree was never inventoried,
  so unknown uncommitted or ignored assets cannot be certified as transferred.

## Next safe action

Copy this entire directory to a private transfer location and have the next
Copilot follow [NEXT_SESSION_INSTRUCTIONS.md](NEXT_SESSION_INSTRUCTIONS.md).
First reconcile the destination worktree, bundle hashes and missing GIS files;
preserve both computers' work. Do not start development until the blocking
questions have been resolved and the actual destination state verified.
