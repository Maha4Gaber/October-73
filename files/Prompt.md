

## Decision: PARTIAL

All seven correction copies match their current sources by SHA-256, size and recorded modification time. The designated October-73 backup still contains five content mismatches.

### October-73 exceptions

The table paths are relative to the source, `backup` and `corrections` roots, under `environment\viewer\node_modules\.cache\modern-urban-v5-build\environments`.

| File | Bytes, all copies | SHA-256: source **and correction** | SHA-256: backup |
|---|---:|---|---|
| `desert\fields.bin` | 4,202,500 | `642bc0157a82c202a154df44d6ba2c6ac2144cb7bd1fcb8ff10b3280e5460747` | `8b19280399e6676c9c0b6f9ef919edd1c5deaa05461721636146edddf858b8a0` |
| `desert\instances.bin` | 2,652,384 | `a327a8f19d27c047a8ed32f981dfc68e121bc79645b2fe4971654b9456f91924` | Same |
| `desert\normal.bin` | 4,202,500 | `f57766d78f80f1c85027dfa5ec4c4420cdea2febbd83e36823d8a5a0010101ae` | Same |
| `desert\splat_a.bin` | 4,202,500 | `ebd0d201c32f1b9992240ccab6be7b9b878b038e9f4ff79c6da19c80d5393f9d` | `356c92a2f1a5dc7621164773f40edee808d6078d46a6fff12dd0fa83c2210ffc` |
| `desert\splat_b.bin` | 4,202,500 | `0691e9375c62f56641cce32e8856d790bd4eb492cabba049e37e86eda0c834c8` | `356c92a2f1a5dc7621164773f40edee808d6078d46a6fff12dd0fa83c2210ffc` |
| `modern-urban-master-v3\splat_a.bin` | 16,793,604 | `e3d2dc326c19fe31af5db92468a59d12eec432464cf752d53d810f6c9381dfe8` | `5109586f707f2e7ab4ce1f8a714b42a699a276f1240c48842949b8592c63c43a` |
| `modern-urban-master-v3\splat_b.bin` | 16,793,604 | `356f1e5fe4b92fd28c0f1399116c648d867e777ba1016f6ed1f1e1cc8855001e` | `1335e886d287d69c9101e5abfc1f0cc88a0c168098ceb74c2bd4b1e0f6820831` |

The seven backup timestamps coincide with the interrupted copy. Incomplete writes followed by the no-overwrite resume are the **likely**, not conclusively proven, cause. Five corrections are needed for content; the other two preserve the original timestamps.

There are **four metadata-only exceptions**: those two timestamp differences plus missing sparse attributes on `ArabIsraeli12a-01_modified.tif` and `central_suez_hillshade.tif`. Both TIFF contents match by SHA-256.

### Character Factory

All 26 modified files still match their preserved hashes in both source and backup. Git metadata and LFS object directories exist in both. The post-copy metadata comparison found no source changes; it cannot rule out transient changes between checks.

### Git HEAD

Both October-73 copies currently have HEAD `7ddd7e218966f6e5790845f9e831ce3d12461731`, and both object databases contain that commit and `d9b0189bdde0a598ecef59a0c5c6feec28194a1d`.

The reflog records a **fast-forward pull at 11:59:08 on December 27**, before backup began at 12:25:49. Its initiator is not established. All 7,399 Git files matched by path, size, timestamp and attributes; selected critical Git files also matched by hash.

### Workspace `FETCH_HEAD`

The source and backup copies are both empty and have the same SHA-256, but their timestamps differ. VS Code’s Git output records a `git fetch` at 12:41:24, close to the source timestamp update. That is evidence of a fetch command, but does not establish its initiator, success, or conclusively identify the repository. No matching workspace reflog entry was found.

### Remaining actions

1. Decide how to integrate the seven verified corrections **without overwriting** the existing backup.
2. Decide whether the TIFF sparse attributes must be preserved exactly.
3. Stabilize or explicitly accept the changing workspace Git metadata, then repeat verification.

No files were changed in this audit. Stopping for your instruction.
