# Fayid Air Base / Scene 01 Integration QA

**Status:** Integration rendered; route verification is partial.  
**Scope:** Scene 01 — The Wait only. No Scene 02 events or dialogue edits were introduced.

## Integration summary

Scene 01 mounts the approved Fayid base, daylight/ambient systems, the existing
terrain pipeline, and scene-specific story characters. Its existing route
positions are rigidly translated and rotated to the approved vehicle staging
area; they are not scaled or presented as historical coordinates. Fayid
facility collision is combined with the scene's existing vehicle and shelter
collision.

## QA results

| Check | Result | Evidence |
|---|---|---|
| Scene loads at `#scene-01` with the player in the parked utility vehicle | Pass | Browser preview rendered the scene and opening dialogue. |
| Exit interaction and on-foot controls | Pass | `E` started the exit transition; the on-foot state and movement instructions appeared afterward. |
| Scene movement and first conversation | Partial pass | Walking input changed the view; Mahmoud and Fawzy's existing conversation played. The full route was not completed in this browser session. |
| Water-container and notice-board inspection | Not verified manually | Automation rendering was too slow for a reliable end-to-end interaction pass. |
| Viewpoint, return to vehicle, and ending state | Not verified manually | These route stages were not reached in the browser session. |
| Scene 02 isolation and dialogue preservation | Pass by change scope | No Scene 02 or dialogue-data files were changed. |

## Visual observations

Screenshots captured in the browser session and attached to the task conversation:

1. Exit transition from the vehicle cockpit.
2. On-foot view at the vehicle staging area.
3. On-foot view after movement across the apron.

The vehicle occupies part of the lower-left view immediately after exiting.
It did not prevent the tested movement, but the exit view should be reviewed
for camera clearance. The ground-to-apron/sand boundary and long surface seams
are conspicuous from player height. No building placement change was made to
address these observations.

## Validation

The existing `WORKSHOP-01 final project check` completed successfully after
the workspace files were stable:

- TypeScript: passed.
- ESLint: passed.
- Vitest: 18 files, 88 tests passed.
- Production build: passed; Vite reported the existing large-chunk warning
  (about 1.44 MB minified for the main bundle).

The browser automation session reported approximately 1 frame per second while
the scene was open. This may reflect the automation/runtime environment and
is not a representative target-hardware benchmark. It prevented reliable
completion of the remaining route stages, so the end-to-end experience is not
claimed as fully verified.

## Integration files

- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Config.ts`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01GrassPlacement.ts`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01Navigation.ts`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01PlayerController.tsx`
- `src/game/chapters/chapter01/scenes/scene01-the-wait/Scene01TheWait.tsx`
- `src/world/fayid/FayidAirBase.tsx`
- `src/world/fayid/FayidGreyboxPreview.tsx`
- `tests/scene01GrassPlacement.test.ts`
- `tests/scene01Navigation.test.ts`
