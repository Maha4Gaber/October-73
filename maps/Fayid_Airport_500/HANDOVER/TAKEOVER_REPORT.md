# Two-PC takeover verification

- Verification date: 2026-12-22, approximately 20:00–21:34 +02:00,
  according to the current computer's clock.
- Computer: `MAHA-97`; workspace: `E:\Games\October-73`.
- Status: **BLOCKED — DO NOT CONTINUE DEVELOPMENT**.

## Repository and transfer

- The previous report observed `main` at
  `2c540b1d8ba9493cfb8faa300bc708e4b6d2928d`. It could not inspect the
  previous working tree, create a transfer, or verify a push.
- The fetched `origin/main` and current `main` both point to
  `890f725726db792e06ee3e75c128256def084703`. Fetch exited 0; no merge,
  checkout, rebase or other integration was needed. The previously observed
  commit and `5aa0546` (`handover`, containing the three handover documents
  and the last preview/report changes) are ancestors of the current commit.
  No separate remote handover branch was found.
- Before this report was created, the local worktree contained a deletion of
  tracked `files/TAKEOVER,md` and untracked `files/TAKEOVER.md`. Both were
  preserved. No backup branch was needed because no integration occurred;
  a branch alone would not protect these uncommitted changes.
- The specifically identified v4, v7, backup, preview and report files exist.
  The map assets checked are tracked as ordinary Git files, not LFS pointers.
  Their presence and matching hashes confirm recovery of the named assets,
  not every potentially untracked or uncommitted file on the original PC:
  that computer's prior working tree was never inventoried.

## Asset integrity

The timestamps below are local filesystem modification times, not proof of
when the assets were authored. SHA-256 values were computed on this machine.

| Asset | Bytes | Local modification time (+02:00) | SHA-256 |
|---|---:|---|---|
| Phase 2 v7 `.blend` | 29,994,465 | 2026-12-22 19:54:32 | `3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f` |
| Phase 2 v7 `.glb` | 12,827,316 | 2026-12-22 19:54:42 | `1922c8b9bf0609279ba58065762d15d9626fb236fa71c456825958edeeacc690` |
| Phase 3 baseline backup `.blend` | 29,994,465 | 2026-12-22 19:54:28 | `3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f` |
| Phase 3 baseline backup `.glb` | 12,827,316 | 2026-12-22 19:54:28 | `1922c8b9bf0609279ba58065762d15d9626fb236fa71c456825958edeeacc690` |
| Phase 3 v4 `.blend` | 48,036,328 | 2026-12-22 19:54:35 | `24a953079087a8043e4918a4bbf0a0c6357cc437aae817ea8103d592cb273825` |
| Phase 3 v4 `.glb` | 29,125,644 | 2026-12-22 19:54:43 | `2f8d100d88203e0ebbf766e0b5618e13ef1a3b7656added26f563fdf2e96ba2d` |

Both v4 hashes match the previous handover and v4 build record. The baseline
Blender hash matches the v4 build record; both baseline backups match their
corresponding originals. The draft and v2/v3 experimental Blender files and
v2/v3 GLBs exist. V5 was not found and is not reported as created.

Blender 5.3.1 opened the v7 and v4 `.blend` files without saving or executing
embedded scripts (exit 0; 1,721 objects each). All 21 v7 and 18 v4 file-image
datablocks were packed. Clean, unsaved Blender imports of the v7 and v4 GLBs
exited 0, with 1,699 objects each and respectively 15 and 16 packed images.
This confirms readability and image availability, not complete material,
geometry, contact or visual correctness.

The listed v4 overview and track preview PNGs, comparison HTML, inspection
HTML, Phase 3 report and v4 build record exist. No missing file was found
among the specifically checked paths; completeness beyond those paths is
unverified.

## Stopping point and preview

- Maps Phases 1 and 2 are approved; the approved map baseline is Phase 2 v7.
  Phase 3 remains **IN_PROGRESS — NOT APPROVED**. V4 is an experimental
  working version; draft, v2 and v3 are not approved deliverables.
- The last completed map operation recorded before handover was loading v4
  in the main inspection page and switching TOP → PLAYER → TOP. The later
  `5aa0546` commit includes the preview selection and Phase 3 report.
