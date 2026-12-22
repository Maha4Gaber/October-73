TWO-PC PROJECT TAKEOVER — RESTORE AND VERIFY LATEST WORK

You are taking over an existing project that was previously worked on from another computer.

Project:
"E:\Games\October-73"

Map workspace:
"maps/Fayid_Airport_500/"

Your task is to safely restore, inspect and verify the latest handover state before any new development.

This is a TAKEOVER operation, NOT permission to start a new phase.

1. Find and inspect the handover

First inspect:

"maps/Fayid_Airport_500/HANDOVER/"

Read:

- "HANDOVER_REPORT.md"
- "CURRENT_PROJECT_STATE.json"
- "NEXT_SESSION_INSTRUCTIONS.md"

If these files are missing, inspect the repository and report that the handover documentation is incomplete.

Identify:

- Previous computer's branch and commit.
- Latest completed work.
- Exact unfinished task.
- Latest Blender and GLB files.
- Approved baseline.
- Experimental files.
- Current preview selection.
- Failed and successful checks.

Do not assume the handover report is correct until you verify it against the actual repository and files.

2. Protect the current computer's work

Before synchronization:

- Inspect Git status.
- Inspect the current branch.
- Inspect local commits.
- Inspect untracked files.
- Identify any work already present on this computer.

Do not delete or overwrite anything.

Never run:

- "git reset --hard"
- "git clean"
- Forced checkout over modified files.
- Force-push.
- Blind merge or rebase.
- Commands that overwrite existing Blender or GLB assets.

If this computer contains local work not included in the handover, preserve it.

Create a backup or safety branch before integrating changes.

3. Restore the latest shared work

If the handover identifies a Git remote:

- Fetch remote updates.
- Inspect the remote handover branch and commit.
- Compare local and remote histories.
- Verify the expected handover commit.
- Integrate only when it can be done safely.
- Prefer fast-forward when histories allow it.
- If histories diverge, stop and report the differences rather than overwriting either side.

If the handover uses a Git bundle:

- Verify the bundle.
- Inspect its branches and commits.
- Import the history without overwriting local work.
- Apply the tracked changes patch only after reviewing it.
- Restore required untracked assets from the handover package.
- Verify file hashes where recorded.

Do not assume that Git synchronization transfers large untracked Blender, GLB or texture files.

4. Verify the actual latest files

Inspect the exact files identified by the handover.

Verify:

- File existence.
- File sizes.
- Modification dates.
- SHA-256 hashes where available.
- Blender file readability.
- GLB file integrity.
- Required texture availability.
- Preview and report paths.

Do not replace a newer local file with an older handover copy.

If two versions differ, identify both and determine which one represents the latest intended work before continuing.

5. Reconstruct the exact stopping point

Compare the handover report with the actual files and Git history.

Confirm:

- What was completed.
- What was partially completed.
- What failed.
- What was never attempted.
- Which experiments were rejected.
- Which baseline remains approved.
- Which preview is currently active.
- What the next operation should be.

Update the handover documents only when you have verified newer facts.

Do not erase the previous computer's historical report.

6. Environment compatibility

Inspect the development environment without making unnecessary changes.

Check:

- Node.js version.
- npm version.
- Blender version and executable path.
- Required project dependencies.
- Available disk space.
- Git remote access.
- Existing development-server configuration.

Do not automatically upgrade dependencies or replace configuration files.

If dependencies are missing, report the exact issue before changing the environment.

7. Run safe validation

Run the most relevant available checks.

Separate:

- Environment setup failures.
- Existing baseline failures.
- New regressions.
- Timeouts.

Record actual exit codes.

Do not modify source code merely to make a failing test pass during takeover.

Do not treat a timeout as a successful check.

If the handover identifies an existing Vitest failure, reproduce and investigate it before claiming the project is healthy.

8. Do not start development yet

Do not:

- Start the next phase.
- Generate a new terrain version.
- Re-export the map.
- Change materials.
- Modify roads or buildings.
- Change the main preview.
- Replace approved assets.

Wait until the takeover verification is complete.

9. Final takeover report

Create:

"maps/Fayid_Airport_500/HANDOVER/TAKEOVER_REPORT.md"

Include:

- Takeover date and time.
- Current computer identifier, if available.
- Previous computer's last known commit.
- Current branch and commit.
- Whether remote synchronization succeeded.
- Whether all required assets were restored.
- File integrity results.
- Blender and GLB verification.
- Environment compatibility.
- Test results.
- Differences between the handover report and actual state.
- Any missing files.
- Any conflicts or unresolved problems.

End with a clear status:

READY TO RESUME
or
BLOCKED — DO NOT CONTINUE DEVELOPMENT

10. Final response

Tell me:

1. Whether the latest work from the previous computer was successfully recovered.
2. The exact latest completed task.
3. The exact point where development stopped.
4. The current approved version.
5. Any missing files or conflicts.
6. Whether validation passed.
7. The single next task to perform.

Only declare READY TO RESUME when the actual files and project state have been verified.

Do not start a new phase until takeover verification is complete.
