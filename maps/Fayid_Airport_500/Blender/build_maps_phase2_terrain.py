import hashlib
import json
import math
import random
import traceback
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "Backup" / "Fayid_Airport_500_MapsPhase2_Baseline.blend"
BASELINE = ROOT / "Tests" / "maps_phase2_baseline_inspection.json"
BLEND = ROOT / "Blender" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.blend"
GLB = ROOT / "Exports" / "Fayid_Airport_500_MapsPhase2_Terrain_Working_v4.glb"
ELEVATION = ROOT / "Tests" / "terrain_elevation_validation_v4.json"
GEOMETRY = ROOT / "Tests" / "terrain_geometry_validation_v4.json"
MATERIAL = ROOT / "Tests" / "terrain_material_validation_v4.json"
CLEARANCE = ROOT / "Tests" / "terrain_surface_clearance_validation_v4.json"
SEED = 197312
GRID = 250
REPLACED_TERRAIN = (
    "FORMATION_DUNE_", "DETAIL_DUNE_", "DETAIL_SOIL_TRANSITION_",
    "GRAVEL_PATCH_", "SOIL_PATCH_", "PH5_GRAVEL_PATCH_",
)
SURFACES = ("RUNWAY_440M", "TAXIWAY_18M", "APRON_140M_70M")
ROADS = ("ROAD_", "PH3_SERVICE_ROAD_")


def digest(path):
    checksum = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            checksum.update(chunk)
    return checksum.hexdigest()