- V5 was not built. Ground material variation, tracks and erosion, remaining
  object contacts, protected-surface intersections, export validation and
  visual/interactive acceptance remain incomplete.
- The current source routes `?fayid-500-preview` to the inspection page
  using v4 and labels it unapproved; the Phase 2 baseline remains separately
  selectable. A temporary Vite server returned HTTP 200 and the browser
  displayed the v4 label and completed loading. The server was then stopped.
  Full movement, touch, quality and visual acceptance were not tested.
- The Phase 3 report's older instruction not to switch the preview to v4
  is superseded by its later owner-requested v4 inspection selection; this
  does not approve v4.

## Environment and validation

- Node `v26.15.0` satisfies the declared `>=22.12.0` engine; `npm.cmd`
  `10.8.2`; `npm.cmd ls --depth=0` exit 0. No dependencies were installed.
- PowerShell's `npm` invocation failed because script execution is disabled;
  `npm.cmd` works without changing execution policy.
- Blender `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`
  is version 5.3.1; Blender 3.6.23 is also installed. Git LFS 3.0.1 is
  available. Free disk space at inspection: E: approximately 56.1 GB;
  C: approximately 9.1 GB.
- The existing `vite.config.ts` uses React and Vitest; `npm run dev` invokes
  Vite. Temporary server used `127.0.0.1:5173` with `--strictPort`; no
  configuration was changed.
- `npm.cmd test -- --maxWorkers=2`: exit 0, 33 files and 175 tests passed;
  Three.js deprecation warnings occurred.
- `npm.cmd run type-check`: exit 0. Focused ESLint on
  `Preview/phase7_preview.tsx`: exit 0.
- Reproduced the previous Vitest failure: running the smoke test via a
  lowercase `e:` Vitest entry point exited 1 with
  `Cannot read properties of undefined (reading 'config')`. Node ESM
  diagnostics showed both `file:///e:/...` and `file:///E:/...` versions
  of Vite's `module-runner.js` loaded. The uppercase `E:` smoke test exited
  0. This supports the previously documented drive-case diagnosis; the
  workaround is not a persistent fix. An initial diagnostic output pipeline
  was interrupted (reported exit -1); the untruncated repeat exited 1.
- Full ESLint and production build were not rerun during takeover. Earlier
  reported ESLint and focused checks timed out; a timeout is not a pass.
  No new regression is established; the reproduced Vitest issue predates
  this takeover.

## Differences, limitations and next action

The historical handover's blocked Git/process and remote status described
the other computer at an earlier time. Git access now works here and the
handover commit is present on the fetched remote. The handover had not
verified whether its files or changes were committed; `5aa0546` shows that
the named handover documents, preview and report changes were subsequently
committed. It does not prove that the original computer had no other changes.

The named files were recovered and checked, but the original PC's uninventoried
worktree and the persistent lowercase-drive Vitest failure remain unresolved.
Before development, reconcile the original PC's full status and asset
inventory with this checkout and resolve or explicitly accept the test-runner
limitation. Preserve both computers' work. No Phase 4 or V5 work was started.

**BLOCKED — DO NOT CONTINUE DEVELOPMENT**

---

## Additional verification on 2026-12-23

This section preserves the historical MAHA-97 report above. The active
workspace for this verification is **LP2ASU0047** at
`D:\react three\october-73`, not the requested `E:\Games\October-73`.
The latter path was not available from this session. These findings do not
verify the current contents of the other computer.

### Git and handover

- Before this report update, `git status --porcelain=v1 --branch
  --untracked-files=all` exited 0 and showed a clean `main`. There were no
  staged or unstaged differences. This does not inventory ignored files.
- The current local `HEAD` and fetched `origin/main` are both
  `2cc2e367fde972cbf4f05fc6cec3885c20069cc7`; `git fetch --no-tags origin`
  and `git ls-remote --heads origin` both exited 0. No merge, checkout,
  rebase or integration was performed.
- Earlier `2c540b1d8ba9493cfb8faa300bc708e4b6d2928d` and the MAHA-97
  takeover commit `890f725726db792e06ee3e75c128256def084703` are both
  ancestors of current `HEAD` (`git merge-base --is-ancestor`, exit 0).
  Commit `5aa05464377eb988433d86a8f005cb3f2a3e7ef8` contains the three
  original handover documents and the Phase 3 preview/report updates.
