# Fayid 500 m Blender terrain validation

## Workspace

Independent workspace: `Fayid_Airport_500`

This foundation does not modify or replace the existing game scene.

## Actual Blender validation

- Blender: 3.6.23
- Unit system: Metric
- Unit scale: 1.0
- Terrain size: 500 x 500 m
- Terrain bounds: X -250..250, Y -250..250
- Runway: 440 x 45 m, center (0, -200)
- Taxiway: 18 x 35 m preliminary surface
- Apron: 140 x 70 m, center (-55, -125)
- Validation errors: 0

## Surface overlap check

The result reports planned airport surface overlap pairs. Separate top/bottom meshes are intentional only where subgrade or construction surfaces overlap vertically; arbitrary XY overlap between airport operational surfaces requires visual review.

## Generated files

- Blend: `E:\Games\October-73\Fayid_Airport_500\Blender\Fayid_Airport_500_Terrain_Foundation.blend`
- GLB export: `E:\Games\October-73\Fayid_Airport_500\Exports\Fayid_Airport_500_Terrain_Foundation.glb`
- Preview: `E:\Games\October-73\Fayid_Airport_500\Preview\Fayid_Airport_500_Terrain_Foundation.png`
- Validation JSON: `E:\Games\October-73\Fayid_Airport_500\Tests\validation_results.json`

## Known limitations

- The terrain and formations are an editable foundation, not an evidence-backed site reconstruction.
- Surface weathering, masks and detailed runway markings are not included in this first phase.
- The GLB is a technical foundation export; re-import and R3F compatibility remain to be tested separately.
