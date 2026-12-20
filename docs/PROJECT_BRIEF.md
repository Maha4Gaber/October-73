# October 73 Project Brief

This brief summarizes existing decisions; the linked plans, decision log,
status and reports remain the detailed records.

## Confirmed decisions

- The game is an Egyptian-perspective October 1973 historical educational
  experience. Chapter 01 is specifically set in 1967; its fictional scenes do
  not redefine the overall setting. See [game master plan](MASTER_PLAN.md).
- The stack is React, TypeScript, Vite, Three.js, React Three Fiber and Drei;
  Blender and QGIS support asset production and geographic work.
- The existing Fayid environment is the foundation for the authorized
  transformation: a separate 500 x 500 m local layout, X and Z from -250 to
  250, Y as elevation and one Three.js unit per metre. The target runway is
  approximately 440 m, not the existing 650 m. It is fictional, not a
  historical measurement or operational aviation specification.
- Preserve existing assets, gameplay and the Chapter 01 `0.65` scale; test
  any integration against scene, navigation, interaction and camera behavior.
  See the [Fayid plan](world/fayid/FAYID_500_ENVIRONMENT_TRANSFORMATION_PLAN.md)
  and [decision log](DECISIONS.md).
- The game roadmap and the
  [soldier character production plan](../files/SOLDIER_CHARACTER_MASTER_PLAN.md)
  are separate; runtime character integration does not merge their sprints.

## Current implementation and planned work

- Chapter 01 Scenes 01 and 02 use the existing Fayid environment and shared
  character-model layer. Scene 03 is a non-playable handoff. See the
  [game master plan](MASTER_PLAN.md) and [character integration report](../CHARACTER_MODELS_INTEGRATION_AND_TEST_REPORT.md).
- The 500 m layout, approximately 440 m runway and proposed repositioning are
  an authorized transformation, not an already completed or validated build.
  Its production phases and acceptance checks are in the Fayid plan.
- Game Sprint 11 was explicitly approved on 2026-12-15 despite outstanding
  historical-source and GIS gaps; see [sprint status](SPRINT_STATUS.md) and
  [Sprint 11 report](reports/SPRINT_11_REPORT.md).

## Unverified items and blockers

- The proposed Fayid layout, runway dimensions, aircraft placement, weather
  and individual environmental features are not established historical
  facts. Source and rights checks remain necessary.
- Historical road sourcing, QGIS digitization and source comparison remain
  unresolved despite Sprint 11 approval.
- The supplied Meshy character assets have unverified production distribution
  terms; see the [asset register](ASSET_REGISTER.md).
- On 2026-12-20, `npm run build` failed on five pre-existing Scene 02
  TypeScript errors; Vite did not run. The earlier baseline `npm run test`
  passed 31 files and 158 tests. These results do not establish device
  performance, full gameplay regression coverage or mobile compatibility.
