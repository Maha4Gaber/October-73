import json
import math
import sys
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SURFACE_BAKE = "--surface-bake2" in sys.argv
WITH_FUEL = "--with-fuel" in sys.argv or SURFACE_BAKE
STEM = (
    "Fayid_Airport_500_SurfaceBake2_Working" if SURFACE_BAKE
    else "Fayid_Airport_500_WithFuel_Working" if WITH_FUEL
    else "Fayid_Airport_500_OriginalBuildings_Aligned"
)
BLEND = ROOT / "Blender" / f"{STEM}.blend"
GLB = ROOT / "Exports" / f"{STEM}.glb"
REPORT = ROOT / "Tests" / (
    "fayid500_surface_bake2_reimport_check.json" if SURFACE_BAKE
    else "fayid500_with_fuel_reimport_check.json" if WITH_FUEL
    else "fayid500_aligned_reimport_check.json"
)
IDS = (
    "ADMIN-01", "BARRACK-01", "CLINIC-01", "COMMS-01", "CONTROL-01",
    "HANGAR-01", "MESS-01", "STORE-01", "WORKSHOP-01", "WATER-01",
    "GUARD-INSTANCE-1", "GUARD-INSTANCE-2", "GUARD-INSTANCE-3", "GUARD-INSTANCE-4",
)
SURFACES = ("TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")


def object_bounds(objects):
    points = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    if not points:
        raise RuntimeError("No mesh bounds for object group.")
    return [
        [min(point[axis] for point in points) for axis in range(3)],
        [max(point[axis] for point in points) for axis in range(3)],
    ]


def snapshot():
    bpy.context.view_layer.update()
    root = bpy.data.objects.get("FAYID_500_ORIGINAL_BUILDINGS")
    if root is None:
        raise RuntimeError("Original building root is missing.")
    groups = {child.name: child for child in root.children}
    if set(groups) != set(IDS):
        raise RuntimeError(f"Unexpected building groups: {sorted(groups)}")
    result = {}
    for name in IDS:
        group = groups[name]
        meshes = [obj for obj in group.children_recursive if obj.type == "MESH"]
        if not meshes:
            raise RuntimeError(f"No meshes for {name}.")
        for obj in meshes:
            if not obj.data.materials or any(material is None for material in obj.data.materials):
                raise RuntimeError(f"Missing material on {obj.name}.")
        result[name] = {"bounds": object_bounds(meshes), "mesh_objects": len(meshes)}
    for name in SURFACES:
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            raise RuntimeError(f"Missing required surface: {name}.")
        result[name] = {"bounds": object_bounds([obj])}
    if WITH_FUEL:
        fuel = bpy.data.objects.get("FAYID_500_ORIGINAL_FUEL")
        if fuel is None:
            raise RuntimeError("Original fuel group is missing.")
        meshes = [obj for obj in fuel.children_recursive if obj.type == "MESH"]
        if len(meshes) != 3 or any(not obj.data.materials for obj in meshes):
            raise RuntimeError("Expected three fuel meshes with materials.")
        result["FAYID_500_ORIGINAL_FUEL"] = {"bounds": object_bounds(meshes), "mesh_objects": len(meshes)}
    return result


def inspect():
    if REPORT.exists():
        raise FileExistsError(f"Refusing to overwrite: {REPORT}")
    for path in (BLEND, GLB):
        if not path.is_file():
            raise FileNotFoundError(path)
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    source = snapshot()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(GLB)):
        raise RuntimeError("Working GLB reimport failed.")
    imported = snapshot()
    comparisons = {}
    for name in source:
        before = source[name]["bounds"]
        after = imported[name]["bounds"]
        delta = max(
            abs(before[side][axis] - after[side][axis])
            for side in range(2) for axis in range(3)
        )
        if not math.isfinite(delta):
            raise RuntimeError(f"Non-finite comparison for {name}.")
        comparisons[name] = {
            "source": source[name],
            "reimport": imported[name],
            "max_bounds_delta_m": delta,
            "bounds_within_5mm": delta <= 0.005,
        }
    return {
        "status": "BLOCKED",
        "blender_version": bpy.app.version_string,
        "source_reopened": True,
        "glb_reimported_into_empty_scene": True,
        "all_bounds_within_5mm": all(item["bounds_within_5mm"] for item in comparisons.values()),
        "comparisons": comparisons,
        "limitations": [
            "Bounds and material presence do not prove mesh or material equivalence.",
            "Visual inspection, remaining facilities and full placement verification are pending.",
        ],
    }


if __name__ == "__main__":
    try:
        result = inspect()
        with REPORT.open("x", encoding="utf-8") as output:
            json.dump(result, output, indent=2, allow_nan=False)
        print(f"ALIGNED REIMPORT CHECK SAVED: {REPORT}")
    except Exception as error:
        print(f"ALIGNED REIMPORT CHECK FAILED: {error}")
        traceback.print_exc()
        raise
