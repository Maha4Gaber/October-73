# Test Plan

## Every commit
`npm run check` (type-check → lint → test → build). All must pass.

## Every sprint
Run the sprint-specific manual tests; record browser, screen size and machine.

## Visual regression
Capture screenshots from consistent camera positions (terrain, water, lighting, key landmarks).

## Historical review
Verify source and confidence metadata before accepting new content or placing a historically specific object.

## Performance
Record FPS/frame time, draw calls, initial load size and memory at consistent test points. No ungrounded claims.

## Release gate
Clean clone, clean install, production build, no critical bugs, all external assets attributed, limitations documented.

## Manual test: environment smoke (setup)
1. `npm run dev`, open the printed local URL.
2. Expect a beige cube on a grid with RGB axes; drag to orbit, scroll to zoom.
3. Browser console shows no errors.
