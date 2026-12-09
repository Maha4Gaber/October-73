# Fayid Air Base Atmosphere QA

## Implemented

- Clear daylight uses a project-authored blue gradient sky dome, restrained distance fog, a southeast directional light, and a 2048 × 2048 shadow map.
- Forty-eight low-opacity dust motes drift irregularly in localized base areas. They are instanced and do not cast shadows.
- Ambient audio is opt-in. Original Web Audio synthesis provides soft wind, a distant low vehicle tone, localized building room tone, intermittent radio static, and dry movement-triggered footfalls. There is no music, speech, recording, or added audio package.
- The story is dated 5 June 1967, but the source does not specify an hour or weather. The clear daylight treatment is illustrative, not a claim about historical conditions.

## QA results

| Check | Result |
|---|---|
| Wide Fayid view and ADMIN-01 player-eye view | Captured in the browser preview; both screenshots are attached in the task response. |
| Audio enable/pause | Passed. The user-activated control switched on and off without a browser error. |
| Movement audio hook | Exercised with forward movement in walk-test mode while audio was enabled. Playback was not independently monitored through a speaker or loopback device. |
| Shadows and sky | Rendered in the browser. The obsolete soft-shadow mode was replaced; no shadow-map warning appeared after reload. |
| Production build | Passed (`npm run build`, including TypeScript). Vite reports the existing large main-bundle warning. |
| Tests | Passed: 18 files, 87 tests. |
| Lint | Blocked by existing diagnostics in `Scene01PlayerController.tsx` (three errors and one warning); no diagnostics were reported for the Fayid atmosphere files. |

The preview's own performance overlay varied with view and loading state: the wide view showed 1,176 draw calls, 88,550 triangles, and about 42 ms per frame; the close view showed 203 draw calls, 62,438 triangles, and about 27 ms per frame. A walk-mode sample after movement showed about 33 ms per frame, with a transient 202 ms sample during the view transition. These are local browser observations, not a controlled hardware benchmark.

The browser reported a `THREE.Clock` deprecation warning during preview startup. This warning is separate from the atmosphere changes.
