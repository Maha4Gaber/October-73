import hashlib
import json
import math
import shutil
import struct
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE_BLEND = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.blend"
SOURCE_GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.glb"
BACKUP_BLEND = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"
BACKUP_GLB = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.glb"
REPORT = ROOT / "Tests" / "maps_phase2_layout_baseline_inventory.json"
IMAGE = ROOT / "Preview" / "maps_phase2_layout_before_topdown.png"
REQUIRED = ("TERRAIN_500M_BASE", "FAYID_500_ORIGINAL_BUILDINGS",
            "RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")


def digest(path):
    result = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            result.update(chunk)
    return result.hexdigest()


def copy_verified(source, target):
    with source.open("rb") as incoming, target.open("xb") as outgoing:
        shutil.copyfileobj(incoming, outgoing)
    original_hash = digest(source)
    backup_hash = digest(target)
    if original_hash != backup_hash:
        raise RuntimeError(f"Checksum mismatch: {source}")
    return original_hash


def bounds(objects):
    points = [obj.matrix_world @ Vector(corner)
              for obj in objects if obj.type == "MESH" for corner in obj.bound_box]
    if not points:
        raise RuntimeError("No mesh geometry available for bounds")
    return [[min(p[i] for p in points) for i in range(3)],
            [max(p[i] for p in points) for i in range(3)]]


def inspect_glb(path):
    with path.open("rb") as incoming:
        magic, version, length = struct.unpack("<4sII", incoming.read(12))
        json_length, chunk_type = struct.unpack("<I4s", incoming.read(8))
        if magic != b"glTF" or version != 2 or length != path.stat().st_size or chunk_type != b"JSON":
            raise RuntimeError("Invalid GLB header")
        gltf = json.loads(incoming.read(json_length))
    nodes = gltf.get("nodes", [])
    for name in REQUIRED:
        if not any(node.get("name") == name for node in nodes):
            raise RuntimeError(f"GLB missing required node: {name}")
    return {
        "node_count": len(nodes), "mesh_count": len(gltf.get("meshes", [])),
        "material_count": len(gltf.get("materials", [])),
        "required_nodes_present": list(REQUIRED),
    }


def run():
    for path in (SOURCE_BLEND, SOURCE_GLB):
        if not path.is_file():
            raise FileNotFoundError(path)
    for path in (BACKUP_BLEND, BACKUP_GLB, REPORT, IMAGE):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite: {path}")
        path.parent.mkdir(parents=True, exist_ok=True)
    hashes = {
        "blend": copy_verified(SOURCE_BLEND, BACKUP_BLEND),
        "glb": copy_verified(SOURCE_GLB, BACKUP_GLB),
    }
    glb = inspect_glb(BACKUP_GLB)
    bpy.ops.wm.open_mainfile(filepath=str(BACKUP_BLEND))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    for name in REQUIRED:
        if scene.objects.get(name) is None:
            raise RuntimeError(f"Blend missing required object: {name}")
    root = scene.objects["FAYID_500_ORIGINAL_BUILDINGS"]
    buildings = {}
    for group in root.children:
        meshes = [obj for obj in group.children_recursive if obj.type == "MESH"]
        world_bounds = bounds(meshes)
        buildings[group.name] = {
            "origin_xyz_m": list(group.matrix_world.translation),
            "bounds_xyz_m": world_bounds,
            "dimensions_xyz_m": [world_bounds[1][i] - world_bounds[0][i] for i in range(3)],
            "mesh_count": len(meshes),
            "mesh_names": sorted(obj.name for obj in meshes),
            "materials": sorted({mat.name for obj in meshes for mat in obj.data.materials if mat}),
        }
    roads = {}
    for obj in scene.objects:
        if obj.type == "MESH" and (obj.name.startswith("ROAD_") or obj.name.startswith("PH3_SERVICE_ROAD_")):
            roads[obj.name] = {"bounds_xyz_m": bounds([obj]), "vertices": len(obj.data.vertices)}
    surfaces = {name: bounds([scene.objects[name]]) for name in REQUIRED[2:]}
    report = {
        "status": "IN_PROGRESS",
        "coordinate_system": "Blender world metres; Three.js Z is negative Blender Y",
        "source_sha256": hashes, "backup_sha256": hashes, "glb_inventory": glb,
        "building_groups": buildings, "roads": roads, "operational_surfaces": surfaces,
        "terrain": {"bounds_xyz_m": bounds([scene.objects["TERRAIN_500M_BASE"]]),
                    "vertex_count": len(scene.objects["TERRAIN_500M_BASE"].data.vertices)},
        "limitations": [
            "Bounding boxes describe extents only and do not establish road connectivity or geometry intersections.",
            "Original-building visual equivalence and historical accuracy remain unverified.",
        ],
    }
    scene.render.engine = "BLENDER_EEVEE"
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    camera_data = bpy.data.cameras.new("MAPS_PHASE2_LAYOUT_BEFORE_CAMERA")
    camera_data.type = "ORTHO"
    camera_data.ortho_scale = 550
    camera = bpy.data.objects.new("MAPS_PHASE2_LAYOUT_BEFORE_CAMERA", camera_data)
    scene.collection.objects.link(camera)
    camera.location = (0, 0, 700)
    camera.rotation_euler = (0, 0, 0)
    camera.rotation_euler = (Vector((0, 0, 0)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.camera = camera
    scene.render.filepath = str(IMAGE)
    bpy.ops.render.render(write_still=True)
    if not IMAGE.is_file():
        raise RuntimeError("Top-down render was not written")
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 LAYOUT BASELINE SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"MAPS PHASE 2 LAYOUT BASELINE FAILED: {error}")
        traceback.print_exc()
        raise
