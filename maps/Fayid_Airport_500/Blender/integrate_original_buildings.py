import json
import math
import traceback
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_Corrected.blend"
BUILDINGS = ROOT / "Exports" / "Fayid_Airport_500_Original_Buildings.glb"
WORKING_BLEND = ROOT / "Blender" / "Fayid_Airport_500_OriginalBuildings_Aligned.blend"
WORKING_GLB = ROOT / "Exports" / "Fayid_Airport_500_OriginalBuildings_Aligned.glb"
REPORT = ROOT / "Tests" / "fayid500_original_buildings_aligned_integration.json"

BUILDING_IDS = (
    "ADMIN-01", "BARRACK-01", "CLINIC-01", "COMMS-01", "CONTROL-01",
    "HANGAR-01", "MESS-01", "STORE-01", "WORKSHOP-01", "WATER-01",
)
GUARD_NAMES = tuple(f"GUARD-INSTANCE-{index}" for index in range(1, 5))
PLAN_CENTERS = {
    "ADMIN-01": (0, 90), "BARRACK-01": (125, 120), "CLINIC-01": (45, 140),
    "COMMS-01": (145, -95), "CONTROL-01": (110, -105), "HANGAR-01": (55, -125),
    "MESS-01": (175, 160), "STORE-01": (155, 0), "WORKSHOP-01": (125, -55),
    "WATER-01": (-125, 120), "GUARD-INSTANCE-1": (-80, 210),
    "GUARD-INSTANCE-2": (-230, -230), "GUARD-INSTANCE-3": (230, -230),
    "GUARD-INSTANCE-4": (230, 230),
}


def bounds(objects):
    corners = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    if not corners:
        raise RuntimeError("Building has no mesh geometry.")
    return {
        "min": [min(point[axis] for point in corners) for axis in range(3)],
        "max": [max(point[axis] for point in corners) for axis in range(3)],
    }


def terrain_height(terrain, x, y):
    inverse = terrain.matrix_world.inverted()
    origin = inverse @ Vector((x, y, 1000))
    direction = inverse.to_3x3() @ Vector((0, 0, -1))
    hit, location, _, _ = terrain.ray_cast(origin, direction)
    if not hit:
        raise RuntimeError(f"No terrain hit at ({x}, {y}).")
    return (terrain.matrix_world @ location).z


