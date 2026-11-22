# Sprint 01 Report — Research, Scope and Evidence Baseline

## 1. Summary
- Sprint goal: establish the research and evidence baseline — verified source register, validation log started, world scope made concrete at descriptive level, GIS tooling ready.
- Actual hours: ~2 h (single session, 2026-11-22).
- Overall status: Complete

## 2. Work status
| Task | Status | Evidence | Notes |
|---|---|---|---|
| Review candidate sources from Master Plan | Done | `docs/HISTORICAL_SOURCES.md` SRC-001…SRC-006 | All verified at catalog/article level; none yet below catalog level. |
| Correct source attributions | Done | SRC-002 note | "Operation Gazelle map study" belongs to USMA DHC, not Army University Press; corrected. |
| Start validation log | Done | `docs/HISTORICAL_VALIDATION_LOG.md` HV-001, HV-002 | Both entries are catalog-metadata-only; evidence-class discipline documented. |
| Define provisional world scope | Done | `docs/WORLD_SCOPE.md` | Descriptive extent (Ismailia → Deversoir → northern Great Bitter Lake, both banks); no invented coordinates; polygon deferred to Sprint 2 QGIS. |
| Research notes | Done | `research/notes/sprint-01-evidence-baseline.md` | Findings, uncertainties, open questions. |
| Install and verify QGIS LTR | Done | `docs/VERSIONS.md` | 3.44.15 "Solothurn", verified in Help > About. |
| Run `npm run check` | Done | user's cmd terminal, 2026-11-22 15:58 | PowerShell unavailable on this machine; user ran checks in cmd. All passed. |

## 3. Files changed
- Created: `research/notes/sprint-01-evidence-baseline.md`, `docs/sprint-reports/SPRINT-01.md`
- Modified: `README.md`, `docs/HISTORICAL_SOURCES.md`, `docs/HISTORICAL_VALIDATION_LOG.md`, `docs/WORLD_SCOPE.md`, `docs/VERSIONS.md`
- Removed (must be approved): none

## 4. Tests executed
| Test | Command / exact steps | Expected | Actual | Pass/Fail |
|---|---|---|---|---|
| Full check | `npm run check` in cmd | type-check, lint, test, build all pass | 1/1 test passed (smoke.test.ts, 1.38s); build succeeded in 2.42s (569 modules; known ~1.15 MB Three.js chunk warning, deferred per `VERSIONS.md`) | Pass |
| QGIS launch | Open QGIS, Help > About | 3.44.15 LTR | 3.44.15-Solothurn | Pass |

No `src/` code was changed this sprint; checks guard against regressions only.

## 5. Manual test instructions for the user
1. Open: cmd, `cd /d "D:\react three\october-73"`, run `npm run check`.
2. Inspect: `docs/HISTORICAL_SOURCES.md`, `docs/HISTORICAL_VALIDATION_LOG.md`, `docs/WORLD_SCOPE.md`, `research/notes/sprint-01-evidence-baseline.md`.
3. Expected result: all four check steps pass; documents read coherently and claims carry sources.
4. Capture these screenshots: none required (documentation sprint).
5. If it fails, collect: full cmd output of the failing step.

## 6. Historical and licensing review
- New historical claims and their sources: only catalog-level claims (HV-001 map titles/date ranges from SRC-001/SRC-002; HV-002 archive listing range from SRC-005). No tactical content cited anywhere.
- Approximate reconstructions: none yet.
- Modern-only references: OSM/Copernicus/Landsat remain registered as modern reference (DATA-001…003).
- New assets and license/attribution: none imported. Noted: USMA DHC maps require reprint permission — reference only, never in-game without permission.

## 7. Blockers and risks
- Blocker: none for Sprint 1 closure.
- What is needed from the user: approve this report.
- Safe workaround (if any): n/a.
- Risk: Egyptian MoD site rejects automated access; Arabic-document review must be done manually in a browser before citing content (carried to Sprint 9/16/17 research).

## 8. Deferred work
- Item: digitise playable boundary polygon, canal axis, key locations in QGIS. Reason: Sprint 2 scope per Master Plan. Proposed sprint: 02.
- Item: document-level review of MoD archive items and USMA individual maps. Reason: needs manual browser/Arabic review time. Proposed sprint: 02–04 (alongside GIS work).

## 9. Performance / quality
- Build / Type check / Lint / Tests: all passed via `npm run check` (cmd, 2026-11-22). Build: 2.42s, 569 modules, gzip 315.44 kB main chunk. Known chunk-size warning only (pre-existing, documented).
- FPS/frame time: n/a (no scene changes).
- Memory / loading notes: n/a.

## 10. Recommendation
- Ready for next sprint? Yes, pending user approval of this report.
- Exact reason: evidence baseline, scope definition, GIS tooling (QGIS 3.44.15) in place and all checks pass; Sprint 2 (GIS foundation and georeferencing) has all prerequisites.
- First task proposed for next sprint: create the QGIS project in `research/qgis/` with CRS EPSG:32636 (WGS 84 / UTM 36N) and confirm the CRS decision recorded in `WORLD_SCOPE.md`.
