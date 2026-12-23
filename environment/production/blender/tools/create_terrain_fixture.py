"""Create a local diagnostic terrain candidate; never overwrites existing output."""

import argparse
import hashlib
import json
import math
import re
import sys
from pathlib import Path

import bpy
from mathutils import Vector


def parse_args():
    if "--" not in sys.argv:
        raise ValueError("Pass -- --name <unique-name> after Blender arguments")
    parser = argparse.ArgumentParser()
    parser.add_argument("--name", required=True)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1 :])
    if not re.fullmatch(r"[a-z0-9][a-z0-9_-]{0,63}", args.name):
        raise ValueError("Name must contain only lowercase letters, digits, hyphens or underscores")
    return args


def bounds(obj):
    corners = [obj.matrix_world @ Vector(corner) for corner in obj.bound_box]
    return {
        "min": [min(corner[axis] for corner in corners) for axis in range(3)],
        "max": [max(corner[axis] for corner in corners) for axis in range(3)],
    }


def main():
    args = parse_args()
    if not bpy.app.background:
        raise RuntimeError("Run this fixture script in a separate background Blender process")
    environment = Path(__file__).resolve().parents[3]
    candidates = (environment / "exports" / "candidates").resolve()
    output = candidates / args.name
    output.mkdir(parents=False, exist_ok=False)
    source_path = output / "terrain.blend"
    glb_path = output / "terrain.glb"
    metadata_path = output / "metadata.json"
    print(f"Creating diagnostic terrain candidate in {output}", flush=True)

    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    segments = 64
    size_x = 64.0
    size_y = 48.0
    vertices = []
    faces = []
    for row in range(segments + 1):
        y = -size_y / 2 + size_y * row / segments
        for column in range(segments + 1):
            x = -size_x / 2 + size_x * column / segments
            z = 2.4 * math.sin(x * 0.1) * math.cos(y * 0.07) + 1.2 * math.sin((x + y) * 0.05)
            vertices.append((x, y, z))
    for row in range(segments):
        for column in range(segments):
            a = row * (segments + 1) + column
            b = a + 1
            d = a + segments + 1
            c = d + 1
            faces.extend(((a, b, d), (b, c, d)))

    mesh = bpy.data.meshes.new("ENV_terrain_diagnostic_v2_LOD0_mesh")
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    obj = bpy.data.objects.new("ENV_terrain_diagnostic_v2_LOD0", mesh)
    scene.collection.objects.link(obj)
    for face in mesh.polygons:
        face.use_smooth = True
    uv = mesh.uv_layers.new(name="UVMap")
    for loop in mesh.loops:
        vertex = mesh.vertices[loop.vertex_index].co
        uv.data[loop.index].uv = (vertex.x / size_x + 0.5, vertex.y / size_y + 0.5)

    material = bpy.data.materials.new("ENV_terrain_diagnostic_sand")
    material.use_nodes = True
    principled = material.node_tree.nodes.get("Principled BSDF")
    if principled is None:
        raise RuntimeError("Blender did not provide a Principled BSDF node")
    principled.inputs["Base Color"].default_value = (0.46, 0.33, 0.20, 1)
    principled.inputs["Roughness"].default_value = 0.9
    mesh.materials.append(material)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.context.view_layer.update()

    bpy.ops.wm.save_as_mainfile(filepath=str(source_path))
    bpy.ops.export_scene.gltf(filepath=str(glb_path), export_format="GLB", use_selection=True)
    if not source_path.is_file() or not glb_path.is_file() or glb_path.stat().st_size == 0:
        raise RuntimeError("Blender did not produce both nonempty source and GLB files")
    metadata = {
        "schemaVersion": 1,
        "id": "terrain-diagnostic-fixture",
        "version": "2",
        "category": "terrain",
        "biome": None,
        "variant": "synthetic-diagnostic",
        "source": "project-authored procedural fixture",
        "license": "unassigned; redistribution blocked",
        "attribution": "not established",
        "dependencies": [],
        "units": "metres",
        "axes": "Blender X east, Y north, Z up; GLB conversion requires verification",
        "boundsBlender": bounds(obj),
        "vertices": len(mesh.vertices),
        "triangles": len(mesh.polygons),
        "uvLayers": len(mesh.uv_layers),
        "materials": len(mesh.materials),
        "lod": ["LOD0"],
        "collision": "not implemented",
        "exportFormat": "GLB",
        "sourceBytes": source_path.stat().st_size,
        "sourceSha256": hashlib.sha256(source_path.read_bytes()).hexdigest(),
        "glbBytes": glb_path.stat().st_size,
        "glbSha256": hashlib.sha256(glb_path.read_bytes()).hexdigest(),
        "validation": "pending clean re-import and visual review",
        "blenderVersion": bpy.app.version_string,
    }
    metadata_path.write_text(json.dumps(metadata, indent=2) + "\n", encoding="utf-8")
    print(f"Created source, GLB and metadata: {output}", flush=True)


if __name__ == "__main__":
    main()
