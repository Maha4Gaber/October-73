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

Run the script using the detected Blender executable:

```powershell
& "C:\Program Files\Blender Foundation\Blender 5.3\blender.exe" --background --python "Fayid_Airport_500\Blender\build_fayid_500_blender.py"
```

The script creates a 500 x 500 m metric terrain foundation, a 440 m runway, taxiway and apron, grouped collections, materials, a preview render and a GLB export.

## Review

Open the generated `.blend` file and inspect it from top and player-height camera views. Do not integrate it into existing scenes until alignment and gameplay tests are complete.
