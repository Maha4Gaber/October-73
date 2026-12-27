# 1. Storage Inventory

## Verified or strongly supported counts

| Directory | Verified asset/file counts | Git metadata | LFS object data |
|---|---:|---|---|
| `D:\react three\october-73` | 1,184 selected production assets matched by `.blend`, `.glb`, `.gltf`, `.fbx`, `.png`, `.jpg`, `.jpeg`, `.webp`, `.mp4`, `.json`, `.tif`, `.qgs` and `.qgz`; total file count unavailable | `.git` | `.git/lfs` |
| `D:\react three\SalahEldin_CharacterFactory` | 774 matching production assets; total file count unavailable | `.git` | `.git/lfs` |
| `D:\react three\SalahEldin_CharacterFactory2` | 4 Markdown files | Not applicable | Not applicable |
| `D:\react three\SoldierCharacter` | 485 matching production/documentation files; total file count unavailable | `.git` | No LFS configuration |
| `D:\GAME_STUDIO_WORKSPACE` | Workspace file plus Git metadata; 01 project folder currently empty | `.git` | No LFS configuration |

## October-73 selected asset inventory

Verified extension counts:

- 541 PNG
- 307 JSON
- 192 GLB
- 64 Blend
- 35 JPG
- 33 TIF
- 6 MP4
- 5 glTF
- Additional JPEG, WebP and GIS files

Important asset groups include:

- `.blend`: `environment/production/blender`
- `.blend`: `maps/Fayid_Airport_500/Blender`
- `.glb`: `environment/exports`
- `.glb`: `environment/viewer/public/library`
- `.glb`: `maps/Fayid_Airport_500/Exports`
- GIS: `research/qgis`
- Terrain: `public/assets/terrain`
- Reports: `docs/reports`
- Sprint reports: `docs/sprint-reports`

## Character Factory selected asset inventory

Verified extension counts:

- 646 PNG
- 75 JSON
- 50 GLB
- 2 Blend
- 1 JPG
- Additional Markdown and text files

Important groups:

- GLB: `characters`
- GLB: `meshy/generations`
- QC images: `characters/egyptian/EGY_1990_2011_INFANTRY_SOLDIER_A01/Reports/A01_ANIMATION_QC`
- Blend QA: `characters/egyptian/EGY_1990_2011_INFANTRY_SOLDIER_A01/Reports`
- Production state: `00_Project_Control`
- Archive state: `archive`
- Output directories: `exports`

## SoldierCharacter selected asset inventory

Verified extension counts:

- 304 PNG
- 66 JSON
- 61 Markdown
- 50 Blend
- Additional text and DOCX files
- No GLB or FBX files appeared in the targeted inventory

Important groups:

- Working Blender files: `blender/working`
- Backups: `backups`
- Archived production: `archive`
- Render inspections: `renders/review`
- Reports: `docs/reports`

## Metrics unavailable

The following could not be measured safely because local shell process access failed:

- Exact total directory size
- Exact file totals
- Folder totals
- Largest files
- Extension storage totals
- Exact Git metadata size
- Exact LFS object storage size
- Free disk space on D:
- Exact backup duration

These values are not estimated to avoid inventing preservation requirements.

## Hidden directories

Verified or likely hidden directories include:

- `.git/`
- `.github/`
- `.vscode/`
- October-73 Git LFS and LFS object data
- Character Factory Git LFS and LFS object data
- SoldierCharacter Git metadata
- Studio workspace Git metadata

# 2. Ignored and Untracked Assets Inventory

## October-73

Working tree: clean.

Verified ignored categories from `.gitignore`:

- `node_modules/`
- `dist/`
- `*.tsbuildinfo`
- `npm-debug.log*`
- `*.tif`, `*.tiff`, `*.hgt`, `*.jp2`, `*.sid`, `*.ecw`
- `research/satellite/**`
- `research/**/raw/`
- `*.zip`, `*.rar`, `*.7z`, `*.tar`, `*.gz`
- `public/assets/terrain/regional_detail.f32`
- downloaded historical maps and photographs
- QGIS autosave and backup files
- Blender backup files

No untracked files were reported.

The ignored raw GIS, generated terrain and historical source assets may therefore exist locally without being represented by GitHub.

## Character Factory

Working tree has 26 modified tracked files.

No untracked files were reported.

The repository `.gitignore` excludes:

- delivery authorization JSON files
- remote verification JSON files

Verified `.gitignore` state requires preserving:
- production and queue state under `00_Project_Control/`
- character reports and generated assets
- local LFS objects
- ignored delivery and verification state, if present locally

## SoldierCharacter

Untracked:

- `archive/`
- `docs/reports/SPRINT_08B_PHASE_02_V03_DIAGNOSIS_AND_V04_PLAN.md`
- `docs/reports/sprint_08b_phase_02_v03_diagnosis.json`
- `scripts/sprint_08/diagnose_08b_phase_02_v03.py`

Modified tracked:

- `CHANGELOG.md`
- `blender/working/uniform_blockout_draft_v2.blend`
- `docs/DECISIONS.md`
- `docs/SPRINT_STATUS.md`
- `docs/reports/SPRINT_08B_PHASE_02_REPORT.md`

# 3. Git Preservation Report

## October-73

