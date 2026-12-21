import json
import math
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_Corrected.blend"
BUILDINGS = ROOT / "Exports" / "Fayid_Airport_500_Original_Buildings.glb"
RESULT = ROOT / "Tests" / "fayid500_preintegration_inspection.json"


def mesh_bounds(objects):
    corners = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    if not corners:
        return None
    return {
        "min": [min(point[axis] for point in corners) for axis in range(3)],
        "max": [max(point[axis] for point in corners) for axis in range(3)],
    }


def inspect():
    if not SOURCE.is_file() or not BUILDINGS.is_file():
        raise FileNotFoundError("Corrected Blender source or original buildings GLB is missing.")
    if RESULT.exists():
        raise FileExistsError(f"Refusing to overwrite inspection result: {RESULT}")

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    existing = set(bpy.data.objects)
    surfaces = {}
    for name in ("TERRAIN_500M_BASE", "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M"):
        obj = bpy.data.objects.get(name)
        if obj is None:
            raise RuntimeError(f"Missing corrected surface: {name}")
        surfaces[name] = mesh_bounds([obj])

    replacements = [
        {
            "name": obj.name,
            "type": obj.type,
            "collections": [collection.name for collection in obj.users_collection],
            "bounds": mesh_bounds([obj]),
        }
        for obj in sorted(existing, key=lambda item: item.name)
        if obj.name.startswith("PH4_")
    ]

    result = bpy.ops.import_scene.gltf(filepath=str(BUILDINGS))
    if "FINISHED" not in result:
        raise RuntimeError(f"GLB import returned {result}")
    bpy.context.view_layer.update()
    imported = set(bpy.data.objects) - existing
    mesh_objects = [obj for obj in imported if obj.type == "MESH"]
    if not mesh_objects:
        raise RuntimeError("The GLB import contained no mesh objects.")
    invalid_matrices = [
        obj.name for obj in imported
        if not all(math.isfinite(value) for row in obj.matrix_world for value in row)
    ]
    missing_materials = [
        obj.name for obj in mesh_objects
        if not obj.data.materials or any(material is None for material in obj.data.materials)
    ]
    return {
        "status": "INSPECTED",
        "blender_version": bpy.app.version_string,
        "source": "Blender/Fayid_Airport_500_Corrected.blend",
        "buildings": "Exports/Fayid_Airport_500_Original_Buildings.glb",
        "surfaces": surfaces,
        "replacement_candidates": replacements,
        "imported_object_count": len(imported),
        "imported_mesh_count": len(mesh_objects),
        "imported_mesh_bounds": mesh_bounds(mesh_objects),
        "invalid_matrices": invalid_matrices,
        "meshes_without_materials": missing_materials,
        "imported_roots": [
            {"name": obj.name, "bounds": mesh_bounds(obj.children_recursive)}
            for obj in sorted(imported, key=lambda item: item.name)
            if obj.parent not in imported
        ],
    }


if __name__ == "__main__":
    try:
        report = inspect()
    except Exception as error:
        print(f"PREINTEGRATION INSPECTION FAILED: {error}")
        traceback.print_exc()
        raise
    with RESULT.open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2, allow_nan=False)
    print(f"PREINTEGRATION INSPECTION SAVED: {RESULT}")
