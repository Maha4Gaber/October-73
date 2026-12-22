import hashlib
import json
import math
import runpy
import shutil
import struct
import traceback
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Layout_Baseline_v4.blend"
WORKING = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase2_Road_Correction_Working_v6.glb"
BUILD_REPORT = ROOT / "Tests" / "maps_phase2_road_correction_build_v6.json"
OUTPUTS = {
    name: ROOT / "Tests" / f"maps_phase2_{name}.json"
    for name in ("road_network_validation_corrected", "road_foundation_collision_validation",
                 "apron_connection_validation", "road_junction_validation", "building_access_validation")
}
ROAD = "MAPS_PHASE2_CORRECTED_SERVICE_ROADS"
PROTECTED = ("RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M", "TERRAIN_500M_BASE",
             "FAYID_500_ORIGINAL_BUILDINGS", "FAYID_500_ORIGINAL_FUEL", "PH4_GATE-01_GATE")
ENTRIES = {
    "administration_south": "ADMIN-01-ENTRANCE-LOWER-STEP",
    "hangar_personnel": "HANGAR-01-SIDE-ENTRY-ROAD-CONNECTOR",
    "hangar_aircraft": "HANGAR-01-DOOR-THRESHOLD",
    "workshop": "WORKSHOP-01-SERVICE-DOOR",
    "workshop_service_apron": "WORKSHOP-01-SERVICE-APRON",
    "store": "STORE-01-DOUBLE-METAL-SERVICE-DOOR",
    "store_loading_pad": "STORE-01-LOADING-PAD",
    "clinic": "CLINIC-01-ENTRY-LANDING",
    "barracks": "BARRACK-01-PERSONNEL-PATH-CONNECTOR",
    "mess": "MESS-01-ENTRY-APRON",
    "control": "CONTROL-01-ENTRY-STEP",
    "communications": "COMMS-01-ENTRY-STEP",
    "gate_guard": "GUARD-01-ENTRY-STEP",
}


def mesh_objects(obj):
    return [child for child in (obj, *obj.children_recursive) if child.type == "MESH"]


def digest_objects(objects):
    digest = hashlib.sha256()
    for obj in sorted(objects, key=lambda value: value.name):
        digest.update(obj.name.encode())
        for vertex in obj.data.vertices:
            p = obj.matrix_world @ vertex.co
            digest.update(struct.pack("<ddd", *(round(value, 6) for value in p)))
        for polygon in obj.data.polygons:
            digest.update(struct.pack("<I", len(polygon.vertices)))
            for index in polygon.vertices:
                digest.update(struct.pack("<I", index))
    return digest.hexdigest()


def snapshot():
    bpy.context.view_layer.update()
    result = {}
    for name in PROTECTED:
        obj = bpy.context.scene.objects.get(name)
        if obj is None:
            raise RuntimeError(f"Missing protected object {name}")
        meshes = mesh_objects(obj)
        result[name] = {"geometry_sha256": digest_objects(meshes), "mesh_count": len(meshes)}
    return result


def triangles(obj):
    obj.data.calc_loop_triangles()
    vertices = [obj.matrix_world @ v.co for v in obj.data.vertices]
    return vertices, [tuple(tri.vertices) for tri in obj.data.loop_triangles]


def bvh(obj):
    vertices, faces = triangles(obj)
    return BVHTree.FromPolygons(vertices, faces, all_triangles=True, epsilon=0)


def bounds(obj):
    vertices = [obj.matrix_world @ v.co for v in obj.data.vertices]
    return [[min(p[i] for p in vertices) for i in range(3)],
            [max(p[i] for p in vertices) for i in range(3)]]


def projected_area(road_vertices, road_faces, obj, math_helpers):
    target_bounds = bounds(obj)
    target = math_helpers["projected_triangles"](obj)
    total = 0.0
    for face in road_faces:
        points = [road_vertices[i] for i in face]
        if (max(p.x for p in points) < target_bounds[0][0]
                or min(p.x for p in points) > target_bounds[1][0]
                or max(p.y for p in points) < target_bounds[0][1]
                or min(p.y for p in points) > target_bounds[1][1]):
            continue
        triangle = [(p.x, p.y) for p in points]
        if math_helpers["cross"](*triangle) < 0:
            triangle.reverse()
        total += sum(math_helpers["intersection_area"](triangle, other) for other in target)
    return total


def relation(road_tree, road_vertices, road_faces, obj, helpers):
    box = bounds(obj)
    overlap = projected_area(road_vertices, road_faces, obj, helpers)
    return {
        "target": obj.name, "target_bounds_xyz_m": box,
        "road_to_target_bvh_triangle_pairs": len(road_tree.overlap(bvh(obj))),
        "upward_xy_projected_intersection_area_m2": overlap,
        "nearest_target_vertex_to_road": nearest_from_vertices(road_tree, obj),
        "note": "BVH detects surface crossings; projected intersection also detects possible containment.",
    }


