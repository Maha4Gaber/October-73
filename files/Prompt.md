GAME STUDIO — INITIAL WORKSPACE AUDIT

Phase 0: Discovery and Assessment — READ ONLY

You are acting as the Senior Technical Architect and Production Pipeline Auditor for a new Game Development Studio.

We are restructuring our development environment to establish a scalable, multi-project Game Studio.

This is the initial discovery phase only.

1. Studio Vision

The studio will operate through:

- Internal game development and publishing.
- Reusable production factories.
- Digital asset production and commercialization.
- Production services for external clients.
- Reusable production tools and systems.

The production architecture will be centrally managed, while individual factories and game projects will retain independent repositories and execution pipelines.

2. Existing Projects

The following GitHub repositories are part of the existing environment:

Game Project

https://github.com/Maha4Gaber/October-73

This repository contains:

- The October War game project.
- Existing environment production work and related assets.
- Existing documentation, research, scripts, and project resources.

Character Factory

https://github.com/Maha4Gaber/SalahEldin_CharacterFactory

This is an independent character production repository.

Important architectural direction

The intended architecture is:

- Multi-repository.
- Centralized studio management.
- Independent production factories.
- Character Factory integrated through Git Submodule.
- Environment Factory potentially extracted from October-73 after technical assessment.
- Game projects remain independently maintainable.
- A unified local VS Code workspace manages the repositories.

These are architectural intentions, not authorization to modify or migrate anything.

3. Current Task — Full Audit

Inspect the currently accessible workspace and repositories.

First identify:

- The actual workspace root.
- All accessible Git repositories.
- Their local paths.
- Their Git remotes.
- Their current branches.
- Their working-tree status.
- Whether the local repositories match their GitHub remotes.

Do not assume repository paths.

If a repository is not locally available, report that clearly. Do not clone or download anything without authorization.

4. Repository Audit

For each accessible repository, inspect:

- Complete directory structure.
- README and documentation.
- Source code organization.
- Configuration files.
- Dependencies and package managers.
- Build and execution scripts.
- Tests and validation tools.
- Asset directories.
- Git LFS configuration.
- Large files and binary assets.
- Generated files and caches.
- Existing production workflows.
- External tools and integrations.
- Cross-folder and cross-project dependencies.

Identify any existing systems that should be preserved.

5. October-73 Environment Audit

This is a priority.

Inspect the environment-related components inside October-73.

Determine:

- Which directories and files belong to environment production.
- Which components are directly required by the game.
- Which assets are reusable across multiple projects.
- Which scripts and tools are environment-production tools.
- Which systems are game-specific.
- Whether environment production can become an independent Environment Factory.
- What dependencies and migration risks would result from extraction.

Do not move or separate any files.

6. Character Factory Audit

Inspect the existing Character Factory repository.

Determine:

- Its current architecture.
- Production pipeline stages.
- Input and output formats.
- Asset organization.
- External dependencies.
- Scripts and automation.
- Quality-control procedures.
- Existing documentation.
- Whether it is suitable for integration as a Git Submodule.
- Any changes required before integration.

Do not change the repository.

7. Workspace Audit

Inspect the current local workspace and determine:

- What is already organized.
- What is duplicated.
- What is missing.
- Which folders are project-specific.
- Which resources are shared.
- Whether the existing workspace can be reorganized safely.

Do not create or rename folders.

8. Deliverables

Create a detailed audit report in your response, organized into these sections:

1. Executive Summary.
2. Current Workspace Structure.
3. Repository Inventory.
4. October-73 Technical Audit.
5. Environment Production Audit.
6. Character Factory Technical Audit.
7. Dependencies and Integrations.
8. Git and Version-Control Status.
9. Existing Documentation and Production Systems.
10. Risks and Technical Debt.
11. Recommended Target Repository Architecture.
12. Recommended Workspace Structure.
13. Environment Factory Extraction Recommendation.
14. Character Factory Submodule Integration Recommendation.
15. Migration Plan — Ordered Steps.
16. Questions and Decisions Requiring Approval.

For every recommendation, distinguish between:

- Verified facts.
- Technical observations.
- Architectural recommendations.
- Unverified assumptions.

Include exact file paths and directory names whenever possible.

9. Strict Execution Restrictions

THIS IS A READ-ONLY AUDIT.

You are NOT authorized to:

- Create files.
- Edit files.
- Delete files.
- Rename folders.
- Move assets.
- Clone repositories.
- Change branches.
- Commit or push.
- Change Git remotes.
- Initialize or add Git Submodules.
- Install packages.
- Run destructive scripts.
- Modify project configurations.
- Modify production pipelines.

You may inspect files and run safe, non-mutating inspection commands.

If a command may modify files, execute scripts, trigger production, or change remote state, do not run it.

Do not begin restructuring.

10. Final Instruction

Complete the audit first.

Do not proceed to implementation.

At the end, provide:

- A clear assessment of the current state.
- The recommended target architecture.
- The exact implementation sequence.
- All blockers and missing information.
- Any decisions requiring my approval.

Wait for explicit authorization before making any changes.Test → Visual Inspect → Fix → Retest → Document → Stop.

إذا تعطلت أداة معينة، جرّب وسيلة محلية بديلة متاحة مثل CMD أو Python أو Node أو Blender Python API، دون تجاوز الصلاحيات أو تغيير إعدادات أمان النظام.

إذا حدث انقطاع أو انتهت الجلسة، احفظ Checkpoint واضحًا واستأنف من آخر نقطة، دون إعادة الأعمال المنجزة.

لا تطلب من المستخدم تدخلًا إلا إذا ظهر مانع حقيقي يتطلب صلاحية أو قرارًا لا يمكن اتخاذه بأمان.

النتيجة المطلوبة: مدينة حديثة ألوانها وخاماتها واضحة ومعاصرة، مبانيها متنوعة، وتخطيطها أقل تكرارًا وأكثر واقعية. بعد ذلك تنتهي المهمة وتتوقف عن استهلاك موارد التطوير في المكتبة.
