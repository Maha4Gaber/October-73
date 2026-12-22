"""Build an isolated ground revision from the protected Phase 2 baseline."""

import hashlib
import json
import math
import sys
from pathlib import Path

import bmesh
import bpy
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

sys.path.insert(0, str(Path(__file__).resolve().parent))
from inspect_maps_phase3_ground import ground, world_tree


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase3_Baseline_v7.blend"
OUTPUT = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase3_Ground_Revision_v4.glb"
REPORT = ROOT / "Tests" / "maps_phase3_ground_revision_v4_build.json"
AUDITS = (
    ROOT / "Tests" / "maps_phase3_track_route_candidates.json",
    ROOT / "Tests" / "maps_phase3_track_route_candidates_2.json",
)
SOURCE_HASH = "3b1eab22239ae57b0a0046b5867f56c494351ebd9beb3f6aab805cf4a81abd8f"
PATHS = [
    [(-222, -35), (-205, -14), (-190, 10), (-177, 33)],
    [(-165, -205), (-160, -190), (-151, -178), (-142, -162)],
    [(-240, 80), (-230, 89), (-219, 100), (-207, 111)],
]
EROSION = [(205, -165), (216, -151), (225, -137), (233, -120)]


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def noise(size, cells, rng):
    grid = rng.random((cells, cells), dtype=np.float32)
    axis = np.arange(size, dtype=np.float32) * cells / size
    index = np.floor(axis).astype(np.int32)
    t = axis - index
    t = t * t * (3 - 2 * t)
    lo, hi = index % cells, (index + 1) % cells
    a = grid[lo[:, None], lo[None, :]]
    b = grid[lo[:, None], hi[None, :]]
    c = grid[hi[:, None], lo[None, :]]
    d = grid[hi[:, None], hi[None, :]]
    return (a * (1 - t[None, :]) + b * t[None, :]) * (1 - t[:, None]) + (
        c * (1 - t[None, :]) + d * t[None, :]
    ) * t[:, None]


def image(name, pixels, color_space):
    height, width = pixels.shape[:2]
    result = bpy.data.images.new(name, width=width, height=height, alpha=True)
    result.colorspace_settings.name = color_space
    result.pixels.foreach_set(pixels.astype(np.float32).ravel())
    result.pack()
    return result


def path_location(x, y, path):
    best_distance = float("inf")
    signed = 0
    progress = 0
    lengths = [math.dist(a, b) for a, b in zip(path, path[1:])]
    total = sum(lengths)
    offset = 0.0
    for (a, b), length in zip(zip(path, path[1:]), lengths):
        dx, dy = b[0] - a[0], b[1] - a[1]
        t = max(0.0, min(1.0, ((x - a[0]) * dx + (y - a[1]) * dy) / (length * length)))
        px, py = a[0] + t * dx, a[1] + t * dy
        distance = math.hypot(x - px, y - py)
        if distance < best_distance:
            best_distance = distance
            signed = ((x - px) * -dy + (y - py) * dx) / length
            progress = (offset + t * length) / total
        offset += length
    return best_distance, signed, progress


def field(x, y, path):
    best_distance, signed, progress = path_location(x, y, path)
    if best_distance > 2.5:
        return 0.0
    fade = min(1.0, progress * 8, (1 - progress) * 8)
    fade *= 0.78 + 0.22 * math.sin(progress * 19 + path[0][0] * 0.07)
    deviation = abs(abs(signed) - (0.88 + 0.03 * math.sin(progress * 11)))
    hollow = math.exp(-((deviation / 0.23) ** 2))
    ridge = math.exp(-(((deviation - 0.33) / 0.19) ** 2))
    return fade * (-0.075 * hollow + 0.022 * ridge)


def erosion_field(x, y, path):
    distance, cross, t = path_location(x, y, path)
    if not 0 < t < 1:
        return 0.0
    if distance > 3.2:
        return 0.0
    cross -= 0.65 * math.sin(t * 11) + 0.25 * math.sin(t * 27)
    if abs(cross) > 2.2:
        return 0.0
    fade = min(1.0, t * 7, (1 - t) * 7)
    return fade * (-0.025 * math.exp(-((cross / 0.65) ** 2))
                   + 0.008 * math.exp(-(((abs(cross) - 1.15) / 0.35) ** 2)))


