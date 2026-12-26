"""Run after opening a generated blend in a separate background Blender process."""

import sys
from pathlib import Path

import bpy
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parent))
from envlib.common import log, read_json, sha256_file, write_json
from envlib.published import Published


def verify():
    scene = bpy.context.scene
    path = Path(bpy.data.filepath)
    record = read_json(path.with_name("source.json"))
    data = Published(scene["dataset"])
    if sha256_file(path) != record["blend"]["sha256"] or scene["manifestSHA256"] != sha256_file(data.folder / "manifest.json"):
        raise ValueError("Scene or dataset has changed since authoring")
    linked_ids = [
        block
        for collection in (bpy.data.objects, bpy.data.meshes, bpy.data.materials, bpy.data.node_groups)
        for block in collection
        if block.library is not None
    ]
    unpacked_images = [
        image for image in bpy.data.images
        if image.source == "FILE" and image.packed_file is None
    ]
    if bpy.data.libraries or linked_ids or unpacked_images:
        raise ValueError("Unexpected external references")
    if scene.unit_settings.system != "METRIC" or scene.unit_settings.scale_length != 1:
        raise ValueError("Incorrect scene units")
    groups = scene.collection.children
    level = scene["terrainLOD"]
    terrain = groups["Terrain"].objects
    if len(terrain) != ((data.level_nodes(level) - 1) // data.tile_cells) ** 2:
        raise ValueError("Incorrect terrain tile count")
    for obj in terrain:
        tx, tz = map(int, obj.name.split("_")[-2:])
        tile = data.tile(level, tx, tz)
        coords = np.empty(tile.size * 3, dtype='f')
        obj.data.vertices.foreach_get("co", coords)
        np.testing.assert_allclose(coords[2::3], tile.ravel() * data.h_scale + data.h_min, atol=0.0001)
        if len(obj.data.polygons) != data.tile_cells ** 2 or not obj.data.uv_layers:
            raise ValueError(obj.name)
    roads = groups["Roads"].objects
    water = groups["Water"].objects
    if len(roads) != len(data.roads["roads"]) or len(water) != len(data.features["water"]) + int(data.manifest["seaLevel"] is not None):
        raise ValueError("Missing road or water mesh")
    for obj in (*terrain, *roads, *water):
        if not obj.data.polygons or not obj.data.materials or any(not mat or not mat.node_tree for mat in obj.data.materials):
            raise ValueError(f"Missing geometry or material: {obj.name}")
    total = 0
    for obj in groups["Instances"].objects:
        prototype = next(n for n in obj.modifiers[0].node_group.nodes if n.type == "OBJECT_INFO").inputs["Object"].default_value
        if not prototype or not prototype.data.polygons or not prototype.data.materials:
            raise ValueError(f"Missing instance mesh: {obj.name}")
        total += len(obj.data.vertices)
    evaluated = sum(1 for item in bpy.context.evaluated_depsgraph_get().object_instances if item.is_instance)
    if total != data.manifest["instances"]["count"] or evaluated != total:
        raise ValueError(f"Instances: {total} points, {evaluated} evaluated")
    result = {"id": data.id, "level": level, "tiles": len(terrain), "roads": len(roads),
              "water": len(water), "instances": total, "materials": len(bpy.data.materials)}
    report = path.with_name("reopen.json")
    if not report.exists():
        write_json(report, result)
    log(str(result))


verify()
