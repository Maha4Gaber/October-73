import hashlib
import json
import traceback
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"
INVENTORY = ROOT / "Tests" / "maps_phase2_layout_baseline_inventory.json"
OUTPUT = ROOT / "Tests" / "maps_phase2_road_3d_baseline_inspection.json"
PAIRS = (
    ("PH3_SERVICE_ROAD_HANGAR_SPUR", "HANGAR-01-CONCRETE-FOUNDATION"),
    ("PH3_SERVICE_ROAD_ADMIN_SOUTH", "ADMIN-01-FOUNDATION"),
    ("ROAD_APRON_CONNECTOR", "APRON_140M_70M"),
    ("PH3_SERVICE_ROAD_APRON_NORTH", "APRON_140M_70M"),
    ("PH3_SERVICE_ROAD_APRON_EAST", "APRON_140M_70M"),
    ("PH3_SERVICE_ROAD_APRON_EAST", "ROAD_APRON_CONNECTOR"),
    ("PH3_SERVICE_ROAD_HANGAR_SPUR", "ROAD_APRON_CONNECTOR"),
)


def digest(path):
    with path.open("rb") as source:
        return hashlib.file_digest(source, "sha256").hexdigest()


def describe(obj):
    obj.data.calc_loop_triangles()
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    return {
        "vertices": len(vertices), "triangles": len(obj.data.loop_triangles),
        "bounds_xyz_m": [[min(p[i] for p in vertices) for i in range(3)],
                         [max(p[i] for p in vertices) for i in range(3)]],
        "materials": [material.name if material else None for material in obj.data.materials],
        "matrix_world": [list(row) for row in obj.matrix_world],
    }


def tree(obj):
    obj.data.calc_loop_triangles()
    vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
    triangles = [tuple(triangle.vertices) for triangle in obj.data.loop_triangles]
    return BVHTree.FromPolygons(vertices, triangles, all_triangles=True, epsilon=0)


def run():
    if OUTPUT.exists():
        raise FileExistsError(OUTPUT)
    if not SOURCE.is_file() or not INVENTORY.is_file():
        raise FileNotFoundError("Required baseline or inventory missing")
    inventory = json.loads(INVENTORY.read_text(encoding="utf-8"))
    if digest(SOURCE) != inventory["backup_sha256"]["blend"]:
        raise RuntimeError("Baseline hash differs from saved inventory")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    objects = bpy.context.scene.objects
    names = {name for pair in PAIRS for name in pair}
    names.update(inventory["roads"])
    names.update(("RUNWAY_440M", "TAXIWAY_18M", "TERRAIN_500M_BASE",
                  "ADMIN-01-ENTRANCE-UPPER-STEP", "ADMIN-01-ENTRANCE-LOWER-STEP",
                  "HANGAR-01-SIDE-ENTRY-ROAD-CONNECTOR", "HANGAR-01-SIDE-DOOR-STEP",
                  "HANGAR-01-AIRCRAFT-APRON-CONNECTOR", "HANGAR-01-DOOR-THRESHOLD"))
    missing = [name for name in names if objects.get(name) is None]
    if missing:
        raise RuntimeError(f"Objects missing: {missing}")
    descriptions = {name: describe(objects[name]) for name in sorted(names)}
    pairs = []
    for left, right in PAIRS:
        a = descriptions[left]["bounds_xyz_m"]
        b = descriptions[right]["bounds_xyz_m"]
        pairs.append({
            "objects": [left, right],
            "bvh_triangle_intersection_pairs": len(tree(objects[left]).overlap(tree(objects[right]))),
            "vertical_bounds_gap_m": max(b[0][2] - a[1][2], a[0][2] - b[1][2], 0),
            "vertical_interval_overlap_m": max(0, min(a[1][2], b[1][2]) - max(a[0][2], b[0][2])),
            "top_height_difference_m": a[1][2] - b[1][2],
        })
    report = {
        "status": "IN_PROGRESS", "source_sha256": digest(SOURCE),
        "objects": descriptions, "pairs": pairs,
        "limitations": [
            "BVH overlap tests triangle surfaces, not containment of one closed volume entirely within another.",
            "Coplanar triangle contact can be ambiguous and must be reviewed separately.",
            "A vertical bounds gap is not a minimum 3D distance.",
        ],
    }
    with OUTPUT.open("x", encoding="utf-8") as file:
        json.dump(report, file, indent=2, allow_nan=False)
    print(f"BASELINE 3D INSPECTION: {OUTPUT}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"BASELINE 3D INSPECTION FAILED: {error}")
        traceback.print_exc()
        raise