def road_proximity(size):
    road = bpy.context.scene.objects.get("MAPS_PHASE2_CORRECTED_SERVICE_ROADS")
    if road is None or road.type != "MESH":
        raise RuntimeError("Missing corrected service roads")
    tree = KDTree(len(road.data.vertices))
    for index, vertex in enumerate(road.data.vertices):
        point = road.matrix_world @ vertex.co
        tree.insert(Vector((point.x, point.y, 0)), index)
    tree.balance()
    grid_size = 256
    distances = np.empty((grid_size, grid_size), dtype=np.float32)
    for iy in range(grid_size):
        y = (iy + 0.5) * 500 / grid_size - 250
        for ix in range(grid_size):
            x = (ix + 0.5) * 500 / grid_size - 250
            distances[iy, ix] = tree.find(Vector((x, y, 0)))[2]
    axis = (np.arange(size, dtype=np.float32) + 0.5) * grid_size / size - 0.5
    lo = np.clip(np.floor(axis).astype(np.int32), 0, grid_size - 1)
    hi = np.clip(lo + 1, 0, grid_size - 1)
    weight = np.clip(axis - np.floor(axis), 0, 1)
    horizontal = distances[:, lo] * (1 - weight) + distances[:, hi] * weight
    interpolated = horizontal[lo, :] * (1 - weight[:, None]) + horizontal[hi, :] * weight[:, None]
    return np.clip((18 - interpolated) / 15, 0, 1)


