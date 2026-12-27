GAME STUDIO — BACKUP EXECUTION RECOVERY

Find an Available Execution Method and Complete the Approved Backup

The previous backup attempt failed because:
"OpenThread failed: Access is denied (os error 5)"

The backup has NOT started.

The user has already explicitly authorized creating complete backups of the three official directories.

Your task is to independently identify a working execution method in your available environment and complete the backup.

Do not repeatedly retry the same failed execution mechanism.

1. Authorized Sources

October-73:
"D:\react three\october-73"

Character Factory:
"D:\react three\SalahEldin_CharacterFactory"

Studio Workspace:
"D:\GAME_STUDIO_WORKSPACE"

2. Required Destination

"D:\GAME_STUDIO_BACKUPS\PRE_RESTRUCTURE_20261227"

Expected structure:

- "October-73"
- "CharacterFactory"
- "GAME_STUDIO_WORKSPACE"

3. Execution Discovery — Your Responsibility

First, inspect which execution capabilities are actually available to you.

You may use any already-available and authorized mechanism, including:

- VS Code integrated terminal.
- VS Code file-management capabilities.
- Available local filesystem tools.
- Available file-copy or synchronization utilities.
- Existing Python execution capability.
- Existing Windows file-management interfaces.
- Another reliable local execution mechanism available in your environment.

Do not assume a tool exists. Discover and verify it.

Do not depend exclusively on PowerShell, Python, or a particular terminal command.

If a mechanism fails, identify the reason and evaluate another available mechanism.

Do not repeatedly invoke a tool that returns the same access-denied error.

4. Execution Rules

The user has authorized the complete backup.

Before copying:

- Verify all three source directories.
- Verify the destination drive is accessible.
- Check available destination capacity.
- Check whether the destination already exists.
- Never overwrite an existing backup.

Copy all three directories completely.

Preserve:

- Hidden and visible files.
- ".git" and all Git metadata.
- Git LFS object storage.
- Modified and untracked files.
- Ignored files.
- All production data.
- Blender, GLB, GLTF, FBX and image assets.
- GIS and terrain assets.
- Reports, documentation and JSON metadata.

Do not exclude files just because they are ignored by Git.

Do not follow directory junctions into unrelated locations.

5. Verification

After copying:

- Compare file counts.
- Compare folder counts.
- Compare total byte sizes.
- Compare relative file paths.
- Verify Git metadata and LFS directories.
- Verify the 26 previously modified Character Factory files.
- Perform SHA-256 comparisons for critical files where practical.
- Report any inaccessible or failed files.

Do not declare success based on copy commands alone.

6. Original Repository Protection

Absolutely do not modify the original directories.

Do not:

- Pull, fetch, push, commit or checkout.
- Reset, restore or clean.
- Rename or move source directories.
- Edit source files.
- Initialize submodules.
- Run production pipelines.
- Change Git or LFS configuration.

If a specific file is inaccessible, preserve everything else that can safely be copied and report the exception.

Never bypass Windows permissions or security controls.

7. Autonomous Execution

Do not stop merely because your preferred tool is unavailable.

Find another supported execution method and continue.

Do not ask the user to manually copy files if an authorized local mechanism is available to you.

Do not ask for another approval for the already-authorized backup.

If all available execution mechanisms are genuinely unavailable, provide:

1. The mechanisms you tested.
2. The exact errors.
3. The capabilities that are missing.
4. The minimum user action required to unblock execution.

Do not claim that any backup has started unless files were actually copied.

8. Final Deliverable

Complete the three backups and provide a detailed verification report.

Declare:

- COMPLETE — only if all three backups passed verification.
- PARTIAL — if some files or directories could not be preserved.
- BLOCKED — only if no available authorized execution method works.

After the report, stop. Do not begin workspace restructuring yet.
