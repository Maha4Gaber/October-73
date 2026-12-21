# Fayid 500 m - Phase 6 atmosphere, lighting, wind and effects

## Deliverables

- Working version: `E:\Games\October-73\Fayid_Airport_500\Blender\Fayid_Airport_500_Phase6_Atmosphere.blend`
- Preserved Phase 5 baseline: `E:\Games\October-73\Fayid_Airport_500\Blender\Fayid_Airport_500_Phase5_Vegetation_Props.blend`
- Phase 6 GLB: `E:\Games\October-73\Fayid_Airport_500\Exports\Fayid_Airport_500_Phase6_Environment.glb`

## Lighting and atmosphere

- Sun: warm desert color `(1.0, 0.82, 0.64)`, 2.5 energy, 4-degree softness.
- World illumination: 0.38 strength restrained blue-gray.
- Exposure: 0.15.
- GTAO: enabled at distance 3.0 and factor 1.10.
- Haze is a preview-only transparent horizontal plane with low opacity.

## Wind and dust

- 18 selected Phase 5 shrubs have restrained 72-frame Z-rotation cycles with varied phase.
- 48 low-height preview dust particles use low opacity and are kept outside operational checks.
- Heat shimmer is preview-only; GLB exports static essential geometry only.

## Quality levels

- High: 64 TAA samples, GTAO on, 48 dust particles.
- Medium: 32 TAA samples, GTAO on, 24 dust particles.
- Low: 16 TAA samples, GTAO off, 12 dust particles.

## Visual evidence

- Full airport: `Preview/phase6_full_elevated.png`
- Runway: `Preview/phase6_runway_clear_view.png`
- Buildings: `Preview/phase6_buildings_sunlight.png`
- Vegetation/dust: `Preview/phase6_vegetation_wind_dust.png`
- Comparison: `Preview/phase5_phase6_comparison.png`

## GLB distinction

Preserved in GLB: static terrain, buildings, runway, taxiway, apron, Phase 5 props and materials.
Preview-only: horizon haze, low-height dust, heat shimmer plane and vegetation keyframe motion.

## Validation

- Terrain size: 500 x 500 m.
- Runway: 440 x 45 m at `(0, -200)`.
- Validation errors: 0.

## Limitations

GLB has no native Blender Eevee world, GTAO, preview haze or heat-shimmer setup. These require an engine implementation and should be reapplied in R3F rather than assumed as exported visual effects.

## Clean-scene reimport

- Phase 6 `.blend` reopened successfully with 390 meshes.
- Phase 6 GLB imported successfully with 277 meshes.
- Imported terrain remained 500 x 500 m.
- Imported runway remained 440 x 45 m at `(0, -200)`.
- Terrain, runway, taxiway, apron, representative buildings and desert vegetation were present.
- Preview haze, dust and heat shimmer were not present in GLB.
- Wind animation actions were present after GLB reimport and require engine-side timing/compatibility review.
