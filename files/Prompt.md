GAME STUDIO FOUNDATION

Phase 2 — Registry, Configuration & Second Device Bootstrap

We are moving from assessment to implementation.

The initial assessment is accepted as a partial baseline. Do not block implementation because some repository working-tree states, Recall-on-Access attributes, or remote LFS availability remain unverified.

The user explicitly authorizes beginning the Studio Foundation implementation now.

The primary immediate objective is:

Make the existing Studio Workspace portable and prepare the second computer to start working with all three active repositories.

This is an incremental implementation. Preserve the existing Workspace and build upon it.

---

1. Official Repositories and Locations

Studio Workspace

Local:
"D:\GAME_STUDIO_WORKSPACE"

Remote:
"https://github.com/Maha4Gaber/GAME_STUDIO_WORKSPACE.git"

October-73

Local:
"D:\react three\october-73"

Remote:
"https://github.com/Maha4Gaber/October-73"

Character Factory

Local:
"D:\react three\SalahEldin_CharacterFactory"

Remote:
"https://github.com/Maha4Gaber/SalahEldin_CharacterFactory"

These three repositories are independent and must remain independent.

---

2. Core Architectural Rules

A. Preserve the Existing Workspace

Do not create a replacement Workspace.

Work inside:

"D:\GAME_STUDIO_WORKSPACE"

Preserve existing files and folders.

Do not delete or rename existing directories just because they appear empty or misspelled.

Do not perform a broad restructure.

B. Independent Projects

Each project and Factory must remain independently usable.

- Separate Git repositories.
- Separate Git history.
- Separate branches and remotes.
- Separate development lifecycle.
- No mandatory dependency on another Factory.
- No global synchronization requirement between repositories.
- No project should be blocked because another project is unavailable.

C. Portable Workspace

The Workspace must work on multiple computers.

Never hardcode the current computer's local paths as universal configuration.

Use a shared repository registry and machine-local configuration.

D. Hybrid Storage

Current storage policy:

- GitHub: source code, documentation, stable configurations, metadata.
- Git LFS: supported large binary assets.
- Local storage: temporary data, caches, raw working data when appropriate.
- No paid cloud storage implementation.

Do not migrate existing assets or change LFS tracking rules in this phase.

---

3. Implementation Scope

Implement the following foundations inside the existing Studio Workspace.

3.1 Studio Registry

Create a minimal, versioned Studio Registry.

It must register the three existing repositories.

For each repository, include suitable metadata such as:

- Stable repository ID.
- Display name.
- Repository type.
- GitHub remote URL.
- Default branch.
- Active / inactive status.
- Repository role.
- Optional dependencies.
- Relevant setup documentation reference.

Initial entries:

1. "studio-workspace"
2. "october-73"
3. "salah-eldin-character-factory"

All three are initially Active.

The registry must not store machine-specific absolute paths.

Do not invent dependencies between repositories.

The Registry is metadata and orchestration infrastructure, not a runtime dependency required by the projects.

Use a straightforward human-readable format, preferably JSON, with a documented schema and version.

Avoid unnecessary abstraction or a complex database.

3.2 Shared Configuration

Create a shared configuration template for stable Studio-wide settings.

It may include:

- Registry version.
- Default branch conventions.
- Repository metadata conventions.
- Git LFS policy references.
- Setup requirements.
- Integration contract versioning conventions.

Shared configuration must not contain:

- Credentials.
- API keys.
- Machine-specific executable paths.
- Personal directory paths.
- Device-specific cache paths.

3.3 Local Configuration

Create a machine-local configuration example.

The real local configuration must be ignored by Git.

It should support:

- Workspace root.
- Local repository paths.
- Blender executable location, if applicable.
- Other tool locations.
- Local resource paths.
- Cache directories.
- Device-specific settings.

Provide sensible examples without inventing actual installed application paths.

Make sure secrets and local configuration cannot accidentally be committed.

Inspect existing ".gitignore" before modifying it. Preserve all existing rules.

3.4 Second Device Bootstrap

Create a portable PowerShell bootstrap script.

Its purpose is to prepare the Studio Workspace on a new computer.

It must:

1. Detect Windows and PowerShell version.
2. Detect Git installation and version.
3. Detect Git LFS installation and version.
4. Validate access to the configured Workspace GitHub remote.
5. Read the Studio Registry.
6. Identify all Active repositories.
7. Accept a configurable local installation root.
8. Create missing destination directories.
9. Clone missing Active repositories.
10. Detect already existing repositories and preserve them.
11. Never overwrite an existing repository.
12. Never reset or discard local changes.
13. Report failures without stopping unrelated repository setup when safe.
14. Produce a final setup/readiness report.