def make_material(terrain):
    uv = terrain.data.uv_layers.active
    if uv is None:
        raise RuntimeError("Terrain UV layer is missing")
    for index in range(0, len(terrain.data.loops), max(1, len(terrain.data.loops) // 100)):
        loop = terrain.data.loops[index]
        position = terrain.matrix_world @ terrain.data.vertices[loop.vertex_index].co
        mapped = uv.data[index].uv
        if abs(mapped.x - (position.x + 250) / 500) > 0.0001 or abs(mapped.y - (position.y + 250) / 500) > 0.0001:
            raise RuntimeError("Terrain UV coordinates do not match world-space mapping")
    original = terrain.data.materials[0]
    if original.name != "MAT_MAPS_PHASE2_DESERT":
        raise RuntimeError("Unexpected baseline material")
    source = original.node_tree.nodes["Image Texture"].image
    pixels = np.empty(source.size[0] * source.size[1] * 4, dtype=np.float32)
    source.pixels.foreach_get(pixels)
    palette = pixels.reshape(-1, 4)[:, :3].mean(axis=0)
    rng = np.random.default_rng(197303)
    size = 2048
    broad = (noise(size, 3, rng) - 0.5) * 0.090
    medium = (noise(size, 9, rng) - 0.5) * 0.050
    fine = (noise(size, 37, rng) - 0.5) * 0.020
    grains = (rng.random((size, size), dtype=np.float32) - 0.5) * 0.006
    variation = broad + medium + fine + grains
    pale = np.clip((noise(size, 5, rng) - 0.42) * 1.6, 0, 0.65)
    soil = road_proximity(size) * np.clip(noise(size, 13, rng) * 1.4, 0, 1)
    rgba = np.ones((size, size, 4), dtype=np.float32)
    for channel in range(3):
        rgba[:, :, channel] = np.clip(palette[channel] + variation
                                       + pale * (0.035, 0.034, 0.026)[channel]
                                       - soil * (0.052, 0.045, 0.027)[channel], 0, 1)

    # Localized tracks are baked at map scale as well as deformed in the mesh.
    for path in PATHS:
        x0 = max(0, int((min(p[0] for p in path) - 3 + 250) / 500 * size))
        x1 = min(size, int((max(p[0] for p in path) + 3 + 250) / 500 * size) + 1)
        y0 = max(0, int((min(p[1] for p in path) - 3 + 250) / 500 * size))
        y1 = min(size, int((max(p[1] for p in path) + 3 + 250) / 500 * size) + 1)
        for iy in range(y0, y1):
            y = (iy + 0.5) * 500 / size - 250
            for ix in range(x0, x1):
                x = (ix + 0.5) * 500 / size - 250
                depression = min(0, field(x, y, path))
                rgba[iy, ix, :3] += depression * 0.7
    rgba[:, :, :3] = np.clip(rgba[:, :, :3], 0, 1)
    color = image("MapsPhase3_Revision_BaseColor", rgba, "sRGB")

    nsize = 2048
    micro = (noise(nsize, 51, rng) - 0.5) * 0.25
    micro += (noise(nsize, 171, rng) - 0.5) * 0.16
    micro += (rng.random((nsize, nsize), dtype=np.float32) - 0.5) * 0.11
    axis = np.arange(nsize, dtype=np.float32) / nsize
    x, y = np.meshgrid(axis, axis)
    warp = (noise(nsize, 7, rng) - 0.5) * 1.6
    strength = 0.1 + 0.11 * noise(nsize, 5, rng)
    micro += strength * np.sin(2 * np.pi * (21 * x + 7 * y) + warp)
    sx = 5 * (np.roll(micro, -1, 1) - np.roll(micro, 1, 1))
    sy = 5 * (np.roll(micro, -1, 0) - np.roll(micro, 1, 0))
    length = np.sqrt(1 + sx * sx + sy * sy)
    normals = np.ones((nsize, nsize, 4), dtype=np.float32)
    normals[:, :, 0] = 0.5 - 0.5 * sx / length
    normals[:, :, 1] = 0.5 - 0.5 * sy / length
    normals[:, :, 2] = 0.5 + 0.5 / length
    normal = image("MapsPhase3_Revision_Normal", normals, "Non-Color")
    material = original.copy()
    material.name = "MAT_MAPS_PHASE3_GROUND_REVISION_V4"
    material.node_tree.nodes["Image Texture"].image = color
    material.node_tree.nodes["Image Texture.001"].image = normal
    material.node_tree.nodes["Mapping"].inputs["Scale"].default_value = (8, 8, 1)
    rough = np.ones((size, size, 4), dtype=np.float32)
    rough[:, :, :3] = np.clip(0.92 + pale[:, :, None] * 0.025 - soil[:, :, None] * 0.055, 0, 1)
    rough_image = image("MapsPhase3_Revision_Roughness", rough, "Non-Color")
    rough_node = material.node_tree.nodes.new("ShaderNodeTexImage")
    rough_node.image = rough_image
    material.node_tree.links.new(material.node_tree.nodes["UV Map"].outputs["UV"], rough_node.inputs["Vector"])
    material.node_tree.links.new(rough_node.outputs["Color"], material.node_tree.nodes["Principled BSDF"].inputs["Roughness"])
    terrain.data.materials[0] = material
    return palette.tolist()


def deform_tracks(terrain):
    mesh = bmesh.new()
    try:
        mesh.from_mesh(terrain.data)
        selected_faces = []
        for face in mesh.faces:
            center = terrain.matrix_world @ face.calc_center_median()
            if any(field(center.x, center.y, path) != 0 for path in PATHS) or erosion_field(center.x, center.y, EROSION) != 0:
                selected_faces.append(face)
        edges = {edge for face in selected_faces for edge in face.edges}
        if not edges:
            raise RuntimeError("No terrain faces selected for tracks")
        bmesh.ops.subdivide_edges(mesh, edges=list(edges), cuts=7, use_grid_fill=True)
        moved = 0
        low, high = 0.0, 0.0
        for vert in mesh.verts:
            world = terrain.matrix_world @ vert.co
            delta = sum(field(world.x, world.y, path) for path in PATHS) + erosion_field(world.x, world.y, EROSION)
            if abs(delta) > 0.00001:
                vert.co.z += delta
                moved += 1
                low, high = min(low, delta), max(high, delta)
        if not moved:
            raise RuntimeError("No track vertices displaced")
        bmesh.ops.recalc_face_normals(mesh, faces=list(mesh.faces))
        mesh.to_mesh(terrain.data)
        terrain.data.update()
        return {"source_faces_selected": len(selected_faces), "vertices_moved": moved,
                "minimum_delta_m": low, "maximum_delta_m": high}
    finally:
        mesh.free()


def correct_floating_rocks(terrain):
    depsgraph = bpy.context.evaluated_depsgraph_get()
    protected = [obj for obj in bpy.context.scene.objects if obj.type == "MESH" and
                 any(k in obj.name.upper() for k in ("ROAD", "RUNWAY", "TAXIWAY", "APRON", "FOUNDATION"))]
    trees = {}
    corrected, skipped = [], []
    for obj in bpy.context.scene.objects:
        if obj.type != "MESH" or not (obj.name.startswith("ROCK_") or obj.name.startswith("PH5_DESERT_ROCK_")):
            continue
        vertices = [obj.matrix_world @ vertex.co for vertex in obj.data.vertices]
        gaps = [p.z - ground(terrain, p.x, p.y) for p in vertices]
        minimum = min(gaps)
        if minimum <= 0.08:
            if max(gaps) < 0:
                skipped.append({"object": obj.name, "reason": "entire mesh below terrain; inspect before raising"})
            continue
        point = min(vertices, key=lambda p: p.z - ground(terrain, p.x, p.y))
        blocked = False
        for surface in protected:
            corners = [surface.matrix_world @ Vector(c) for c in surface.bound_box]
            if not (min(p.x for p in corners) <= point.x <= max(p.x for p in corners)
                    and min(p.y for p in corners) <= point.y <= max(p.y for p in corners)):
                continue
            if surface.name not in trees:
                trees[surface.name] = world_tree(surface, depsgraph)
            hit = trees[surface.name].ray_cast(Vector((point.x, point.y, 1000)), Vector((0, 0, -1)), 2000)
            if hit[0] is not None and hit[0].z > ground(terrain, point.x, point.y) + 0.02:
                blocked = True
                break
        if blocked:
            skipped.append({"object": obj.name, "reason": "protected surface above terrain"})
            continue
        obj.location.z -= minimum + 0.015
        corrected.append({"object": obj.name, "vertical_change_m": -(minimum + 0.015)})
    return corrected, skipped


def build():
    if not SOURCE.is_file() or digest(SOURCE) != SOURCE_HASH:
        raise RuntimeError("Source missing or checksum mismatch")
    for path in (OUTPUT, GLB, REPORT):
        if path.exists():
            raise FileExistsError(path)
    audited = {}
    for path in AUDITS:
        for route in json.loads(path.read_text(encoding="utf-8"))["paths"]:
            audited[tuple(tuple(p) for p in route["points_xy_m"])] = route["blockers_within_5m"]
    if any(tuple(path) not in audited or audited[tuple(path)] for path in [*PATHS, EROSION]):
        raise RuntimeError("A track path has no clear 5 m inspection result")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    terrain = bpy.context.scene.objects["TERRAIN_500M_BASE"]
    bpy.context.view_layer.update()
    palette = make_material(terrain)
    track = deform_tracks(terrain)
    bpy.context.view_layer.update()
    corrected, skipped = correct_floating_rocks(terrain)
    bpy.context.view_layer.update()
    if "FINISHED" not in bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT), copy=True):
        raise RuntimeError("Blender save failed")
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    if "FINISHED" not in bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True):
        raise RuntimeError("GLB export failed")
    result = {"status": "IN_PROGRESS", "source_sha256": SOURCE_HASH,
              "blend_sha256": digest(OUTPUT), "glb_sha256": digest(GLB),
              "source_mean_linear_color": palette, "track_paths_xy_m": PATHS,
              "erosion_path_xy_m": EROSION,
              "track_deformation": track, "floating_rocks_adjusted": corrected,
              "rocks_for_manual_review": skipped,
              "limitations": ["Candidate needs independent clearance, geometry, material and visual validation.",
                              "Rock vertex gaps do not prove all mesh surface contact.",
                              "Buried rocks, other props and foundation contact need further inspection."]}
    with REPORT.open("x", encoding="utf-8") as file:
        json.dump(result, file, indent=2)
    print("REVISION BUILT", OUTPUT, GLB, REPORT)


if __name__ == "__main__":
    build()