- A newer snapshot from MAHA-97 is in
  `2026-12-23_0740_MAHA-97/`. Its documents are present in commit
  `2cc2e36`, but its ignored `source-history.bundle` and five packaged LFS
  objects are absent in this workspace. The bundle could not be verified
  here. The five corresponding working-tree files were hashed separately
  and all matched the snapshot's LFS manifest. This is not a verified
  transfer of the complete offline package.
- The current workspace has ignored data, including
  `Blender/Fayid_Airport_500_Corrected.blend1`,
  `Tests/phase3-build-check/`, and GIS data. A clean Git status must not be
  interpreted as proof that ignored work has been transferred.

### Assets and environment

The six files below exist here. Times are local filesystem times, not
evidence of when content was authored.

| Asset under `maps/Fayid_Airport_500` | Bytes | Local modification time (+02:00) | SHA-256 |
|---|---:|---|---|
| `Blender/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.blend` | 29994465 | 2026-12-22 13:48:34 | `3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f` |
| `Exports/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.glb` | 12827316 | 2026-12-22 13:49:05 | `1922c8b9bf0609279ba58065762d15d9626fb236fa71c456825958edeeacc690` |
| `Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.blend` | 29994465 | 2026-12-22 14:19:04 | `3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f` |
| `Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.glb` | 12827316 | 2026-12-22 14:19:05 | `1922c8b9bf0609279ba58065762d15d9626fb236fa71c456825958edeeacc690` |
| `Blender/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.blend` | 48036328 | 2026-12-22 15:29:42 | `24a953079087a8043e4918a4bbf0a0c6357cc437aae817ea8103d592cb273825` |
| `Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb` | 29125644 | 2026-12-22 15:30:06 | `2f8d100d88203e0ebbf766e0b5618e13ef1a3b7656added26f563fdf2e96ba2d` |

The v4 hashes match both handovers; the v7 files match their backups.
The three named v4 preview PNGs and comparison HTML exist. No v5 revision
was found at the checked Blender and export filename patterns.

