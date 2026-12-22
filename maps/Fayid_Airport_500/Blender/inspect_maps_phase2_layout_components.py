import json
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"
REPORT = ROOT / "Tests" / "maps_phase2_layout_components_v4_door_groups.json"


def object_bounds(obj):
    points = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return [[min(p[i] for p in points) for i in range(3)],
            [max(p[i] for p in points) for i in range(3)]]


def hierarchy_bounds(obj):
    meshes = [child for child in (obj, *obj.children_recursive) if child.type == "MESH"]
    if not meshes:
        return None
    bounds = [object_bounds(child) for child in meshes]
    return [[min(bound[0][i] for bound in bounds) for i in range(3)],
            [max(bound[1][i] for bound in bounds) for i in range(3)]]


def run():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    if REPORT.exists():
        raise FileExistsError(REPORT)
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    root = scene.objects.get("FAYID_500_ORIGINAL_BUILDINGS")
    fuel = scene.objects.get("FAYID_500_ORIGINAL_FUEL")
    if root is None or fuel is None:
        raise RuntimeError("Building or fuel group missing")
    groups = {}
    for group in root.children:
        components = {}
        for obj in group.children_recursive:
            if any(term in obj.name.upper() for term in
                   ("DOOR", "ENTRY", "CONNECTOR", "FOUNDATION", "THRESHOLD")):
                bounds = hierarchy_bounds(obj)
                if bounds is not None:
                    components[obj.name] = bounds
        groups[group.name] = components
    fuel_meshes = {obj.name: object_bounds(obj) for obj in fuel.children_recursive if obj.type == "MESH"}
    lights = {
        obj.name: {"type": obj.data.type, "color": list(obj.data.color), "energy": obj.data.energy,
                   "rotation_euler": list(obj.rotation_euler)}
        for obj in scene.objects if obj.type == "LIGHT"
    }
    data = {
        "status": "IN_PROGRESS", "building_components": groups, "fuel_meshes": fuel_meshes,
        "lighting": lights,
        "view_transform": scene.view_settings.view_transform,
        "look": scene.view_settings.look,
        "exposure": scene.view_settings.exposure,
        "gamma": scene.view_settings.gamma,
        "limitations": ["Object bounding boxes are not mesh-intersection tests."],
    }
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump(data, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 LAYOUT COMPONENTS SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"MAPS PHASE 2 LAYOUT COMPONENTS FAILED: {error}")
        traceback.print_exc()
        raise
