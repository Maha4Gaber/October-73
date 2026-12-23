# Two-PC local transfer package

This is a new, separate handover snapshot. Existing handover documents in the
parent directory are preserved unchanged. Copy this entire directory to the
other computer without replacing its existing work.

- `HANDOVER_REPORT.md`: current findings and limitations.
- `CURRENT_PROJECT_STATE.json`: machine-readable state.
- `NEXT_SESSION_INSTRUCTIONS.md`: safe recovery procedure.
- `source-history.bundle`: Git history through the recorded commit.
- `lfs/objects/`: separately copied Git LFS objects; a Git bundle does not
  contain their payloads. See `LFS_MANIFEST.json`.

The local `.gitignore` prevents the large transfer payload from being
accidentally staged. It does not change the root ignore configuration.