def world_bounds(objects):
    corners = [
        obj.matrix_world @ Vector(corner)
        for obj in objects if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    if not corners:
        raise RuntimeError("Cannot determine mesh bounds")
    return (
        min(p.x for p in corners), max(p.x for p in corners),
        min(p.y for p in corners), max(p.y for p in corners),
        min(p.z for p in corners), max(p.z for p in corners),
    )


def ground_at(terrain, x, y):
    inverse = terrain.matrix_world.inverted()
    origin = inverse @ Vector((x, y, 1000))
    direction = inverse.to_3x3() @ Vector((0, 0, -1))
    hit, point, _, _ = terrain.ray_cast(origin, direction)
    if not hit:
        raise RuntimeError(f"No terrain hit at ({x}, {y})")
    return (terrain.matrix_world @ point).z


def zones(scene):
    protected = []
    for obj in scene.objects:
        if (obj.type != "MESH" or obj.parent is not None
                or obj.name == "TERRAIN_500M_BASE"
                or obj.name.startswith(REPLACED_TERRAIN)):
            continue
        x0, x1, y0, y1, _, _ = world_bounds([obj])
        protected.append((x0, x1, y0, y1))
    for name in ("FAYID_500_ORIGINAL_BUILDINGS", "FAYID_500_ORIGINAL_FUEL"):
        root = scene.objects.get(name)
        if root is None:
            raise RuntimeError(f"Missing group {name}")
        groups = root.children if name.endswith("BUILDINGS") else [root]
        for group in groups:
            x0, x1, y0, y1, _, _ = world_bounds(group.children_recursive)
            protected.append((x0, x1, y0, y1))
    return protected


def protection(x, y, rectangles):
    closest = float("inf")
    for x0, x1, y0, y1 in rectangles:
        dx = max(x0 - x, 0, x - x1)
        dy = max(y0 - y, 0, y - y1)
        distance = math.hypot(dx, dy)
        if distance < closest:
            closest = distance
        if closest <= 3:
            return 0.0
    t = min(1.0, max(0.0, (closest - 3.0) / 18.0))
    return t * t * (3 - 2 * t)


def terrain_delta(x, y, waves):
    undulations = sum(
        amplitude * math.sin(x * dx + y * dy + phase)
        for amplitude, dx, dy, phase in waves
    )
    erosion = math.sin((x * 0.04 - y * 0.025) + 1.1 * math.sin(y * 0.015))
    return undulations + 0.28 * erosion


def clear_surfaces(x, y, height, surfaces, foundations):
    foundation_distance = min(
        math.hypot(max(x0 - x, 0, x - x1), max(y0 - y, 0, y - y1))
        for x0, x1, y0, y1 in foundations
    )
    foundation_t = min(1.0, max(0.0, (foundation_distance - 3.0) / 6.0))
    foundation_weight = foundation_t * foundation_t * (3 - 2 * foundation_t)
    for x0, x1, y0, y1, top in surfaces:
        dx = max(x0 - x, 0, x - x1)
        dy = max(y0 - y, 0, y - y1)
        distance = math.hypot(dx, dy)
        t = min(1.0, max(0.0, (distance - 3.0) / 15.0))
        weight = 1.0 - t * t * (3 - 2 * t)
        if distance > 0:
            weight *= foundation_weight
        target = top - 0.05
        if height > target:
            height -= (height - target) * weight
    return height


def image_from_pixels(name, pixels, color_space):
    height, width = pixels.shape[:2]
    image = bpy.data.images.new(name, width=width, height=height, alpha=True)
    image.colorspace_settings.name = color_space
    image.pixels.foreach_set(pixels.astype(np.float32).ravel())
    image.pack()
    return image


def make_material():
    size = 1024
    axis = np.arange(size, dtype=np.float32) / size
    x, y = np.meshgrid(axis, axis)
    rng = np.random.default_rng(SEED)
    broad = (np.sin(x * 13 + y * 9) + np.sin(x * 8 - y * 17 + 1.2)) * 0.5
    medium = (np.sin(x * 47 + np.sin(y * 21)) * np.sin(y * 33 - x * 7))
    grain = rng.normal(0, 0.008, (size, size)).astype(np.float32)
    variation = 0.025 * broad + 0.012 * medium + grain
    gravel = np.clip((np.sin(x * 22 + y * 14) + np.sin(y * 29 - x * 11) - 1.05) * 0.08, 0, 0.075)
    rgba = np.ones((size, size, 4), dtype=np.float32)
    for channel, base in enumerate((0.63, 0.52, 0.36)):
        rgba[:, :, channel] = np.clip(base + variation - gravel * (1 if channel != 2 else 0.5), 0, 1)
    color_image = image_from_pixels("MapsPhase2_Desert_BaseColor", rgba, "sRGB")

    size = 512
    axis = np.arange(size, dtype=np.float32) / size
    x, y = np.meshgrid(axis, axis)
    phase = 2 * np.pi * (9 * x + 3 * y) + 0.8 * np.sin(2 * np.pi * (2 * x - 3 * y))
    grain_height = rng.normal(0, 0.2, (size, size)).astype(np.float32)
    grain_height = (grain_height + np.roll(grain_height, 1, axis=0)
                    + np.roll(grain_height, 1, axis=1)) / 3
    height = 0.38 * np.sin(phase) + grain_height
    slope_x = (np.roll(height, -1, axis=1) - np.roll(height, 1, axis=1)) * 2
    slope_y = (np.roll(height, -1, axis=0) - np.roll(height, 1, axis=0)) * 2
    length = np.sqrt(slope_x * slope_x + slope_y * slope_y + 1)
    normal = np.empty((size, size, 4), dtype=np.float32)
    normal[:, :, 0] = 0.5 - 0.5 * slope_x / length
    normal[:, :, 1] = 0.5 - 0.5 * slope_y / length
    normal[:, :, 2] = 0.5 + 0.5 / length
    normal[:, :, 3] = 1.0
    normal_image = image_from_pixels("MapsPhase2_Desert_Normal", normal, "Non-Color")

    material = bpy.data.materials.new("MAT_MAPS_PHASE2_DESERT")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    shader = nodes.get("Principled BSDF")
    if shader is None:
        raise RuntimeError("Default Principled BSDF is missing")
    shader.inputs["Roughness"].default_value = 0.92
    shader.inputs["Metallic"].default_value = 0.0
    uv = nodes.new("ShaderNodeUVMap")
    uv.uv_map = "MapsPhase2_UV"
    color = nodes.new("ShaderNodeTexImage")
    color.image = color_image
    links.new(uv.outputs["UV"], color.inputs["Vector"])
    links.new(color.outputs["Color"], shader.inputs["Base Color"])
    mapping = nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (64, 64, 1)
    texture = nodes.new("ShaderNodeTexImage")
    texture.image = normal_image
    normal_map = nodes.new("ShaderNodeNormalMap")
    normal_map.inputs["Strength"].default_value = 0.65
    links.new(uv.outputs["UV"], mapping.inputs["Vector"])
    links.new(mapping.outputs["Vector"], texture.inputs["Vector"])
    links.new(texture.outputs["Color"], normal_map.inputs["Color"])
    links.new(normal_map.outputs["Normal"], shader.inputs["Normal"])
    return material


def sample_clearance(terrain, objects):
    result = {}
    for obj in objects:
        x0, x1, y0, y1, _, top = world_bounds([obj])
        samples = []
        for ix in range(11):
            for iy in range(5):
                x = x0 + (x1 - x0) * (ix + 0.5) / 11
                y = y0 + (y1 - y0) * (iy + 0.5) / 5
                samples.append(ground_at(terrain, x, y) - top)
        result[obj.name] = {
            "samples": len(samples),
            "maximum_terrain_above_surface_top_m": max(samples),
            "samples_above_surface_top_1cm": sum(value > 0.01 for value in samples),
            "surface_bounds_world_m": [x0, x1, y0, y1, top],
        }
    return result


def build():
    for path in (SOURCE, BASELINE):
        if not path.is_file():
            raise FileNotFoundError(path)
    for path in (BLEND, GLB, ELEVATION, GEOMETRY, MATERIAL, CLEARANCE):
        if path.exists():
            raise FileExistsError(f"Refusing to overwrite {path}")
        path.parent.mkdir(parents=True, exist_ok=True)
    baseline = json.loads(BASELINE.read_text(encoding="utf-8"))
    if digest(SOURCE) != baseline["backup_sha256"]:
        raise RuntimeError("Backup checksum changed since inspection")
    bpy.ops.wm.open_mainfile(filepath=str(SOURCE))
    bpy.context.view_layer.update()
    scene = bpy.context.scene
    terrain = scene.objects.get("TERRAIN_500M_BASE")
    if terrain is None or terrain.type != "MESH":
        raise RuntimeError("Missing terrain")
    surface_objects = [
        obj for obj in scene.objects if obj.type == "MESH"
        and (obj.name in SURFACES or obj.name.startswith(ROADS))
    ]
    if not all(scene.objects.get(name) for name in SURFACES):
        raise RuntimeError("Missing required airport surface")
    before_clearance = sample_clearance(terrain, surface_objects)
    surface_bounds = []
    for obj in surface_objects:
        x0, x1, y0, y1, _, top = world_bounds([obj])
        surface_bounds.append((x0, x1, y0, y1, top))
    protected = zones(scene)
    foundations = []
    for name in ("FAYID_500_ORIGINAL_BUILDINGS", "FAYID_500_ORIGINAL_FUEL"):
        root = scene.objects[name]
        groups = root.children if name.endswith("BUILDINGS") else [root]
        for group in groups:
            x0, x1, y0, y1, _, _ = world_bounds(group.children_recursive)
            foundations.append((x0, x1, y0, y1))
    generator = random.Random(SEED)
    waves = []
    for amplitude, wavelength in ((0.75, 190), (0.45, 105), (0.23, 55), (0.10, 28)):
        angle = generator.uniform(0, math.tau)
        waves.append((amplitude, math.cos(angle) * math.tau / wavelength,
                      math.sin(angle) * math.tau / wavelength, generator.uniform(0, math.tau)))

    inverse = terrain.matrix_world.inverted()
    vertices = []
    heights = []
    deltas = []
    for iy in range(GRID + 1):
        y = -250 + 500 * iy / GRID
        for ix in range(GRID + 1):
            x = -250 + 500 * ix / GRID
            sample_x = max(-249.9999, min(249.9999, x))
            sample_y = max(-249.9999, min(249.9999, y))
            original = ground_at(terrain, sample_x, sample_y)
            delta = terrain_delta(x, y, waves) * protection(x, y, protected)
            height = clear_surfaces(x, y, original + delta, surface_bounds, foundations)
            vertices.append(tuple(inverse @ Vector((x, y, height))))
            heights.append(height)
            deltas.append(height - original)

    faces = []
    width = GRID + 1
    for iy in range(GRID):
        for ix in range(GRID):
            a = iy * width + ix
            face = (a, a + 1, a + width + 1, a + width)
            faces.append(face)
    mesh = bpy.data.meshes.new("MapsPhase2_DesertTerrainMesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new(name="MapsPhase2_UV")
    for polygon in mesh.polygons:
        polygon.use_smooth = True
        for loop_index in polygon.loop_indices:
            vertex_index = mesh.loops[loop_index].vertex_index
            uv.data[loop_index].uv = ((vertex_index % width) / GRID, (vertex_index // width) / GRID)
    mesh.materials.append(make_material())
    terrain.data = mesh
    bpy.context.view_layer.update()
    upward_faces = 0
    for polygon in mesh.polygons:
        p0, p1, p2 = (terrain.matrix_world @ mesh.vertices[index].co for index in polygon.vertices[:3])
        if (p1 - p0).cross(p2 - p0).z > 0:
            upward_faces += 1
    if upward_faces != len(mesh.polygons):
        raise RuntimeError(f"Incorrect terrain winding: {upward_faces}/{len(mesh.polygons)} upward")
    removed = []
    for obj in list(scene.objects):
        if obj.type == "MESH" and obj.name.startswith(REPLACED_TERRAIN):
            removed.append(obj.name)
            bpy.data.objects.remove(obj, do_unlink=True)

    after_clearance = sample_clearance(terrain, surface_objects)
    bpy.ops.wm.save_as_mainfile(filepath=str(BLEND), copy=True)
    bpy.ops.object.select_all(action="DESELECT")
    for obj in scene.objects:
        if obj.type in {"MESH", "EMPTY"}:
            obj.select_set(True)
    if "FINISHED" not in bpy.ops.export_scene.gltf(filepath=str(GLB), export_format="GLB", use_selection=True):
        raise RuntimeError("GLB export failed")
    reports = {
        ELEVATION: {
            "status": "NEEDS_REVIEW", "seed": SEED,
            "terrain_height_min_m": min(heights), "terrain_height_max_m": max(heights),
            "displacement_min_m": min(deltas), "displacement_max_m": max(deltas),
            "protected_rectangles": len(protected),
            "limitations": ["Visual and full ground-contact inspection pending."],
        },
        GEOMETRY: {
            "status": "NEEDS_REVIEW", "grid_cells_per_side": GRID,
            "vertex_count": len(mesh.vertices), "quad_count": len(mesh.polygons),
            "upward_world_faces": upward_faces,
            "world_bounds_m": world_bounds([terrain]), "removed_replaced_terrain_objects": sorted(removed),
            "limitations": ["Manifold, intersections and visual inspection pending."],
        },
        MATERIAL: {
            "status": "NEEDS_REVIEW", "material": "MAT_MAPS_PHASE2_DESERT",
            "generated_images": ["MapsPhase2_Desert_BaseColor", "MapsPhase2_Desert_Normal"],
            "base_color_size": [1024, 1024], "normal_size": [512, 512],
            "roughness": 0.92, "limitations": ["GLB texture and visual comparison pending."],
        },
        CLEARANCE: {
            "status": "NEEDS_REVIEW", "method": "55 terrain ray samples per surface against surface bounding-box top",
            "baseline": before_clearance, "working": after_clearance,
            "limitations": ["Sampling does not prove complete clearance or building ground contact."],
        },
    }
    for path, data in reports.items():
        with path.open("x", encoding="utf-8") as output:
            json.dump(data, output, indent=2, allow_nan=False)
    print(f"MAPS PHASE 2 WORKING EXPORT SAVED: {GLB}")


if __name__ == "__main__":
    try:
        build()
    except Exception as error:
        print(f"MAPS PHASE 2 BUILD FAILED: {error}")
        traceback.print_exc()
        raise
