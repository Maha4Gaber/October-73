## PARTIAL

Verification completed for available local files, but **4,139 hash comparisons remain unverified** because Windows reported offline or recall-on-access attributes. Reading them could change their storage state, so they were skipped.

| Copy | Source / final files | Source / final folders | Source / final bytes | SHA-256 matches |
|---|---:|---:|---:|---:|
| `October-73` | 37,112 / 37,112 | 3,544 / 3,544 | 18,605,352,744 / 18,605,352,744 | 33,231 |
| `CharacterFactory` | 3,913 / 3,913 | 1,335 / 1,335 | 4,977,112,775 / 4,977,112,775 | 3,655 |
| `Workspace` | 33 / 32 | 33 / 32 | 30,137 / 30,021 | 32 |

No content mismatches were found among successfully compared files. Git metadata is present in all copies; LFS directories are present in both project copies. The workspace has no LFS object directory in either location.

### Exceptions

- **Missing workspace file:** `Git object`, 116 bytes, appeared after preflight and is absent from the final copy. SHA-256: `a0ab974c5fc8eb5106103670d1efcd26efde626a609cdaa64ff704987d18d057`. Its parent directory is also absent. No copy was made.
- **Unverified hashes:** 3,881 October files and 258 Character Factory files remain skipped. Their paths are recorded as hash errors in the `October report` and `Character Factory report`.
- **Metadata only:** Workspace `FETCH_HEAD` is empty in both copies, with matching SHA-256 `e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855`; timestamps differ. Workspace `.git\objects` and Character Factory `.git\lfs\tmp` directory timestamps also differ.
- **Sparse allocation:** `ArabIsraeli12a-01_modified.tif` has matching content and sparse attributes, but reported allocation is 65,536 bytes in source versus 51,136,634 bytes in the final copy. The other TIFF’s reported allocation matches.

All seven corrections matched source hashes in the `correction report`. All 26 modified Character Factory files matched their saved hashes in the `critical-file report`. Workspace settings and workspace-file contents matched on this check.

### Integrity limitation

No files were intentionally edited or copied during this verification. However, several sampled reads changed Windows recall attributes, and workspace Git metadata changed independently; **complete source immutability cannot be confirmed**. The historical backup and correction directory showed no path, size, timestamp or enumerated-attribute changes against preflight; this was not a full historical content rehash.
