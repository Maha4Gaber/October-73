import json
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Baseline.blend"
WORKING = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.blend"
REPORT = ROOT / "Tests" / "maps_phase2_building_ground_samples_v4.json"


def terrain_height(terrain, x, y):
    inverse = terrain.matrix_world.inverted()
    hit, point, _, _ = terrain.ray_cast(inverse @ Vector((x, y, 1000)), inverse.to_3x3() @ Vector((0, 0, -1)))
    if not hit:
        raise RuntimeError(f"No terrain hit at ({x}, {y})")
    return (terrain.matrix_world @ point).z


def snapshot():
    bpy.context.view_layer.update()
    terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
    root = bpy.data.objects.get("FAYID_500_ORIGINAL_BUILDINGS")
    if terrain is None or root is None:
        raise RuntimeError("Required terrain or building group is missing")
    result = {}
    for group in root.children:
        points = [
            obj.matrix_world @ Vector(corner)
            for obj in group.children_recursive if obj.type == "MESH"
            for corner in obj.bound_box
        ]
        if not points:
            raise RuntimeError(f"No bounds for {group.name}")
        x0, x1 = min(p.x for p in points), max(p.x for p in points)
        y0, y1 = min(p.y for p in points), max(p.y for p in points)
        samples = []
        for x, y in (((x0 + x1) / 2, (y0 + y1) / 2),
                     (x0, y0), (x0, y1), (x1, y0), (x1, y1)):
            samples.append({"x": x, "y": y, "terrain_height_m": terrain_height(terrain, x, y)})
        result[group.name] = {"mesh_bounds_bottom_m": min(p.z for p in points), "samples": samples}
    return result


def validate():
    if REPORT.exists():
        raise FileExistsError(REPORT)
    for path in (BASELINE, WORKING):
        if not path.is_file():
            raise FileNotFoundError(path)
    bpy.ops.wm.open_mainfile(filepath=str(BASELINE))
    before = snapshot()
    bpy.ops.wm.open_mainfile(filepath=str(WORKING))
    after = snapshot()
    if set(before) != set(after):
        raise RuntimeError("Building group set changed")
    comparisons = {}
    for name in before:
        old = before[name]
        new = after[name]
        differences = [
            abs(a["terrain_height_m"] - b["terrain_height_m"])
            for a, b in zip(old["samples"], new["samples"])
        ]
        comparisons[name] = {
            "baseline": old, "working": new,
            "maximum_sampled_terrain_delta_m": max(differences),
            "center_bottom_minus_ground_m": new["mesh_bounds_bottom_m"] - new["samples"][0]["terrain_height_m"],
        }
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump({
            "status": "NEEDS_REVIEW",
            "method": "Terrain rays at each building group bounding-box center and corners.",
            "buildings": comparisons,
            "limitations": [
                "Bounding-box bottoms may include overhangs or below-ground details; samples do not establish physical contact.",
                "Visual inspection over complete foundations remains necessary.",
            ],
        }, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 GROUND SAMPLES SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        validate()
    except Exception as error:
        print(f"MAPS PHASE 2 GROUND SAMPLES FAILED: {error}")
        traceback.print_exc()
        raise
