GAME STUDIO — OFFICIAL SOURCE OF TRUTH UPDATE

1. Official Project Directories

The user has explicitly confirmed the following authoritative directories:

Official Character Factory

"D:\react three\SalahEldin_CharacterFactory"

This is the ONLY approved source of character production, approved character assets, production records, QC data, and associated local project state.

Official Game Repository

"D:\react three\october-73"

This is the ONLY approved source of the October War 1973 game, its code, environment, maps, assets, and associated local project state.

Studio Workspace

"D:\GAME_STUDIO_WORKSPACE"

This is the intended central local workspace for studio organization and project access.

2. Excluded Legacy Directories

The user has explicitly stated that these directories are old and are NOT approved project sources:

- "D:\react three\SalahEldin_CharacterFactory2"
- "D:\react three\SoldierCharacter"

Do not integrate, merge, migrate, or use their contents as authoritative project data.

Do not delete them or modify them.

They are excluded from the current primary backup plan unless the user separately requests archival preservation.

3. Updated Preservation Scope

The primary preservation scope is now limited to:

1. Official Character Factory.
2. Official October-73 repository.
3. Current GAME_STUDIO_WORKSPACE.

For the two official repositories, preserve:

- Complete working trees.
- All ".git" metadata.
- All locally available Git LFS objects.
- Modified and untracked files.
- Ignored files.
- Production state and queue data.
- Blender, GLB, GLTF, FBX, image, GIS, terrain and other project assets.
- Documentation and reports.

For the workspace, preserve its complete current state.

4. Important Existing Git States

October-73:

- Local HEAD: "d9b0189bdde0a598ecef59a0c5c6feec28194a1d"
- Remote has one direct child commit: "954f9016c3c23f5ccb2bb7dfbb9ca71260433f88"
- Working tree clean.
- Do not pull yet.

Character Factory:

- Local HEAD: "1492d41f5a06724ab5b0b75cf2be263a7937b5fc"
- Working tree contains 26 modified tracked files.
- Preserve every modification exactly.
- Never reset, restore, checkout, clean, or overwrite these files.

Workspace:

- "D:\GAME_STUDIO_WORKSPACE"
- Preserve current Git metadata and workspace file.

5. Next Task: Backup Readiness Reassessment

Perform READ-ONLY inspection of only the three official directories.

Determine:

- Exact total directory sizes.
- Exact file and folder counts.
- Git metadata sizes.
- LFS storage sizes.
- Largest files.
- Free disk capacity on D:.
- Total required backup capacity.
- Whether the backup can safely fit on D:.

Do not inspect the excluded legacy directories.

Do not create backup folders or copy anything yet.

6. Strict Restrictions

READ-ONLY ONLY.

Do not:

- Copy or move files.
- Delete or rename anything.
- Edit project files.
- Fetch, pull, push, or commit.
- Run production pipelines.
- Modify Git or LFS configuration.
- Initialize submodules.
- Restructure repositories.

7. Deliverable

Return an updated backup readiness report covering only the three official directories.

Give an exact proposed backup destination and a verified capacity assessment.

Stop and wait for explicit user approval before copying anything.reserve `.git/lfs/objects`.

5. **SoldierCharacter preservation copy**
   - Preserve the one local commit.
   - Preserve the 5 modified tracked files.
   - Preserve `archive/`.
   - Preserve untracked scripts and report files.
   - Preserve all Blend and PNG assets.

6. **Documentation copy**
   - Preserve `SalahEldin_CharacterFactory2` unchanged.
   - Do not merge it with the exact repository copy.

# 8. Estimated Backup Duration and Storage Requirements

## Storage requirement

Exact storage cannot be calculated from the available tools.

The safe allowance is:

- The exact size of each directory
- Plus `.git/` metadata
- Plus `.git/lfs/objects/`
- Plus 10–20% filesystem and compression overhead

No backup should begin until the target destination has at least that size plus a separate 20% safety margin.

## Duration estimate

Duration depends primarily on:

- Blender and GLB size
- TIF/QGIS size
- PNG screenshot count
- LFS object count
- Destination media speed
- Network or cloud transfer speed

Indicative ranges:

- Local SSD-to-SSD copy: several minutes to under an hour
- Large HDD copy: tens of minutes to several hours
- External drive: typically slower and may require a verification pass
- Cloud upload: cannot be estimated without destination bandwidth

No copying or synchronization was started.
