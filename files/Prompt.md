GAME STUDIO — PHASE 2

PRESERVATION INVENTORY & BACKUP READINESS

We have identified the existing local repositories.

This phase is dedicated to preservation preparation only.

No repository restructuring is authorized yet.

1. Repository Locations

October-73:
D:\react three\october-73

Character Factory:
D:\react three\SalahEldin_CharacterFactory

Character Factory documentation copy:
D:\react three\SalahEldin_CharacterFactory2

Separate SoldierCharacter repository:
D:\react three\SoldierCharacter

Studio workspace:
D:\GAME_STUDIO_WORKSPACE

2. Objective

Prepare a complete preservation inventory before any repository movement, Git synchronization, submodule integration, or restructuring.

3. Storage Inventory

For each directory, calculate and report:

- Total directory size.
- Number of files.
- Number of folders.
- Largest files.
- File extensions and their approximate storage totals.
- Hidden directories and files.
- Git metadata size.
- Git LFS object storage size.
- Ignored files and directories.
- Files not tracked by Git.
- Generated assets and local production state.

Pay special attention to:

- .blend
- .glb
- .gltf
- .fbx
- .png
- .jpg
- .jpeg
- .webp
- .mp4
- .json
- GIS and terrain files
- Production reports and QC screenshots.

Do not follow directory junctions or symbolic links into unrelated locations.

4. Git Preservation Checks

For October-73:

- Identify the exact missing remote commit.
- Confirm its parent is the current local HEAD.
- Report whether a safe fast-forward would be possible.
- Do not fetch or pull.

For Character Factory:

- List all modified tracked files.
- Identify whether their content is stored through Git LFS.
- Run read-only LFS availability checks if supported.
- Identify local LFS objects and any missing objects.
- Do not restore, checkout, reset or clean files.

For SoldierCharacter:

- Inventory local commits, modified files and untracked files.
- Do not push or change anything.

5. Documentation Copy Comparison

Compare:

D:\react three\SalahEldin_CharacterFactory2

with:

D:\react three\SalahEldin_CharacterFactory

Identify:

- Documents that exist in both.
- Documents that exist only in the standalone copy.
- Documents that differ.
- Documents that appear archived or outdated.

Do not overwrite or merge anything.

6. Backup Readiness

Check available free disk space on D:.

Estimate the total space required for full preservation copies of all four discovered directories.

Recommend a backup strategy that preserves:

- All Git metadata.
- All modified files.
- All untracked files.
- All ignored production files.
- All locally available LFS objects.
- All Blender and GLB assets.
- All documentation.

Distinguish between a full copy and a Git-only backup.

Do not start copying yet.

7. Deliverables

Produce:

1. Storage Inventory.
2. Ignored and Untracked Assets Inventory.
3. Git Preservation Report.
4. LFS Availability Report.
5. Documentation Difference Report.
6. Disk Capacity Assessment.
7. Exact Backup Plan.
8. Estimated Backup Duration and Storage Requirements.

Use exact paths and file counts wherever possible.

STRICT RESTRICTIONS

READ-ONLY ONLY.

Do not:

- Create backup folders.
- Copy files.
- Move files.
- Edit files.
- Delete files.
- Fetch, pull or push.
- Run production scripts.
- Download LFS objects.
- Modify Git configuration.
- Modify repository contents.

If a requested inspection command is unavailable, report the limitation rather than guessing.

Stop after presenting the report and wait for approval.
