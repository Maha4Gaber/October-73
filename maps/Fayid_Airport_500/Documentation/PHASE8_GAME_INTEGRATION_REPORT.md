# Fayid 500 - Phase 8 game integration

## Deliverables

- Integrated scene: `src/game/chapters/chapter01/scenes/fayid-airport-500/FayidAirport500Scene.tsx`
- Runtime GLB: `public/assets/fayid500/Fayid_Airport_500_Phase7_Optimized.glb`
- Scene registration: `src/app/App.tsx`

## Scene access

- Direct route: `?fayid500`
- Existing scene selector entry: `مطار فايِد 500 — مشهد مستقل`
- The legacy airport root scene remains available.
- Existing Scene 01, Scene 02 and scene selector entries remain present.

## Implementation

- Loads the verified Phase 7 optimized GLB through `useGLTF`.
- Uses 1 Three.js unit = 1 meter with no legacy 0.65 scene scale.
- Provides cinematic aerial and ground-level camera views.
- Uses reusable quality profiles for shadows, runtime dust and wind.
- Plays 18 exported wind animation clips with `AnimationMixer` in High and Medium.
- Low disables wind and runtime dust.
- Haze and heat shimmer remain preview-only.

## Browser evidence

- Direct `?fayid500` route loaded the GLB successfully.
- Browser GLB resource transfer: 1,132,336 bytes.
- Aerial, ground and Low/Medium/High controls were tested.
- The root legacy scene loaded after returning from Fayid 500.
- High diagnostics: 18 loaded/active wind clips.
- Low diagnostics: 18 loaded, 0 active wind clips.

## Screenshots

- `Preview/phase8_integrated_high.png`
- `Preview/phase8_integrated_ground.png`
- `Preview/phase8_integrated_medium.png`
- `Preview/phase8_integrated_low.png`
- `Preview/phase8_integrated_wind.png`

## Validation

- 32 test files and 163 tests passed.
- TypeScript check passed.
- Production build passed.
- Lint had zero errors and two existing React Hooks warnings.
- No legacy scene source file was modified.

## Known limitations

- Actual distance-based LOD switching remains not implemented; Phase 7 custom LOD markers are prepared metadata only.
- Runtime dust is a lightweight Three.js alternative, not a Phase 6 Blender particle recreation.
- Real mobile performance and sustained GPU/frame-rate measurements remain unavailable.
- Heat shimmer and haze require later engine implementation.
