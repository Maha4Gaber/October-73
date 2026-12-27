
## PARTIAL — verification in progress

The three copies were created under `FINAL_VERIFIED_20261227`. Copy logs report no failures.

| Copy | Files | Folders* | Bytes |
|---|---:|---:|---:|
| `October-73` | 37,112 | 3,544 | 18,605,352,744 |
| `CharacterFactory` | 3,913 | 1,335 | 4,977,112,775 |
| `GAME_STUDIO_WORKSPACE` | 32 | 32 | 30,021 |

\*Excluding each root folder. These are preflight/copy measurements; the final independent comparison is pending.

- All **seven October corrections** match the source by hash, size and timestamp. Both TIFF sparse attributes match, but one TIFF’s physical allocation differs.
- All **26 modified Character Factory files** match their saved hashes. Git and LFS directories are present.
- The newly appeared workspace settings file was copied with your approval and hash-verified. Workspace `FETCH_HEAD` content matches; its timestamp differs.
- Source and final Git HEADs matched when checked. The settings file appeared after preflight; its origin is unconfirmed.

The Python execution connection closed, but verification was last observed progressing through October-73 at 34,000 files. Its final result is not yet available. See `progress` and `verification reports`.

Last observed free space: **336,592,539,648 bytes**. Full verification and acceptance of remaining metadata differences are outstanding.
