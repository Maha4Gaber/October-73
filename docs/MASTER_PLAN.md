# OCTOBER 73 — Master Plan (repository summary)

Authoritative source: `Master_Plan.pdf` (24 weekly sprints, 504 planned hours; also lists a Sprint 25 release/handoff). This file is a working summary; approved changes recorded here supersede the corresponding original PDF decisions.

## Locked decisions
- Historical focus: October 1973 War, Egyptian-side educational perspective; the player is an Egyptian soldier.
- World: the user requested a geographically shaped extent covering Sinai, the Suez Canal, the Gulf of Suez and both shores. This replaces the earlier selection of the four search rectangles as the world boundary. Central Suez — Ismailia, Great Bitter Lake, and Deversoir — remains the original core. The new boundary, detailed playable areas and expanded data remain to be prepared.
- Visual target: high-fidelity realism, achievable for a solo developer.
- Order: research/geography → terrain/environment → structures/props → exploration → narrative → optional simple gameplay → optimization/release.
- Stack: React + TypeScript + Vite + Three.js + React Three Fiber + Drei; QGIS (geospatial); Blender (3D).
- Timebox: ~3 h/day, 7 days/sprint = 21 h per sprint.

## Non-goals (MVP)
No backend, database, multiplayer, complex AI, online accounts, combat, or gore. No modern imagery/roads/buildings presented as 1973 conditions. No unlicensed assets. No large raw DEM/imagery in Git.

## Evidence classes
Verified · Approximate reconstruction · Modern reference only. Never invent exact coordinates, dates, unit positions or licenses.

## Sprint index
| # | Name |
|---|---|
| 01 | Research, scope and evidence baseline |
| 02 | GIS foundation and georeferencing |
| 03 | Elevation data acquisition and terrain analysis |
| 04 | Historical imagery and current-reference comparison |
| 05 | Terrain pipeline prototype |
| 06 | World blockout and region/chunk architecture |
| 07 | Terrain refinement and water systems |
| 08 | Environment layout and natural assets |
| 09 | Historical structures and fortification research |
| 10 | 3D asset pipeline and first landmark |
| 11 | Roads, paths and movement corridors |
| 12 | Lighting, sky and visual atmosphere |
| 13 | Player controller and exploration |
| 14 | Collision, boundaries and region transitions |
| 15 | Points of interest and inspectable objects |
| 16 | Historical timeline and staged experience |
| 17 | Narrative, narration and learning design |
| 18 | Audio ambience and sound interactions |
| 19 | UI, map and accessibility |
| 20 | Optional simple mission objectives |
| 21 | Optimization pass I: assets and rendering |
| 22 | Optimization pass II: streaming and resilience |
| 23 | Quality assurance and historical audit |
| 24 | Polish, onboarding and guided demo |
| 25 | Release candidate, documentation and handoff |

## Workflow
Per sprint: inspect repo → report state/prereqs/tasks/risks → small vertical slices → run type-check, lint, test, build → sprint report from `docs/sprint-reports/TEMPLATE.md` → wait for user approval before the next sprint.

## Global definition of done
Runs locally from documented commands; production build succeeds; feature usable in browser with written manual test; no new critical console errors or broken asset paths; sources/licenses/confidence recorded; no regressions; sprint report with evidence; user has tested and approved.
