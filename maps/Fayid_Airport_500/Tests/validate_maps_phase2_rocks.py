import json
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Baseline.blend"
WORKING = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.blend"
REPORT = ROOT / "Tests" / "maps_phase2_rock_ground_samples_v4.json"


def snapshot(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    bpy.context.view_layer.update()
    terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
    if terrain is None:
        raise RuntimeError("Missing terrain")
    inverse = terrain.matrix_world.inverted()
    results = {}
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or not obj.name.startswith(("PH5_DESERT_ROCK_", "ROCK_")):
            continue
        corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
        x = (min(p.x for p in corners) + max(p.x for p in corners)) / 2
        y = (min(p.y for p in corners) + max(p.y for p in corners)) / 2
        origin = inverse @ Vector((x, y, 1000))
        direction = inverse.to_3x3() @ Vector((0, 0, -1))
        hit, point, _, _ = terrain.ray_cast(origin, direction)
        if not hit:
            raise RuntimeError(f"No terrain hit for {obj.name} at ({x}, {y})")
        ground = (terrain.matrix_world @ point).z
        results[obj.name] = {
            "center_xy_m": [x, y],
            "bounding_box_bottom_m": min(p.z for p in corners),
            "terrain_height_m": ground,
            "bounding_box_bottom_minus_ground_m": min(p.z for p in corners) - ground,
        }
    if not results:
        raise RuntimeError("No matching rocks found")
    return results


def validate():
    if REPORT.exists():
        raise FileExistsError(REPORT)
    for path in (BASELINE, WORKING):
        if not path.is_file():
            raise FileNotFoundError(path)
    before, after = snapshot(BASELINE), snapshot(WORKING)
    if set(before) != set(after):
        raise RuntimeError("Rock object set changed")
    report = {
        "status": "NEEDS_REVIEW",
        "method": "Terrain ray under each rock bounding-box center",
        "rocks": {
            name: {
                "baseline": before[name], "working": after[name],
                "ground_change_m": after[name]["terrain_height_m"] - before[name]["terrain_height_m"],
            }
            for name in sorted(before)
        },
        "limitations": [
            "A bounding-box bottom and center ray do not prove mesh-to-terrain contact.",
            "Other small object types are not checked.",
        ],
    }
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 ROCK SAMPLES SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        validate()
    except Exception as error:
        print(f"MAPS PHASE 2 ROCK SAMPLES FAILED: {error}")
        traceback.print_exc()
        raise