def nearest_from_vertices(road_tree, obj):
    nearest = None
    for mesh in mesh_objects(obj):
        for vertex in mesh.data.vertices:
            point = mesh.matrix_world @ vertex.co
            location, _, _, distance = road_tree.find_nearest(point)
            if location is not None and (nearest is None or distance < nearest["distance_m"]):
                nearest = {
                    "distance_m": distance, "entry_vertex_xyz_m": list(point),
                    "nearest_road_xyz_m": list(location),
                    "horizontal_distance_m": math.hypot(location.x - point.x, location.y - point.y),
                    "height_difference_m": location.z - point.z,
                }
    if nearest is None:
        raise RuntimeError(f"No road near {obj.name}")
    return nearest


def terrain_clearance(terrain, road_vertices, road_faces, vertex_indices=None):
    inverse = terrain.matrix_world.inverted()
    direction = inverse.to_3x3() @ Vector((0, 0, -1))
    minimum, maximum = float("inf"), float("-inf")
    below, missed = 0, 0
    samples = ([road_vertices[index] for index in sorted(vertex_indices)]
               if vertex_indices is not None else list(road_vertices))
    samples.extend(sum((road_vertices[i] for i in face), Vector()) / 3 for face in road_faces)
    for point in samples:
        x = max(-249.9999, min(249.9999, point.x))
        y = max(-249.9999, min(249.9999, point.y))
        hit, local, _, _ = terrain.ray_cast(inverse @ Vector((x, y, 1000)), direction)
        if not hit:
            missed += 1
            continue
        difference = point.z - (terrain.matrix_world @ local).z
        minimum, maximum = min(minimum, difference), max(maximum, difference)
        below += difference < -0.005
    if missed or not math.isfinite(minimum):
        raise RuntimeError(f"Road ground samples missing: {missed}")
    return {"method": "Vertical terrain ray at supplied road vertices and triangle centroids",
            "samples": len(samples), "minimum_road_minus_terrain_m": minimum,
            "maximum_road_minus_terrain_m": maximum, "samples_below_terrain_over_5mm": below,
            "missed_rays": missed}


def glb_check():
    with GLB.open("rb") as file:
        magic, version, length = struct.unpack("<4sII", file.read(12))
        json_length, chunk = struct.unpack("<I4s", file.read(8))
        if magic != b"glTF" or version != 2 or length != GLB.stat().st_size or chunk != b"JSON":
            raise RuntimeError("Invalid GLB header")
        gltf = json.loads(file.read(json_length))
    terrain = next(node for node in gltf["nodes"] if node.get("name") == "TERRAIN_500M_BASE")
    primitive = gltf["meshes"][terrain["mesh"]]["primitives"][0]
    material = gltf["materials"][primitive["material"]]
    color = material.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    normal = material.get("normalTexture")
    if color is None or normal is None:
        raise RuntimeError("Terrain base color or normal texture missing from GLB")
    road_node = next(node for node in gltf["nodes"] if node.get("name") == ROAD)
    road_primitive = gltf["meshes"][road_node["mesh"]]["primitives"][0]
    road_material = gltf["materials"][road_primitive["material"]]
    road_texture = road_material.get("pbrMetallicRoughness", {}).get("baseColorTexture")
    if road_texture is None or "TEXCOORD_0" not in road_primitive["attributes"]:
        raise RuntimeError("Road base-color texture or UVs missing from GLB")
    road_image = gltf["images"][gltf["textures"][road_texture["index"]]["source"]]
    if "bufferView" not in road_image:
        raise RuntimeError("Road texture is not embedded in GLB")
    return {"glb_valid_header": True, "terrain_base_color_texture": True, "terrain_normal_texture": True,
            "road_node_present": True, "road_base_color_embedded": True,
            "road_image_name": road_image.get("name")}


