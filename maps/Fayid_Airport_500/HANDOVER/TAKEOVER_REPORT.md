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
