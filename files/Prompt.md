GAME STUDIO — PHASE 3C

FINAL PRESERVATION SNAPSHOT

The previous backup and audit operations are complete.

The user authorizes resolving the outstanding backup exceptions, while preserving every existing backup.

1. Immutable Existing Backups

Never modify or delete:

"D:\GAME_STUDIO_BACKUPS\PRE_RESTRUCTURE_20261227"

Never modify or delete:

"D:\GAME_STUDIO_BACKUPS\PRE_RESTRUCTURE_20261227\October-73-corrections"

These are historical preservation records.

2. Create a Separate Final Snapshot

Create a NEW destination:

"D:\GAME_STUDIO_BACKUPS\FINAL_VERIFIED_20261227"

Expected structure:

- October-73
- CharacterFactory
- GAME_STUDIO_WORKSPACE
- VERIFICATION_REPORTS

Do not overwrite any existing destination.

Preserve the existing partial backup and correction directories unchanged.

3. October-73

Use the existing verified October-73 backup as the starting point.

Create a separate final copy.

Integrate all seven correction files into this NEW copy only.

For each corrected file:

- Verify SHA-256 against the current source.
- Verify file size.
- Preserve modification timestamps.
- Preserve available file attributes.
- Record the source, original backup and corrected final hashes.

Do not assume all seven files are content mismatches. Distinguish the five content corrections from the two timestamp corrections.

Verify the two TIFF sparse attributes.

Preserve sparse attributes if supported by the available copy mechanism.

If exact preservation is impossible, report the limitation.

Do not exclude node_modules cache files.

4. Character Factory

Create the final copy from the previously verified CharacterFactory backup.

Verify the 26 previously modified files against the source hashes.

Verify Git and LFS directories.

Do not change any source files.

5. Studio Workspace

Create the final copy from the existing workspace backup.

Before verification:

- Avoid triggering Git fetch or synchronization.
- Identify and stop background Git activity through supported application controls if necessary.
- Do not modify Git metadata to force matching timestamps.
- Compare source and destination file contents and metadata.
- Confirm the empty FETCH_HEAD content matches.
- Record timestamp differences separately.

Do not delete or rewrite FETCH_HEAD.

6. Source Integrity

Verify:

- October-73 source HEAD remains unchanged during this phase.
- Character Factory source remains unchanged.
- Workspace source files remain unchanged.
- No Git fetch, pull, push, checkout, reset or commit is executed.

The previous October-73 fast-forward pull is historical and must not be repeated.

7. Final Verification

For all three final copies:

- Compare total file counts.
- Compare folder counts.
- Compare total bytes.
- Compare relative paths.
- Compare SHA-256 for all files if practical.
- At minimum, verify every critical production asset, all 26 modified Character Factory files, all seven corrected October-73 files, and Git/LFS metadata.
- Report every discrepancy.

8. Final Deliverable

Provide:

1. Final backup paths.
2. Source and destination counts and sizes.
3. Verification coverage.
4. October-73 correction results.
5. TIFF sparse attribute results.
6. Character Factory results.
7. Workspace Git metadata results.
8. Source integrity results.
9. Remaining warnings.
10. Final free disk space.

Declare COMPLETE only when all required checks pass or remaining metadata-only exceptions are explicitly documented and accepted.

Do not begin workspace restructuring.

Stop after the final report.
