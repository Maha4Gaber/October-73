GAME STUDIO — PHASE 3

AUTHORIZED FULL BACKUP EXECUTION & VERIFICATION

The user has explicitly approved starting the preservation backup.

This authorization applies ONLY to creating and verifying backup copies.

It does NOT authorize modifying, synchronizing, restructuring, or cleaning any original project.

1. AUTHORITATIVE SOURCE DIRECTORIES

Copy these three directories exactly as they currently exist:

A. October-73

Source:
"D:\react three\october-73"

Backup:
"D:\GAME_STUDIO_BACKUPS\PRE_RESTRUCTURE_20261227\October-73"

B. Character Factory

Source:
"D:\react three\SalahEldin_CharacterFactory"

Backup:
"D:\GAME_STUDIO_BACKUPS\PRE_RESTRUCTURE_20261227\CharacterFactory"

C. Studio Workspace

Source:
"D:\GAME_STUDIO_WORKSPACE"

Backup:
"D:\GAME_STUDIO_BACKUPS\PRE_RESTRUCTURE_20261227\GAME_STUDIO_WORKSPACE"

These are the ONLY authorized sources.

Do not inspect, copy, or integrate the excluded legacy directories.

2. USER-APPROVED CAPACITY

Previously measured:

- October-73: 17.3 GB
- Character Factory: 4.63 GB
- Workspace: 92.1 KB
- D: free space: 357 GB

These are preliminary Explorer measurements.

Before copying:

- Check that all three source directories exist.
- Check that the destination drive is accessible.
- Check current free space.
- Confirm sufficient capacity for the backup.
- If the destination already exists, DO NOT overwrite it. Stop and report the conflict.

3. BACKUP REQUIREMENTS

Create a complete filesystem-level copy of each source directory.

Preserve:

- All visible files.
- All hidden files and folders.
- All ".git" directories.
- All Git objects, refs, logs and configuration.
- All ".git/lfs/objects" data.
- All modified tracked files.
- All untracked files.
- All ignored files.
- All production queues and control data.
- All Blender files.
- All GLB, GLTF and FBX assets.
- All PNG, JPG, JPEG and WebP images.
- All GIS and terrain assets.
- All JSON metadata.
- All reports and documentation.
- All other existing files.

Do not selectively exclude project files or production assets.

Do not follow directory junctions or symbolic links into unrelated locations. Preserve links safely where supported, or report them explicitly if they cannot be preserved.

4. EXECUTION METHOD

Use a reliable local file-copy mechanism.

If using Robocopy, use non-destructive options equivalent to:

- "/E"
- "/COPY:DAT"
- "/DCOPY:DAT"
- "/XJ"
- "/R:2"
- "/W:2"
- "/MT:8"
- "/TEE"
- "/LOG"

Do NOT use "/MIR", "/PURGE", or any option that deletes destination files.

Copy each directory into its designated backup destination.

Do not modify the source directories.

If any copy fails, do not conceal the failure or declare that backup complete.

5. VERIFICATION — REQUIRED

After copying each directory:

1. Compare source and destination file counts.
2. Compare source and destination folder counts.
3. Compare total file sizes in bytes.
4. Confirm ".git" exists in both source and backup.
5. Confirm Git LFS object directories exist in both source and backup where applicable.
6. Compare file names and relative paths.
7. Perform a second non-destructive Robocopy comparison/listing to identify files that are missing or differ by size or timestamp.
8. Calculate SHA-256 hashes for critical preservation files, including:
   - The 26 previously modified Character Factory files.
   - Important Git metadata files.
   - Representative LFS objects.
   - October-73 project configuration and important local production assets.

Report any verification limitations.

Do not claim byte-for-byte verification if only file counts and sizes were compared.

6. SOURCE INTEGRITY

After backup verification, confirm:

October-73:

- Original source still exists.
- Original Git HEAD remains unchanged.
- No source files were modified by the backup process.

Character Factory:

- Original source still exists.
- All 26 previously modified tracked files remain unchanged.
- No checkout, reset, restore, clean, or other Git operation occurred.

Workspace:

- Original workspace remains unchanged.

Do not run Git synchronization or production pipelines.

7. STRICTLY FORBIDDEN

Do NOT:

- Pull, fetch, push, commit, or checkout.
- Initialize or update submodules.
- Reset, restore, or clean any repository.
- Move or rename original project directories.
- Delete original files.
- Edit source project files.
- Install packages.
- Run Blender or Meshy production.
- Modify Git configuration.
- Change Git LFS configuration.
- Integrate the repositories.
- Begin workspace restructuring.

Do not bypass operating-system security or permission controls.

If Windows denies access, report the exact path and error and stop that operation safely.

8. FINAL REPORT

Return a separate report for each of the three backups.

For each, include:

- Source path.
- Backup path.
- Copy status.
- Source file count.
- Backup file count.
- Source total bytes.
- Backup total bytes.
- Git metadata preservation status.
- LFS preservation status.
- Verification results.
- Missing files, if any.
- Failed files, if any.
- SHA-256 verification results.
- Any warnings or limitations.

Also report:

- Total backup size.
- Remaining free space on D:.
- Whether all three backups passed verification.

9. COMPLETION RULE

Declare the preservation phase COMPLETE only when all three backup copies have passed the required verification checks.

If any directory fails, report PARTIAL BACKUP and identify the exact issue.

After presenting the report, STOP.

Do not proceed to workspace restructuring or any other project operation without a separate instruction.
