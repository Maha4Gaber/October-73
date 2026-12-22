import hashlib
import json
import shutil
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Blender" / "Fayid_Airport_500_SurfaceBake2_Working.blend"
BACKUP = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Baseline.blend"
REPORT = ROOT / "Tests" / "maps_phase2_baseline_inspection.json"


def digest(path):
    checksum = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            checksum.update(chunk)
    return checksum.hexdigest()


def bounds(objects):
    corners = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    if not corners:
        raise RuntimeError("No mesh bounds for group")
    return [
        [min(point[axis] for point in corners) for axis in range(3)],
        [max(point[axis] for point in corners) for axis in range(3)],
    ]


def inspect():
    if not SOURCE.is_file():
        raise FileNotFoundError(SOURCE)
    if BACKUP.exists() or REPORT.exists():
        raise FileExistsError("Baseline backup or inspection report already exists")
    BACKUP.parent.mkdir(parents=True, exist_ok=True)
    REPORT.parent.mkdir(parents=True, exist_ok=True)
    with SOURCE.open("rb") as source, BACKUP.open("xb") as target:
        shutil.copyfileobj(source, target)
    source_hash = digest(SOURCE)
    backup_hash = digest(BACKUP)
    if source_hash != backup_hash:
        raise RuntimeError("Backup checksum mismatch")

    bpy.ops.wm.open_mainfile(filepath=str(BACKUP))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    terrain = scene.objects.get("TERRAIN_500M_BASE")
    if terrain is None or terrain.type != "MESH":
        raise RuntimeError("Required terrain mesh is missing")

    categories = {}
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        if obj.name.startswith(("RUNWAY", "TAXIWAY", "APRON", "ROAD_", "PH3_SERVICE_ROAD")):
            categories[obj.name] = {
                "bounds": bounds([obj]),
                "vertices": len(obj.data.vertices),
                "materials": [material.name if material else None for material in obj.data.materials],
            }

    buildings = scene.objects.get("FAYID_500_ORIGINAL_BUILDINGS")
    if buildings is None:
        raise RuntimeError("Original building group is missing")
    groups = {}
    for group in buildings.children:
        groups[group.name] = {
            "bounds": bounds(group.children_recursive),
            "mesh_count": sum(obj.type == "MESH" for obj in group.children_recursive),
        }

    result = {
        "status": "IN_PROGRESS",
        "blender_version": bpy.app.version_string,
        "source": str(SOURCE.relative_to(ROOT)),
        "backup": str(BACKUP.relative_to(ROOT)),
        "source_sha256": source_hash,
        "backup_sha256": backup_hash,
        "terrain": {
            "bounds": bounds([terrain]),
            "vertices": len(terrain.data.vertices),
            "polygons": len(terrain.data.polygons),
            "matrix_world": [list(row) for row in terrain.matrix_world],
            "materials": [material.name if material else None for material in terrain.data.materials],
        },
        "operational_meshes": categories,
        "building_groups": groups,
        "scene_meshes": [
            {"name": obj.name, "bounds": bounds([obj])}
            for obj in scene.objects if obj.type == "MESH" and not obj.parent
        ],
        "limitations": [
            "Bounding boxes alone do not validate flatness, clearance, or visual appearance.",
            "Original building integration remains experimental and unverified.",
        ],
    }
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump(result, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 BASELINE INSPECTED: {REPORT}")


if __name__ == "__main__":
    try:
        inspect()
    except Exception as error:
        print(f"MAPS PHASE 2 BASELINE INSPECTION FAILED: {error}")
        traceback.print_exc()
        raise