The default installation root should be configurable rather than assuming the original computer's "D:\react three" path.

Support at least:

- Plan / Dry Run mode.
- Explicit execution mode.

A dry run must not modify the filesystem or repositories.

Execution mode may create directories and clone missing repositories after the user explicitly starts it.

If a repository already exists, inspect only what is necessary to identify it. Do not pull, reset, checkout, or otherwise alter it.

3.5 Git LFS Handling

Git LFS requires special care.

- Detect whether Git LFS is installed.
- Check repository LFS configuration.
- Do not silently skip required assets.
- Do not change existing LFS tracking rules.
- Do not run an LFS pull or fetch automatically against existing repositories.
- For a new clone, clearly report whether LFS objects were downloaded, skipped, or unavailable.
- Report repositories that may contain pointer files instead of available asset content.
- Do not declare a repository fully ready if required LFS assets are unavailable.

If Git LFS is missing, report the requirement and provide installation instructions. Do not install software automatically.

3.6 Readiness Check

Provide a simple readiness report for each registered repository.

Possible statuses:

- READY
- READY WITH WARNINGS
- NOT CLONED
- GIT MISSING
- LFS MISSING
- LFS CONTENT UNVERIFIED
- REPOSITORY IDENTITY MISMATCH
- ACCESS ERROR

A problem in one repository must not prevent the other independent repositories from being prepared.

Do not claim a project is operational merely because it cloned successfully.

Distinguish repository availability from project build/test readiness.

3.7 Documentation

Create concise documentation covering:

- Studio Workspace overview.
- Registry format.
- Shared versus local configuration.
- How to prepare a new device.
- How to run a dry run.
- How to execute bootstrap.
- How to interpret readiness results.
- Git LFS considerations.
- How to add another registered repository in the future.

The documentation must clearly explain that GitHub cloning retrieves committed repository state, not uncommitted changes from another computer.

---

4. Existing Repository Safety

The earlier assessment reported Recall-on-Access / Offline / Reparse attributes on some project files.

Do not make this an implementation blocker.

However:

- Do not perform a full project working-tree scan.
- Do not force hydration.
- Do not open affected file contents unnecessarily.
- Do not modify existing project repositories.
- Do not run builds or production pipelines.
- Do not migrate files.
- Do not modify project Git configuration.

This implementation is focused on the Workspace repository.

---

5. GitHub Delivery

The second computer must eventually be able to obtain the new Studio Foundation from GitHub.

For the Workspace repository only:

1. Inspect current local and remote branch information.
2. Use a read-only remote check to establish the current remote main commit.
3. Do not overwrite remote history.
4. Do not force-push.
5. If safe synchronization requires fetching, explain the exact effect before doing it.
6. Do not discard local changes or existing untracked files.
7. Prepare a clean, focused commit containing only the new authorized Studio Foundation files.
8. Push only if the local and remote history can be updated safely without rewriting or overwriting existing work.

If safe delivery cannot be completed, leave the work intact locally and report the exact reason.

Do not modify or push either project repository.

---

6. Explicitly Deferred

Do not implement these in this phase:

- Full Studio Control Center.
- Production pipeline orchestration.
- Automatic Git synchronization.
- Automatic conflict resolution.
- Automatic project builds.
- Automatic production execution.
- Paid cloud asset storage.
- Recurring backup automation.
- Environment Factory extraction.
- Mandatory Git submodules.
- Cross-project runtime dependencies.

The Guided Execution permission model is still awaiting a separate decision.

---

7. Validation

Validate:

1. Registry syntax and schema.
2. All three repository entries.
3. Correct GitHub URLs.
4. No hardcoded machine-specific paths in shared configuration.
5. Local configuration is excluded from Git.
6. Bootstrap script syntax.
7. Dry-run behavior.
8. Existing repository protection.
9. Independent failure handling.
10. Documentation accuracy.

Do not test execution mode by cloning or altering the current official project directories.

If practical, validate using a temporary isolated test directory, and remove only test files that the script itself created. Do not touch existing user data.

---

8. Final Report

Return:

1. Executive summary.
2. Files created and modified.
3. Registry structure.
4. Bootstrap functionality.
5. Git LFS behavior.
6. Validation results.
7. GitHub commit/push status.
8. Remaining limitations.
9. Exact instructions for preparing the second computer.

Distinguish completed implementation from features that are only documented or planned.

Do not claim successful cloning on the second computer unless it was actually performed there.

PRIMARY SUCCESS CONDITION: The existing Workspace contains a working, portable Studio Registry and a validated bootstrap mechanism ready to prepare the second computer without damaging existing repositories or local data.

Proceed with this implementation and report the results. Do not expand the scope.
