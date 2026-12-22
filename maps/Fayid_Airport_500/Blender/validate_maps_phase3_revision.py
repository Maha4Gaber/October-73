"""Compare protected scene geometry and sample terrain heights for the revision."""

import array
import hashlib
import json
import sys
from pathlib import Path

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from inspect_maps_phase3_ground import ground


ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase3_Baseline_v7.blend"
REVISION = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase3_Ground_Revision_v3.blend"
REPORT = ROOT / "Tests" / "maps_phase3_surface_protection_validation.json"


def append_values(checksum, collection, attribute, count, code):
    values = array.array(code, [0]) * count
    collection.foreach_get(attribute, values)
    checksum.update(values.tobytes())


def snapshot(path):
    bpy.ops.wm.open_mainfile(filepath=str(path))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    checksum = hashlib.sha256()
    count = 0
    for obj in sorted(scene.objects, key=lambda item: item.name):
        if obj.name == "TERRAIN_500M_BASE" or obj.name.startswith(("ROCK_", "PH5_DESERT_ROCK_")):
            continue
        count += 1
        checksum.update((obj.name + ":" + obj.type).encode("utf-8"))
        checksum.update(array.array("f", (value for row in obj.matrix_world for value in row)).tobytes())
        if obj.type == "MESH":
            mesh = obj.data
            checksum.update(str((len(mesh.vertices), len(mesh.loops), len(mesh.polygons))).encode("ascii"))
            append_values(checksum, mesh.vertices, "co", len(mesh.vertices) * 3, "f")
            append_values(checksum, mesh.loops, "vertex_index", len(mesh.loops), "i")
            append_values(checksum, mesh.polygons, "loop_total", len(mesh.polygons), "i")
            checksum.update("|".join(material.name if material else "" for material in mesh.materials).encode("utf-8"))
    terrain = scene.objects["TERRAIN_500M_BASE"]
    heights = [ground(terrain, x, y) for x in range(-245, 246, 5) for y in range(-245, 246, 5)]
    return {"object_count": count, "protected_digest": checksum.hexdigest(), "heights": heights}


def validate():
    if REPORT.exists():
        raise FileExistsError(REPORT)
    baseline = snapshot(BASE)
    revised = snapshot(REVISION)
    differences = [b - a for a, b in zip(baseline["heights"], revised["heights"])]
    result = {
        "status": "PARTIAL",
        "sample_spacing_m": 5,
        "terrain_sample_count": len(differences),
        "maximum_absolute_sampled_height_difference_m": max(abs(value) for value in differences),
        "samples_changed_over_1cm": sum(abs(value) > 0.01 for value in differences),
        "non_terrain_non_rock_object_count_baseline": baseline["object_count"],
        "non_terrain_non_rock_object_count_revision": revised["object_count"],
        "non_terrain_non_rock_geometry_and_transform_unchanged": baseline["protected_digest"] == revised["protected_digest"],
        "baseline_digest": baseline["protected_digest"],
        "revision_digest": revised["protected_digest"],
        "limitations": [
            "The 5 m grid does not detect every terrain change or prove clearance.",
            "UVs, materials' node settings, rock surfaces, foundations and intersections require separate checks.",
        ],
    }
    with REPORT.open("x", encoding="utf-8") as file:
        json.dump(result, file, indent=2)
    print("VALIDATION", json.dumps(result))


if __name__ == "__main__":
    validate()