Blender 5.3.0 at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`
opened both v4 and v7 with automatic script execution disabled, without
saving (both exit 0; 1,721 objects each). All 18 v4 and 21 v7 file-image
datablocks were packed. A v4 GLB import into an unsaved factory scene exited
0, with 1,702 objects including defaults and 16 packed images. The GLB header
declared its actual size and its JSON listed 16 embedded image buffer views.
These checks do not prove full geometry, surface-contact or visual validity.

Node `v22.23.4`, `npm.cmd` `10.9.9`, and `npm.cmd ls --depth=0` (exit 0)
were observed; free space on D: was 396,432,965,632 bytes. The existing
Vite configuration was not changed. The source still selects experimental
v4 for `?fayid-500-preview`, and offers the v7 baseline separately; the
live page was not retested during this verification.

### GIS and checks

- All 23 GIS TIFF paths that the MAHA-97 snapshot reported missing exist
  here and are nonempty, totaling 785,294,035 bytes. Their content,
  provenance and suitability have not been verified. They are ignored by
  Git and have **not** been transferred to MAHA-97 by this operation.
- The uppercase-drive Vitest smoke test exited 0. The lowercase-drive
  smoke test reproduced the existing `config` failure (exit 1).
- Full Vitest `run --maxWorkers=2` timed out after 170 seconds; TypeScript
  `--noEmit` timed out after 120 seconds. Neither has a successful exit
  code. The earlier MAHA-97 passing results remain historical only.
- Direct PowerShell execution failed with `OpenThread failed: Access is
  denied`; Git and checks above ran through the selected Python interpreter.

### Stopping point and next action

Phase 2 v7 remains the approved baseline; Phase 3 v4 remains experimental
and unapproved. The last confirmed map operation was displaying v4 in R3F
and switching the views; v5 improvements and validation remain unfinished.
No development was started during this verification.

**BLOCKED — DO NOT CONTINUE DEVELOPMENT.** The active session is not on
the requested other computer; reconcile its current worktree with this
workspace and verify the missing offline package and any needed GIS sources
on that actual computer before claiming a complete takeover. Preserve both
copies and obtain provenance before transferring GIS files.

---

## Takeover on MAHA-97, 2026-12-23

- Verification started at 20:30 +02:00 according to this computer's clock.
  Workspace: `E:\Games\October-73`; computer: `MAHA-97`.
- **Status: BLOCKED — DO NOT CONTINUE DEVELOPMENT.** The tracked history and
  named map assets are present, but the newer offline package is absent and
  its ignored-file inventory is not fully restored. This section appends new
  evidence without erasing either historical report above.

### Git and handover

- The newer handover from `LP2ASU0047` recorded branch `main` and commit
  `8e396bba3753bdaf28f30bfdbc6ccf5f37439609`. It reported that commit as
  one ahead of the then-observed remote; that statement was accurate only for
  its earlier observation. It is now an ancestor of the current commit.
- Before this takeover the destination was clean, including staged,
  unstaged, deleted and untracked non-ignored files. Current `main` and
  `origin/main` both point to
  `f797736d0ca7856a986483bbbcde2c4c57c9b10e`; its parent is the source
  handover's `8e396bb`, and it adds the newer handover documents. A
  non-interactive `git fetch --no-tags origin` exited 0; local/remote
  ahead/behind counts are `0 0`. No merge, checkout, rebase or integration
  was necessary, so no safety branch was created. No push was performed.
- The newer handover documentation and its manifest are present. The manifest
  SHA-256 is
  `eeb053b6358332a9019085d12f3ec5bc4cb805112f2b22e76436d973a1655f78`,
  matching the source report. Its `source-history.bundle`,
  `ignored-work.zip`, empty `working-tree.patch`, and `lfs-objects/`
  directory are **not present** at the expected package paths. Consequently
  their claimed hashes and archive contents cannot be verified here, and
  nothing was extracted or applied.
- The older MAHA-97 bundle does exist; its SHA-256 is
  `4fd790b1593c3cdae1dd3afbd177f24657c406c2de7baab71b7cfaad278648c5`.
  `git bundle verify` exited 0 and showed `main` at `fd5a9d9`; it is not the
  missing newer bundle and cannot supply the source's later ignored data.
  The current Git history already contains the newer tracked work.
- The five nonempty LFS working files recorded in the newer manifest were
  each checked for size and SHA-256 and matched. This does not mean the
  separately packaged LFS directory was transferred.

### Source inventory comparison and conflicts

Each of the 479 ignored-source file entries was compared at its corresponding
destination path: **101 match by size and SHA-256, 377 are missing, and one
differs**. The complete missing-path list and the differing file's two hashes
are in [TAKEOVER_FILE_COMPARISON_2026-12-23_2030.json](./TAKEOVER_FILE_COMPARISON_2026-12-23_2030.json);
the source expectations are in
[PAYLOAD_MANIFEST.json](./2026-12-23_1646_LP2ASU0047/PAYLOAD_MANIFEST.json).
This comparison does not imply that every missing entry is needed for every
task. Source `node_modules` directories were excluded from the source
archive, not counted among these 479 entries.

- Missing entries by top-level directory: `research` 237, `maps` 113,
  `dist` 10, `environment` 9, `public` 7 and `.vscode` 1. These include
  source/backup files and generated build output; do not treat them all as
  interchangeable or automatically regenerate them.
- `research/qgis/expanded_world_dem_modern.vrt` has 23 source references, all
  absent at their expected `expanded_dem_tiles` paths on this computer.
  The source computer reported nonempty copies; their provenance and
  suitability have not been independently established. The effect on the
  current v4 preview is unverified.
- Both ignored Environment Lab terrain fixture candidate directories are
  missing, including their `.blend`, `.glb`, metadata and validation files.
  The v1 procedural-soil `.blend1`, a Fayid `.blend1` backup,
  `public/assets/terrain/regional_detail.f32`, and several source ZIPs are
  also absent. The full list is in the comparison JSON.
- `dist/index.html` exists on both computers but differs: destination
  489 bytes, SHA-256
  `2e64efcdc6398d4e9e068d71fa8e5f533cbf574accbb6b90283b69c537647e5d`;
  source 421 bytes, SHA-256
  `bdf9ad1e54a000af97596e09c54b93f73d7d22772a30d368db8b68e1dd1dc53e`.
  Destination modification time was 2026-12-20 23:04:49 local. The intended
  version cannot be determined from those facts alone; neither was replaced.

### Map assets, preview and stopping point

All six named assets exist, and their sizes and SHA-256 values match the
newer handover. Local modification times are filesystem times, not authoring
dates.

| Asset under `maps/Fayid_Airport_500` | Bytes | Local modification time | SHA-256 |
|---|---:|---|---|
| `Blender/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.blend` | 29994465 | 2026-12-22 19:54:32 | `3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f` |
| `Exports/Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.glb` | 12827316 | 2026-12-22 19:54:42 | `1922c8b9bf0609279ba58065762d15d9626fb236fa71c456825958edeeacc690` |
| `Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.blend` | 29994465 | 2026-12-22 19:54:28 | Same as v7 blend |
| `Backup/Fayid_Airport_500_MapsPhase3_Baseline_v7.glb` | 12827316 | 2026-12-22 19:54:28 | Same as v7 GLB |
| `Blender/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.blend` | 48036328 | 2026-12-22 19:54:35 | `24a953079087a8043e4918a4bbf0a0c6357cc437aae817ea8103d592cb273825` |
| `Exports/Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb` | 29125644 | 2026-12-22 19:54:43 | `2f8d100d88203e0ebbf766e0b5618e13ef1a3b7656added26f563fdf2e96ba2d` |

Blender 5.3.1 opened v7 and v4 in background with autoexec disabled and
without saving (exit 0 each; 1,721 objects each; respectively 21/21 and
18/18 file images packed). Each GLB was imported into a separate unsaved
factory scene, exit 0: 1,702 objects including defaults, with respectively
15/15 and 16/16 file images packed. No missing external file images were
reported. These are readability and texture-availability checks, not
artistic or geometry approval.

The approved baseline is **Maps Phase 2 v7**. Phase 3 remains
**IN_PROGRESS and unapproved**; v4 is the latest identified experimental
map work, with draft/v2/v3 preserved. No v5 was found in the checked Blender
and export filenames. The last confirmed map operation in the prior report
was loading v4 in R3F and switching TOP -> PLAYER -> TOP. V5 ground detail,
rock/prop contact, protected surfaces, export and visual acceptance remain
unfinished. The most recent non-map work was the Environment Lab dry-shrub
diagnostic and Orbit distance change in `8e396bb`; close visual review of
that camera change remained open in its handover.

Current source still routes `?fayid-500-preview` to the inspection page
selecting v4, explicitly labelled unapproved; the v7 baseline remains
separately selectable. The named comparison page and preview PNGs exist.
An HTTP check at `127.0.0.1:5173` could not connect; no server was started
and this takeover did not repeat the live visual inspection. Do not change
the selection or rerun the v4 builder.

### Environment and checks

- Node `v26.15.0`, `npm.cmd` `10.8.2`, Git LFS `3.0.1`, Blender 5.3.1 at
  `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`.
  `npm.cmd ls --depth=0` exited 0 for both the root and Environment Viewer;
  no dependencies or configurations were changed. Free space observed:
  E: 51,475,611,648 bytes; C: 8,946,589,696 bytes.
- Root `npm.cmd test -- --maxWorkers=2`: exit 0; 33 files, 175 tests.
  Three.js CommonJS deprecation warnings remain.
- Environment Viewer `npm.cmd --prefix environment\viewer run test --
  --maxWorkers=2 --testTimeout=15000`: exit 0; 21 files, 67 tests.
  Viewer lint and root TypeScript check each exited 0. Focused ESLint on
  `Preview/phase7_preview.tsx` exited 0.
- The historical Vitest drive-case issue was reproduced: uppercase `E:`
  smoke test exit 0; lowercase `e:` entry point exit 1 before tests with
  `Cannot read properties of undefined (reading 'config')`. This is an
  existing baseline failure, not a proven new regression; it has no verified
  permanent fix.
- No production build or full lint was run here. In particular, the
  differing existing `dist/index.html` was not overwritten. Prior timeouts
  and older checks remain historical evidence, not current passes.

### Next safe action

Obtain the **complete** `2026-12-23_1646_LP2ASU0047` package from the source
computer via a private transfer, verify the package and each candidate
against its manifest, and compare before restoring anything. Preserve the
different local `dist/index.html` and any other existing work; do not extract
over it. Resolve the missing GIS and fixture data and the transfer inventory
before declaring the takeover complete. No new development was started.

**BLOCKED — DO NOT CONTINUE DEVELOPMENT**
