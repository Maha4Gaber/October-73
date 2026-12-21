# Fayid 500 m isolated Blender workspace

This workspace is independent of the existing Chapter 01 scenes and legacy 0.65 gameplay scale.

## Contents

- `Blender/` - Blender source file and Python build script
- `Assets/` - isolated source assets for later work
- `Exports/` - GLB or GLTF export outputs
- `Preview/` - rendered preview images
- `Documentation/` - validation and workflow notes
- `Tests/` - machine-readable validation outputs

## Build

Run the script using the detected Blender executable from the repository root:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "maps\Fayid_Airport_500\Blender\build_fayid_500_blender.py"
```

The script creates a 500 x 500 m metric terrain foundation, a 440 m runway, taxiway and apron, grouped collections, materials, a preview render and a GLB export.

## Review

Open the generated `.blend` file and inspect it from top and player-height camera views. Do not integrate it into existing scenes until alignment and gameplay tests are complete.

## Environment correction

Use `Fayid_Airport_500_Corrected.blend` and `Fayid_Airport_500_Corrected.glb` as the corrected environment working pair. The corrected R3F preview is `../Preview/phase7_preview.html` and loads the corrected GLB.
