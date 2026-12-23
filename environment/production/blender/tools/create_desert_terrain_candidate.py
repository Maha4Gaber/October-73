"""Create a separate synthetic desert terrain candidate, not an approved environment."""

import argparse
import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector


CHUNKS = 4
CHUNK_SIZE = 2048.0
SEGMENTS = 96
EXTENT = CHUNKS * CHUNK_SIZE
STEP = CHUNK_SIZE / SEGMENTS


def parse_args():
    if "--" not in sys.argv:
        raise ValueError("Pass -- --name <unique-name> after Blender arguments")
    parser = argparse.ArgumentParser()
    parser.add_argument("--name", required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", args.name):
        raise ValueError("Invalid candidate name")
    return args


def gaussian(x, y, center_x, center_y, radius_x, radius_y):
    return math.exp(-((x - center_x) / radius_x) ** 2 - ((y - center_y) / radius_y) ** 2)


def terrain_height(x, y):
    ridge_line = 0.33 * x + 450.0 + 180.0 * math.sin(x / 850.0)
    ridge_mask = math.exp(-((y - ridge_line) / 520.0) ** 2)
    crest = 0.65 + 0.35 * math.cos(x / 270.0 + 0.35 * math.sin(x / 110.0)) ** 2
    ridge = ridge_mask * (410.0 + 260.0 * math.exp(-((x + 950.0) / 1100.0) ** 2)) * crest
    ridge += ridge_mask * 35.0 * math.sin(x / 56.0 + math.sin(y / 84.0))
    peaks = (
        430.0 * gaussian(x, y, -1500, 100, 620, 580)
        + 380.0 * gaussian(x, y, 1000, 1200, 700, 500)
        + 270.0 * gaussian(x, y, 2100, -250, 900, 600)
    )
    plateau = 155.0 * gaussian(x, y, -2300, 2400, 1400, 900) ** 0.35
    valley_line = -1550.0 + 380.0 * math.sin(x / 1100.0)
    valley = 170.0 * math.exp(-((y - valley_line) / 330.0) ** 2)
    valley += 70.0 * gaussian(x, y, 900, -2450, 800, 700)
    rolling = 18.0 * math.sin(x / 720.0) * math.cos(y / 850.0)
    dunes = 11.0 * math.sin(x / 125.0 + y / 220.0 + 0.4 * math.sin(y / 450.0))
    dunes *= 1.0 - ridge_mask
    return ridge + peaks + plateau - valley + rolling + dunes


def create_material():
    material = bpy.data.materials.new("ENV_Desert_Candidate_Procedural")
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    surface = nodes.get("Principled BSDF")
    if surface is None:
        raise RuntimeError("Missing Principled BSDF")
    surface.inputs["Roughness"].default_value = 0.91
    geometry = nodes.new("ShaderNodeNewGeometry")
    scale = nodes.new("ShaderNodeVectorMath")
    scale.operation = "SCALE"
    scale.inputs["Scale"].default_value = 0.08
    links.new(geometry.outputs["Position"], scale.inputs[0])
    noise = nodes.new("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 1.0
    noise.inputs["Detail"].default_value = 5.0
    links.new(scale.outputs["Vector"], noise.inputs["Vector"])
    sand = nodes.new("ShaderNodeValToRGB")
    sand.color_ramp.elements[0].color = (0.25, 0.13, 0.06, 1)
    sand.color_ramp.elements[1].color = (0.68, 0.49, 0.27, 1)
    links.new(noise.outputs["Fac"], sand.inputs["Fac"])
    normal_xyz = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geometry.outputs["Normal"], normal_xyz.inputs["Vector"])
    slope = nodes.new("ShaderNodeValToRGB")
    slope.color_ramp.elements[0].position = 0.65
    slope.color_ramp.elements[1].position = 0.94
    links.new(normal_xyz.outputs["Z"], slope.inputs["Fac"])
    colors = nodes.new("ShaderNodeMixRGB")
    colors.inputs[1].default_value = (0.22, 0.16, 0.11, 1)
    links.new(slope.outputs["Color"], colors.inputs[0])
    links.new(sand.outputs["Color"], colors.inputs[2])
    links.new(colors.outputs["Color"], surface.inputs["Base Color"])
    bump = nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.15
    links.new(noise.outputs["Fac"], bump.inputs["Height"])
    links.new(bump.outputs["Normal"], surface.inputs["Normal"])
    material["source"] = "Blender procedural nodes; no external image textures"
    material["status"] = "synthetic candidate, not art approved or export baked"
    return material


def create_chunk(row, column, collection, material):
    center_x = -EXTENT / 2 + (column + 0.5) * CHUNK_SIZE
    center_y = -EXTENT / 2 + (row + 0.5) * CHUNK_SIZE
    vertices = []
    normals = []
    faces = []
    for local_row in range(SEGMENTS + 1):
        y = -EXTENT / 2 + (row * SEGMENTS + local_row) * STEP
        for local_column in range(SEGMENTS + 1):
            x = -EXTENT / 2 + (column * SEGMENTS + local_column) * STEP
            vertices.append((x - center_x, y - center_y, terrain_height(x, y)))
            delta = 4.0
            dx = (terrain_height(x + delta, y) - terrain_height(x - delta, y)) / (2 * delta)
            dy = (terrain_height(x, y + delta) - terrain_height(x, y - delta)) / (2 * delta)
            normals.append(tuple(Vector((-dx, -dy, 1.0)).normalized()))
    for local_row in range(SEGMENTS):
        for local_column in range(SEGMENTS):
            a = local_row * (SEGMENTS + 1) + local_column
            b = a + 1
            c = a + SEGMENTS + 2
            d = c - 1
            faces.append((a, b, c, d))
    mesh = bpy.data.meshes.new(f"ENV_DesertCandidate_{row}_{column}_mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    for face in mesh.polygons:
        face.use_smooth = True
    mesh.normals_split_custom_set_from_vertices(normals)
    mesh.materials.append(material)
    uv = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        vertex = mesh.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = ((vertex.x + center_x) / 32.0, (vertex.y + center_y) / 32.0)
    obj = bpy.data.objects.new(f"ENV_DesertCandidate_{row}_{column}", mesh)
    obj.location = (center_x, center_y, 0)
    obj["chunk_row"] = row
    obj["chunk_column"] = column
    obj["extent_meters"] = CHUNK_SIZE
    collection.objects.link(obj)
    return obj


def configure_preview(scene):
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 12
    scene.render.resolution_x = 960
    scene.render.resolution_y = 720
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "PNG"
    scene.world = bpy.data.worlds.new("ENV_DesertCandidate_World")
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.52, 0.65, 0.75, 1)
    background.inputs["Strength"].default_value = 0.55
    bpy.ops.object.light_add(type="SUN", location=(0, 0, 6000))
    sun = bpy.context.object
    sun.name = "ENV_DesertCandidate_Sun"
    sun.rotation_euler = (math.radians(25), math.radians(-35), math.radians(-25))
    sun.data.energy = 2.0
    bpy.ops.object.camera_add(location=(9500, -11500, 10500))
    camera = bpy.context.object
    camera.name = "ENV_DesertCandidate_Camera"
    camera.rotation_euler = (Vector((0, 0, 100)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 12500
    camera.data.clip_end = 100000
    scene.camera = camera


def main():
    args = parse_args()
    if not bpy.app.background:
        raise RuntimeError("Run in a separate background Blender process")
    environment = Path(__file__).resolve().parents[3]
    output = environment / "exports" / "candidates" / args.name
    output.mkdir(parents=False, exist_ok=False)
    print(f"Creating a synthetic, unapproved terrain candidate: {output}", flush=True)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    collection = bpy.data.collections.new("ENV_DesertCandidate_Terrain")
    scene.collection.children.link(collection)
    material = create_material()
    for row in range(CHUNKS):
        for column in range(CHUNKS):
            create_chunk(row, column, collection, material)
            print(f"Created chunk {row},{column}", flush=True)
    configure_preview(scene)
    source = output / "desert_terrain_candidate.blend"
    preview = output / "overview.png"
    scene.render.filepath = str(preview)
    if "FINISHED" not in bpy.ops.wm.save_as_mainfile(filepath=str(source), check_existing=False):
        raise RuntimeError("Could not save terrain candidate")
    if "FINISHED" not in bpy.ops.render.render(write_still=True):
        raise RuntimeError("Could not render terrain preview")
    if not source.is_file() or not preview.is_file():
        raise RuntimeError("Expected candidate output is missing")
    (output / "manifest.json").write_text(json.dumps({
        "status": "synthetic candidate, not approved and not production ready",
        "extentMeters": [EXTENT, EXTENT],
        "chunkCount": CHUNKS * CHUNKS,
        "chunkSizeMeters": CHUNK_SIZE,
        "segmentsPerChunk": SEGMENTS,
        "axes": "Blender X/Y horizontal, Z up; coordinates are fictional",
        "material": "Blender procedural nodes without image textures; not baked",
        "missing": ["roads", "vehicle collision", "vegetation", "rocks", "runtime streaming",
                    "runtime LOD", "GLB export", "map extraction", "art review"],
        "blenderVersion": bpy.app.version_string,
        "source": source.name,
        "preview": preview.name,
    }, indent=2) + "\n", encoding="utf-8")
    print(f"Saved source and preview: {output}", flush=True)


if __name__ == "__main__":
    main()