def integrate():
    for path in (SOURCE, BUILDINGS):
        if not path.is_file():
            raise FileNotFoundError(f"Missing input: {path}")
    for path in (WORKING_BLEND, WORKING_GLB, REPORT):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite: {path}")

    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
    required_surfaces = ("RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")
    if terrain is None or any(bpy.data.objects.get(name) is None for name in required_surfaces):
        raise RuntimeError("The corrected terrain or an airport surface is missing.")
    existing = set(bpy.data.objects)
    reflected_roots = [obj for obj in bpy.context.scene.objects if obj.parent is None]
    reflected_root_names = [obj.name for obj in reflected_roots]
    reflection = Matrix.Diagonal((1, -1, 1, 1))
    for obj in reflected_roots:
        obj.matrix_world = reflection @ obj.matrix_world
    bpy.context.view_layer.update()
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(BUILDINGS)):
        raise RuntimeError("Original building GLB import failed.")
    bpy.context.view_layer.update()
    imported = set(bpy.data.objects) - existing
    root = next((obj for obj in imported if obj.name == "FAYID_500_ORIGINAL_BUILDINGS"), None)
    if root is None:
        raise RuntimeError("Original building root is missing.")
    children = {obj.name: obj for obj in root.children}
    expected = (*BUILDING_IDS, *GUARD_NAMES)
    if set(children) != set(expected):
        raise RuntimeError(f"Unexpected building roots: {sorted(children)}")

    placement = {}
    for name in expected:
        group = children[name]
        if name in GUARD_NAMES:
            if len(group.children) != 1:
                raise RuntimeError(f"Unexpected guard hierarchy: {name}")
            group = group.children[0]
        center = group.matrix_world.translation.copy()
        expected_x, expected_z = PLAN_CENTERS[name]
        if abs(center.x - expected_x) > 0.01 or abs(center.y + expected_z) > 0.01:
            raise RuntimeError(f"Building origin does not match the 500 m plan: {name} {tuple(center)}")
        ground = terrain_height(terrain, center.x, center.y)
        if not all(math.isfinite(value) for value in (*center, ground)):
            raise RuntimeError(f"Non-finite building transform: {name}")
        group.matrix_world = Matrix.Translation((0, 0, ground)) @ group.matrix_world
        bpy.context.view_layer.update()
        group_bounds = bounds(group.children_recursive)
        min_x, min_y, _ = group_bounds["min"]
        max_x, max_y, _ = group_bounds["max"]
        samples = [
            {"x": x, "y": y, "terrain_height": terrain_height(terrain, x, y)}
            for x, y in ((center.x, center.y), (min_x, min_y), (min_x, max_y),
                         (max_x, min_y), (max_x, max_y))
        ]
        placement[name] = {
            "origin_after_grounding": list(group.matrix_world.translation),
            "bounds": group_bounds,
            "terrain_height_at_origin": ground,
            "base_minus_terrain_at_origin": group_bounds["min"][2] - ground,
            "terrain_samples": samples,
        }

    candidates = []
    for name in BUILDING_IDS:
        shell = f"PH4_{name}_SHELL"
        if bpy.data.objects.get(shell) not in existing:
            raise RuntimeError(f"Expected replacement shell missing: {shell}")
        candidates.extend(obj for obj in existing if obj.name.startswith(f"PH4_{name}_"))
    candidates.extend(obj for obj in existing if obj.name.startswith("PH4_GUARD-01_"))
    water_tank = bpy.data.objects.get("PH4_WATER_TOWER_TANK")
    if water_tank in existing:
        candidates.append(water_tank)
    removed = sorted({obj.name for obj in candidates})
    for obj in set(candidates):
        bpy.data.objects.remove(obj, do_unlink=True)

    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(WORKING_BLEND), copy=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" or obj in imported:
            obj.select_set(True)
    exported = bpy.ops.export_scene.gltf(
        filepath=str(WORKING_GLB),
        export_format="GLB",
        use_selection=True,
    )
    if "FINISHED" not in exported:
        raise RuntimeError(f"Working GLB export returned {exported}")

    return {
        "status": "BLOCKED",
        "note": "Working integration only; no visual, placement or reimport acceptance is implied.",
        "source_blend": "Blender/Fayid_Airport_500_Corrected.blend",
        "source_buildings": "Exports/Fayid_Airport_500_Original_Buildings.glb",
        "working_blend": "Blender/Fayid_Airport_500_OriginalBuildings_Aligned.blend",
        "working_glb": "Exports/Fayid_Airport_500_OriginalBuildings_Aligned.glb",
        "coordinate_correction": "Reflected the existing environment across Blender Y in this copy; imported original buildings were not reflected. Owner approved this experiment.",
        "reflected_root_objects": sorted(reflected_root_names),
        "removed_verified_phase4_replacements": removed,
        "placement": placement,
        "pending": [
            "Ground contact across complete footprints",
            "Fuel, gate and remaining site facilities",
            "Visual geometry and material comparison",
            "Reopen, clean GLB import and R3F verification",
        ],
    }


if __name__ == "__main__":
    try:
        report = integrate()
        with REPORT.open("x", encoding="utf-8") as output:
            json.dump(report, output, indent=2, allow_nan=False)
        print(f"WORKING INTEGRATION SAVED: {REPORT}")
    except Exception as error:
        print(f"WORKING INTEGRATION FAILED: {error}")
        traceback.print_exc()
        raise
