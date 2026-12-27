
## PARTIAL — verification did not pass

| Backup | Files / folders, source and backup | Bytes, source and backup | Result |
|---|---:|---:|---|
| `October-73` | 37,112 / 3,544 | 18,605,352,744 | Five files have content mismatches; four others have metadata differences. |
| `Character Factory` | 3,913 / 1,335 | 4,977,112,775 | Passed the performed checks. |
| `Studio workspace` | 31 / 31 | 29,845 | Its source `.git\FETCH_HEAD` timestamp changed during and after verification; cause unknown. |

**October-73:** The five content mismatches are `desert\fields.bin`, `desert\splat_a.bin`, `desert\splat_b.bin`, and `modern-urban-master-v3\splat_a.bin` and `splat_b.bin`, under `environment\viewer\node_modules\.cache\modern-urban-v5-build\environments`. Two other files have timestamp differences; two TIFFs match by hash but lack their source sparse-file attribute.

Verified replacement copies for the seven timestamp-affected files are in `October-73-corrections`. The original backup files were not overwritten.

**Character Factory:** All 26 modified files matched their pre-copy SHA-256 hashes. Git metadata and LFS directories are present. October-73’s Git and LFS directories are also present. The workspace has Git metadata but no LFS object directory.

All relative file paths and counts matched; no inaccessible files were reported. Hashing covered selected critical files, **not every file**. The initial October-73 copy timed out and was resumed without overwriting existing files.

- Total backup-root size, including corrections and logs: **23,643,746,884 bytes**
- Remaining D: space: **360,342,020,096 bytes**
- Verification details: `October-73 report`, `Character Factory report`, `workspace report`

October-73’s HEAD remained `7ddd7e218966f6e5790845f9e831ce3d12461731` during this operation, but differed from the previously reported HEAD. No synchronization or restructuring was performed.
