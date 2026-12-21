import json
import sys
import traceback
from pathlib import Path

import bpy
from mathutils import Matrix


ROOT = Path(__file__).resolve().parents[1]
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from integrate_original_buildings import terrain_height  # noqa: E402

SOURCE = ROOT / "Blender" / "Fayid_Airport_500_OriginalBuildings_Aligned.blend"
FUEL = ROOT / "Exports" / "Fayid_Airport_500_Original_Fuel.glb"
WORKING_BLEND = ROOT / "Blender" / "Fayid_Airport_500_WithFuel_Working.blend"
WORKING_GLB = ROOT / "Exports" / "Fayid_Airport_500_WithFuel_Working.glb"
REPORT = ROOT / "Tests" / "fayid500_original_fuel_working_integration.json"


def integrate():
    for path in (SOURCE, FUEL):
        if not path.is_file():
            raise FileNotFoundError(f"Missing input: {path}")
    for path in (WORKING_BLEND, WORKING_GLB, REPORT):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite: {path}")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
    if terrain is None or bpy.data.objects.get("FAYID_500_ORIGINAL_BUILDINGS") is None:
        raise RuntimeError("Aligned environment is missing terrain or original buildings.")
    existing = set(bpy.data.objects)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(FUEL)):
        raise RuntimeError("Original fuel GLB import failed.")
    bpy.context.view_layer.update()
    imported = set(bpy.data.objects) - existing
    root = next((obj for obj in imported if obj.name == "FAYID_500_ORIGINAL_FUEL"), None)
    if root is None:
        raise RuntimeError("Original fuel group is missing.")
    tanks = sorted((obj for obj in root.children if obj.type == "MESH"), key=lambda obj: obj.matrix_world.translation.x)
    if len(tanks) != 3:
        raise RuntimeError(f"Expected three fuel tanks, got {len(tanks)}.")
    placements = []
    for obj, expected_x in zip(tanks, (173, 185, 197)):
        center = obj.matrix_world.translation.copy()
        if abs(center.x - expected_x) > 0.01 or abs(center.y - 40) > 0.01 or abs(center.z - 3.2) > 0.01:
            raise RuntimeError(f"Fuel tank does not match the source plan: {obj.name} {tuple(center)}")
        ground = terrain_height(terrain, center.x, center.y)
        obj.matrix_world = Matrix.Translation((0, 0, ground)) @ obj.matrix_world
        placements.append({"name": obj.name, "x": center.x, "y": center.y, "terrain_height": ground})

    candidates = [
        obj for obj in existing
        if obj.name.startswith("PH4_FUEL-01_") or obj.name.startswith("PH4_FUEL_TANK_")
    ]
    required = ("PH4_FUEL-01_SHELL", "PH4_FUEL_TANK_1", "PH4_FUEL_TANK_2", "PH4_FUEL_TANK_3")
    if any(not any(obj.name == name for obj in candidates) for name in required):
        raise RuntimeError("Expected Phase 4 fuel placeholders are missing.")
    removed = sorted(obj.name for obj in candidates)
    for obj in candidates:
        bpy.data.objects.remove(obj, do_unlink=True)

    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(WORKING_BLEND), copy=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    if "FINISHED" not in bpy.ops.export_scene.gltf(filepath=str(WORKING_GLB), export_format="GLB", use_selection=True):
        raise RuntimeError("Working GLB export failed.")
    return {
        "status": "BLOCKED",
        "source_definition": "src/world/fayid/FayidAlternativePreview.tsx",
        "fuel_glb": "Exports/Fayid_Airport_500_Original_Fuel.glb",
        "working_blend": "Blender/Fayid_Airport_500_WithFuel_Working.blend",
        "working_glb": "Exports/Fayid_Airport_500_WithFuel_Working.glb",
        "removed_verified_phase4_fuel_placeholders": removed,
        "tank_placements": placements,
        "pending": ["Fuel visual comparison", "Gate and perimeter", "Full reimport and placement checks"],
    }


if __name__ == "__main__":
    try:
        result = integrate()
        with REPORT.open("x", encoding="utf-8") as output:
            json.dump(result, output, indent=2, allow_nan=False)
        print(f"ORIGINAL FUEL WORKING INTEGRATION SAVED: {REPORT}")
    except Exception as error:
        print(f"ORIGINAL FUEL WORKING INTEGRATION FAILED: {error}")
        traceback.print_exc()
        raise