def run():
    for path in (SOURCE, WORKING, GLB, BUILD_REPORT):
        if not path.is_file():
            raise FileNotFoundError(path)
    for path in OUTPUTS.values():
        if path.exists():
            existing = json.loads(path.read_text(encoding="utf-8"))
            if not existing.get("working_blend", "").endswith("Road_Correction_Working_v5.blend"):
                raise FileExistsError(f"Refusing to replace non-v5 report: {path}")
            archive = path.with_name(path.stem + "_candidate_v5.json")
            if archive.exists():
                raise FileExistsError(archive)
    helpers = runpy.run_path(str(ROOT / "Blender" / "audit_maps_phase2_layout_geometry.py"))
    build = json.loads(BUILD_REPORT.read_text(encoding="utf-8"))
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    before = snapshot()
    bpy.ops.wm.open_mainfile(filepath=str(WORKING))
    after = snapshot()
    scene = bpy.context.scene
    road = scene.objects[ROAD]
    uv = road.data.uv_layers.get("GLTF_SurfaceBake")
    if uv is None:
        raise RuntimeError("Road bake UV layer is missing")
    road_uv_bounds = [[min(loop.uv[i] for loop in uv.data) for i in range(2)],
                      [max(loop.uv[i] for loop in uv.data) for i in range(2)]]
    if not (0.008 - 1e-6 <= road_uv_bounds[0][0] <= road_uv_bounds[1][0] <= 0.068 + 1e-6
            and 0.01 - 1e-6 <= road_uv_bounds[0][1] <= road_uv_bounds[1][1] <= 0.99 + 1e-6):
        raise RuntimeError(f"Road UVs exceed the verified baked image island: {road_uv_bounds}")
    road_vertices, all_road_faces = triangles(road)
    road_faces = [face for face in all_road_faces
                  if (road_vertices[face[1]] - road_vertices[face[0]]).cross(
                      road_vertices[face[2]] - road_vertices[face[0]]).z > 1e-8]
    top_indices = {index for face in road_faces for index in face}
    top_vertices = [road_vertices[index] for index in sorted(top_indices)]
    bottom_vertices = [point for index, point in enumerate(road_vertices) if index not in top_indices]
    if not bottom_vertices:
        raise RuntimeError("Road grounding skirt is missing")
    road_tree = bvh(road)
    top_tree = BVHTree.FromPolygons(road_vertices, road_faces, all_triangles=True, epsilon=0)
    buildings = scene.objects["FAYID_500_ORIGINAL_BUILDINGS"]
    foundations = [obj for obj in buildings.children_recursive
                   if obj.type == "MESH" and "FOUNDATION" in obj.name.upper()]
    collisions = [relation(road_tree, road_vertices, road_faces, obj, helpers) for obj in foundations]
    airport = {name: relation(road_tree, road_vertices, road_faces, scene.objects[name], helpers)
               for name in ("RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")}
    accesses = {}
    for name, object_name in ENTRIES.items():
        obj = scene.objects.get(object_name)
        if obj is None or not mesh_objects(obj):
            raise RuntimeError(f"Entry mesh missing: {object_name}")
        accesses[name] = {"entry_mesh": object_name, **nearest_from_vertices(road_tree, obj)}
    for label, object_name, use_top in (
        ("administration_transition_center", "ADMIN-01-ENTRANCE-LOWER-STEP", False),
        ("hangar_transition_center", "HANGAR-01-SIDE-ENTRY-ROAD-CONNECTOR", True),
    ):
        box = bounds(scene.objects[object_name])
        point = Vector(((box[0][0] + box[1][0]) / 2, box[0][1],
                        box[1][2] if use_top else box[0][2] + 0.02))
        closest, _, _, distance = road_tree.find_nearest(point)
        if closest is None:
            raise RuntimeError(f"No road near {label}")
        accesses[label] = {"entry_mesh": object_name, "tested_xyz_m": list(point),
                           "nearest_road_xyz_m": list(closest), "distance_m": distance}
    obstructions = {}
    for name in ("PH4_PERIMETER_FENCE_NORTH", "PH4_GATE-01_GATE", "PH4_PERIMETER_POST_-85",
                 "PH5_SERVICE_TROLLEY_5", "PH3_DEBRIS_SERVICE_EDGE"):
        obj = scene.objects.get(name)
        if obj is None:
            raise RuntimeError(f"Missing gate or service object: {name}")
        obstructions[name] = relation(road_tree, road_vertices, road_faces, obj, helpers)
    subgrade_hits = len(top_tree.overlap(bvh(scene.objects["SOIL_APRON_SUBGRADE"])))
    terrain = terrain_clearance(scene.objects["TERRAIN_500M_BASE"], road_vertices, road_faces, top_indices)
    terrain["method"] = "Vertical terrain rays at every top-surface vertex and triangle centroid"
    skirt = terrain_clearance(scene.objects["TERRAIN_500M_BASE"], bottom_vertices, [])
    skirt["method"] = "Vertical terrain rays at every skirt-bottom vertex"
    apron_top = bounds(scene.objects["APRON_140M_70M"])[1][2]
    apron_hits = road_tree.overlap(bvh(scene.objects["APRON_140M_70M"]))
    shared_boundary_hits = 0
    for road_index, _ in apron_hits:
        points = [road_vertices[index] for index in all_road_faces[road_index]]
        if (all(point.x >= 15 - 1e-5 for point in points)
                and any(abs(point.x - 15) < 1e-5 for point in points)) or (
                all(point.y <= 90 + 1e-5 for point in points)
                and any(abs(point.y - 90) < 1e-5 for point in points)):
            shared_boundary_hits += 1
    apron_edge = {
        "south_edge": [p for p in top_vertices if abs(p.y - 90) < 0.0001 and -125 <= p.x <= 15],
        "east_edge": [p for p in top_vertices if abs(p.x - 15) < 0.0001 and 90 <= p.y <= 160],
    }
    edges = {
        name: {"vertices": len(points),
               "max_abs_height_difference_m": max((abs(p.z - apron_top) for p in points), default=None),
               "span_m": [min((p.x if name == "south_edge" else p.y) for p in points),
                          max((p.x if name == "south_edge" else p.y) for p in points)] if points else None}
        for name, points in apron_edge.items()
    }
    saved_road_bounds = bounds(road)
    saved_vertex_count = len(road_vertices)
    glb = glb_check()
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(GLB)):
        raise RuntimeError("Clean GLB import failed")
    imported = bpy.context.scene.objects.get(ROAD)
    if imported is None or imported.type != "MESH":
        raise RuntimeError("Road missing after GLB reimport")
    bpy.context.view_layer.update()
    imported_bounds = bounds(imported)
    glb.update({"clean_blender_import": True, "road_vertices": len(imported.data.vertices),
                "road_uv_layers": len(imported.data.uv_layers),
                "road_bounds_max_delta_m": max(abs(saved_road_bounds[a][b] - imported_bounds[a][b])
                                               for a in range(2) for b in range(3))})
    common = {"status": "IN_PROGRESS", "working_blend": str(WORKING.relative_to(ROOT)),
              "working_glb": str(GLB.relative_to(ROOT))}
    output = {
        "road_network_validation_corrected": {
            **common, "unchanged_protected_geometry": {n: before[n] == after[n] for n in PROTECTED},
            "network_mesh_vertices": saved_vertex_count, "network_mesh_triangles": len(road_faces),
            "road_baked_uv_bounds": road_uv_bounds,
            "ground_clearance": terrain, "skirt_ground_clearance": skirt,
            "operational_surface_relations": airport, "gate_and_service_prop_relations": obstructions,
            "glb_reimport": glb,
            "limitations": ["Geometry digests do not verify materials or visual appearance.",
                            "Ground heights are sampled at all surface and skirt vertices and top-face centroids, not continuously.",
                            "Turns, traffic clearance, and overall visual coherence remain to be reviewed."],
        },
        "road_foundation_collision_validation": {
            **common, "method": "Complete road and foundation triangle surface BVH plus full upward XY triangle intersection.",
            "foundations": collisions,
            "limitations": ["BVH alone cannot detect containment; XY projection provides a separate conservative test.",
                            "Building parts without FOUNDATION in their names are not covered here."],
        },
        "apron_connection_validation": {
            **common, "apron_relation": airport["APRON_140M_70M"], "apron_boundary": edges,
            "bvh_hit_triangles_on_shared_boundary": shared_boundary_hits,
            "bvh_hit_triangles_not_classified_as_boundary": len(apron_hits) - shared_boundary_hits,
            "road_top_vs_apron_subgrade_bvh_pairs": subgrade_hits,
            "existing_hangar_aircraft_connector": "Preserved as original building geometry; not redesigned.",
            "limitations": ["Vertex edge contact is not a visual or vehicle-clearance inspection.",
                            "Original aircraft connector geometry and vertical discontinuity remain unchanged."],
        },
        "road_junction_validation": {
            **common, "construction": "A single welded raster surface replaces the seven old road meshes.",
            "components_on_construction_grid": build["components"],
            "old_overlapping_roads_replaced": build["replaced_road_objects"],
            "limitations": ["Connectivity reflects edge-sharing grid cells; turning radius and edge quality require visual review.",
                            "No statement about unrelated legacy pavement overlaps is implied."],
        },
        "building_access_validation": {
            **common, "method": "Nearest road surface to vertices of identified entrance meshes.",
            "entries": accesses,
            "limitations": ["Vertex-based distances are not exact mesh-to-mesh distances or a traversability test.",
                            "Some short approach gaps remain by design and require visual and pedestrian-access review.",
                            "The existing closed gate remains a physical barrier; no interactive gate is implemented.",
                            "Aircraft use the preserved original apron connector, not the new service-road route.",
                            "Remote guard posts and water do not have a verified entry mesh in this test."],
        },
    }
    for name, report in output.items():
        path = OUTPUTS[name]
        if path.exists():
            archive = path.with_name(path.stem + "_candidate_v5.json")
            with path.open("rb") as source, archive.open("xb") as target:
                shutil.copyfileobj(source, target)
        with path.open("w", encoding="utf-8") as file:
            json.dump(report, file, indent=2, allow_nan=False)
        print(f"ROAD VALIDATION SAVED: {path}")


if __name__ == "__main__":
    try:
        run()
    except Exception as error:
        print(f"ROAD VALIDATION FAILED: {error}")
        traceback.print_exc()
        raise
