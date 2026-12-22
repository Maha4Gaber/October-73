import hashlib
import json
import traceback
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.blend"
BACKUP = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Final_Visual_Baseline_v6.blend"
BLEND = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase2_Visual_Correction_v7.glb"
REPORT = ROOT / "Tests" / "maps_phase2_admin_pole_correction_v7.json"


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def tree(obj):
    return BVHTree.FromPolygons(
        [obj.matrix_world @ vertex.co for vertex in obj.data.vertices],
        [tuple(polygon.vertices) for polygon in obj.data.polygons],
    )


def run():
    for path in (SOURCE, BACKUP):
        if not path.is_file():
            raise FileNotFoundError(path)
    if digest(SOURCE) != digest(BACKUP):
        raise RuntimeError("The v6 backup no longer matches the source")
    for path in (BLEND, GLB, REPORT):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite {path}")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    road = scene.objects["MAPS_PHASE2_CORRECTED_SERVICE_ROADS"]
    terrain = scene.objects["TERRAIN_500M_BASE"]
    pole = scene.objects["PH4_UTILITY_POLE_3"]
    fitting = scene.objects["PH4_LIGHT_FITTING_3"]
    road_tree, terrain_tree = tree(road), tree(terrain)
    old_pole = pole.matrix_world.translation.copy()
    old_fitting = fitting.matrix_world.translation.copy()
    old_road_hit = road_tree.ray_cast(Vector((old_pole.x, old_pole.y, 50)), Vector((0, 0, -1)), 100)[0]
    ground_hit = terrain_tree.ray_cast(Vector((20, -112, 50)), Vector((0, 0, -1)), 100)[0]
    if old_road_hit is None or ground_hit is None:
        raise RuntimeError("Required road or destination terrain ray missed")
    bottom = min((pole.matrix_world @ Vector(corner)).z for corner in pole.bound_box)
    delta = Vector((20 - old_pole.x, -112 - old_pole.y, ground_hit.z - bottom))
    for obj in (pole, fitting):
        matrix = obj.matrix_world.copy()
        matrix.translation += delta
        obj.matrix_world = matrix
    bpy.context.view_layer.update()
    new_pole = pole.matrix_world.translation.copy()
    nearest = road_tree.find_nearest(Vector((new_pole.x, new_pole.y, ground_hit.z)))
    if nearest[0] is None or nearest[3] < 4:
        raise RuntimeError(f"Destination is too close to the road: {nearest[3]}")
    if road_tree.overlap(tree(pole)):
        raise RuntimeError("Relocated pole intersects the road")
    for obj in scene.objects:
        if obj.type != "MESH" or obj in (road, terrain, pole, fitting):
            continue
        corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
        if (min(p.x for p in corners) <= 21 and max(p.x for p in corners) >= 19
                and min(p.y for p in corners) <= -111 and max(p.y for p in corners) >= -113
                and min(p.z for p in corners) <= 7.5 and max(p.z for p in corners) >= ground_hit.z):
            raise RuntimeError(f"Possible obstacle near the new pole: {obj.name}")
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), copy=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    result = bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True)
    if "FINISHED" not in result or not GLB.is_file():
        raise RuntimeError(f"GLB export failed: {result}")
    report = {
        "status": "IN_PROGRESS",
        "source_sha256": digest(SOURCE),
        "working_blend": str(BLEND.relative_to(ROOT)),
        "working_glb": str(GLB.relative_to(ROOT)),
        "pole": pole.name,
        "fitting": fitting.name,
        "old_pole_xyz_m": list(old_pole),
        "old_fitting_xyz_m": list(old_fitting),
        "new_pole_xyz_m": list(new_pole),
        "new_fitting_xyz_m": list(fitting.matrix_world.translation),
        "old_road_surface_z_m": old_road_hit.z,
        "old_pole_bottom_z_m": bottom,
        "new_terrain_z_m": ground_hit.z,
        "new_pole_center_to_road_nearest_m": nearest[3],
        "limitations": [
            "The nearest distance is from the pole center to the 3D road mesh, not a vehicle turning simulation.",
            "The destination obstacle check uses bounding boxes within a 2 m square.",
            "GLB reimport, visual review, apron, gate, and other ground contact remain outstanding."
        ],
    }
    with REPORT.open("x", encoding="utf-8") as file:
        json.dump(report, file, indent=2, allow_nan=False)
    print(f"ADMIN POLE CORRECTION SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"ADMIN POLE CORRECTION FAILED: {error}")
        traceback.print_exc()
        raise