- Local HEAD: `d9b0189bdde0a598ecef59a0c5c6feec28194a1d`
- Missing remote commit: `954f9016c3c23f5ccb2bb7dfbb9ca71260433f88`
- Missing commit parent: `d9b0189bdde0a598ecef59a0c5c6feec28194a1d`
- The parent exactly matches the current local HEAD.
- Local working tree is clean.
- A fast-forward is structurally possible.
- No pull or fetch was performed.
- GitHub verification confirms the missing commit changes `files/Prompt.md`.

## Character Factory

- Local and remote `main`: `1492d41f5a06724ab5b0b75cf2be263a7937b5fc`
- No unpushed commits.
- Working tree has modified tracked files.
- No untracked files reported.

Modified file categories:

- 23 PNG QC screenshots
- 2 Blend QA files
- 1 rigged GLB file
- 26 modified tracked files total

All categories are covered by the repository's LFS `.gitattributes` rules:

- PNG
- Blend
- GLB

Therefore, these 26 modified files require preservation of both working-tree content and associated LFS objects.

## SoldierCharacter

- Local HEAD: `5f9958816bd08c49903ef7f599d938b9699d1fb5`
- Tracked local commit ahead of origin: 1
- Modified tracked files: 5
- Untracked files/directories: 4 entries
- No Git LFS configuration found
- Its remote is `Maha4Gaber/Soldier-Character`, not the target Character Factory.

# 4. LFS Availability Report

## October-73

- Git LFS is configured.
- `.git/lfs/objects` exists.
- Only `docs/vedios/*.mp4` is tracked through LFS.
- Available object size and completeness are unverified.
- No working-tree LFS pointers were detected in the targeted pointer inspection.

## Character Factory

- Git LFS is configured.
- `.git/lfs/objects` is populated with many object directories.
- Tracked extensions:
  - `.glb`
  - `.blend`
  - `.fbx`
  - `.png`
  - `.jpg`
  - `.jpeg`
  - `.webp`
- No pointer markers were detected in a targeted file inspection.
- Exact missing-object status is unverified because `git lfs ls-files` and its object verification command could not be executed through the available shell interface.
- The object store should be treated as essential preservation material.

## SoldierCharacter

- No Git LFS configuration was found.
- No special LFS backup copy is required.

# 5. Documentation Difference Report

The standalone copy contains only four documents:

- `PROJECT_BRIEF.md`
- `PROJECT_REPORT.md`
- `SALAH_EL_DIN_Character_Production_PLAN.md`
- `SALAH_EL_DIN_Character_Production_User_Guide.md`

## Documents present in both copies

- `PROJECT_BRIEF.md`
- `SALAH_EL_DIN_Character_Production_User_Guide.md`

## Standalone-copy differences

- Standalone `PROJECT_BRIEF.md` is zero-byte/empty.
- Exact repository `PROJECT_BRIEF.md` contains substantive current production requirements.
- Standalone User Guide is version `1.0`; exact repository User Guide is version `1.2`.
- Standalone User Guide contains the older, initial workflow.
- Exact repository User Guide contains batch-controller, approval, budget and visual-QC instructions.
- Standalone `PROJECT_REPORT.md` exists only in the standalone copy.
- Standalone `SALAH_EL_DIN_Character_Production_PLAN.md` exists only in the standalone copy.
- Exact repository equivalent of the standalone plan is likely represented by newer files such as `Project_Plan_v1_ARCHIVE.md`, but this relationship has not been mechanically verified.

## Archived or outdated indicators

The standalone copy appears to be an earlier or partial snapshot.

It should be retained as archival material until a manual or hash-based comparison is approved.

# 6. Disk Capacity Assessment

## Available disk capacity

Free capacity for `D:` could not be queried because the local shell process access failed.

## Preservation-space estimate

A numeric storage requirement cannot be calculated reliably.

At minimum, the following full-copy data must be included:

- October-73 working tree
- October-73 `.git/`
- October-73 `.git/lfs/`
- Character Factory working tree
- Character Factory `.git/`
- Character Factory `.git/lfs/`
- Character Factory2 complete directory
- SoldierCharacter working tree
- SoldierCharacter `.git/`
- Studio workspace

## Git-only backup size

A Git-only backup would include:

- tracked files stored in Git
- commit objects
- refs
- reflogs
- branch information
- Git metadata
- LFS configuration
- locally available LFS objects if the `.git/lfs/objects/` directory is copied

A Git-only backup does not preserve ignored files or untracked files.

# 7. Exact Backup Plan

Before copying, use a two-layer preservation plan:

1. **Full-volume snapshot**
   - Copy each repository directory as a complete filesystem copy.
   - Preserve `.git/`, `.git/lfs/`, ignored files and untracked files.
   - Do not follow junctions or symbolic links.

2. **Git metadata snapshot**
   - Preserve `.git/config`
   - Preserve `.git/HEAD`
   - Preserve `.git/refs/`
   - Preserve `.git/logs/`
   - Preserve `.git/objects/`
   - Preserve `.git/lfs/objects/`

3. **October-73 preservation copy**
   - Include ignored raw GIS and terrain data.
   - Include `dist/` and `node_modules/` only if they are confirmed to be locally important.
   - Include all `.blend`, `.glb`, `.gltf`, `.png`, `.jpg`, `.tif`, `.json`, `.qgs`, `.qgz` and MP4 files.

4. **Character Factory preservation copy**
   - Prioritize the 26 modified tracked files.
   - Preserve all character reports and QC screenshots.
   - Preserve all production queue JSON.
   - Preserve all local LFS objects.
   - Preserve `.git/lfs/objects`.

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
