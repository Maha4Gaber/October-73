import hashlib
import json
import math
import struct
import traceback
from pathlib import Path

import bpy
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Baseline.blend"
BLEND = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.glb"
REPORT = ROOT / "Tests" / "terrain_glb_export_validation_v4.json"
NAMES = ("RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M",
         "ROAD_ACCESS_MAIN", "ROAD_SERVICE_NORTH_SOUTH", "ROAD_APRON_CONNECTOR",
         "PH3_SERVICE_ROAD_APRON_NORTH", "PH3_SERVICE_ROAD_APRON_EAST",
         "PH3_SERVICE_ROAD_HANGAR_SPUR", "PH3_SERVICE_ROAD_ADMIN_SOUTH")
GROUPS = ("FAYID_500_ORIGINAL_BUILDINGS", "FAYID_500_ORIGINAL_FUEL")


def mesh_bounds(objects):
    points = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    if not points:
        raise RuntimeError("Missing mesh geometry")
    return [[min(p[axis] for p in points) for axis in range(3)],
            [max(p[axis] for p in points) for axis in range(3)]]


def vertex_digest(objects):
    hasher = hashlib.sha256()
    for obj in sorted(objects, key=lambda item: item.name):
        if obj.type != "MESH":
            continue
        hasher.update(obj.name.encode("utf-8"))
        for vertex in obj.data.vertices:
            point = obj.matrix_world @ vertex.co
            hasher.update(struct.pack("<ddd", *(round(value, 6) for value in point)))
        for polygon in obj.data.polygons:
            hasher.update(struct.pack("<I", len(polygon.vertices)))
            for index in polygon.vertices:
                hasher.update(struct.pack("<I", index))
    return hasher.hexdigest()


def scene_snapshot(digests):
    bpy.context.view_layer.update()
    result = {}
    for name in NAMES:
        obj = bpy.data.objects.get(name)
        if obj is None or obj.type != "MESH":
            raise RuntimeError(f"Missing surface {name}")
        points = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
        top = max(point.z for point in points)
        top_vertices = [point.z for point in points if abs(point.z - top) < 0.01]
        result[name] = {
            "bounds": mesh_bounds([obj]),
            "top_vertex_spread_m": max(top_vertices) - min(top_vertices),
            "digest": vertex_digest([obj]) if digests else None,
        }
    for name in GROUPS:
        group = bpy.data.objects.get(name)
        if group is None:
            raise RuntimeError(f"Missing group {name}")
        meshes = [obj for obj in group.children_recursive if obj.type == "MESH"]
        result[name] = {
            "bounds": mesh_bounds(meshes),
            "mesh_count": len(meshes),
            "digest": vertex_digest(meshes) if digests else None,
        }
    terrain = bpy.data.objects.get("TERRAIN_500M_BASE")
    if terrain is None:
        raise RuntimeError("Missing terrain")
    result["TERRAIN_500M_BASE"] = {
        "bounds": mesh_bounds([terrain]),
        "vertices": len(terrain.data.vertices),
        "uv_layers": [layer.name for layer in terrain.data.uv_layers],
        "upward_world_faces": sum(
            (terrain.matrix_world @ terrain.data.vertices[poly.vertices[1]].co
             - terrain.matrix_world @ terrain.data.vertices[poly.vertices[0]].co).cross(
                terrain.matrix_world @ terrain.data.vertices[poly.vertices[2]].co
                - terrain.matrix_world @ terrain.data.vertices[poly.vertices[0]].co
            ).z > 0
            for poly in terrain.data.polygons if len(poly.vertices) >= 3
        ),
        "polygon_count": len(terrain.data.polygons),
    }
    return result


def glb_terrain_material():
    with GLB.open("rb") as source:
        magic, version, length = struct.unpack("<4sII", source.read(12))
        json_length, chunk_type = struct.unpack("<I4s", source.read(8))
        if magic != b"glTF" or version != 2 or chunk_type != b"JSON" or length != GLB.stat().st_size:
            raise RuntimeError("Invalid GLB header")
        gltf = json.loads(source.read(json_length))
    node = next((node for node in gltf["nodes"] if node.get("name") == "TERRAIN_500M_BASE"), None)
    if node is None or "mesh" not in node:
        raise RuntimeError("Terrain node has no mesh in GLB")
    primitive = gltf["meshes"][node["mesh"]]["primitives"][0]
    material = gltf["materials"][primitive["material"]]
    pbr = material.get("pbrMetallicRoughness", {})
    color = pbr.get("baseColorTexture")
    normal = material.get("normalTexture")
    if color is None or normal is None:
        raise RuntimeError("GLB terrain is missing base-color or normal texture")
    images = []
    for texture in (color, normal):
        texture_info = gltf["textures"][texture["index"]]
        image = gltf["images"][texture_info["source"]]
        if "bufferView" not in image:
            raise RuntimeError("Terrain image is not embedded")
        images.append({"name": image.get("name"), "mimeType": image.get("mimeType")})
    return {
        "material": material.get("name"),
        "base_color_texture": color,
        "normal_texture": normal,
        "embedded_images": images,
        "roughness_factor": pbr.get("roughnessFactor", 1.0),
        "uv_attributes": [name for name in primitive["attributes"] if name.startswith("TEXCOORD_")],
    }


def max_delta(first, second):
    result = max(abs(first[side][axis] - second[side][axis])
                 for side in range(2) for axis in range(3))
    if not math.isfinite(result):
        raise RuntimeError("Non-finite bounds delta")
    return result


def validate():
    if REPORT.exists():
        raise FileExistsError(REPORT)
    for path in (BASELINE, BLEND, GLB):
        if not path.is_file():
            raise FileNotFoundError(path)
    material = glb_terrain_material()
    bpy.ops.wm.open_mainfile(filepath=str(BASELINE))
    baseline = scene_snapshot(True)
    bpy.ops.wm.open_mainfile(filepath=str(BLEND))
    working = scene_snapshot(True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(GLB)):
        raise RuntimeError("GLB import failed")
    imported = scene_snapshot(False)
    unchanged = {
        name: baseline[name]["digest"] == working[name]["digest"]
        for name in (*NAMES, *GROUPS)
    }
    reimport_deltas = {
        name: max_delta(working[name]["bounds"], imported[name]["bounds"])
        for name in (*NAMES, *GROUPS, "TERRAIN_500M_BASE")
    }
    top_spreads = {name: working[name]["top_vertex_spread_m"] for name in NAMES}
    report = {
        "status": "NEEDS_REVIEW",
        "blender_version": bpy.app.version_string,
        "baseline_reopened": True, "working_reopened": True, "glb_reimported_into_empty_scene": True,
        "unchanged_surface_and_building_mesh_digests": unchanged,
        "all_digests_match": all(unchanged.values()),
        "reimport_max_bounds_delta_m": reimport_deltas,
        "all_reimport_bounds_within_5mm": all(delta <= 0.005 for delta in reimport_deltas.values()),
        "operational_top_vertex_spread_m": top_spreads,
        "terrain_material": material,
        "working_terrain": working["TERRAIN_500M_BASE"],
        "reimported_terrain": imported["TERRAIN_500M_BASE"],
        "limitations": [
            "Bounding-box comparisons do not prove full GLB geometry or material equivalence.",
            "Visual comparison and complete clearance and ground-contact verification remain pending.",
        ],
    }
    with REPORT.open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 REIMPORT CHECK SAVED: {REPORT}")


if __name__ == "__main__":
    try:
        validate()
    except Exception as error:
        print(f"MAPS PHASE 2 REIMPORT CHECK FAILED: {error}")
        traceback.print_exc()
        raise
