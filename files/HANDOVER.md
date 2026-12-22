TWO-PC PROJECT HANDOVER — SAFE WORK TRANSFER

You are preparing this project for continuation on another computer.

Project:
"E:\Games\October-73"

Current map workspace:
"maps/Fayid_Airport_500/"

This is a handover operation, NOT a new development phase.

Your responsibility is to preserve all work, identify the exact stopping point, and make the latest state safely available to the other computer.

1. Inspect the complete current state

Before doing anything:

- Identify the current Git branch.
- Inspect Git status.
- Identify all modified, staged, untracked and deleted files.
- Identify the latest commits.
- Identify the current map phase and its actual completion status.
- Inspect the latest reports and validation results.
- Identify the exact latest working Blender and GLB files.
- Identify the currently approved baseline and preview selection.
- Identify experiments that must not be mistaken for approved deliverables.

Do not assume that the latest numbered file is automatically the approved version.

2. Protect all work

Mandatory:

- Do not delete files.
- Do not run "git reset --hard".
- Do not run "git clean".
- Do not discard uncommitted changes.
- Do not overwrite existing Blender, GLB, texture, backup, preview or report files.
- Do not restore older files over newer work.
- Do not modify the approved map baseline.
- Do not start another development phase.

Preserve all unfinished work, including partially completed experiments.

If there are unrelated user changes, preserve them and do not include them in the handover commit without establishing their purpose.

3. Save and organize the handover

Create or update:

"maps/Fayid_Airport_500/HANDOVER/"

Create the following documents:

HANDOVER_REPORT.md

Include:

- Handover date and time.
- Computer identifier, if available.
- Project location.
- Current Git branch and commit.
- Current phase and status.
- Exact last completed operation.
- Exact last unfinished operation.
- The next recommended operation.
- All important modified files.
- Blender source file paths.
- GLB export paths.
- Preview paths.
- Backup paths.
- Test results and actual exit codes.
- Known errors and warnings.
- Unresolved issues.
- Any manual steps still required.
- Which files are approved and which are experimental.

CURRENT_PROJECT_STATE.json

Record the same state in a structured machine-readable format.

NEXT_SESSION_INSTRUCTIONS.md

Write explicit instructions for the next computer.

The instructions must tell the next Copilot session exactly:

1. What to inspect first.
2. Which files represent the latest work.
3. Which files must remain untouched.
4. What was being worked on immediately before handover.
5. What the next safe action should be.
6. What must be validated before continuing.

4. Synchronize the work safely

Check whether a Git remote is configured and accessible.

If a remote is available:

- Preserve the current branch.
- Save relevant project changes in a clearly named handover commit, after reviewing the exact files to be included.
- Include required map assets and scripts that belong to this work.
- Do not include unrelated user changes.
- Push the handover branch to the configured remote.
- Never force-push.
- Verify that the remote contains the expected commit.

If the current branch has conflicts or unrelated changes that make a safe commit impossible, do not force a solution. Record the problem and preserve all local files.

If no usable remote is available:

- Create a Git bundle containing the required committed history.
- Create a patch for relevant tracked uncommitted changes.
- Preserve required untracked files, including Blender, GLB, textures, scripts and reports, in a clearly identified handover package.
- Do not assume a Git bundle includes uncommitted or untracked files.
- Record exact paths and sizes.
- Make the handover package easy to copy to the other computer.

Do not claim synchronization succeeded unless it was actually verified.

5. Record the exact stopping point

This section is essential.

Write down:

- The last file edited.
- The last script executed.
- The last successful operation.
- The last failed operation.
- Whether the latest Blender file was saved.
- Whether the latest GLB was exported.
- Whether the latest GLB was visually inspected in R3F.
- Which preview the main application currently uses.
- Which tests have actually passed.
- Which tests failed or timed out.
- What must NOT be repeated.

Clearly distinguish verified facts from assumptions.

6. Final handover verification

Before finishing:

- Verify that all required files exist.
- Verify that the handover report exists.
- Verify that the current state JSON is valid.
- Verify that the next-session instructions exist.
- Verify Git synchronization or the alternative transfer package.
- Confirm that no original approved assets were overwritten.
- Confirm that no work was discarded.

7. Final response

Provide a concise handover summary containing:

1. Handover status: READY or BLOCKED.
2. Current phase and exact stopping point.
3. Latest commit and branch.
4. Remote synchronization status.
5. Transfer package location, if required.
6. Main handover report path.
7. Important unfinished tasks.
8. Exact instruction for starting on the other computer.

Do not start development after handover.

The goal is to allow another computer to resume the exact same project state without losing, repeating, or overwriting work.
